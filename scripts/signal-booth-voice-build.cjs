// V101.576 🔊 Signal Market · the whole booth read aloud — records the voice pieces (docs/features/signal-watch.md V2–V3).
// 1. lists every piece the booth can say: the numbers (0 – 999,999), the 9 bot names, the 7 stock words, and every Thai phrase of
//    the lines of many seeded watch matches (4–10 bots × 12–24 rounds) → public/signal-booth-voice/pieces.json { M: […], F: […] }
// 2. records the missing ones with the free Microsoft voices (python -m edge_tts): 🎙️ Max = th-TH-NiwatNeural +10 %,
//    📊 Mai = th-TH-PremwadeeNeural — the same two voices as the clips before (no other voice system) — trims the silence,
//    evens the loudness (−16 LUFS) and writes public/signal-booth-voice/<M|F>/<pieceId>.mp3 (mono 24 kHz 48 kb/s, no tags).
// Usage: node scripts/signal-booth-voice-build.cjs [--list-only] [--jobs 4]   (needs python edge-tts + ffmpeg; not run by CI)
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const R = require(path.resolve('public/signal-rules.js'));
const C = require(path.resolve('public/signal-commentary.js'));
const DIR = path.resolve('public', C.VOICE_DIR);
const NAMES = Object.keys(C.NAME_TH);
const VOICE = { M: ['th-TH-NiwatNeural', '+10%'], F: ['th-TH-PremwadeeNeural', '+0%'] };

function collect() {
  const set = { M: new Set(), F: new Set() };
  const add = (v, a) => a.forEach((t) => set[v].add(t));
  // numbers: every piece thaiNum can make below a million, for both voices
  const DIG = ['หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
  for (const v of ['M', 'F']) {
    for (let n = 0; n <= 99; n++) add(v, C.thaiNum(n));
    add(v, ['เอ็ด', 'ล้าน']);
    for (const p of ['ร้อย', 'พัน', 'หมื่น', 'แสน']) add(v, DIG.map((d) => d + p));
    add(v, NAMES.map((n) => C.NAME_TH[n]).concat(['บอท'], C.STOCK_TH, ['บวก', 'ลบ', 'ทรงตัว', 'เปอร์เซ็นต์', 'เหรียญ', 'ขึ้น', 'ลง', 'ซื้อ', 'ขาย']));
  }
  add('M', ['ครับ', 'ดูคำใบ้กฎบนจอครับ']); add('F', ['ค่ะ', 'ดูคำใบ้กฎบนจอค่ะ']);
  for (const v of ['M', 'F']) add(v, ['จุด']);   // 12.5 → สิบสอง · จุด · ห้า (the digits are 1–99 pieces)
  // the phrases: every template with each slot filled, and the lines of many seeded matches
  const full = { b: 'Fox', b2: 'Owl', s: C.stockLabel(R, 1), p: 12, v: 480, q: 4, r: 5, R: 12, h: 50, w: 640, m: 35, k: 3, f: 118 };
  for (const k of Object.keys(C.T)) for (const who of Object.keys(C.T[k])) C.T[k][who].forEach((t) => add(C.VOICE_OF[who], C.speech(C.fill(t[1], full, 'th'), who)));
  let lines = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const n = 4 + (seed % 7), rounds = R.ROUNDS[seed % R.ROUNDS.length], lv = C.mixLevels(n, R.rng(seed));
    const g = R.create(lv.map((l, i) => ({ id: 'b' + i, name: NAMES[i % NAMES.length], bot: true, level: l })), rounds, seed);
    const booth = C.create(g, seed * 7 + 1), say = (ls) => ls.forEach((ln) => { lines++; const c = C.clipFor({}, ln, 1); if (c) add(c.v, c.say); });
    say(C.startLines(booth, g));
    const order = R.rng(seed + 991);
    while (!g.over) {
      g.players.map((p, s) => s).sort(() => order() - 0.5).forEach((s) => say(C.botAct(booth, g, s, () => R.botTrades(g, s, () => R.rand(g)), R, true)));
      const before = R.revealLevel(g), o = R.close(g), rv = R.revealLevel(g) > before;
      say(C.closeLines(booth, g, o, rv ? 25 * (R.revealLevel(g) - 1) : 0, R));
    }
    say(C.endLines(booth, g, R));
  }
  const out = { M: [...set.M].sort(), F: [...set.F].sort() };
  for (const v of ['M', 'F']) { const ids = new Map(); out[v].forEach((t) => { const id = C.pieceId(t); if (ids.has(id)) throw new Error('piece id clash ' + v + ': ' + t + ' / ' + ids.get(id)); ids.set(id, t); }); }
  console.log('lines read', lines, '· pieces M', out.M.length, '· F', out.F.length);
  return out;
}

function run(cmd, args) { return new Promise((ok, no) => execFile(cmd, args, { maxBuffer: 1 << 24, timeout: 30000 }, (e, so, se) => (e ? no(new Error(se || e.message)) : ok(so)))); }
async function record(v, text) {
  const out = path.join(DIR, v, C.pieceId(text) + '.mp3');
  if (fs.existsSync(out) && fs.statSync(out).size > 600) return 'have';
  const raw = out + '.raw.mp3';
  for (let t = 0; ; t++) {
    try { await run('python', ['-m', 'edge_tts', '--voice', VOICE[v][0], '--rate=' + VOICE[v][1], '--text', text, '--write-media', raw]); if (fs.statSync(raw).size > 600) break; } catch (e) { if (t >= 5) throw e; }
    await new Promise((r) => setTimeout(r, 1500 + t * 2500));
  }
  const trim = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,areverse,loudnorm=I=-16:TP=-1.5:LRA=7';
  await run('ffmpeg', ['-y', '-v', 'error', '-i', raw, '-af', trim, '-ar', '24000', '-ac', '1', '-b:a', '48k', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0', out]);
  fs.unlinkSync(raw);
  return 'new';
}

(async () => {
  const list = collect();
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(path.join(DIR, 'pieces.json'), JSON.stringify(list, null, 1) + '\n');
  if (process.argv.includes('--list-only')) return;
  const jobs = +(process.argv[process.argv.indexOf('--jobs') + 1] || 0) || 4, todo = [];
  for (const v of ['M', 'F']) { fs.mkdirSync(path.join(DIR, v), { recursive: true }); list[v].forEach((t) => todo.push([v, t])); }
  let done = 0, fresh = 0, fail = [];
  await Promise.all(Array.from({ length: jobs }, async () => {
    while (todo.length) {
      const [v, t] = todo.shift();
      try { if ((await record(v, t)) === 'new') fresh++; } catch (e) { fail.push(v + ' ' + t); }
      if (++done % 50 === 0) console.log(done, 'pieces ·', fresh, 'new');
    }
  }));
  // drop files no longer listed
  for (const v of ['M', 'F']) { const keep = new Set(list[v].map((t) => C.pieceId(t) + '.mp3')); fs.readdirSync(path.join(DIR, v)).forEach((f) => { if (!keep.has(f)) fs.unlinkSync(path.join(DIR, v, f)); }); }
  console.log('done', done, '· new', fresh, '· failed', fail.length, fail.slice(0, 10).join(' | '));
  if (fail.length) process.exit(1);
})();
