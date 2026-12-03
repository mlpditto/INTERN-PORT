# 🔒 PDPA name mask before AI (docs/features/pdpa-mask.md) — the `pii` codebase (firebase.json), Python 3.14.
# piiMask(text) -> masked text + the placeholder map + counts. Only callAIProxy calls it: every request must carry the
# server-only secret PII_MASK_KEY in the x-pii-key header, and no CORS headers are sent, so a browser cannot use it.
# Nothing is stored or logged here — not the text, not the names.
import hmac
import json

from firebase_functions import https_fn, options
from firebase_functions.params import SecretParam

import pii_core

PII_MASK_KEY = SecretParam("PII_MASK_KEY")
MAX_CHARS = 200000


def _json(status, body):
    return https_fn.Response(json.dumps(body, ensure_ascii=False), status=status, content_type="application/json; charset=utf-8")


@https_fn.on_request(
    region="us-central1",
    secrets=[PII_MASK_KEY],
    memory=options.MemoryOption.GB_1,   # the model + ONNX Runtime + NumPy stay near 300 MB; 1 GiB leaves room for long texts
    cpu=1,                              # a whole vCPU: the model runs on one thread, about 30 ms per sentence
    timeout_sec=30,                     # callAIProxy gives up after 10 s anyway (fail closed)
    max_instances=10,
)
def piiMask(req: https_fn.Request) -> https_fn.Response:
    if req.method != "POST":
        return _json(405, {"error": "POST only"})
    key = PII_MASK_KEY.value or ""
    got = req.headers.get("x-pii-key", "")
    if not key or not hmac.compare_digest(got.encode("utf-8"), key.encode("utf-8")):
        return _json(403, {"error": "forbidden"})
    body = req.get_json(silent=True) or {}
    text = body.get("text")
    if not isinstance(text, str):
        return _json(400, {"error": "text must be a string"})
    if len(text) > MAX_CHARS:
        return _json(413, {"error": "text is too long"})
    return _json(200, pii_core.mask(text))
