"""Mark the words of Jesus in data/kjv and data/web from public-domain red-letter sources
(open-bibles: eng-kjv.osis.xml, eng-web.usfx.xml). Adds `j` to a verse: 1 when the whole verse
is spoken by Jesus, otherwise a list of [start, end) character ranges into the verse text."""
import json, re, sys, os, difflib
from collections import defaultdict
DL = sys.argv[1]; DATA = sys.argv[2]
OSIS = {"Matt":"MAT","Mark":"MRK","Luke":"LUK","John":"JHN","Acts":"ACT","Rom":"ROM","1Cor":"1CO","2Cor":"2CO","Gal":"GAL","Eph":"EPH","Phil":"PHP","Col":"COL","1Thess":"1TH","2Thess":"2TH","1Tim":"1TI","2Tim":"2TI","Titus":"TIT","Phlm":"PHM","Heb":"HEB","Jas":"JAS","1Pet":"1PE","2Pet":"2PE","1John":"1JN","2John":"2JN","3John":"3JN","Jude":"JUD","Rev":"REV"}
tok = re.compile(r"<[^>]+>|[^<]+")
def attr(tag, name):
    m = re.search(name + r'="([^"]*)"', tag); return m.group(1) if m else None

def parse_kjv(path):
    out = defaultdict(list)  # (book,ch,v) -> [(text, jesus)]
    s = open(path, encoding="utf-8").read()
    cur = None; jesus_ids = set(); skip = 0
    for t in tok.findall(s):
        if t.startswith("<"):
            name = re.match(r"</?\s*([\w:]+)", t).group(1) if re.match(r"</?\s*([\w:]+)", t) else ""
            if name in ("note", "title") and not t.endswith("/>"):
                skip += -1 if t.startswith("</") else 1; continue
            if name == "verse":
                if attr(t, "sID"):
                    b, c, v = attr(t, "osisID").split(".")[:3]; cur = (b, int(c), int(v))
                elif attr(t, "eID"): cur = None
            elif name == "q":
                if attr(t, "who") == "Jesus" and attr(t, "sID"): jesus_ids.add(attr(t, "sID"))
                elif attr(t, "eID"): jesus_ids.discard(attr(t, "eID"))
            continue
        if skip or cur is None or cur[0] not in OSIS: continue
        out[(OSIS[cur[0]], cur[1], cur[2])].append((t, bool(jesus_ids)))
    return out

def parse_web(path):
    out = defaultdict(list)
    s = open(path, encoding="utf-8").read()
    book = None; ch = None; v = None; wj = 0; skip = 0
    for t in tok.findall(s):
        if t.startswith("<"):
            m = re.match(r"<(/?)\s*([\w:]+)", t)
            if not m: continue
            close, name = m.group(1) == "/", m.group(2)
            selfclose = t.endswith("/>")
            if name in ("f", "x", "h", "toc", "s", "d", "fig", "ms", "mt", "rem", "cl", "ide", "id") and not selfclose:
                skip += -1 if close else 1; continue
            if name == "book" and not close: book = attr(t, "id")
            elif name == "c": ch = int(attr(t, "id")); v = None
            elif name == "v": v = int(re.match(r"\d+", attr(t, "id")).group(0))
            elif name == "ve": v = None
            elif name == "wj": wj += -1 if close else (0 if selfclose else 1)
            continue
        if skip or v is None or book not in OSIS.values(): continue
        out[(book, ch, v)].append((t, wj > 0))
    return out

def norm(segs):
    text = ""; flags = []
    for t, j in segs:
        t = re.sub(r"\s+", " ", t)
        for ch in t:
            if ch == " " and (not text or text[-1] == " "): continue
            text += ch; flags.append(j)
    while text.endswith(" "): text = text[:-1]; flags.pop()
    return text, flags

def ranges(flags):
    r = []; i = 0
    while i < len(flags):
        if flags[i]:
            k = i
            while k < len(flags) and flags[k]: k += 1
            r.append((i, k)); i = k
        else: i += 1
    return r

def simp(s): return s.replace("\u2019", "'").replace("\u2018", "'").replace("\u201c", '"').replace("\u201d", '"').lower()

def apply(code, parsed):
    stats = dict(verses=0, whole=0, partial=0, weak=0)
    for (book, ch, v), segs in parsed.items():
        src, flags = norm(segs)
        if not any(flags): continue
        p = os.path.join(DATA, code, f"{book}.json")
        if not os.path.exists(p): continue
        d = BOOKS.setdefault((code, book), json.load(open(p, encoding="utf-8")))
        try: verse = next(x for x in d["chapters"][ch - 1] if x["n"] == v)
        except (IndexError, StopIteration): continue
        t = verse["t"]; stats["verses"] += 1
        sig = [f for c_, f in zip(src, flags) if c_.isalnum()]
        if all(sig):
            verse["j"] = 1; stats["whole"] += 1; continue
        sm = difflib.SequenceMatcher(None, simp(src), simp(t), autojunk=False)
        if sm.ratio() < 0.8: stats["weak"] += 1
        m = {}
        for a, b_, n in sm.get_matching_blocks():
            for k in range(n): m[a + k] = b_ + k
        out = []
        for a0, a1 in ranges(flags):
            idx = [m[i] for i in range(a0, a1) if i in m]
            if len(idx) < 2: continue
            s0, s1 = min(idx), max(idx) + 1
            while s0 > 0 and t[s0 - 1].isalnum(): s0 -= 1
            while s1 < len(t) and (t[s1].isalnum() or t[s1] in ".,;:!?'\u2019\u201d)"): s1 += 1
            while s0 < s1 and t[s0] == " ": s0 += 1
            out.append([s0, s1])
        if out:
            merged = []
            for r in sorted(out):
                if merged and r[0] <= merged[-1][1] + 1: merged[-1][1] = max(merged[-1][1], r[1])
                else: merged.append(r)
            verse["j"] = merged; stats["partial"] += 1
    print(code, stats)

BOOKS = {}
apply("kjv", parse_kjv(os.path.join(DL, "eng-kjv.osis.xml")))
apply("web", parse_web(os.path.join(DL, "eng-web.usfx.xml")))
for (code, book), d in BOOKS.items():
    with open(os.path.join(DATA, code, f"{book}.json"), "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, separators=(",", ":"))
print("books written", len(BOOKS))
