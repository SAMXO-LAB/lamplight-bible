"""
Build the world-language Bible texts for the reader.

Main source: eBible.org's "verse per line" archives, for every translation that its catalogue marks as
redistributable and downloadable and that has at least 600 verses. A few well-known public-domain Bibles
that eBible.org does not have come from the SWORD texts in scrollmapper/bible_databases and from
seven1m/open-bibles; Kirundi (Biblica, CC BY-SA) comes from thiagobodruk/bible.

    pip install brotli
    python3 scripts/build-world.py /tmp/world      # downloads what is missing, then builds (about 10 minutes)

The words and punctuation are never changed (many of the licences ask for that). Only the numbers of
chapters and verses follow the English Bible, because the site's pages, links and highlights do.

Writes:
  public/texts/world/<id>/<pack>.json.br   {"GEN": {"1": ["verse 1", ...]}}; six packs per Bible, compressed with
                                           Brotli and served with that Content-Encoding (see next.config.ts)
  src/content/world-bibles.json       the list of languages, with licence and credit; run
                                      scripts/build-world-voices.mjs afterwards to add their narrator voices
  public/texts/<code>/<BOOK>.json     the Indian Revised Version, refreshed from the same archives
"""
import collections, concurrent.futures, csv, html, json, os, re, shutil, subprocess, sys, unicodedata, zipfile
import xml.etree.ElementTree as ET
import brotli

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
EBIBLE = "https://ebible.org/Scriptures"
SWORD = "https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json"
RCCV = "https://raw.githubusercontent.com/seven1m/open-bibles/master/ron-rccv.usfx.xml"
KIRUNDI = "https://raw.githubusercontent.com/thiagobodruk/bible/master/json/rn_obkc.json"

BOOKS = ("GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN "
         "HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI "
         "2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV").split()
# keep in step with PACK_STARTS in src/lib/languages/index.ts
PACKS = [("GEN", "DEU"), ("JOS", "EST"), ("JOB", "SNG"), ("ISA", "MAL"), ("MAT", "ACT"), ("ROM", "REV")]
VPL = {"SOL": "SNG", "EZE": "EZK", "JOE": "JOL", "NAH": "NAM", "MAR": "MRK", "JOH": "JHN", "PHI": "PHP", "JAM": "JAS",
       "1JO": "1JN", "2JO": "2JN", "3JO": "3JN"}

LICENCES = {
    "Public Domain": "pd", "Creative Commons Attribution": "by", "Creative Commons Attribution Share Alike": "by-sa",
    "Creative Commons Attribution No Derivatives": "by-nd", "Creative Commons Attribution Non-Commercial": "by-nc",
    "Creative Commons Attribution Non-Commercial No Derivatives": "by-nc-nd",
}
# Read by hand: Amharic may be used non-commercially with its notice; the Danish texts are from 1907 and 1931.
SPECIAL = {"amh": "nc", "dan1931": "pd"}

# Where a language has several Bibles, the ones to offer. Languages not listed offer all of theirs.
# The Akeu file (aeu) holds the Tunisian Arabic text by mistake, and the Mauwake one (mhl) the Mape text.
PICK = {k: v.split() for k, v in (line.split("=") for line in """
arb=arbnav arb-vd|bel=bel|boj=boj2014|ceb=cebulb|ces=ces1613|cmn=cmncbs cmncbt cmn-cu89s cmn-cu89t|cop=copbhc|ctu=ctucti ctuBl
cuk=cuk|deu=deu1951 deu1912|ekk=ekk|fra=fraLSG|gmv=gmvl gmve|gof=gofl gofe|dwr=dwrl dwrENT|grc=grctr grcbrent|hat=hatbsa
hau=hausa|hbo=hboWLC|hch=hch|heb=heb|hlt=hltmcsb hltthb|hrv=hrv|ind=indayt|isl=isl|ita=ita1927|kdc=kdc|lat=latVUC|lit=lit
mdy=mdybse mdyeth|mgh=mgh2016|mri=mri2012|msy=msy2020|mya=myajvb|nhe=nheBl|nld=nld|npi=npioncb|pes=pesopcb pesOPV
pol=polubg|pon=pon2006|por=poronbv porbrbsl|quc=quctt qucNNT|rus=russyn|spa=spaRV1909 spavbl|srp=srp1868 srp1865|swh=swhonen
tha=thaKJV|tpi=tpiOTNT|tsn=tsn|tur=turytc|ukr=ukr1871 ukronpu|uig=uigara uiglat uigcyr|urd=urdoucv urdgvr|vie=vieovcb vie1934
wol=wolmbs|zaj=zajp|acr=acrNNT acr-acc|noa=noaH|san=sandev saniso|kan=kans
eng=|mhl=|ben=|hin=|tel=|tam=|mal=|mar=|guj=|ory=|pan=|asm=|jpn=|kor=|swe=|hun=|nob=|fin=|ron=
""".strip().replace("\n", "|").split("|"))}

# The Indian Revised Version: the site's own language codes, also used by the chapter films.
INDIAN = {"hi": "hin2017", "te": "tel2017", "ml": "mal", "ta": "tam2017", "kn": "kanirv", "mr": "mar", "gu": "guj2017",
          "bn": "benirv", "or": "ory", "pa": "pan", "as": "asmfb", "ur": "urd"}
# Bibles that print another edition's verse numbers inside the text, such as "(051-3)"
OTHER_NUMBERS = {"deu1951", "vie1934", "indayt"}
# cross-references printed inside the verse, such as "(2 राजा. 25:8-17)" in the Hindi IRV (CC BY-SA)
XREF = re.compile(r"\s*\([^()]*\d+\s*[:.]\s*\d+[^()]*\)")

# SWORD module: iso code, English name, own name, title
SWORD_BIBLES = {
    "GreVamvas": ("ell", "Greek", "Ελληνικά", "Vamvas Bible (1850)"),
    "HunKar": ("hun", "Hungarian", "Magyar", "Károli Bible (1908)"),
    "JapKougo": ("jpn", "Japanese", "日本語", "Colloquial Bible, 口語訳 (1955)"),
    "KorRV": ("kor", "Korean", "한국어", "Korean Revised Version, 개역성경 (1961)"),
    "Norsk": ("nob", "Norwegian Bokmål", "Norsk bokmål", "Bibelen på norsk (1930)"),
    "NorSMB": ("nno", "Norwegian Nynorsk", "Norsk nynorsk", "Studentmållagsbibelen (1921)"),
    "FinPR": ("fin", "Finnish", "Suomi", "Pyhä Raamattu (1933/1938)"),
    "LvGluck8": ("lav", "Latvian", "Latviešu", "Glück Bible, 8th edition"),
    "SloChraska": ("slv", "Slovenian", "Slovenščina", "Chráska Bible"),
    "Swe1917": ("swe", "Swedish", "Svenska", "Swedish Bible (1917)"),
    "Mg1865": ("mlg", "Malagasy", "Malagasy", "Baiboly (1865)"),
    "Alb": ("sqi", "Albanian", "Shqip", "Albanian Bible"),
    "ArmEastern": ("hye", "Armenian", "Հայերեն", "Eastern Armenian Bible"),
    "CSlElizabeth": ("chu", "Church Slavonic", "Словѣньскъ", "Elizabeth Bible (1757)"),
    "ManxGaelic": ("glv", "Manx", "Gaelg", "Manx Gaelic Scripture portions"),
    "vlsJoNT": ("vls", "West Flemish", "West-Vlaams", "Nicolaas De Jonge New Testament"),
}
SWORD_BOOKS = dict(zip(
    ["Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges", "Ruth", "I Samuel", "II Samuel", "I Kings",
     "II Kings", "I Chronicles", "II Chronicles", "Ezra", "Nehemiah", "Esther", "Job", "Psalms", "Proverbs", "Ecclesiastes",
     "Song of Solomon", "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos", "Obadiah", "Jonah",
     "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi", "Matthew", "Mark", "Luke", "John", "Acts",
     "Romans", "I Corinthians", "II Corinthians", "Galatians", "Ephesians", "Philippians", "Colossians", "I Thessalonians",
     "II Thessalonians", "I Timothy", "II Timothy", "Titus", "Philemon", "Hebrews", "James", "I Peter", "II Peter", "I John",
     "II John", "III John", "Jude", "Revelation of John"], BOOKS))

# Names: the catalogue's are sometimes in the wrong script, or missing.
ENGLISH = {
    "aeb": "Tunisian Arabic", "arbnav": "Arabic", "arb-vd": "Arabic", "kans": "Siddi (Kannada script)", "npioncb": "Nepali",
    "urdoucv": "Urdu", "urdgvr": "Urdu", "ewe": "Ewe", "gax": "Guji Oromo", "gofe": "Gofa", "cmncbs": "Chinese (simplified)",
    "cmncbt": "Chinese (traditional)", "cmn-cu89s": "Chinese (simplified)", "cmn-cu89t": "Chinese (traditional)",
    "deu1951": "German", "deu1912": "German", "ekk": "Estonian", "grctr": "Ancient Greek", "grcbrent": "Ancient Greek",
    "hboWLC": "Ancient Hebrew", "hatbsa": "Haitian Creole", "pesOPV": "Persian (Farsi)", "pesopcb": "Persian (Farsi)",
    "poronbv": "Portuguese", "sna": "Shona", "tpiOTNT": "Tok Pisin", "vieovcb": "Vietnamese", "vie1934": "Vietnamese",
    "mdyeth": "Maale", "mdybse": "Maale", "swhonen": "Swahili", "cekak": "Khumi (Asang) Chin", "luo": "Luo (Dholuo)",
    "ckb": "Kurdish (Sorani)", "kik": "Kikuyu", "lug": "Luganda", "yor": "Yoruba", "lin": "Lingala",
}
NATIVE = {
    "ces1613": "Čeština", "fraLSG": "Français", "indayt": "Bahasa Indonesia", "ita1927": "Italiano", "polubg": "Polski",
    "russyn": "Русский", "srp1868": "Српски", "srp1865": "Srpski", "myajvb": "မြန်မာ", "bel": "Беларуская", "cmncbs": "简体中文",
    "cmncbt": "繁體中文", "cmn-cu89s": "简体中文", "cmn-cu89t": "繁體中文", "epo": "Esperanto", "uigara": "ئۇيغۇرچە", "uiglat": "Uyghurche",
    "uigcyr": "Уйғурчә", "urdgvr": "Urdu (Roman)", "aeb": "تونسي", "sandev": "संस्कृतम्", "saniso": "Saṁskr̥tam", "haw1868": "ʻŌlelo Hawaiʻi",
    "tglulb": "Filipino", "latVUC": "Latina", "grctr": "Ἑλληνική", "grcbrent": "Ἑλληνική", "azb": "Azərbaycanca",
}

# The country a language is listed under, found in the catalogue's description. Longer names come first.
COUNTRIES = """Papua New Guinea|Democratic Republic of the Congo|Republic of the Congo|Central African Republic|Solomon Islands|New Caledonia
New Zealand|South Africa|South Sudan|Burkina Faso|Costa Rica|Côte d'Ivoire|Ivory Coast|Equatorial Guinea|Guinea-Bissau|El Salvador|Sierra Leone|Sri Lanka
Marshall Islands|United States|French Guiana|Indonesia|Guatemala|Peru|Tunisia|Australia|India|Guyana|Ethiopia|Nigeria|Niger|Mexico|Cameroon|Brazil|Nicaragua
Ecuador|Azerbaijan|Benin|Canada|Belarus|Vanuatu|Colombia|Tanzania|Serbia|Philippines|Micronesia|Egypt|Myanmar|Panama|Russia|Zimbabwe|Mozambique|Ghana|Iran|Togo
Vietnam|Croatia|Iceland|Suriname|Kenya|Nepal|Lithuania|Uganda|Zambia|Mauritania|Sudan|Botswana|Angola|Malawi|Palau|Gabon|Morocco|Ukraine|Senegal|Chad|Mali
China|Slovakia|Somalia|Madagascar|Tajikistan|Tonga|Israel|Malaysia|Bolivia|Paraguay|Argentina|Chile|Venezuela|Honduras|Belize|Bangladesh|Pakistan|Afghanistan
Thailand|Laos|Cambodia|Bhutan|Timor|Fiji|Samoa|Kiribati|Tuvalu|Liberia|Gambia|Rwanda|Burundi|Eritrea|Namibia|Lesotho|Romania|Bulgaria|Turkey|Iraq|Syria|Guinea
""".strip().replace("\n", "|").split("|")
# the two-letter codes in descriptions such as "New Testament in Achi (GT:acr:Achi)"
CODES = dict(zip("GT GY PE MX CM BR US CI NI EC CD ID CO UV CS BH HO CA BL SU NS PM NP GH RP NC KE".split(),
                 ["Guatemala", "Guyana", "Peru", "Mexico", "Cameroon", "Brazil", "United States", "Chile", "Nigeria", "Ecuador", "Chad",
                  "Indonesia", "Colombia", "Burkina Faso", "Costa Rica", "Belize", "Honduras", "Canada", "Bolivia", "South Sudan",
                  "Suriname", "Panama", "Nepal", "Ghana", "Philippines", "New Caledonia", "Kenya"]))


# where the catalogue does not say; people look for a language by its country
PLACES = {k: v for line in """
Alb=Albania|arbnav=Egypt, Saudi Arabia, Middle East|arb-vd=Egypt, Saudi Arabia, Middle East|hne=India|cmncbs=China|cmn-cu89s=China
cmncbt=Taiwan, Hong Kong|cmn-cu89t=Taiwan, Hong Kong|hrv=Croatia|ces1613=Czech Republic|dan1931=Denmark|nld=Netherlands, Belgium|FinPR=Finland
fraLSG=France, Canada, Africa|deu1951=Germany, Austria, Switzerland|deu1912=Germany, Austria, Switzerland|GreVamvas=Greece|gax=Ethiopia|gaz=Ethiopia
hatbsa=Haiti|heb=Israel|HunKar=Hungary|indayt=Indonesia|ita1927=Italy|JapKougo=Japan|KorRV=Korea|ckb=Iraq, Iran|LvGluck8=Latvia|lit=Lithuania
luo=Kenya|Mg1865=Madagascar|mri2012=New Zealand|npioncb=Nepal|Norsk=Norway|NorSMB=Norway|pesopcb=Iran|pesOPV=Iran|polubg=Poland
poronbv=Brazil, Portugal|porbrbsl=Brazil, Portugal|ron-rccv=Romania|russyn=Russia|srp1868=Serbia|srp1865=Serbia|SloChraska=Slovenia
spaRV1909=Spain, Mexico, Latin America|spavbl=Spain, Mexico, Latin America|swhonen=Kenya, Tanzania|Swe1917=Sweden|tglulb=Philippines|thaKJV=Thailand
turytc=Turkey|twi=Ghana|ukr1871=Ukraine|ukronpu=Ukraine|urdoucv=Pakistan, India|urdgvr=Pakistan, India|uigara=China|uiglat=China|uigcyr=China
vieovcb=Vietnam|vie1934=Vietnam|yor=Nigeria|zul=South Africa|ArmEastern=Armenia|bodn=Tibet|kij=Papua New Guinea|gun=Argentina, Brazil, Paraguay
mkw=Congo|qub=Peru|vlsJoNT=Belgium|ManxGaelic=Isle of Man
""".strip().replace("\n", "|").split("|") for k, v in [line.split("=")]}


def curl(url, path):
    if os.path.exists(path):
        return True
    done = subprocess.run(["curl", "-sfL", "-m", "180", "--retry", "2", "-o", path + ".part", url]).returncode == 0
    if done:
        os.replace(path + ".part", path)
    return done


def catalogue(work):
    curl(f"{EBIBLE}/translations.csv", f"{work}/translations.csv")
    rows = list(csv.DictReader(open(f"{work}/translations.csv", encoding="utf-8-sig")))
    by_lang, indian = collections.defaultdict(dict), {}
    for r in rows:
        tid = r["translationId"]
        if tid in INDIAN.values():
            indian[tid] = r
        r["lic"] = SPECIAL.get(tid) or LICENCES.get(r["license"])
        if r["Redistributable"] == "True" and r["downloadable"] == "True" and r["lic"] and int(r["OTverses"]) + int(r["NTverses"]) >= 600:
            by_lang[r["languageCode"]][tid] = r
    chosen = []
    for lang, texts in by_lang.items():
        for tid in PICK.get(lang, texts):
            if tid == "aeu":
                continue
            if tid in texts:
                chosen.append(texts[tid])
            else:
                print("  not in the catalogue any more:", lang, tid)
    return chosen, indian


def fetch(work, tid):
    """The verse lines and the licence page of one eBible.org translation."""
    base = f"{work}/vpl/{tid}"
    if not os.path.exists(base + ".txt"):
        if not curl(f"{EBIBLE}/{tid}_vpl.zip", base + ".arc"):
            return tid
        with zipfile.ZipFile(base + ".arc") as z:
            for n in z.namelist():
                ext = ".txt" if n.endswith("_vpl.txt") else ".htm" if n.endswith("_about.htm") else None
                if ext:
                    with open(base + ext, "wb") as f:
                        f.write(z.read(n))
        os.remove(base + ".arc")


LINE = re.compile(r"(\w{3}) (\d+):(\d+)([a-z]?)[\u200e\u200f]?(?: |$)(.*)")

def parse_vpl(path):
    books = {}
    for line in open(path, encoding="utf-8-sig", errors="replace"):
        m = LINE.match(line.rstrip("\r\n"))
        if not m:
            continue
        book = VPL.get(m[1], m[1])
        if book in BOOKS and m[5].strip():
            add(books, book, int(m[2]), int(m[3]), m[5].strip())
    return books


def add(books, book, c, v, text):
    verses = books.setdefault(book, {}).setdefault(c, {})
    # 12a and 12b are two halves of one verse
    verses[v] = f"{verses[v]} {text}" if v in verses else text


def parse_sword(path):
    books = {}
    for b in json.load(open(path, encoding="utf-8"))["books"]:
        for c in b["chapters"] if b["name"] in SWORD_BOOKS else []:
            for v in c["verses"]:
                if v["text"].strip() and v["verse"] > 0 and c["chapter"] > 0:
                    add(books, SWORD_BOOKS[b["name"]], c["chapter"], v["verse"], v["text"].strip())
    return books


def parse_lists(path):
    """[{"chapters": [["verse 1", ...], ...]}, ...], one item per book"""
    data = json.load(open(path, encoding="utf-8-sig"))
    return {BOOKS[i]: {c: {v: t.strip() for v, t in enumerate(vs, 1) if t.strip()} for c, vs in enumerate(b["chapters"], 1)}
            for i, b in enumerate(data)}


def parse_usfx(path):
    books, book, c, v = {}, None, 0, 0
    skip = {"f", "x", "s", "h", "id", "toc", "note"}

    def say(t):
        if t and book in BOOKS and c and v:
            books.setdefault(book, {}).setdefault(c, {}).setdefault(v, []).append(t)

    def walk(e):
        nonlocal book, c, v
        tag = e.tag.split("}")[-1]
        if tag == "book":
            book, c, v = e.get("id"), 0, 0
        elif tag == "c":
            c, v = int(e.get("id")), 0
        elif tag == "v":
            v = int(re.match(r"\d+", e.get("id"))[0])
        elif tag == "ve":
            v = 0
        if tag not in skip:
            say(e.text)
            for k in e:
                walk(k)
                say(k.tail)
    walk(ET.parse(path).getroot())
    joined = {b: {c: {v: re.sub(r"\s+", " ", "".join(t)).strip() for v, t in vs.items()} for c, vs in cs.items()} for b, cs in books.items()}
    return {b: {c: {v: t for v, t in vs.items() if t} for c, vs in cs.items()} for b, cs in joined.items()}


# Neighbouring chapters that the Hebrew Bible divides at another verse than the English Bible does.
DIVIDED = """GEN31 EXO7 EXO21 LEV5 NUM16 NUM29 DEU12 DEU22 DEU28 1SA23 2SA18 1KI4 2KI11 1CH5 2CH1 2CH13 NEH3 NEH9 ECC4 SNG6 ISA8
JER8 EZK20 DAN3 DAN5 HOS1 HOS11 HOS13 JON1 MIC4 NAM1 ZEC1""".split()
DIVIDED = [(d[:3], int(d[3:]), int(d[3:]) + 1) for d in DIVIDED] + [("JOB", 38, 41)]
# how many verses each chapter has in the English Bible
ENGLISH_VERSES = {b: [max(v["n"] for v in c) for c in json.load(open(f"{HERE}/data/kjv/{b}.json"))["chapters"]] for b in BOOKS}


def english_numbers(books):
    """Number chapters and verses as the English Bible does, because the site's pages, links and highlights do."""
    joel, mal = books.get("JOL"), books.get("MAL")
    if joel and 4 in joel:
        n = max(joel.get(2, {0: 0}))
        for v, t in joel.pop(3, {}).items():
            joel.setdefault(2, {})[max(n, 27) + v] = t
        joel[3] = joel.pop(4)
    if mal and 4 not in mal and max(mal.get(3, {0: 0})) > 18:
        mal[4] = {v - 18: mal[3].pop(v) for v in sorted(mal[3]) if v > 18}
    for book, first, last in DIVIDED:
        chapters = books.get(book, {})
        if not all(chapters.get(c) for c in range(first, last + 1)):
            continue
        want = ENGLISH_VERSES[book][first - 1:last]
        have = [chapter_list(chapters[c]) for c in range(first, last + 1)]
        if [len(h) for h in have] != want and sum(map(len, have)) == sum(want):
            run = iter([t for h in have for t in h])
            for i, n in enumerate(want):
                chapters[first + i] = {v: t for v in range(1, n + 1) if (t := next(run))}
    if "NEH" not in books and 23 in books.get("EZR", {}):  # the Greek Bible has Ezra and Nehemiah as one book
        books["NEH"] = {c - 10: books["EZR"].pop(c) for c in range(11, 24)}
    if books.get("PSA"):
        books["PSA"] = english_psalms(books["PSA"])


def english_psalms(old):
    count = lambda c: ENGLISH_VERSES["PSA"][c - 1]
    fits = lambda c, as_english: c in old and 0 <= max(old[c]) - count(as_english) <= 2
    ps = {c: vs for c, vs in old.items() if c <= 150}
    # The Greek Bible, and those that follow it, count Psalms 9-10 and 114-115 as one each, and 116 and 147 as two each.
    if sum(fits(c, c + 1) for c in range(11, 113)) > sum(fits(c, c) for c in range(11, 113)):
        ps = {c if c < 10 or c > 147 else c + 1: vs for c, vs in ps.items() if c not in (9, 113, 114, 115, 146, 147)}

        def split(c, tail, a):  # the last `tail` verses are a psalm of their own
            if c in old:
                n = max(old[c]) - tail
                ps[a] = {v: t for v, t in old[c].items() if v <= n}
                ps[a + 1] = {v - n: t for v, t in old[c].items() if v > n}

        def join(c, n, a):  # verses 1 to n here, and the rest in the next one, which may start again at 1
            both = {v: t for v, t in old.get(c, {}).items() if v <= n}
            rest = old.get(c + 1, {})
            both.update({v if min(rest) > n else v + n: t for v, t in rest.items()})
            if both:
                ps[a] = both
        split(9, count(10), 9)
        split(113, count(115), 114)
        join(114, 9, 116)
        join(146, 11, 147)
    # Many Bibles count a psalm's title as its first verse, or its first two. Here it stands at the start of verse 1.
    titled = sum(max(vs) - count(c) in (1, 2) for c, vs in ps.items() if vs) > 50
    for c, vs in ps.items():
        n = max(vs, default=0) - count(c)
        n = n if n in (1, 2) else 1 if c == 13 and titled else 0
        if n:
            title = " ".join(vs[v] for v in range(1, n + 2) if v in vs)
            ps[c] = {1: title} | {v - n: t for v, t in vs.items() if v > n + 1}
    return {c: vs for c, vs in sorted(ps.items()) if vs}


def chapter_list(verses):
    return [verses.get(n, "") for n in range(1, max(verses) + 1)]


def is_rtl(books):
    sample = "".join(t for cs in books.values() for vs in list(cs.values())[:1] for t in list(vs.values())[:5])
    kinds = collections.Counter(unicodedata.bidirectional(ch) for ch in sample)
    return kinds["R"] + kinds["AL"] > kinds["L"]


OUT = f"{HERE}/public/texts/world"

def write(out, tid, books):
    os.makedirs(f"{out}/{tid}")
    size = 0
    for i, (a, b) in enumerate(PACKS):
        pack = {k: {str(c): chapter_list(vs) for c, vs in sorted(books[k].items()) if vs}
                for k in BOOKS[BOOKS.index(a):BOOKS.index(b) + 1] if books.get(k)}
        if pack:
            data = brotli.compress(json.dumps(pack, ensure_ascii=False, separators=(",", ":")).encode(), mode=brotli.MODE_TEXT, quality=10)
            with open(f"{out}/{tid}/{i}.json.br", "wb") as f:
                f.write(data)
            size += len(data)
    return size


def tidy(name):
    """ "Nahuatl, Huasteca Central" -> "Huasteca Central Nahuatl" """
    name = re.sub(r"\s+", " ", name.replace("\u200e", "")).strip()
    parts = [p.strip() for p in name.split(",")]
    return f"{parts[1]} {parts[0]}" if len(parts) == 2 and parts[1] else name


def place(r):
    if r["translationId"] in PLACES:
        return PLACES[r["translationId"]]
    text = f"{r['description']} {r['title']}".replace("’", "'")
    m = re.search(r"\(([A-Z]{2}):", text)
    if m and m[1] in CODES:
        return CODES[m[1]]
    for c in sorted(COUNTRIES, key=len, reverse=True):
        if re.search(rf"\b{re.escape(c)}\b", text):
            return {"Ivory Coast": "Côte d'Ivoire"}.get(c, c)
    return "Myanmar" if "Mynmar" in text or "Burma" in text else ""


def entry(tid, iso, english, native, title, credit, lic, books, where=""):
    e = {"id": tid, "iso": iso, "en": english, "t": title, "c": credit, "l": lic,
         # one bit per book, Genesis first
         "b": format(int("".join("1" if books.get(k) else "0" for k in BOOKS), 2), "017x")}
    if native and native.lower() != english.lower():
        e["n"] = native
    if where:
        e["p"] = where
    if is_rtl(books):
        e["r"] = 1
    return e


def publish(job):
    """Read one Bible, write its packs, and describe it for the list. Runs in a process of its own."""
    parse, path, tid, about = job
    books = parse(path)
    if tid in OTHER_NUMBERS:
        for verses in (vs for chapters in books.values() for vs in chapters.values()):
            verses.update({v: re.sub(r"\s*\(\d{1,3}-\d+\)\s*", " ", t).strip() for v, t in verses.items()})
    if tid == "dan1931":  # footnotes and their stars, and the number of a verse that was printed elsewhere
        for verses in (vs for chapters in books.values() for vs in chapters.values()):
            verses.update({v: re.sub(r"\s*\{\s*\[[^\]]*\]\s*\}|\*|\[\d+(?: [ab])?\]\s*|\{\s*|\s*\}", "", t).strip() for v, t in verses.items()})
    if tid == "grcbrent":  # its Jeremiah stands in another order, chapter by chapter
        books.pop("JER", None)
    english_numbers(books)
    return write(OUT, tid, books), entry(tid, books=books, **about)


def main(work):
    os.makedirs(f"{work}/vpl", exist_ok=True)
    chosen, indian = catalogue(work)
    ids = [r["translationId"] for r in chosen] + list(indian)
    with concurrent.futures.ThreadPoolExecutor(6) as pool:
        failed = [t for t in pool.map(lambda t: fetch(work, t), ids) if t]
        list(pool.map(lambda m: curl(f"{SWORD}/{m}.json", f"{work}/{m}.json"), SWORD_BIBLES))
    curl(RCCV, f"{work}/ron-rccv.xml")
    curl(KIRUNDI, f"{work}/run.json")
    assert not failed, failed

    shutil.rmtree(OUT, ignore_errors=True)
    jobs = []

    def add_job(parse, path, tid, **about):
        jobs.append((parse, path, tid, about))

    for r in chosen:
        tid = r["translationId"]
        about = html.unescape(re.sub(r"<[^>]*>", " ", open(f"{work}/vpl/{tid}.htm", encoding="utf-8", errors="replace").read()))
        lic = r["lic"]
        # where the licence page is stricter than the catalogue, follow the page
        if re.search(r"No.?Deriv", about) and "nd" not in lic and lic not in ("pd", "nc"):
            lic += "-nd"
        credit = re.sub(r"\s+", " ", r["Copyright"]).strip()
        credit = "" if re.match(r"public domain|copyright ©\s*(anonymous)?$", credit, re.I) else re.sub(r"^copyright\s*", "", credit, flags=re.I)
        english = ENGLISH.get(tid) or tidy(r["languageNameInEnglish"])
        native = NATIVE.get(tid) or tidy(r["languageName"])
        add_job(parse_vpl, f"{work}/vpl/{tid}.txt", tid, iso=r["languageCode"], english=english, native=native,
                title=re.sub(r"\s+", " ", r["shortTitle"] or r["title"]).strip(), credit=credit, lic=lic, where=place(r))
    for m, (iso, english, native, title) in SWORD_BIBLES.items():
        add_job(parse_sword, f"{work}/{m}.json", m, iso=iso, english=english, native=native, title=title, credit="", lic="pd", where=PLACES.get(m, ""))
    add_job(parse_usfx, f"{work}/ron-rccv.xml", "ron-rccv", iso="ron", english="Romanian", native="Română",
            title="Corrected Cornilescu Bible", credit="", lic="pd", where="Romania")
    add_job(parse_lists, f"{work}/run.json", "rn_obkc", iso="run", english="Kirundi", native="Ikirundi", title="Biblica Open Kirundi Contemporary Bible",
            credit="© 2021 Biblica, Inc.", lic="by-sa", where="Burundi")

    with concurrent.futures.ProcessPoolExecutor() as pool:
        done = list(pool.map(publish, jobs, chunksize=4))
    index, total = [e for _, e in done], sum(n for n, _ in done)
    index.sort(key=lambda e: (unicodedata.normalize("NFKD", e["en"]).encode("ascii", "ignore").decode().strip(" '").lower(), -int(e["b"], 16).bit_count()))
    with open(f"{HERE}/src/content/world-bibles.json", "w", encoding="utf-8") as f:
        f.write("[\n" + ",\n".join(json.dumps(e, ensure_ascii=False, separators=(",", ":")) for e in index) + "\n]\n")

    for code, tid in INDIAN.items():
        folder = f"{HERE}/public/texts/{code}"
        for book, chapters in parse_vpl(f"{work}/vpl/{tid}.txt").items():
            for vs in chapters.values():
                for n in vs:
                    vs[n] = XREF.sub("", vs[n]).strip()
            with open(f"{folder}/{book}.json", "w", encoding="utf-8") as f:
                json.dump({"c": {str(c): chapter_list(vs) for c, vs in sorted(chapters.items())}}, f, ensure_ascii=False, separators=(",", ":"))

    print(f"{len(index)} Bibles, {len({e['iso'] for e in index})} languages, {total / 1e6:.0f} MB")


if __name__ == "__main__":
    main(sys.argv[1])
