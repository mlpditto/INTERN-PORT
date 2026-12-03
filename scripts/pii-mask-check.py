# 🔒 PDPA name mask before AI (docs/features/pdpa-mask.md) — piiMask's masking on four made-up case sentences.
# Runs OpenThai 2.0 NLP Core Lite on this computer, so it needs the functions-py venv (Python 3.14):
#   py -3.14 -m venv functions-py/venv && functions-py/venv/Scripts/python -m pip install -r functions-py/requirements.txt
#   functions-py/venv/Scripts/python scripts/pii-mask-check.py      (or: node scripts/pii-mask-check.cjs)
# Made-up text only: no real patient, HN, ID card or phone number.
import io
import os
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "functions-py"))
import pii_core  # noqa: E402

S = [
    "ผู้ป่วยชื่อนางสมศรี ใจดี อายุ 67 ปี มารับยาที่โรงพยาบาลศิริราชเมื่อวันที่ 3 ธันวาคม 2569 นางสมศรีบอกว่าแพ้ยา เลขบัตร 3100700123456",
    "คุณวิชัย ทองมา HN 6512345 แพ้ยา amoxicillin มีผื่นขึ้นหลังกินยา 2 วัน ภรรยาชื่อมาลีโทรมาแจ้ง เบอร์ 081-234-5678 บัตร 1-2345-67890-12-3",
    "วันนี้ฝึกงานที่ร้านยาเฮลท์พลัส สาขาลาดพร้าว ภก.ณัฐพลสอนเรื่องการจ่ายยาเด็ก โทร 02-123-4567",
    "ป้าแดงบ้านอยู่หลังตลาดบางกะปิ มาซื้อพาราเซตามอลให้หลานชื่อน้องต้นข้าว HN 6400001",
]
NAMES = ["นางสมศรี ใจดี", "นางสมศรี", "คุณวิชัย ทองมา", "มาลี", "ภก.ณัฐพล", "ป้าแดง", "น้องต้นข้าว"]
NUMBERS = {"hn": ["HN 6512345", "HN 6400001"], "id": ["3100700123456", "1-2345-67890-12-3"], "phone": ["081-234-5678", "02-123-4567"]}
KEPT = ["อายุ 67 ปี", "3 ธันวาคม 2569", "โรงพยาบาลศิริราช", "amoxicillin", "ผื่น", "ร้านยาเฮลท์พลัส", "ลาดพร้าว", "ตลาดบางกะปิ", "พาราเซตามอล", "2 วัน"]

fails = []


def check(ok, msg):
    print(("PASS " if ok else "FAIL ") + msg)
    if not ok:
        fails.append(msg)


one = pii_core.mask("\n".join(S))
out = one["text"]
for s in S:
    r = pii_core.mask(s)
    print("  before:", s)
    print("  after: ", r["text"], r["counts"])

# What is hidden
check(all(n not in out for n in NAMES) and out.count("[ชื่อ") >= 6,
      "What is hidden: every PERSON the model finds, including nicknames and titles (นาง, คุณ, ป้า, น้อง, ภก.), becomes [ชื่อ1], [ชื่อ2] and so on")
check(all(v not in out for vs in NUMBERS.values() for v in vs)
      and all(ph in out for ph in ["[HN1]", "[HN2]", "[เลขบัตร1]", "[เลขบัตร2]", "[โทร1]", "[โทร2]"])
      and one["counts"]["hn"] == 2 and one["counts"]["id"] == 2 and one["counts"]["phone"] == 2,
      "What is hidden: an HN (HN followed by digits), a 13-digit Thai ID card number (with or without dashes) and a phone number (0x-xxx-xxxx and variants) become [HN1], [เลขบัตร1] and [โทร1], numbered so that two different HNs come back correctly")
check(one["map"].get("[HN1]") == "HN 6512345" and one["map"].get("[HN2]") == "HN 6400001",
      "What is hidden: two different HNs get [HN1] and [HN2], each mapped to its own number")

# What is kept
missing = [k for k in KEPT if k not in out]
check(not missing, "What is kept: age, dates, drug names, disease names, places and hospital or shop names" + (" — missing: %s" % missing if missing else ""))

# Same name, same placeholder
first = pii_core.mask(S[0])
check(first["text"].count("[ชื่อ1]") == 2 and "[ชื่อ2]" not in first["text"] and first["counts"]["names"] == 2,
      "Same name, same placeholder: the same person gets the same placeholder everywhere in one request, so the AI can follow the story")
again = pii_core.mask("คุณวิชัย ทองมา แพ้ยา วิชัยบอกว่ามีผื่น คุณวิชัย ทองมามาตามนัด")
check(set(again["map"].keys()) == {"[ชื่อ1]"}, "Same name, same placeholder: a first name or a repeat with a title maps to the full name's placeholder")

# the map lets callAIProxy put every value back; nothing to restore when nothing was found
check(all(v in "\n".join(S) for v in one["map"].values()), "every placeholder maps back to text that was in the request")
plain = pii_core.mask("ยา amoxicillin 500 mg วันละ 3 ครั้ง")
check(plain["map"] == {} and plain["text"] == "ยา amoxicillin 500 mg วันละ 3 ครั้ง", "a text with nothing to hide comes back unchanged")

if fails:
    print("%d FAILED" % len(fails))
    sys.exit(1)
print("PASS: pii-mask-check — names, HN, ID and phone hidden; age, dates, drugs and places kept; same name, same placeholder")
