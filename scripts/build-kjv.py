"""Convert the public-domain KJV (1769, from the MIT-packaged `es-kjv` npm module)
into per-book JSON files under data/kjv/. Run: python3 -I scripts/build-kjv.py <verses-1769.js> <outdir>
Brackets [..] mark translator-supplied words (rendered italic). '#' marks a paragraph start."""
import json, sys, os
IDS = "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split()
src, out = sys.argv[1], sys.argv[2]
s = open(src, encoding="utf8").read(); s = s[s.index("{"):]
verses = json.loads(s)
books = {}; order = []
for key, text in verses.items():
    name, ref = key.rsplit(" ", 1); c, v = map(int, ref.split(":"))
    if name not in books: books[name] = {}; order.append(name)
    t = text.strip(); p = t.startswith("#")
    if p: t = t.lstrip("# ").strip()
    books[name].setdefault(c, []).append({"n": v, "t": t, **({"p": 1} if p else {})})
assert len(order) == 66
os.makedirs(out, exist_ok=True)
total = 0
for i, name in enumerate(order):
    chs = books[name]
    data = {"id": IDS[i], "kjvName": name, "chapters": [sorted(chs[c], key=lambda x: x["n"]) for c in sorted(chs)]}
    total += sum(len(c) for c in data["chapters"])
    json.dump(data, open(os.path.join(out, IDS[i] + ".json"), "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
print("verses", total)
