"""
Build the Indian-language Bible texts used by the chapter films' subtitles and narration.

Source: the Indian Revised Version (IRV) by Bridge Connectivity Solutions, CC BY-SA 4.0,
as published on eBible.org and collected, verse-aligned, by the BibleNLP/ebible corpus.

    mkdir -p /tmp/ebible && cd /tmp/ebible
    curl -O https://raw.githubusercontent.com/BibleNLP/ebible/main/metadata/vref.txt
    for f in hin-hin2017 tel-tel2017 ...; do curl -O https://raw.githubusercontent.com/BibleNLP/ebible/main/corpus/$f.txt; done
    python3 scripts/build-indic.py /tmp/ebible

Writes public/texts/<lang>/<BOOK>.json: {"c": {"<chapter>": ["verse 1", "verse 2", ...]}}.
A verse merged into the one before it (a "<range>" line in the corpus) is an empty string.
They are static files, fetched by the browser only when someone picks that language.
"""
import json, os, re, sys
from collections import OrderedDict

# language code used on the site -> corpus file
SOURCES = {
    "hi": "hin-hin2017", "te": "tel-tel2017", "ml": "mal-mal", "ta": "tam-tam2017", "kn": "kan-kan2017",
    "mr": "mar-mar", "gu": "guj-guj2017", "bn": "ben-benirv", "or": "ory-ory", "pa": "pan-pan",
    "as": "asm-asmfb", "ur": "urd-urd",
}

# cross-references printed inside the verse, such as "(2 राजा. 25:8-17)" in the Hindi IRV
XREF = re.compile(r"\s*\([^()]*\d+\s*[:.]\s*\d+[^()]*\)")

def main(src):
    root = os.path.join(os.path.dirname(__file__), "..", "public", "texts")
    vref = open(os.path.join(src, "vref.txt"), encoding="utf-8").read().splitlines()
    for lang, name in SOURCES.items():
        lines = open(os.path.join(src, name + ".txt"), encoding="utf-8").read().splitlines()
        assert len(lines) == len(vref), (name, len(lines))
        books = OrderedDict()
        for ref, text in zip(vref, lines):
            book, cv = ref.split(" ")
            c, v = (int(x) for x in cv.split(":"))
            text = XREF.sub("", text).strip()
            if text == "<range>":
                text = ""
            elif not text:
                continue
            ch = books.setdefault(book, OrderedDict()).setdefault(str(c), [])
            while len(ch) < v - 1:
                ch.append("")
            ch.append(text)
        out = os.path.join(root, lang)
        os.makedirs(out, exist_ok=True)
        n = 0
        for book, chapters in books.items():
            if not any(any(vs) for vs in chapters.values()):
                continue
            with open(os.path.join(out, book + ".json"), "w", encoding="utf-8") as f:
                json.dump({"c": chapters}, f, ensure_ascii=False, separators=(",", ":"))
            n += 1
        print(lang, name, n, "books")

if __name__ == "__main__":
    main(sys.argv[1])
