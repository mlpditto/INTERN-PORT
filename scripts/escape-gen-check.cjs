// 🔦 Half-Lit Room stage 1 (docs/features/escape.md, rule 4 + rule 31): the puzzle generator public/escape-gen.js,
// no browser. For every level 1–3 × players 1–4 (1 = solo with 🤖 Pip) it makes ESC_GAMES rooms (default 2000) and
// asserts for EVERY lock: all clues → exactly one answer (and it is the lock's answer, re-checked by brute force
// here where the space is small); no seat solves it alone (T1 / T2 ≥ 3 answers, T5 ≥ 4, T3's MAP ≥ 6 symbol tiles,
// else ≥ 2); with 3–4 players the team without any one seat has ≥ 2 answers; every clue marked needed is needed
// (rule 4c); ≥ 20 possible answers (4d); hint 2 shows a true piece; the template's own rules (bumps, twins, near-misses,
// tokens + plate); in solo every Pip chip answer is true for the secret, "I can't see that" only for things off
// Pip's share, and at 🥄🥄🥄 the chip-solver reaches the answer from the player's share + Pip's chips only (Pip gets
// a view with no answer); the same seed makes the same room; no draw runs out (≤ 50 re-draws, no fallback).
// Prints per-template counts, re-draws, timing.
const assert = require('node:assert/strict');
const G = require('../public/escape-gen.js');
const X = G._;

const GAMES = +process.env.ESC_GAMES || 2000;
const CANT = 'I can\'t see that — it\'s on your side.';
const t00 = Date.now();
const per = {};          // template → stats
const cell = {};         // "L1 p2" → { games, ms }
let lockCount = 0, maxLockMs = 0, maxGameMs = 0, chipSolved = 0, pipAnswers = 0, detChecked = 0;

function tstat(t) { return per[t] || (per[t] = { n: 0, draws: 0, maxDraws: 0, clues: 0, space: [1e9, 0], byCell: {}, extra: {} }); }
function fail(lock, g, msg) { throw new Error(`${lock.t} ${lock.name} · L${g.level} p${g.players} seed ${g.seed}: ${msg}\n` + JSON.stringify(lock.seats, null, 1).slice(0, 1500)); }
function ok(c, lock, g, msg) { if (!c) fail(lock, g, msg); }
function idxAll(lock) { return lock.clues.map((c, i) => i); }
function alonePass(lock, s) {
  if (lock.t === 'T1' || lock.t === 'T2') return 3;
  if (lock.t === 'T5') return 4;
  if (lock.t === 'T3' && lock.clues.some((c) => c.seat === s && c.part === 'map')) return 6;
  return 2;
}

// ---------- independent brute force where the space is small ----------
const COLS = ['R', 'Y', 'G', 'B', 'P'];
function lampCard(key, row) {
  const p = key.split(':'), t = p[0], a = +p[1], b = +p[2], L = row.length;
  const near = (X, Y, d) => { for (let i = 0; i + d < L; i++) if ((row[i] === X && row[i + d] === Y) || (row[i] === Y && row[i + d] === X)) return true; return false; };
  if (t === 'end') return row[0] === a || row[L - 1] === a;
  if (t === 'adj') return near(a, b, 1);
  if (t === 'notAdj') return !near(a, b, 1);
  if (t === 'between') return near(a, b, 2);
  if (t === 'left') { for (let i = 0; i < L; i++) if (row[i] === a) for (let j = i + 1; j < L; j++) if (row[j] === b) return true; return false; }
  if (t === 'notAt') return row[a] !== b;
  if (t === 'ifThen') return row[a] !== b || row[+p[3]] === +p[4];
  throw new Error('card ' + key);
}
function bruteT1(lock) {
  return X.lampLib(lock.level).rows.filter((row) => lock.clues.every((c) => lampCard(c.key, row))).map((row) => row.map((x) => COLS[x]).join(''));
}
function bruteT2(lock) {
  const k = lock.shared.symbols.length, out = [], v = new Array(k).fill(0), used = new Array(10).fill(false);
  const sh = lock.clues.map((c) => c.sh);
  const holds = () => sh.every((x) => {
    let l = 0, r = 0;
    for (let i = 0; i < k; i++) { l += x.L[i] * v[i]; r += x.R[i] * v[i]; }
    return x.type === 'sum' ? l === x.rhs : x.type === 'level' ? l === r : l > r;
  });
  (function rec(j) {
    if (j === k) { if (holds()) out.push(v.join('')); return; }
    for (let d = 1; d <= 9; d++) if (!used[d]) { used[d] = true; v[j] = d; rec(j + 1); used[d] = false; }
  })(0);
  return out;
}
function bruteT5(lock) {
  const K = lock.shared.switches, out = [];
  for (let S = 0; S < 1 << K; S++) {
    let p = lock.shared.start;
    lock.clues.forEach((c) => { if ((S >> c.sw) & 1) p ^= c.mask; });
    if (p === lock.shared.target) out.push([...Array(K)].map((_, j) => ((S >> j) & 1 ? '1' : '0')).join(''));
  }
  return out;
}
// my own walk on the 5 × 5 floor (not the generator's)
function walk3(world, route, upto) {
  const walls = new Set(world.walls.map(([t, d]) => { const u = d === 1 ? t + 1 : t + 5; return Math.min(t, u) + '-' + Math.max(t, u); }));
  let r = Math.floor(world.start / 5), c = world.start % 5, f = world.facing || 0, bumps = 0;
  const D = { U: [-1, 0], R: [0, 1], D: [1, 0], L: [0, -1] }, F = [[-1, 0], [0, 1], [1, 0], [0, -1]];
  const n = upto == null ? route.length : upto;
  for (let i = 0; i < n; i++) {
    const m = route[i];
    if (world.turns && m === 'L') { f = (f + 3) % 4; continue; }
    if (world.turns && m === 'R') { f = (f + 1) % 4; continue; }
    const [dr, dc] = world.turns ? F[f] : D[m], nr = r + dr, nc = c + dc;
    const a = r * 5 + c, b = nr * 5 + nc;
    if (nr < 0 || nr > 4 || nc < 0 || nc > 4 || walls.has(Math.min(a, b) + '-' + Math.max(a, b))) { bumps++; continue; }
    r = nr; c = nc;
  }
  return { end: r * 5 + c, bumps };
}
function bruteT8(lock) {
  const dig = lock.clues.filter((c) => c.kind === 'token').sort((a, b) => a.tok - b.tok).map((c) => c.digit);
  const P = X.plates(lock.m, lock.level), out = new Set();
  P.orders.forEach((o) => {
    const okAll = lock.clues.filter((c) => c.kind === 'plate').every((c) => c.st.type === 'order' ? o.join() === c.st.order.join() : P.defs[c.st.id].type === 'd' ? P.defs[c.st.id].f(o, dig) : P.defs[c.st.id].f(o));
    if (okAll) out.add(o.map((x) => dig[x]).join(''));
  });
  return [...out];
}

// ---------- Pip never lies ----------
function pipTruth(lock, g) {
  const pipS = lock.clues.filter((c) => c.seat === 1), mineSeat = (pred) => pipS.some(pred);
  lock.pip.forEach((e) => {
    pipAnswers++;
    const a = e.args, say = (c, m) => ok(c, lock, g, `Pip ${e.chip} ${JSON.stringify(a)} → "${e.text}": ${m}`);
    if (e.text === CANT) {
      if (lock.t === 'T3') say(!pipS.some((c) => c.moves && a.k >= c.from && a.k < c.from + c.moves.length) && (e.chip !== 'facing' || !pipS.some((c) => c.facing != null)), 'said can\'t see for its own move');
      else if (lock.t === 'T5') say(!mineSeat((c) => c.sw === a.k), 'said can\'t see for its own switch');
      else if (lock.t === 'T6') say(!mineSeat((c) => c.pos === a.k) || (e.chip === 'bigger' && !mineSeat((c) => c.pos === a.j)), 'said can\'t see for its own number');
      else if (lock.t === 'T4') say(!mineSeat((c) => c.kind === 'key'), 'said can\'t see with a key');
      else say(false, 'can\'t see on a template where Pip always sees');
      return;
    }
    switch (lock.t) {
      case 'T1': {
        const row = lock.answer;
        if (e.chip === 'can' && e.val === 'no') say(row[a.lamp] !== COLS[a.colour], 'said no for the true colour');
        if (e.chip === 'can' && e.val === 'unknown') say(!pipS.some((c) => { const d = X.lampLib(lock.level).cards[c.key]; return d.cols.includes(a.colour) || d.lamps.includes(a.lamp); }), 'said "don\'t say" but a card of Pip mentions it');
        if (e.chip === 'can' && e.val === 'yes') say(pipS.length > 0, 'yes with no cards');
        if (e.chip === 'where') e.val.forEach((l) => say(row[l - 1] !== COLS[a.colour], 'excluded the true lamp'));
        if (e.chip === 'card') say(pipS.some((c) => c.key === e.val), 'read a card not on its share');
        break;
      }
      case 'T2': {
        const v = lock.answer.split('').map(Number);
        if (e.chip === 'heavier' && e.val !== 'unknown') say((v[a.a] > v[a.b]) === (e.val === 'yes'), 'wrong heavier');
        if (e.chip === 'odd' && e.val !== 'unknown') say((v[a.a] % 2 === 1) === (e.val === 'yes'), 'wrong odd');
        break;
      }
      case 'T3': if (e.chip === 'move') say(e.val === lock.world.route[a.k], 'wrong move'); if (e.chip === 'facing') say(e.val === lock.world.facing, 'wrong facing'); break;
      case 'T4': {
        const keys = pipS.filter((c) => c.kind === 'key'), m = keys.filter((c) => c.g.o === a.o && c.g.s === a.s && c.g.d === a.d);
        if (e.val === 'none') say(m.length === 0, 'said none but has it');
        else if (typeof e.val === 'number') say(m.length === 1 && e.val === (m[0].digit + (a.f ? 1 : 0)) % 10, 'wrong digit');
        else say(false, 'a full description must give a digit or none');
        break;
      }
      case 'T5': {
        const c = pipS.find((x) => x.sw === a.k);
        if (e.chip === 'flips') say(c && e.val === c.mask, 'wrong wiring');
        if (e.chip === 'flipLamp') say(c && (((c.mask >> a.x) & 1) === 1) === (e.val === 'yes'), 'wrong lamp');
        break;
      }
      case 'T6': {
        const val = (k) => lock.clues.find((c) => c.pos === k).val;
        if (e.chip === 'num') say(e.val === val(a.k), 'wrong number');
        if (e.chip === 'bigger') say(e.val === (val(a.k) === val(a.j) ? 'same' : val(a.k) > val(a.j) ? 'yes' : 'no'), 'wrong compare');
        break;
      }
      case 'T7': if (e.chip === 'have') say((e.val === 'yes') === pipS.some((c) => c.tile.c === a.c && c.tile.s === a.s && c.tile.num === a.num), 'wrong have'); break;
      case 'T8': {
        if (e.chip === 'tokens') say(JSON.stringify(e.val) === JSON.stringify(pipS.filter((c) => c.kind === 'token').map((c) => [c.tok, c.digit])), 'wrong tokens');
        if (e.chip === 'kth' && typeof e.val === 'number') say(lock.order[a.k] === e.val, 'wrong kth');
        if (e.chip === 'plate' && e.val == null) say(lock.plateSeat !== 1, 'said the plate is not Pip\'s');
        break;
      }
    }
  });
}

function checkLock(lock, g) {
  lockCount++;
  const st = tstat(lock.t), ck = 'L' + g.level + ' p' + g.players;
  st.n++; st.draws += lock.draws; st.maxDraws = Math.max(st.maxDraws, lock.draws); st.clues += lock.clues.length;
  st.space[0] = Math.min(st.space[0], lock.space); st.space[1] = Math.max(st.space[1], lock.space);
  st.byCell[ck] = (st.byCell[ck] || 0) + 1;
  ok(lock.draws >= 1 && lock.draws <= G.MAX_DRAWS, lock, g, 'draws ' + lock.draws);
  // 4d
  ok(lock.space >= 20, lock, g, 'answer space ' + lock.space);
  // 4a: all clues → one answer, the lock's
  const full = G.solve(lock, idxAll(lock), 2);
  ok(full.n === 1 && full.one === lock.answer, lock, g, 'all clues give ' + full.n + ' answers (' + full.one + ' vs ' + lock.answer + ')');
  ok(G.check(lock, lock.answer) && !G.check(lock, lock.answer + '0'), lock, g, 'check()');
  // brute force, independent of the solver
  const brute = { T1: bruteT1, T2: bruteT2, T5: bruteT5, T8: bruteT8 }[lock.t];
  if (brute) { const b = brute(lock); ok(b.length === 1 && b[0] === lock.answer, lock, g, 'brute force finds ' + JSON.stringify(b.slice(0, 5))); }
  // 4b: every seat holds something, none alone, none spare
  for (let s = 0; s < g.seats; s++) {
    const mine = G.seatClues(lock, s);
    ok(mine.length >= 1, lock, g, 'seat ' + s + ' holds nothing');
    const need = alonePass(lock, s), alone = G.solve(lock, mine, need);
    ok(alone.n >= need, lock, g, 'seat ' + s + ' alone leaves ' + alone.n + ' (< ' + need + ')');
    if (g.seats > 2) {
      const wo = G.solve(lock, idxAll(lock).filter((i) => lock.clues[i].seat !== s), 2);
      ok(wo.n >= 2, lock, g, 'without seat ' + s + ' the team still has one answer');
    }
    ok(lock.seats[s].lines.length >= 1, lock, g, 'seat ' + s + ' has no lines');
  }
  // 4c
  lock.clues.forEach((c, i) => {
    if (!c.need) return;
    const r = G.solve(lock, idxAll(lock).filter((j) => j !== i), 2);
    ok(r.n !== 1, lock, g, 'clue "' + c.text + '" is not needed');
  });
  // hints
  ok(lock.hints && lock.hints.length === 2 && lock.hints[0].text && lock.hints[1].text, lock, g, 'two hints');
  const h2 = lock.hints[1].reveal;
  switch (lock.t) {
    case 'T1': ok(lock.answer[h2.lamp - 1] === h2.colour, lock, g, 'hint 2 lamp'); break;
    case 'T2': ok(+lock.answer[lock.shared.symbols.indexOf(h2.symbol)] === h2.value, lock, g, 'hint 2 value'); break;
    case 'T3': {
      const w = walk3(lock.world, lock.world.route), half = walk3(lock.world, lock.world.route, h2.after);
      ok('ABCDE'[half.end % 5] + (Math.floor(half.end / 5) + 1) === h2.tile, lock, g, 'hint 2 tile');
      ok(lock.world.sym[w.end] === lock.answer, lock, g, 'my walk ends elsewhere');
      const cfg = X.FLOOR[g.level];
      ok(w.bumps >= cfg.bumps, lock, g, 'bumps ' + w.bumps);
      if (g.level > 1) { ok(lock.ignoreEnd && lock.ignoreEnd !== lock.answer, lock, g, 'a walk through the walls must end on another symbol'); }
      ok(Object.keys(lock.world.sym).length === cfg.syms, lock, g, 'symbol tiles');
      st.extra.bumps = (st.extra.bumps || 0) + w.bumps;
      break;
    }
    case 'T4': {
      ok(+lock.answer[0] === h2.digit, lock, g, 'hint 2 digit');
      const keys = lock.clues.filter((c) => c.kind === 'key');
      let tw = 0;
      for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
        ok(X.gdiff(keys[i].g, keys[j].g) >= 1, lock, g, 'a glyph twice on the key');
        if (X.isTwin(keys[i].g, keys[j].g)) { tw++; ok(X.gdiff(keys[i].g, keys[j].g) === 1 && keys[i].digit !== keys[j].digit, lock, g, 'twins must differ in one part and digit'); }
      }
      ok(tw === X.GLYPH[g.level].tw, lock, g, 'twin pairs ' + tw);
      const codes = lock.clues.filter((c) => c.kind === 'code');
      codes.forEach((c) => ok(keys.filter((k) => X.gdiff(k.g, c.g) === 0).length === 1, lock, g, 'code glyph not once on the key'));
      if (g.level > 1) ok(codes.some((c) => keys.some((k) => X.isTwin(k.g, c.g))), lock, g, 'no twin in the code');
      break;
    }
    case 'T5': ok(lock.answer[h2.switch - 1] === '1', lock, g, 'hint 2 switch'); ok(lock.answer.split('1').length - 1 >= 2, lock, g, '≥ 2 switches up'); break;
    case 'T6': ok(lock.clues.find((c) => c.pos === h2.pos - 1).val === h2.value, lock, g, 'hint 2 number'); ok(g.seats === 2, lock, g, 'Torn Strip with 3–4 players'); break;
    case 'T7': {
      ok(lock.answer[0] === h2.colour, lock, g, 'hint 2 colour');
      const cnt = {};
      lock.clues.forEach((c) => { const k = X.tileKey(c.tile); (cnt[k] = cnt[k] || []).push(c.seat); });
      const lone = Object.keys(cnt).filter((k) => cnt[k].length === 1);
      ok(lone.length === 1 && lone[0] === lock.answer, lock, g, 'lonely tiles ' + lone);
      ok(Object.values(cnt).every((s) => s.length <= 2 && (s.length === 1 || s[0] !== s[1])), lock, g, 'twins on one phone / a tile three times');
      ok(lock.nearMiss >= X.TILE[g.level].near, lock, g, 'near-misses ' + lock.nearMiss);
      if (g.solo) ok(cnt[lock.answer][0] === 0, lock, g, 'solo: the lonely tile is on the player\'s side');
      st.extra.near = (st.extra.near || 0) + lock.nearMiss;
      break;
    }
    case 'T8': {
      ok(+lock.answer[0] === h2.digit, lock, g, 'hint 2 digit');
      const toks = lock.clues.filter((c) => c.kind === 'token'), hold = Array(g.seats).fill(0);
      toks.forEach((c) => { hold[c.seat]++; ok(c.seat === c.tok % g.seats, lock, g, 'token seat'); });
      ok(new Set(toks.map((c) => c.digit)).size === toks.length, lock, g, 'token digits differ');
      ok(hold[lock.plateSeat] === Math.min(...hold), lock, g, 'the plate is not on a phone with the fewest tokens');
      ok(lock.answer === lock.order.map((x) => toks[x].digit).join(''), lock, g, 'door answer');
      if (g.level === 3) ok(lock.clues.some((c) => c.kind === 'plate' && c.st.type === 'd'), lock, g, 'no digit relation on the 🥄🥄🥄 plate');
      break;
    }
  }
  // solo: Pip
  if (g.solo) {
    ok(Array.isArray(lock.pip) && lock.pip.length > 0, lock, g, 'no Pip chips');
    const v = G.pipView(lock);
    ok(!('answer' in v) && v.share.every((c) => c.seat === 1) && !JSON.stringify(v).includes('"answer"'), lock, g, 'Pip\'s view holds more than its share');
    pipTruth(lock, g);
    if (g.level === 3) { const a = G.chipSolve(lock); ok(a === lock.answer, lock, g, 'chip-solver got ' + a); chipSolved++; }
  }
}

const levels = [1, 2, 3], players = [1, 2, 3, 4];
for (const level of levels) for (const p of players) {
  const key = 'L' + level + ' p' + p, c0 = Date.now();
  for (let i = 0; i < GAMES; i++) {
    const seed = (i * 2654435761 + level * 97 + p) >>> 0, stats = {};
    const t0 = process.hrtime.bigint();
    const g = G.generate(seed, level, p, { stats });
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    maxGameMs = Math.max(maxGameMs, ms); maxLockMs = Math.max(maxLockMs, ms / g.locks.length);
    assert.ok(!stats.fallback, `${key} seed ${seed}: a template ran out of re-draws`);
    const want = level === 1 ? 3 : 4;
    assert.equal(g.locks.length, want + 1, key + ' lock count');
    assert.equal(g.locks[want].t, 'T8', 'the door is last');
    assert.equal(new Set(g.locks.map((l) => l.t)).size, want + 1, 'a template twice');
    assert.equal(g.seats, p === 1 ? 2 : p); assert.equal(g.limit, { 1: 600, 2: 720, 3: 840 }[level]);
    if (g.seats > 2) assert.ok(!g.locks.some((l) => l.t === 'T6'), 'Torn Strip with 3–4 players');
    g.locks.forEach((l, k) => { if (k < want) { assert.equal(l.token.seat, k % g.seats); assert.equal(l.token.colour, ['🟥', '🟨', '🟩', '🟦'][k]); } checkLock(l, g); });
    if (i % 20 === 0) {
      detChecked++;
      assert.equal(JSON.stringify(G.generate(seed, level, p)), JSON.stringify(g), key + ' seed ' + seed + ' is not deterministic');
      const other = G.generate(seed, level, p, { last: g.first });
      assert.notEqual(other.first, g.first, 'rule 2: the first lock repeats escLast');
    }
  }
  cell[key] = { games: GAMES, ms: Date.now() - c0 };
}

// ---------- report ----------
const secs = (Date.now() - t00) / 1000;
console.log(`🔦 escape-gen-check: ${GAMES} games × 3 levels × 4 player counts = ${GAMES * 12} rooms, ${lockCount} locks, ${pipAnswers} Pip answers checked, ${chipSolved} 🥄🥄🥄 solo locks solved by chips only, ${detChecked} rooms re-made identically`);
console.log('per template:  locks | avg / max draws | avg clues | answer space');
Object.keys(per).sort().forEach((t) => {
  const s = per[t];
  console.log(`  ${t} ${G.META[t].icon} ${G.META[t].name.padEnd(13)} ${String(s.n).padStart(6)} | ${(s.draws / s.n).toFixed(2)} / ${s.maxDraws} | ${(s.clues / s.n).toFixed(1)} | ${s.space[0]}–${s.space[1]}` +
    (s.extra.bumps ? ` | avg bumps ${(s.extra.bumps / s.n).toFixed(1)}` : '') + (s.extra.near ? ` | avg near-misses ${(s.extra.near / s.n).toFixed(1)}` : ''));
  console.log('      ' + Object.keys(s.byCell).sort().map((k) => k + ':' + s.byCell[k]).join(' '));
});
console.log('time per level × players: ' + Object.keys(cell).map((k) => k + ' ' + (cell[k].ms / 1000).toFixed(1) + 's').join(' · '));
console.log(`slowest room ${maxGameMs.toFixed(1)} ms (≈ ${maxLockMs.toFixed(1)} ms a lock) · total ${secs.toFixed(1)} s`);
assert.ok(maxLockMs < 50, 'a lock took ≥ 50 ms on average in its room');
console.log('✅ escape-gen-check passed');
