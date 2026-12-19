# AI proxy, providers & model rails

functions/index.js + modern-ai.js routing (Gemini, Haiku, Typhoon, Grok, Ollama), the registry-driven rails on every page, AI settings and usage.

Catalogue (`public/ai-model-ui.js`, admin V102.774, owner 2026-12-19): Gemini = Helium · Hydrogen 4 · Gemma 4 26B; Qwen = 4 35B · Omni Flash 3.8 · Max 4; DeepSeek Flash = the 1214 snapshot; Muse = Spark Open · Ember 1.1; clip = Omni 1.2 Flash. Lite 3.5 / Flash 3.8 / Neon 4 / Carbon 4 are off the rails (saved picks move to Helium) but fixed internal calls still name `gemini-3.8-flash` (picture check, case-file reader, fallbacks) and `as/gemini-3.5-flash-lite` (Up next). Helium / Hydrogen / Qwen 4 35B / Ember 1.1 are not yet measured with Thai or Thai-in-picture.

## How to get to it (user POV)

Admin: AI API Settings (keys, usage); every ✨ button's model chip. Server: callAIProxy / callUniversalAI.

## Scripts that drive it

- `model-bench` — the fixed Thai set for a model about to join the rails: Thai instruction, Thai quiz JSON, Thai text in a picture (`docs/ai-models/bench-thai-image.json`). `--self-test` runs in CI with no network; live = `node scripts/model-bench.cjs as/… or/…` on the owner's machine (keys read by the firebase CLI, results in `docs/ai-models/bench-<date>.json`). Run it before adding a model to `ai-model-ui.js`; only a picture pass earns `THAI_IMAGE_OK`
- `modern-ai-check` — runModernAI with a fake post: JSON tolerance, key redaction
- `modern-ai-qa` — all modern ids, vision payloads, truncation, secrets missing
- `gemini-38-qa` — Gemini 3.8 auth, routing, usage, JSON, truncation
- `gemini-api-route-check` — Gemini 3.x via the Gemini API, recorded as gemini-aistudio
- `gemini-model-routing-check` — legacy aliases, AI Studio routing, TTS / OpenRouter isolation
- `haiku-vision-qa` — Haiku forwards both image payload shapes, denies non-admin
- `typhoon-vision-check` — Typhoon OCR step + text step, error diagnostics
- `openrouter-grok-check` — Grok via OpenRouter request body + contracts
- `ollama-local-qa` — local Ollama trial module against a mock HTTP server
- `google-bill-cue-check` — data-bill="google" chips + the bill card
- `text-models-qa` — 18 task rails + native rails, Drug Codex, audit / compare / image
- `ai-settings-ui-qa` — AI API Settings lean rows; saved key rings the logo
- `ai-usage-overview-qa` — usage strip inside AI API Settings ▸ Usage & quota
- `ai-usage-mix-qa` — hourly heatmap: stacked bars per model owner
- `ai-usage-collector-qa` — usage collector keeps model aggregation vs missing breakdown apart
- `intern-ai-tasks-check` — 🔒 the intern page's AI calls are named tasks (V101.549; stage 2 V101.550): the server writes the prompt, model and reply size (`functions/intern-ai-tasks.js`); the page carries no prompt and sends only `task` + `input`; a caller's own prompt / model / size is dropped; an unknown task never reaches the provider; an intern request without `task` is refused; stage 3 (V101.551): a translate task only takes text found in the quiz / drug / disease document it names (`fromDoc`)
- `ai-usage-cost-qa` — ai_usage keeps the real cost (USD) when the provider reported one, and adds nothing when it did not
- `credits-cue-qa` — the cue that shows which UI is paid by Google Cloud credits
- `iapp-ocr-route-check` — callAIProxy's iapp_ocr route (iApp OCR Markdown for the Drug Codex 📄 leaflet reader)
- `image-model-prices-qa` — price on the image-model chips (Case Card rail + Quiz cover rail), one table in image-model-prices.js
- `model-picker-one-style-qa` — every AI model picker has the vendor-first look
- `model-rail-lean-qa` — lean model rail: vendor icons first, only that vendor's models below
- `plain-http-qa` — the two admin link readers never decode Brotli

## What usually lies

- Registry sync normalises trial models; chip counts and default ids in these tests move with every `ai-model-registry.json` PR — update both.
- A placeholder key (`sk-...`) must be treated as "no key"; the settings test covers it, keep it when adding a provider.
- Reasoning models eat `max_tokens`; a truncation fixture must leave room or every provider "truncates".
