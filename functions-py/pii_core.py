# 🔒 PDPA name mask before AI (docs/features/pdpa-mask.md) — the masking itself, kept apart from the Cloud Function so a
# local check can run it without Firebase. Names come from OpenThai 2.0 NLP Core Lite (OpenThai × iApp, CC BY-SA 4.0),
# which runs here on our own server; HN, Thai ID card and phone numbers come from the regexes below (the model does not
# tag them). Age, dates, drugs, diseases, places and hospital / shop names are left as they are.
import re
import threading

_lock = threading.Lock()
_core = None


def _nlp():
    """The model, loaded once per instance (under 1 s)."""
    global _core
    if _core is None:
        with _lock:
            if _core is None:
                from iapp_ai.nlp import core
                core.analyze("ทดสอบ", tasks="ner")
                _core = core
    return _core


# HN followed by digits: "HN 6512345", "HN: 65-12345", "hn.6512345"
RE_HN = re.compile(r"\bHN\s*[.:#]?\s*\d[\d\-/]{2,}\d", re.IGNORECASE)
# 13-digit Thai ID card number, with or without dashes / spaces: 1-2345-67890-12-3, 1234567890123
RE_ID = re.compile(r"(?<!\d)\d[- ]?\d{4}[- ]?\d{5}[- ]?\d{2}[- ]?\d(?!\d)")
# phone: 0x-xxx-xxxx, 08x-xxx-xxxx, 0812345678, +66 81 234 5678
RE_PHONE = re.compile(r"(?<![\d+])(?:\+66[- ]?|0)\d{1,2}[- ]?\d{3}[- ]?\d{3,4}(?!\d)")

KINDS = (("hn", "HN", RE_HN), ("id", "เลขบัตร", RE_ID), ("phone", "โทร", RE_PHONE))
NAME_TAG = "ชื่อ"

# titles and kin words before a name; stripped only to tell whether two mentions are the same person
TITLES = sorted([
    "นางสาว", "น.ส.", "นาย", "นาง", "เด็กชาย", "เด็กหญิง", "ด.ช.", "ด.ญ.", "คุณ", "ป้า", "ลุง", "น้า", "อา", "ยาย", "ตา",
    "น้อง", "พี่", "ภก.", "ภญ.", "นพ.", "พญ.", "ดร.", "พยาบาล", "Mr.", "Mrs.", "Ms.", "Dr.",
], key=len, reverse=True)


def _key(name):
    s = re.sub(r"\s+", " ", name).strip()
    changed = True
    while changed:
        changed = False
        for t in TITLES:
            if s.startswith(t) and len(s) > len(t):
                s = s[len(t):].strip()
                changed = True
                break
    return s


def _free(spans, a, b):
    return all(b <= s or a >= e for s, e, *_ in spans)


def mask(text):
    """text -> {"text": masked, "map": {"[ชื่อ1]": "นางสมศรี ใจดี", ...}, "counts": {"names", "hn", "id", "phone"}}"""
    text = str(text or "")
    spans = []   # (start, end, kind, value)

    # 1. numbers first: HN, then the 13-digit ID, then phones (an ID is never read as a phone)
    for kind, _tag, rx in KINDS:
        for m in rx.finditer(text):
            if _free(spans, m.start(), m.end()):
                spans.append((m.start(), m.end(), kind, m.group(0)))

    # 2. every PERSON the model finds, titles and nicknames included
    found = []
    if text.strip():
        for ent in _nlp().analyze(text, tasks="ner").entities:
            if ent.label == "PERSON" and len(ent.text.strip()) >= 2:
                a, b = ent.start, ent.end
                if text[a:b] != ent.text:   # trust the text, not the offsets, if they ever disagree
                    a = text.find(ent.text)
                    if a < 0:
                        continue
                    b = a + len(ent.text)
                if _free(spans, a, b):
                    spans.append((a, b, "names", text[a:b]))
                    found.append(text[a:b])

    # 3. the same written name elsewhere in the text, even where the model did not tag it
    for name in sorted(set(found), key=len, reverse=True):
        for m in re.finditer(re.escape(name), text):
            if _free(spans, m.start(), m.end()):
                spans.append((m.start(), m.end(), "names", name))

    spans.sort(key=lambda s: s[0])

    # 4. placeholders, numbered in order of appearance; the same person (title stripped, or the first name of a
    #    full name already seen) and the same number get the same placeholder everywhere in this request
    counts = {"names": 0, "hn": 0, "id": 0, "phone": 0}
    seen = {}    # (kind, key) -> placeholder
    people = []  # (key, placeholder) for first-name matching
    n = {"names": 0, "hn": 0, "id": 0, "phone": 0}
    tag = {"names": NAME_TAG, "hn": "HN", "id": "เลขบัตร", "phone": "โทร"}
    mapping = {}
    out, pos = [], 0
    for a, b, kind, value in spans:
        if kind == "names":
            k = _key(value)
            ph = seen.get(("names", k))
            if ph is None:
                for pk, pph in people:
                    if pk.split(" ")[0] == k or k.split(" ")[0] == pk:
                        ph = pph
                        break
        else:
            k = re.sub(r"\D", "", value)
            ph = seen.get((kind, k))
        if ph is None:
            n[kind] += 1
            ph = "[%s%d]" % (tag[kind], n[kind])
            mapping[ph] = value
            if kind == "names":
                people.append((k, ph))
        seen[(kind, k)] = ph
        counts[kind] += 1
        out.append(text[pos:a])
        out.append(ph)
        pos = b
    out.append(text[pos:])
    return {"text": "".join(out), "map": mapping, "counts": counts}
