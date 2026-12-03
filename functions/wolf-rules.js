/* 🐺 Werewolf — rules engine (Phase 0, 2026-11-23). Phase 1 = the Telegram wolfBot (PR #2437); solo vs 🤖 on LIFF = public/wolf.js (V101.353).
   Pure functions: no Telegram, no Firebase, no state of its own. Phase 1–2 (the wolfBot webhook + wolfTick clock) call
   these inside a transaction, the same way cerealAct calls cereal-rules.js. Plan: docs/WEREWOLF-PLAN.md §3.
   Players are ids (Telegram user ids as strings). Roles: wolf 🐺 · seer 🔮 · guard 🛡️ · witch 🧪 · villager 👤 ·
   hunter 🏹 (2026-11-26, the 🎲 extra role: never in a default deck, addExtra swaps one villager for it from 6 players;
   when the hunter dies, night or vote, they shoot one living player — shotError checks the shot, eliminate applies it) ·
   cupid 💘 (2026-11-26, the second 🎲 role): on night 1 pairs two lovers (self allowed) — setLovers; when one lover dies the
   other dies with them (resolveNight and eliminate chain it); lovers from different sides win alone when only they remain.
   minion 😈 · jester 🃏 · mason 🧱 (2026-11-27, from the owner's One Night box): the minion knows the wolves (its card), the
   wolves do not know it, no night action, counts as a non-wolf for parity and wins with the wolves; the jester wins alone the
   moment the village votes it out (eliminate how 'vote' → jesterWin, winner 'jester'; a night death or a 🏹 shot is only a
   death); masons are a pair of villagers who know each other (addExtra swaps two 👤, 7 players up).
   Every random choice takes rng (a () => [0, 1) function) so the check script can replay a game exactly. */
/* The same file runs in node (functions/, scripts/) and in the page (window.WolfRules); public/wolf-rules.js is a byte-for-byte copy (wolf-rules-check.cjs fails when they differ). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.WolfRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';

const ROLES = ['wolf', 'seer', 'guard', 'witch', 'hunter', 'cupid', 'minion', 'jester', 'mason', 'villager'];   // deck order (extras before 👤 in the deck line)
const EMOJI = { wolf: '🐺', seer: '🔮', guard: '🛡️', witch: '🧪', hunter: '🏹', cupid: '💘', minion: '😈', jester: '🃏', mason: '🧱', villager: '👤' };
const DECK_ROLES = ['wolf', 'seer', 'guard', 'witch', 'villager'];   // what DECKS counts; extras start at 0
const MIN_PLAYERS = 5, MAX_PLAYERS = 12;   // V101.431 (owner 2026-12-02): up to 12 (was 10)
const NIGHT_SEC = 90, VOTE_SEC = 60, TALK_SEC = [120, 180, 300], TALK_DEFAULT = 180;
// V101.438 (owner 2026-12-03): a game still on after round MAX_ROUNDS ends — capWinner decides from who is left
const MAX_ROUNDS = 12;
// The default deck per player count (plan §3): [wolf, seer, guard, witch, villager]
const DECKS = {
  5: [1, 1, 1, 0, 2], 6: [2, 1, 1, 0, 2], 7: [2, 1, 1, 1, 2],
  8: [2, 1, 1, 1, 3], 9: [3, 1, 1, 1, 3], 10: [3, 1, 1, 1, 4],
  11: [3, 1, 1, 1, 5], 12: [3, 1, 1, 1, 6],   // V101.431 · balance: scripts/wolf-rules-check.cjs (bot games per table size)
};

/** The default role counts for n players, e.g. { wolf: 1, seer: 1, guard: 1, witch: 0, villager: 2 }. */
function defaultCounts(n) {
  const d = DECKS[n];
  if (!d) throw new Error('players must be ' + MIN_PLAYERS + '–' + MAX_PLAYERS + ', got ' + n);
  const out = {};
  ROLES.forEach((r) => { out[r] = 0; });
  DECK_ROLES.forEach((r, i) => { out[r] = d[i]; });
  return out;
}
/** The 🎲 extra role: one villager seat becomes `role` (two for the 🧱 pair; unchanged when there is no villager to swap). A new object. */
function addExtra(counts, role) {
  const out = Object.assign({}, counts);
  const need = role === 'mason' ? 2 : 1;
  if (!(out.villager >= need) || !ROLES.includes(role) || role === 'villager' || role === 'wolf') return out;
  out.villager -= need; out[role] = (out[role] || 0) + need;
  return out;
}

/** null when the host's counts are playable for n players, else a reason code. */
function countsError(counts, n) {
  if (!(n >= MIN_PLAYERS && n <= MAX_PLAYERS)) return 'players';
  let sum = 0;
  for (const k of Object.keys(counts)) {
    if (!ROLES.includes(k)) return 'role';
    const v = counts[k];
    if (!Number.isInteger(v) || v < 0) return 'count';
    sum += v;
  }
  if (sum !== n) return 'sum';
  const w = counts.wolf || 0;
  if (w < 1) return 'no-wolf';
  if (w * 2 >= n) return 'too-many-wolves';   // wolves would win before the first morning
  for (const r of ['seer', 'guard', 'witch', 'hunter', 'cupid', 'minion', 'jester']) if ((counts[r] || 0) > 1) return 'one-' + r;
  if ((counts.hunter || 0) > 0 && n < 6) return 'hunter-needs-6';
  if ((counts.cupid || 0) > 0 && n < 6) return 'cupid-needs-6';
  if ((counts.minion || 0) > 0 && n < 7) return 'minion-needs-7';
  if ((counts.jester || 0) > 0 && n < 6) return 'jester-needs-6';
  if (![0, 2].includes(counts.mason || 0)) return 'masons-2';   // 🧱 always a pair
  if ((counts.mason || 0) > 0 && n < 7) return 'masons-need-7';
  return null;
}

/** Shuffle the deck onto the players: { id: role }. */
function deal(ids, counts, rng) {
  rng = rng || Math.random;
  const err = countsError(counts, ids.length);
  if (err) throw new Error('bad counts: ' + err);
  const deck = [];
  ROLES.forEach((r) => { for (let i = 0; i < (counts[r] || 0); i++) deck.push(r); });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const out = {};
  ids.forEach((id, i) => { out[id] = deck[i]; });
  return out;
}

const aliveIds = (alive) => Object.keys(alive).filter((id) => alive[id]);
const withRole = (roles, alive, role) => aliveIds(alive).filter((id) => roles[id] === role);

/** Fresh secret state for a game: roles + the witch's two potions + who the guard covered last night. */
function newState(roles) {
  const alive = {};
  Object.keys(roles).forEach((id) => { alive[id] = true; });
  return { roles, alive, witch: { heal: true, poison: true }, lastGuard: null, night: 1, lovers: null, jesterWin: null };
}

/** Who still has to press a button tonight: { id: kind }. Villagers sleep. The witch acts after the wolves. */
function nightTurns(state) {
  const out = {};
  for (const id of aliveIds(state.alive)) {
    const r = state.roles[id];
    if (r === 'wolf' || r === 'seer' || r === 'guard') out[id] = r;
    else if (r === 'witch' && (state.witch.heal || state.witch.poison)) out[id] = 'witch';
    else if (r === 'cupid' && state.night === 1 && !state.lovers) out[id] = 'cupid';   // 💘 night 1 only, until the pair is set
  }
  return out;
}
/** null when a and b can be the lovers (two different living players; the cupid may pick themself), else a reason code. */
function loversError(state, a, b) {
  if (!(a in state.alive) || !(b in state.alive)) return 'no-player';
  if (a === b) return 'same';
  if (!state.alive[a] || !state.alive[b]) return 'target-dead';
  return null;
}
/** The pair, as a new state. */
function setLovers(state, a, b) {
  const next = JSON.parse(JSON.stringify(state));
  next.lovers = [a, b];
  return next;
}
/** 💔 a dead lover takes the other along: extends dead (in place) and marks next.alive. */
function chainLovers(next, dead) {
  const l = next.lovers;
  if (!l) return dead;
  const [a, b] = l;
  if (dead.includes(a) && next.alive[b]) { dead.push(b); next.alive[b] = false; }
  else if (dead.includes(b) && next.alive[a]) { dead.push(a); next.alive[a] = false; }
  return dead;
}

/** null when actor may make this pick, else a reason code.
 *  kind: 'wolf' | 'seer' | 'guard' | 'heal' | 'poison'; target: a player id (heal takes the bitten id). */
function pickError(state, actor, kind, target) {
  if (!state.alive[actor]) return 'dead';
  const role = state.roles[actor];
  const need = (kind === 'heal' || kind === 'poison') ? 'witch' : kind;
  if (role !== need) return 'not-your-role';
  if (!(target in state.alive)) return 'no-player';
  if (!state.alive[target]) return 'target-dead';
  if (kind === 'wolf' && state.roles[target] === 'wolf') return 'target-wolf';
  if (kind === 'seer' && target === actor) return 'self';
  if (kind === 'guard' && target === state.lastGuard) return 'guard-repeat';
  if (kind === 'heal' && !state.witch.heal) return 'used';
  if (kind === 'poison' && !state.witch.poison) return 'used';
  if (kind === 'poison' && target === actor) return 'self';
  return null;
}

/** The wolves' victim from their votes { wolfId: targetId }: most votes; a tie is broken by rng; no votes = nobody. */
function wolfTarget(votes, rng) {
  rng = rng || Math.random;
  const n = {};
  Object.values(votes || {}).forEach((t) => { if (t) n[t] = (n[t] || 0) + 1; });
  const ids = Object.keys(n);
  if (!ids.length) return null;
  const top = Math.max(...ids.map((t) => n[t]));
  const tied = ids.filter((t) => n[t] === top).sort();
  return tied[Math.floor(rng() * tied.length)];
}

/** Resolve the night. picks = { bite, guard, seer, heal (bool), poison } — ids or null, already checked by pickError
 *  (bite = wolfTarget(...)). Order (plan §3): guard → heal → bite → poison. The guard does not stop poison.
 *  Returns { state (the next night's), dead: [ids], seen: { id, wolf } | null } and never mutates its input. */
function resolveNight(state, picks) {
  const p = picks || {};
  const next = JSON.parse(JSON.stringify(state));
  const dead = [];
  const bite = p.bite || null;
  const saved = bite && (p.guard === bite || p.heal === true);
  if (p.heal === true && bite) next.witch.heal = false;
  if (bite && !saved) dead.push(bite);
  if (p.poison) {
    next.witch.poison = false;
    if (!dead.includes(p.poison)) dead.push(p.poison);
  }
  dead.forEach((id) => { next.alive[id] = false; });
  chainLovers(next, dead);
  next.lastGuard = p.guard || null;
  next.night = state.night + 1;
  const seen = p.seer ? { id: p.seer, wolf: state.roles[p.seer] === 'wolf' } : null;
  return { state: next, dead, seen };
}

/** Count the secret day vote { voter: targetId | 'skip' } (dead voters and votes for the dead are ignored).
 *  The top target is out only when it beats every other target AND the skips; any tie = nobody leaves.
 *  Returns { counts: { id|'skip': n }, out: id | null }. */
function tallyVotes(state, votes) {
  const counts = {};
  for (const [voter, t] of Object.entries(votes || {})) {
    if (!state.alive[voter]) continue;
    if (t !== 'skip' && !state.alive[t]) continue;
    counts[t] = (counts[t] || 0) + 1;
  }
  const keys = Object.keys(counts);
  if (!keys.length) return { counts, out: null };
  const top = Math.max(...keys.map((k) => counts[k]));
  const best = keys.filter((k) => counts[k] === top);
  const out = best.length === 1 && best[0] !== 'skip' ? best[0] : null;
  return { counts, out };
}

/** null when the dead hunter may shoot target now, else a reason code (apply the shot with eliminate). */
function shotError(state, hunter, target) {
  if (state.roles[hunter] !== 'hunter') return 'not-hunter';
  if (state.alive[hunter]) return 'alive';   // the shot comes with the death
  if (!(target in state.alive)) return 'no-player';
  if (!state.alive[target]) return 'target-dead';
  return null;
}

/** Remove the voted-out player (or nobody). how = 'vote' (default) | 'shot': a 🃏 jester voted out wins at once (jesterWin). Returns a new state. */
function eliminate(state, id, how) {
  const next = JSON.parse(JSON.stringify(state));
  if (id) {
    next.alive[id] = false; chainLovers(next, [id]);
    if ((how || 'vote') === 'vote' && state.roles[id] === 'jester') next.jesterWin = id;
  }
  return next;
}

/** 'village' when no wolf is alive, 'wolf' when wolves are at least everyone else alive (😈 counts as everyone else), 'jester' once
 *  the 🃏 was voted out, 'lovers' for a mixed pair alone, else null. */
function winner(state) {
  if (state.jesterWin) return 'jester';   // 🃏 the village voted the jester out
  const live = aliveIds(state.alive);
  const l = state.lovers;
  if (l && live.length === 2 && live.includes(l[0]) && live.includes(l[1]) && (state.roles[l[0]] === 'wolf') !== (state.roles[l[1]] === 'wolf')) return 'lovers';   // 💘 a mixed pair, alone
  const w = live.filter((id) => state.roles[id] === 'wolf').length;
  if (w === 0) return 'village';
  if (w >= live.length - w) return 'wolf';
  return null;
}

/** ⏱ The round limit (V101.438): the usual winner when there is one; else 'wolf' when the living wolves are at least half of the
 *  living non-wolves (😈 counts as a non-wolf, as in winner), else 'village'. */
function capWinner(state) {
  const w0 = winner(state);
  if (w0) return w0;
  const live = aliveIds(state.alive), w = live.filter((id) => state.roles[id] === 'wolf').length;
  return w * 2 >= live.length - w ? 'wolf' : 'village';
}

return {
  ROLES, EMOJI, MIN_PLAYERS, MAX_PLAYERS, MAX_ROUNDS, capWinner, NIGHT_SEC, VOTE_SEC, TALK_SEC, TALK_DEFAULT, DECKS,
  defaultCounts, countsError, addExtra, deal, newState, nightTurns, pickError, wolfTarget, resolveNight,
  tallyVotes, shotError, loversError, setLovers, eliminate, winner, aliveIds, withRole,
};
});
