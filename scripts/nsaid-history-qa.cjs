// V101.590 (owner pick Q1-A, mockup nsaid-history-helper-ux-v2): 🩺 NSAID history-taking helper (public/nsaid-history.js + .css).
//  1. clinical triage rules (pure, in Node): triple / double whammy, unknown "ยาชุด", duplicates, GI risk, pregnancy 20 / 30 wk, lactation,
//     low-dose aspirin spacing, dengue, eGFR, CV, lithium / MTX, the 5 practice cases, a complete SOAP note, EN / TH / KR text for every key;
//  2. the real intern page at 320 / 390 / 768 px: 🩺 in the Codex toolbar (one row), the 5-step popup, live bar, ≥ 44 px chips, copy + fallback,
//     the ⚠️ EAACI sheet keeps the answers, the NSAID page link ticks its drug, dark mode, EN / TH / KR, nothing saved or sent.
//  V101.591: AI icons on the 5 indication chips (local 128 px WebP, framed, light + dark), no Christmas snow over the helper / its sheets,
//     the 5 practice cases left the helper for a 🎮 Games door (phone row, PC section, PC menu → NsaidHistory.openPractice, its own state).
const path = require('node:path'), assert = require('node:assert/strict'), fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const H = require(path.resolve('public/nsaid-history.js'));
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log('  ✓ ' + m); };
const C = s => H.compute(s);

// --- 1. clinical rules ---
const base = { ind: 'muscle', dur: 'lt3', nsaids: ['ibuprofen'] };
ok(C(base).level === 'green' && C(base).title === 't_green' && C(base).oks.includes('ok_default'), 'muscle pain < 3 days + ibuprofen, nothing else → 🟢 green, paracetamol / topical offered');
let r = C({ ...base, ind: 'joint', dur: 'gt7', comorbid: ['age65'], coMeds: ['acei', 'diuretic'], nsaids: ['ibuprofen', 'diclofenac'] });
ok(r.level === 'red' && r.triple && r.title === 't_triple' && r.avoids.includes('av_triple') && r.avoids.includes('av_dup'), 'Triple whammy (ACEi/ARB + diuretic + NSAID) → 🔴 red, titled triple whammy, duplicates listed too');
ok(r.oks.includes('ok_gout'), 'joint / gout with a red result → colchicine / steroid via the doctor, not paracetamol alone');
r = C({ ...base, coMeds: ['acei'] }); ok(r.level === 'amber' && r.double && r.warns.includes('wa_double'), 'ACEi/ARB alone + NSAID → 🟡 double whammy');
r = C({ ...base, coMeds: ['diuretic'] }); ok(r.level === 'amber' && r.double, 'diuretic alone + NSAID → 🟡 double whammy');
r = C({ ind: 'joint', dur: 'regular', nsaids: ['mystery'] }); ok(r.level === 'red' && r.title === 't_mystery' && r.avoids[0] === 'av_mystery' && r.refers.includes('rf_mystery'), 'ยาชุด / unknown drug alone → 🔴 red at once');
r = C({ ...base, nsaids: ['ibuprofen', 'topical'] }); ok(r.level === 'green' && !r.dup && r.oralCount === 1, 'oral + topical gel is not a duplicate (topical kept apart)');
r = C({ ...base, nsaids: ['naproxen', 'meloxicam'] }); ok(r.level === 'red' && r.dup && r.title === 't_dup', 'two oral NSAIDs → 🔴 duplicate');
ok(C({ ...base, comorbid: ['gi_ulcer'] }).avoids.includes('av_gi') && C({ ...base, comorbid: ['gi_ulcer'] }).level === 'red', 'past GI ulcer / bleed → 🔴 high GI risk');
ok(C({ ...base, coMeds: ['warfarin'] }).level === 'red' && C({ ...base, coMeds: ['warfarin'] }).title === 't_gi', 'warfarin / DOAC → 🔴 high GI-bleed risk');
ok(C({ ...base, comorbid: ['age65'], coMeds: ['steroid_ssri'] }).level === 'red', 'age ≥ 65 + steroid / SSRI → 🔴 (prototype rule, see PR notes vs ACG 2009)');
r = C({ ...base, comorbid: ['age65'] }); ok(r.level === 'amber' && r.warns.includes('wa_gi') && /PPI/.test(H.msg('wa_gi', 'en')), 'age ≥ 65 alone → 🟡 moderate GI risk, PPI advised');
r = C({ ...base, contra: ['preg_20_29'] }); ok(r.level === 'red' && r.title === 't_preg' && r.avoids.includes('av_preg20') && r.refers.includes('rf_preg20') && /48/.test(H.msg('rf_preg20', 'en')), 'pregnant 20–29 wk → 🔴 avoid; only if prescribed, lowest dose, > 48 h ultrasound (FDA 2020)');
r = C({ ...base, contra: ['preg_30'] }); ok(r.level === 'red' && r.title === 't_preg30' && r.avoids.includes('av_preg30') && !r.avoids.includes('av_preg20') && /ductus/.test(H.msg('av_preg30', 'en')), 'pregnant ≥ 30 wk → 🔴 contraindicated (ductus arteriosus)');
r = C({ ...base, contra: ['preg_u20'] }); ok(r.level === 'amber' && r.warns.includes('wa_preg_u20'), 'pregnant < 20 wk → 🟡 amber');
ok(/^Paracetamol \(ขนาดเหมาะสม\) หรือยาทาเฉพาะที่ \(topical NSAID\) \(/.test(H.msg('ok_default', 'th')) && /a topical NSAID/.test(H.msg('ok_default', 'en')) && /외용 NSAID/.test(H.msg('ok_default', 'kr')), 'owner 2026-12-23 (#2762 item 5): Thai names the term once as "ยาทาเฉพาะที่ (topical NSAID)"; EN / KR keep topical NSAID');
ok(H.msg('t_preg30', 'th') === 'ตั้งครรภ์ ≥ 30 สัปดาห์' && H.msg('t_preg', 'th') === 'ตั้งครรภ์ 20–29 สัปดาห์' && H.msg('t_preg30', 'en') === 'Pregnant ≥ 30 weeks' && H.msg('t_preg', 'en') === 'Pregnant 20–29 weeks' && H.msg('t_preg30', 'kr') === '임신 30주 이상' && H.msg('t_preg', 'kr') === '임신 20–29주', 'K84 v3: the ≥ 30 wk result title is its own (no longer "≥ 20 wk" for both ranges), TH / EN / KR');
{ const t = (k) => H.CONTRA.find((x) => x[0] === k); const aw = t('asthma_only')[2]; const st = H.UI.steps[1];
  ok(aw[0] === 'ยังไม่เคยหอบหลังใช้ NSAIDs หรือแอสไพริน' && /NSAID or aspirin/.test(aw[1]) && /NSAID 또는 아스피린/.test(aw[2]) && /NSAIDs หรือแอสไพริน/.test(H.msg('wa_asthma', 'th')) && /NSAID or aspirin/.test(H.msg('wa_asthma', 'en')) && /NSAID 또는 아스피린/.test(H.msg('wa_asthma', 'kr'))
    && ![aw.join(), H.M.wa_asthma.join()].some((x) => /ยาแก้ปวด|painkiller|진통제/.test(x)), 'K84 v3: asthma-only second line and its warning say "NSAIDs or aspirin", not "painkiller" (TH / EN / KR)');
  ok(st[0] === '2 · ข้อห้าม/ข้อควรระวัง' && st[1] === '2 · Contraindications & cautions' && st[2] === '2 · 금기·주의', 'K84 v3: the step-2 bar label matches its question (contraindication or caution)'); }
ok(['preg_u20', 'preg_20_29', 'preg_30'].every(k => C({ ...base, contra: [k] }).warns.includes('wa_preg_asa')) && /81/.test(H.msg('wa_preg_asa', 'th')), 'any pregnancy: prescribed low-dose aspirin 81 mg is not covered by the warning (FDA 2020)');
r = C({ ...base, contra: ['lactation'] }); ok(r.level === 'green' && r.oks[0] === 'ok_lact' && /ibuprofen/i.test(H.msg('ok_lact', 'en')), 'breastfeeding is NOT red → 🟢, short-term ibuprofen suggested');
r = C({ ind: 'headtooth', dur: 'lt3', coMeds: ['antiplatelet'], nsaids: ['ibuprofen'] });
ok(r.level === 'amber' && r.warns.includes('wa_asa') && /30 min after/.test(H.msg('wa_asa', 'en')) && /8 h before/.test(H.msg('wa_asa', 'en')) && /immediate-release/.test(H.msg('wa_asa', 'en')), 'low-dose aspirin + ibuprofen → 🟡, ≥ 30 min after IR aspirin or ≥ 8 h before (FDA 2006)');
r = C({ ind: 'fever', dur: 'd3_7', nsaids: ['ibuprofen'] });
ok(r.level === 'red' && r.title === 't_dengue' && r.avoids[0] === 'av_dengue' && r.oks.includes('ok_dengue') && r.refers.includes('rf_dengue'), 'fever / suspected dengue → 🔴 no NSAIDs or aspirin, paracetamol + refer');
ok(C({ ...base, comorbid: ['egfr_u30'] }).level === 'red' && C({ ...base, comorbid: ['egfr_30_59'] }).level === 'amber', 'eGFR < 30 → 🔴 · eGFR 30–59 → 🟡 (KDIGO 2012)');
ok(['dehyd', 'cirrhosis'].every(k => C({ ...base, comorbid: [k] }).avoids.includes('av_renal')), 'dehydration / cirrhosis → 🔴 no oral NSAIDs');
ok(['cv_major', 'chf', 'htn_unc'].every(k => C({ ...base, comorbid: [k] }).avoids.includes('av_cv')), 'MI / stroke / CABG, CHF, uncontrolled BP → 🔴 avoid systemic NSAIDs');
ok(['mtx_li', 'tdf_calc'].every(k => C({ ...base, coMeds: [k] }).avoids.includes('av_tox')), 'methotrexate / lithium, TDF / ciclosporin / tacrolimus → 🔴');
ok(['allergy_cross', 'asthma_polyp'].every(k => { const x = C({ ...base, contra: [k] }); return x.level === 'red' && x.warns.includes('wa_eaaci'); }) && C({ ...base, contra: ['asthma_only'] }).level === 'amber', 'past NSAID reaction / asthma + polyps → 🔴 + EAACI hint · asthma alone → 🟡');
ok(C({ ...base, dur: 'gt7' }).warns.includes('wa_long') && C({ ...base, dur: 'regular' }).level === 'amber', '> 7 days / regular use alone → 🟡');
// V101.591 regression (owner screenshot on V101.590): muscle pain + > 7 days showed 🔴 unknown mix — a step-4 tick carried over
r = C({ ind: 'muscle', dur: 'gt7' });
ok(r.level === 'amber' && r.title === 't_amber' && r.warns.join() === 'wa_long' && !r.mystery && !r.avoids.length, 'muscle pain + > 7 days alone → 🟡 (> 7 days), never 🔴 unknown mix');
{ const S = H.fresh(); H.act(S, 'one', 'ind', 'muscle'); H.act(S, 'one', 'dur', 'gt7');
  ok(H.compute(S).level === 'amber' && !/nh-carry/.test(H.html(S, 'th')) && /🟡/.test(H.html(S, 'th')), 'the same 2 taps on a fresh form: bar 🟡, no carried-over notice');
  H.act(S, 'go', '', '3'); H.act(S, 'multi', 'nsaids', 'mystery'); H.act(S, 'go', '', '0');
  const th = H.html(S, 'th');
  ok(/nh-carry/.test(th) && th.includes('ยาชุด / ไม่ทราบชื่อ') && /data-act="reset"/.test(th) && /nh-carry/.test(H.html(S, 'en')) && /nh-carry/.test(H.html(S, 'kr')), 'back on step 1 with a step-4 tick: the notice names it (TH / EN / KR) with a one-tap clear');
  H.act(S, 'reset'); H.act(S, 'one', 'ind', 'muscle'); H.act(S, 'one', 'dur', 'gt7');
  ok(H.compute(S).level === 'amber' && !/nh-carry/.test(H.html(S, 'th')), 'clear → the same 2 taps give 🟡 again');
  H.act(H.pstate, 'multi', 'nsaids', 'mystery'); ok(!H.state.nsaids.has('mystery'), 'a practice tick never reaches the live helper state'); H.act(H.pstate, 'reset'); }
for (const c of H.CASES) {
    const lv = C(c.pick).level; ok(lv === c.level && H.progress(c.pick).complete, `practice ${c.id}: the intended answers give ${c.level} and answer every step`);
}
// V101.592 ⚪ not fully assessed: compute() is unchanged, the screen shows 🟢 only when every step is answered
{ const E = H.fresh(), pe = H.progress(E);
  ok(C(E).level === 'green' && H.shown(C(E), pe) === 'pending' && pe.missing.join() === '1,2,3,4', 'empty form: compute() still green (rules unchanged), shown as ⚪ pending, steps 1–4 missing');
  const en = H.html(E, 'en'), th = H.html(E, 'th');
  ok(/class="nh-bar pending"/.test(en) && /Not fully assessed/.test(en) && !/Low risk/.test(en) && /ยังประเมินไม่ครบ/.test(th) && /아직 평가 미완료/.test(H.html(E, 'kr')), 'empty form: the live bar is ⚪ Not fully assessed (EN / TH / KR), never 🟢 Low risk');
  const half = { ind: 'muscle', dur: 'lt3' };
  ok(H.shown(C(half), H.progress(half)) === 'pending' && H.progress(half).missing.join() === '2,3,4', 'step 1 only: still ⚪, steps 2–4 missing');
  const redEarly = { ind: 'fever', dur: 'lt3' };
  ok(H.shown(C(redEarly), H.progress(redEarly)) === 'red' && /class="nh-bar red"/.test(H.html(Object.assign(H.fresh(), redEarly), 'en')) && /not all steps answered yet/.test(H.html(Object.assign(H.fresh(), redEarly), 'en')), 'a 🔴 finding shows at once while steps are missing, with "not all steps answered yet"');
  const amberEarly = { ind: 'muscle', dur: 'gt7' };
  ok(H.shown(C(amberEarly), H.progress(amberEarly)) === 'amber', 'a 🟡 finding shows at once too (> 7 days)');
  const full = { ind: 'headtooth', dur: 'lt3', nsaids: ['ibuprofen'], none: { contra: true, comorbid: true, coMeds: true } };
  ok(H.progress(full).complete && H.shown(C(full), H.progress(full)) === 'green', 'every step answered (None ticked) + no risk → 🟢 Low risk');
  const S5 = Object.assign(H.fresh(), { step: 4 }), r5 = H.html(S5, 'en');
  ok(/data-level="pending"/.test(r5) && !/nh-blk ok/.test(r5) && (r5.match(/data-act="go" data-k="[0-3]">Go to step/g) || []).length === 4, 'step 5 on an empty form: ⚪ card, no "safer options", a jump button for each missing step');
  const sp = H.soap(E, 'en');
  ok(/^A: Triage: not fully assessed — Not answered yet: step 1, 2, 3, 4$/m.test(sp) && !/Options/.test(sp) && !/Low risk/.test(sp), 'SOAP on an empty form: "A: not fully assessed", no options line');
  ok(/^A: Triage: High risk.*\(not all steps answered yet: Not answered yet: step 2, 3, 4\)$/m.test(H.soap(redEarly, 'en')), 'SOAP with an early 🔴: the red line plus which steps are still missing');
  ok(/ยังประเมินไม่ครบ/.test(H.soap(E, 'th')) && /평가 미완료/.test(H.soap(E, 'kr')), 'SOAP pending line in TH / KR'); }
// state changes
const S = H.fresh();
H.act(S, 'multi', 'contra', 'preg_20_29'); H.act(S, 'multi', 'contra', 'preg_30');
ok(S.contra.has('preg_30') && !S.contra.has('preg_20_29'), 'pregnancy weeks are one choice: 30 wk replaces 20–29 wk');
H.act(S, 'multi', 'comorbid', 'egfr_u30'); H.act(S, 'multi', 'comorbid', 'egfr_30_59'); ok(S.comorbid.has('egfr_30_59') && !S.comorbid.has('egfr_u30'), 'eGFR bands are one choice');
H.act(S, 'none', 'contra'); ok(S.contra.size === 0 && S.none.contra, '"None" clears the step');
H.act(S, 'multi', 'contra', 'lactation'); ok(!S.none.contra && S.contra.has('lactation'), 'a chip after "None" turns "None" off');
H.act(S, 'one', 'ind', 'fever'); H.act(S, 'one', 'ind', 'fever'); ok(S.ind === '', 'tapping the picked indication again un-picks it');
{ const one = (l) => { const h = H.html(H.fresh(), l); return { h, b: h.match(/<button type="button" class="nh-lb"[^>]*>[\s\S]*?<\/button>/g) || [], f: (h.match(/<span class="nh-flag" data-emoji="([^"]+)"[^>]*><svg/) || [])[1] }; };
  const th = one('th'), en = one('en'), kr = one('kr');
  ok([th, en, kr].every((x) => x.b.length === 1 && !/nh-caret|nh-lc|aria-haspopup/.test(x.b[0]) && !/class="nh-lmenu"/.test(x.h)) && /data-act="lang" data-k="en" data-cur="th" lang="th" aria-label="ภาษา: ภาษาไทย · แตะเพื่อเปลี่ยนเป็น English"/.test(th.b[0]) && /data-act="lang" data-k="kr" data-cur="en" lang="en"/.test(en.b[0]) && /data-act="lang" data-k="th" data-cur="kr" lang="ko"/.test(kr.b[0])
    && th.f === '🇹🇭' && en.f === '🇺🇸' && kr.f === '🇰🇷' && H.LANG_LIST === undefined, 'K84 v3 header: ONE cycling language chip, flag only (🇹🇭 / 🇺🇸 / 🇰🇷 drawn as SVG), no list menu; a tap goes EN → KR → TH → EN like the app toggle; the name stays in aria-label / title'); }
ok(!/data-act="practice"|data-act="case"/.test(H.html(H.fresh(), 'en')) && !/data-act="case"/.test(H.html(S, 'th')), 'V101.591 the live helper has no practice switch and no case chips');
const P = H.pstate;
ok(P !== H.state && P.practice, 'practice runs on its own state (live answers never mix with a case)');
H.act(P, 'case', '', 'C2'); ok(P.caseId === 'C2' && P.contra.size === 0 && P.step === 0, 'loading a practice case starts empty (the intern ticks the chips)');
H.act(P, 'multi', 'contra', 'preg_20_29'); H.act(P, 'go', '', 4);
ok(P.solved.C2 === undefined && /Answer every step first/.test(H.html(P, 'en')) && !/nh-cmp (hit|miss)/.test(H.html(P, 'en')), 'V101.592 practice: a half-answered case is not judged (no ✓ / ✗), it asks to answer every step');
H.act(P, 'one', 'ind', 'muscle'); H.act(P, 'one', 'dur', 'lt3'); H.act(P, 'none', 'comorbid'); H.act(P, 'none', 'coMeds'); H.act(P, 'multi', 'nsaids', 'naproxen'); H.act(P, 'go', '', 4);
ok(P.solved.C2 === true && /nh-cmp hit/.test(H.html(P, 'en')), 'every step answered with the right colour marks the case ✓ (this session only)');
// V101.592 owner K80-D: the case answer (colour + reason) stays hidden until every step is answered — on every step, the bar, SOAP and all 3 languages
{ const leaks = [];
  for (const c of H.CASES) {
    const Q = Object.assign(H.fresh(), { practice: true, solved: {}, caseId: c.id });
    for (const st of [0, 1, 2, 3, 4]) { Q.step = st; for (const L of H.LANGS) { const h = H.html(Q, L), ans = H.t3 ? H.t3(c.answer, L) : c.answer[H.LANGS.indexOf(L)];
      if (h.includes(ans.slice(0, 18)) || /data-answer="shown"/.test(h) || H.soap(Q, L).includes(ans.slice(0, 18))) leaks.push(c.id + '/' + st + '/' + L); } }
    Q.step = 4; ok(/data-answer="hidden"/.test(H.html(Q, 'th')) && /ตอบให้ครบทุกขั้นก่อน จึงจะเปิดเฉลย/.test(H.html(Q, 'th')), `${c.id}: before any answer, step 5 shows only 🔒 + "answer every step first" (TH)`);
    const pick = c.pick; Object.assign(Q, { ind: pick.ind, dur: pick.dur, contra: new Set(pick.contra || []), comorbid: new Set(pick.comorbid || []), coMeds: new Set(pick.coMeds || []), nsaids: new Set(pick.nsaids || []), none: Object.assign({ contra: false, comorbid: false, coMeds: false }, pick.none) });
    const done = H.LANGS.every((L, i) => H.html(Q, L).includes(c.answer[i].slice(0, 18).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]))) && /data-answer="shown"/.test(H.html(Q, L)));
    ok(done && /nh-cmp hit/.test(H.html(Q, 'en')), `${c.id}: every step answered → the answer opens (TH / EN / KR) and is compared`);
  }
  ok(leaks.length === 0, 'no case answer on steps 1–5, the bar or the SOAP note before every step is answered, in TH / EN / KR ' + leaks.join(','));
  ok(H.CASES.every(c => !/whammy|위미/i.test(c.label.join(' '))), 'case names do not give the answer away (C1 is "knee pain, 68", not "triple whammy")'); }
H.act(P, 'nextcase'); ok(P.caseId === 'C3' && P.contra.size === 0 && P.step === 0 && P.solved.C2, 'Next case → C3, empty, the ✓ kept');
H.act(P, 'reset'); ok(P.practice && P.caseId === 'C3' && P.step === 0, 'start over in practice keeps the case, clears the answers');
ok(/🎓 NSAID triage practice/.test(H.html(P, 'en')) && /✓ 1 \/ 5 matched/.test(H.html(P, 'en')) && /ฝึกคัดกรอง NSAIDs/.test(H.html(P, 'th')) && /NSAID 선별 연습/.test(H.html(P, 'kr')), 'practice header in EN / TH / KR with the ✓ count');
const ICONF = { muscle: 'muscle-pain', joint: 'joint-gout', dysmen: 'period-cramps', headtooth: 'headache-toothache', fever: 'fever-dengue' };
ok(H.IND.every(([k]) => fs.existsSync('public/assets/nsaid-history/' + ICONF[k] + '.webp')) &&
   fs.readdirSync('public/assets/nsaid-history').every(f => fs.statSync('public/assets/nsaid-history/' + f).size < 20000), 'the 5 step-1 icons are local WebP files, each < 20 kB');
ok((H.html(H.fresh(), 'en').match(/<img src="assets\/nsaid-history\/[a-z-]+\.webp" width="40" height="40" alt=""/g) || []).length === 5, 'step 1: 5 indication chips carry their icon (decorative, alt="")');
ok(H.preselect(H.fresh(), 'Mefenamic acid') === 'mefenamic' && H.preselect(H.fresh(), 'metformin') === '', 'a Codex NSAID name ticks its chip; other drugs tick nothing');
// SOAP completeness
const big = { ind: 'joint', dur: 'regular', contra: ['preg_30'], comorbid: ['gi_ulcer', 'egfr_u30', 'chf'], coMeds: ['acei', 'diuretic', 'mtx_li'], nsaids: ['ibuprofen', 'diclofenac', 'mystery'] };
const rb = C(big);
for (const L of H.LANGS) {
    const note = H.soap(big, L);
    ok(rb.avoids.length >= 8 && rb.avoids.every(k => note.includes(H.msg(k, L))) && rb.warns.every(k => note.includes(H.msg(k, L))) && rb.refers.every(k => note.includes(H.msg(k, L))) && rb.oks.every(k => note.includes(H.msg(k, L))),
        `SOAP (${L}): all ${rb.avoids.length} avoids + every caution / option / referral, joined with " / " (never only the first)`);
}
const enNote = H.soap(big, 'en');
ok(/^\[NSAID screening · no patient ID\]/.test(enNote) && /^S: /m.test(enNote) && /^O: /m.test(enNote) && /^A: /m.test(enNote) && /^P · /m.test(enNote) && !/\bHN\b|name:/i.test(enNote), 'SOAP has S / O / A / P lines and no patient ID');
// i18n
const hasTh = s => /[\u0E00-\u0E7F]/.test(s), hasKr = s => /[\uAC00-\uD7A3]/.test(s);
ok(Object.entries(H.M).every(([, a]) => a.length === 3 && a.every(x => x && x.trim()) && hasTh(a[0]) && hasKr(a[2])), `all ${Object.keys(H.M).length} result messages exist in TH / EN / KR`);
const uiFlat = Object.values(H.UI).flatMap(v => Array.isArray(v[0]) ? v : [v]);
ok(uiFlat.every(a => a.length === 3 && a.every(x => x && String(x).trim())), 'every UI label exists in TH / EN / KR');
ok([H.IND, H.DUR, H.CONTRA, H.COMORBID, H.COMEDS, H.NSAIDS].every(list => list.every(o => o[1].length === 3 && o[1].every(Boolean) && (!o[2] || !Array.isArray(o[2]) || o[2].length === 3))), 'every option label (and its hint) exists in TH / EN / KR');
ok(H.CASES.every(c => [c.label, c.text, c.answer].every(a => a.length === 3 && hasTh(a[0]) && hasKr(a[2]))), 'the 5 practice cases exist in TH / EN / KR');
const src = fs.readFileSync('public/nsaid-history.js', 'utf8');
ok(!/firestore|firebase|fetch\(|localStorage|sessionStorage|indexedDB|XMLHttpRequest|sendBeacon/.test(src), 'nsaid-history.js saves and sends nothing (no Firestore, storage or network)');

// --- 2. the real intern page ---
const IBU = { _id: 'ibu', genericName: 'Ibuprofen', atcCode: 'M01AE01', class: 'NSAID', indication: 'Pain', dosing: '400 mg', status: 'published' };
const MET = { _id: 'met', genericName: 'metformin', atcCode: 'A10BA02', class: 'Biguanide', indication: 'T2DM', dosing: '500 mg', status: 'published' };
async function boot(browser, width, opts) {
    const page = await browser.newPage({ viewport: { width, height: 800 }, ...(opts || {}) }); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { const any = new Proxy(function () {}, { get: (t, k) => k === 'then' ? undefined : any, apply: () => any }); window.firebase = any; });
    await page.route('**/*', q => (q.request().url().startsWith('file:') ? q.continue() : q.abort()));
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href); await page.waitForTimeout(600);
    await page.evaluate(ds => {
        document.getElementById('main-app').style.setProperty('display', 'block', 'important');
        const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
        dcState.codex = ds; dcLangState.selectedLang = 'orig'; window.copied = null; window.dcCopyText = t => { window.copied = t; };
        const sec = document.getElementById('dc-view-browse'); let p = sec; while (p) { if (p.style) { p.hidden = false; if (getComputedStyle(p).display === 'none') p.style.setProperty('display', 'block', 'important'); } p = p.parentElement; }
    }, [IBU, MET]);
    return { page, errors };
}
const setLang = (page, l) => page.evaluate(l => { const b = document.body.classList; b.remove('lang-th-on', 'lang-kr-on'); if (l === 'th') b.add('lang-th-on'); if (l === 'kr') b.add('lang-kr-on'); }, l);
const chipSel = (g, k) => `#nh-sheet .nh-chip[data-g="${g}"][data-k="${k}"]`;
(async () => {
    const browser = await chromium.launch();
    try {
        // toolbar fits 320 / 390 / 768 on one row
        for (const w of [320, 390, 768]) {
            const { page } = await boot(browser, w);
            const g = await page.evaluate(() => {
                const q = id => document.getElementById(id).getBoundingClientRect();
                const s = q('dc-search-input'), a = q('dc-nsaid-map-btn'), b = q('dc-nh-btn');
                return { s: s.width, sameRow: Math.abs(s.top - b.top) < 12 && Math.abs(a.top - b.top) < 4, inside: b.right <= document.documentElement.clientWidth, label: getComputedStyle(document.querySelector('#dc-nh-btn .nh-lbl'), '::after').content };
            });
            ok(g.sameRow && g.inside && g.s >= (w < 360 ? 100 : 140) && g.label === '"History"', `${w}px: 🩺 History sits next to 🧪 on one row, search box ${Math.round(g.s)}px wide`);
            await page.evaluate(() => NsaidHistory.open()); await page.waitForTimeout(150);
            const lay = await page.evaluate(() => {
                const card = document.querySelector('#nh-sheet .nh-card').getBoundingClientRect(), vw = document.documentElement.clientWidth;
                const small = [...document.querySelectorAll('#nh-sheet .nh-chip, #nh-sheet .nh-nav, #nh-sheet .nh-ib, #nh-sheet .nh-bar, #nh-sheet .nh-lb')].filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim().slice(0, 20));
                const body = document.querySelector('#nh-sheet .nh-body'); return { fits: card.left >= 0 && card.right <= vw + 0.5, small, scrollX: body.scrollWidth <= body.clientWidth + 1 };
            });
            ok(lay.fits && lay.scrollX && lay.small.length === 0, `${w}px: the popup fits the screen, no sideways scroll, every tap target ≥ 44 px (incl. TH / EN / KR) ${lay.small.join(',')}`);
            const hd = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), card = r('#nh-sheet .nh-card'), sw = r('#nh-sheet .nh-lang'), x = r('#nh-sheet [data-act="close"]');
                return { inside: sw.left >= card.left && sw.right <= card.right + 0.5, w: [...document.querySelectorAll('#nh-sheet .nh-lb')].every(b => b.getBoundingClientRect().width >= 43.5), oneTop: Math.abs(r('#nh-title').top - x.top) < 30 }; });
            ok(hd.inside && hd.w && hd.oneTop, `${w}px: the TH / EN / KR switch fits the header, each button ≥ 44 px wide, title + ↻ + ✕ still on one row`);
            await page.close();
        }
        const { page, errors } = await boot(browser, 390);
        ok(await page.evaluate(() => !!window.NsaidHistory && typeof NsaidHistory.open === 'function' && !!window.NsaidCheck), 'nsaid-history.js is loaded next to nsaid-check.js');
        await page.click('#dc-nh-btn'); await page.waitForTimeout(150);
        ok(await page.$eval('#nh-sheet', m => !m.hidden && m.getAttribute('role') === 'dialog' && m.getAttribute('aria-modal') === 'true'), '🩺 opens the popup as a modal dialog');
        const meta = () => page.$eval('#nh-sheet .nh-meta', m => m.textContent.replace(/\s+/g, ' ').trim());
        const bar = () => page.$eval('#nh-sheet .nh-bar', b => b.className.replace('nh-bar', '').trim());
        ok(/1 \/ 5/.test(await meta()) && (await page.$$('#nh-sheet .nh-seg')).length === 5 && await bar() === 'pending' && !/Low risk/.test(await page.$eval('#nh-sheet .nh-bar', b => b.textContent)), 'step 1 / 5, a 5-part progress bar, live bar starts ⚪ Not fully assessed (V101.592, never 🟢 on an empty form)');
        await page.click(chipSel('ind', 'joint')); await page.click(chipSel('dur', 'gt7'));
        ok(await page.$eval(chipSel('ind', 'joint'), b => b.getAttribute('aria-pressed') === 'true' && b.textContent.startsWith('✓')) && await bar() === 'amber', 'a picked chip shows aria-pressed + ✓; > 7 days turns the live bar 🟡');
        await page.click('#nh-sheet .nh-nav.next'); ok(/2 \/ 5/.test(await meta()), 'Next → step 2');
        await page.click('#nh-sheet .nh-eaaci'); await page.waitForTimeout(150);
        ok(await page.$eval('#nh-eaaci', s => !s.hidden) && await page.$('#nh-eaaci .nx') !== null && /Ibuprofen|3 · Propionic/.test(await page.$eval('#nh-eaaci .nx-grp', g => g.textContent)), '↗ ⚠️ NSAID allergy? opens the existing EAACI card over the helper');
        await page.click('#nh-eaaci .nx-c[data-v="acute"]'); await page.click('#nh-eaaci .nx-c[data-v="airway_asthma"]');
        ok(/^NERD/.test(await page.$eval('#nh-eaaci .nx-res', x => x.textContent.trim())), 'the EAACI card works inside the sheet (acute + asthma → NERD) for a drug without a Codex page');
        await page.click('#nh-eaaci [data-ea="drug"][data-k="Diclofenac"]'); ok(/4 · Acetic/.test(await page.$eval('#nh-eaaci .nx-b.g', b => b.textContent)), 'the culprit drug can be switched (Diclofenac → group 4)');
        await page.click('#nh-eaaci .nh-ea-in > .nh-nav'); await page.waitForTimeout(100);
        ok(await page.$eval('#nh-eaaci', s => s.hidden) && /2 \/ 5/.test(await meta()) && await page.evaluate(() => NsaidHistory.state.ind === 'joint' && NsaidHistory.state.dur === 'gt7'), 'back from the EAACI sheet: still step 2, earlier answers kept');
        await page.click(chipSel('contra', 'lactation')); ok(await bar() === 'amber', 'breastfeeding does not turn the bar red');
        await page.click('#nh-sheet .nh-nav.next'); await page.click(chipSel('comorbid', 'age65')); await page.click('#nh-sheet .nh-nav.next');
        await page.click(chipSel('coMeds', 'acei')); ok(await bar() === 'amber', 'ACEi alone: 🟡 double whammy');
        await page.click(chipSel('coMeds', 'diuretic')); ok(await bar() === 'red' && /Triple/i.test(await page.$eval('#nh-sheet .nh-bar', b => b.textContent)), 'ACEi + diuretic: the live bar turns 🔴 Triple whammy at once');
        await page.click(chipSel('nsaids', 'ibuprofen')); await page.click(chipSel('nsaids', 'diclofenac'));
        ok(/Duplicate oral NSAIDs \(2\)/.test(await page.$eval('#nh-sheet .nh-body', b => b.textContent)), 'two oral NSAIDs: inline duplicate warning');
        await page.click('#nh-sheet .nh-nav.next'); await page.waitForTimeout(100);
        ok(/5 \/ 5/.test(await meta()) && await page.$eval('#nh-sheet .nh-res', x => x.dataset.level) === 'red' && !(await page.$('#nh-sheet .nh-bar')), 'step 5: 🔴 result card (the bar is replaced by the result)');
        const blocks = await page.$$eval('#nh-sheet .nh-blk', b => b.map(x => x.classList[1]));
        ok(['av', 'wa', 'ok', 'rf'].every(k => blocks.includes(k)) && await page.$('#nh-sheet .nh-flags') !== null, 'four blocks (avoid · caution · safer options · refer) + 🚨 red flags');
        const soapTxt = await page.$eval('#nh-sheet .nh-soap', t => t.value);
        ok(/Triple whammy/.test(soapTxt) && /Stop duplicate NSAIDs/.test(soapTxt) && soapTxt.includes(' / '), 'the SOAP box shows every avoid, joined with " / "');
        await page.evaluate(() => { window.__clip = null; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => { window.__clip = t; return Promise.resolve(); } } }); });
        await page.click('#nh-sheet [data-act="copy"]'); await page.waitForTimeout(100);
        ok(/^\[NSAID screening/.test(await page.evaluate(() => window.__clip)) && /Copied ✓/.test(await page.$eval('#nh-sheet .nh-toast', t => t.textContent)), '📋 copies the SOAP note and shows "Copied ✓"');
        await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined }); window.__exec = 0; document.execCommand = () => { window.__exec++; return false; }; });
        await page.click('#nh-sheet [data-act="copy"]'); await page.waitForTimeout(100);
        ok(await page.evaluate(() => window.__exec) === 1 && /long-press/.test(await page.$eval('#nh-sheet .nh-toast', t => t.textContent)) && await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('nh-soap')), 'LINE WebView fallback: execCommand tried; if it fails the SOAP box is selected with a long-press hint');
        // EN / TH / KR
        await setLang(page, 'th'); await page.waitForTimeout(100);
        ok(/ผลคัดกรอง/.test(await meta()) && /เลี่ยง/.test(await page.$eval('#nh-sheet .nh-blk.av', b => b.textContent)) && /^\[คัดกรอง NSAIDs/.test(await page.$eval('#nh-sheet .nh-soap', t => t.value)), 'TH: the open popup repaints in Thai (labels, result, SOAP)');
        await setLang(page, 'kr'); await page.waitForTimeout(100);
        ok(/위험도/.test(await meta()) && /[\uAC00-\uD7A3]/.test(await page.$eval('#nh-sheet .nh-blk.av', b => b.textContent)), 'KR: the popup repaints in Korean');
        ok(await page.$eval('#dc-nh-btn .nh-lbl', e => getComputedStyle(e, '::after').content) === '"문진"', 'KR toolbar label 문진');
        await setLang(page, 'th'); ok(await page.$eval('#dc-nh-btn .nh-lbl', e => getComputedStyle(e, '::after').content) === '"ซักประวัติ"', 'TH toolbar label ซักประวัติ');
        await setLang(page, 'en');
        // V101.592 the in-window TH / EN / KR switch (this window only; the step and answers stay; nothing stored)
        const LATIN_OK = /\b(NSAIDs?|SOAP|GI|eGFR|CKD|ACEi|ARB|DOAC|SSRI|MTX|TDF|HCTZ|CABG|CHF|CV|MI|BP|IR|FDA|ACG|KDIGO|EAACI|COX|PPI|mg|wk|TH|EN|KR|ductus|arteriosus|Triple|Double|Whammy|Stroke|Ibuprofen|Naproxen|Diclofenac|Mefenamic|Meloxicam|Piroxicam|Etoricoxib|Celecoxib|Aspirin|Paracetamol|Warfarin|Methotrexate|Lithium|Cyclosporine|Tacrolimus|Colchicine|Enalapril)\b/gi;
        const leftover = (re) => page.evaluate(({ src, flags, ok }) => { const t = document.querySelector('#nh-sheet .nh-card').innerText + ' ' + ((document.querySelector('#nh-sheet .nh-soap') || {}).value || '');
            return [...new Set((t.replace(new RegExp(ok.src, ok.flags), ' ').match(new RegExp(src, flags)) || []))]; }, { src: re.source, flags: re.flags, ok: { src: LATIN_OK.source, flags: LATIN_OK.flags } });
        const step5 = () => page.$eval('#nh-sheet .nh-res', x => x.dataset.level);
        const pickLang = async (k) => { for (let i = 0; i < 3; i++) { if (await page.$eval('#nh-sheet .nh-lb', b => b.dataset.cur) === k) return; await page.click('#nh-sheet .nh-lb'); await page.waitForTimeout(40); } };   // K84 v3 one cycling chip: tap until it shows k
        await pickLang('th'); await page.waitForTimeout(80);
        ok(/5 \/ 5/.test(await meta()) && /ผลคัดกรอง/.test(await meta()) && await step5() === 'red' && /^\[คัดกรอง NSAIDs/.test(await page.$eval('#nh-sheet .nh-soap', t => t.value)) && await page.evaluate(() => NsaidHistory.lang === 'th' && !document.body.classList.contains('lang-th-on') && NsaidHistory.state.coMeds.has('diuretic')),
            'TH in the header: still step 5, same 🔴 result, SOAP in Thai, answers kept; the site stays EN (this window only)');
        ok(await page.$eval('#nh-sheet .nh-lb', b => b.dataset.cur === 'th' && b.dataset.k === 'en' && b.querySelector('.nh-flag').dataset.emoji === '🇹🇭' && !!b.querySelector('svg') && !/[A-Z]/.test(b.textContent) && document.activeElement === b && /ภาษาไทย/.test(b.title)), 'K84 v3 the one chip keeps focus after a tap and shows 🇹🇭 only (next: EN)');
        const thLeft = [];
        for (const k of [0, 1, 2, 3, 4]) { await page.click(`#nh-sheet .nh-seg[data-k="${k}"]`); await page.waitForTimeout(40); thLeft.push(...await leftover(/[A-Za-z]{2,}/g)); }
        ok(thLeft.length === 0, 'TH mode: steps 1–5, the result and the SOAP note are Thai (only drug names and abbreviations stay Latin) ' + [...new Set(thLeft)].join(','));
        await pickLang('kr'); await page.waitForTimeout(60);
        ok(/위험도/.test(await meta()) && await step5() === 'red' && /^\[NSAID 선별/.test(await page.$eval('#nh-sheet .nh-soap', t => t.value)), 'KR in the header: Korean result + SOAP, same step');
        const krLeft = [];
        for (const k of [0, 1, 2, 3, 4]) { await page.click(`#nh-sheet .nh-seg[data-k="${k}"]`); await page.waitForTimeout(40); krLeft.push(...await leftover(/[A-Za-z]{2,}|[\u0E00-\u0E7F]+/g)); }
        ok(krLeft.length === 0, 'KR mode: steps 1–5, result and SOAP have no English or Thai words left ' + [...new Set(krLeft)].join(','));
        await setLang(page, 'th'); await page.waitForTimeout(60); await setLang(page, 'en'); await page.waitForTimeout(60);
        ok(await page.evaluate(() => NsaidHistory.lang === 'en') && /Triage/.test(await meta()), 'switching the whole site language later wins again (the window follows the site)');
        // start over; icons; practice moved to 🎮 Games
        await page.click('#nh-sheet .nh-foot .nh-nav.next'); await page.waitForTimeout(80);
        ok(/1 \/ 5/.test(await meta()) && await page.evaluate(() => NsaidHistory.state.nsaids.size === 0), 'Start over → step 1, empty');
        // V101.591 regression: owner's V101.590 screenshot (muscle + > 7 d showed 🔴 unknown mix from an earlier step-4 tick)
        await page.click(chipSel('ind', 'muscle')); await page.click(chipSel('dur', 'gt7'));
        ok(await bar() === 'amber' && !/Unlabelled/.test(await page.$eval('#nh-sheet .nh-bar', b => b.textContent)) && !(await page.$('#nh-sheet .nh-carry')), 'fresh: muscle pain + > 7 days → bar 🟡 (> 7 days), not 🔴 unknown mix');
        await page.click('#nh-sheet .nh-seg[data-k="3"]'); await page.click(chipSel('nsaids', 'mystery')); await page.click('#nh-sheet .nh-seg[data-k="0"]'); await page.waitForTimeout(60);
        ok(await bar() === 'red' && /Unlabelled mix/.test(await page.$eval('#nh-sheet .nh-carry', c => c.textContent)), 'a step-4 tick still counts on step 1, but now the notice names it');
        await page.click('#nh-sheet .nh-carry [data-act="reset"]'); await page.waitForTimeout(60);
        await page.click(chipSel('ind', 'muscle')); await page.click(chipSel('dur', 'gt7'));
        ok(await bar() === 'amber' && !(await page.$('#nh-sheet .nh-carry')) && await page.evaluate(() => NsaidHistory.state.nsaids.size === 0), 'one tap on ↻ clear → the same 2 taps give 🟡');
        await page.click('#nh-sheet .nh-ib[data-act="reset"]'); await page.waitForTimeout(60);
        ok(!(await page.$('#nh-sheet [data-act="case"]')) && !(await page.$('#nh-sheet [data-act="practice"]')), 'V101.591 the Drug Codex helper has no practice switch');
        await page.waitForTimeout(200);
        const icons = await page.$$eval('#nh-sheet .nh-chip.ic img', im => im.map(i => [i.complete && i.naturalWidth, Math.round(i.getBoundingClientRect().width), getComputedStyle(i).borderRadius]));
        ok(icons.length === 5 && icons.every(([w, d, r]) => w === 128 && d === 40 && r === '10px'), 'the 5 icons load (128 px art shown at 40 px, 10 px rounded frame)');
        const doors = await page.evaluate(() => ['gs-nsaid', 'sch-nsaid-btn', 'u-nsaid-chip'].map(id => { const b = document.getElementById(id); return b && b.getAttribute('onclick') + '|' + /NSAID Triage/.test(b.title) + '|' + /ฝึกคัดกรอง/.test(b.title) + '|' + /선별 연습/.test(b.title) + '|' + /👥 1$/.test(b.title); }));
        ok(doors.every(d => d === 'nsaidPracticeOpen()|true|true|true|true'), '🎮 3 doors (PC Games section, phone row, PC menu) open the practice, hover line EN / TH / KR + 👥 1');
        ok(await page.evaluate(() => { const a = [...document.querySelectorAll('#section-games .gs-tile')].map(b => b.id); return a.indexOf('gs-nsaid') === a.indexOf('gs-kidney') + 1; }), 'the Games tile sits after 🫘 Kidney Rescue (the learning games)');
        await page.click('#nh-sheet [data-act="close"]');
        await page.evaluate(() => { NsaidHistory.act(NsaidHistory.state, 'one', 'ind', 'muscle'); nsaidPracticeOpen(); });
        ok(await page.evaluate(() => NsaidHistory.mode === 'practice' && document.getElementById('nh-sheet').classList.contains('practice')) && /NSAID triage practice/.test(await page.$eval('#nh-title', t => t.textContent)) && (await page.$$('#nh-sheet [data-act="case"]')).length === 5, 'the Games door opens 🎓 NSAID triage practice with the 5 made-up cases');
        ok(/Pick a case/.test(await page.$eval('#nh-sheet .nh-cases .nh-hint', h => h.textContent)) && await page.evaluate(() => NsaidHistory.pstate.ind === ''), 'practice starts asking for a case; the live answers did not leak in');
        await page.click('#nh-sheet [data-act="case"][data-k="C4"]');
        ok(/aspirin 81 mg/.test(await page.$eval('#nh-sheet .nh-vig', v => v.textContent)), 'a case shows its vignette');
        await page.click(chipSel('ind', 'headtooth')); await page.click(chipSel('dur', 'lt3'));
        await page.click('#nh-sheet .nh-seg[data-k="1"]'); await page.click(chipSel('contra', 'none'));
        await page.click('#nh-sheet .nh-seg[data-k="2"]'); await page.click(chipSel('comorbid', 'none'));
        await page.click('#nh-sheet .nh-seg[data-k="3"]'); await page.click(chipSel('coMeds', 'antiplatelet')); await page.click(chipSel('nsaids', 'ibuprofen'));
        await page.click('#nh-sheet .nh-bar'); await page.waitForTimeout(80);
        ok(/Matches/.test(await page.$eval('#nh-sheet .nh-cmp', c => c.textContent)) && await page.$eval('#nh-sheet .nh-res', x => x.dataset.level) === 'amber', 'tapping the live bar jumps to step 5; every step answered, so the case answer opens and is compared (🟡 matches)');
        ok(/Next case/.test(await page.$eval('#nh-sheet .nh-foot .nh-nav.next', b => b.textContent)) && /✓ 1 \/ 5/.test(await page.$eval('#nh-sheet .nh-sub', s => s.textContent)), 'practice step 5: "Next case →" and ✓ 1 / 5 matched');
        await page.click('#nh-sheet .nh-foot .nh-nav.next'); await page.waitForTimeout(80);
        ok(/1 \/ 5/.test(await meta()) && /\(C5\)/.test(await page.$eval('#nh-sheet .nh-vig', v => v.textContent)), 'Next case → C5 at step 1');
        await pickLang('th'); await page.waitForTimeout(60);
        const pTh = [];
        for (const k of [0, 1, 2, 3, 4]) { await page.click(`#nh-sheet .nh-seg[data-k="${k}"]`); await page.waitForTimeout(40); pTh.push(...await leftover(/[A-Za-z]{2,}/g)); }
        ok(pTh.length === 0 && /ฝึกคัดกรอง NSAIDs/.test(await page.$eval('#nh-title', t => t.textContent)) && /ตอบให้ครบทุกขั้นก่อน/.test(await page.$eval('#nh-sheet .nh-cmp', c => c.textContent)) && await page.evaluate(() => NsaidHistory.mode === 'practice' && NsaidHistory.pstate.caseId === 'C5' && document.querySelector('#nh-sheet .nh-vig.ans').dataset.answer === 'hidden' && !/ไข้เลือดออก ใช้ Paracetamol/.test(document.querySelector('#nh-sheet .nh-card').innerText)),
            '🎮 practice in TH (header switch): title, case, steps, answer and "answer every step first" all Thai; C5 not judged while half done ' + [...new Set(pTh)].join(','));
        await page.click('#nh-sheet .nh-seg[data-k="0"]'); await pickLang('en'); await page.waitForTimeout(40);
        await page.evaluate(() => NsaidHistory.act(NsaidHistory.pstate, 'multi', 'nsaids', 'mystery'));
        await page.click('#nh-sheet [data-act="close"]'); await page.evaluate(() => NsaidHistory.open());
        ok(await page.evaluate(() => NsaidHistory.mode === 'live' && NsaidHistory.state.ind === 'muscle' && !NsaidHistory.state.nsaids.has('mystery')) && !(await page.$('#nh-sheet [data-act="case"]')), 'back in the Drug Codex: the live helper with its own answers');
        // V101.591 no Christmas snow over the helper, its allergy sheet or the 7-group map
        await page.evaluate(() => { document.documentElement.classList.add('xm'); if (!document.querySelector('.xm-snow')) { const s = document.createElement('div'); s.className = 'xm-snow'; s.innerHTML = '<i></i>'; document.body.appendChild(s); } });
        const snowOn = () => page.evaluate(() => [...document.querySelectorAll('.xm-snow')].some(s => getComputedStyle(s).display !== 'none'));
        ok(!(await snowOn()), 'helper open (Christmas theme): no snow over it');
        await page.click('#nh-sheet .nh-nav.next'); await page.click('#nh-sheet .nh-eaaci'); ok(!(await snowOn()), 'allergy sheet open: no snow');
        await page.evaluate(() => NsaidHistory.closeEaaci()); await page.evaluate(() => NsaidHistory.close()); await page.waitForTimeout(500);
        ok(await snowOn(), 'helper closed: the snow is back');
        await page.evaluate(() => NsaidCheck.openMap()); await page.waitForTimeout(450); ok(!(await snowOn()), '🧪 7-group map open: no snow'); await page.evaluate(() => NsaidCheck.closeMap()); await page.waitForTimeout(450); ok(await snowOn(), 'map closed: snow back');
        await page.evaluate(() => document.documentElement.classList.remove('xm')); await page.evaluate(() => NsaidHistory.open());
        // Esc + reopen keeps answers; NSAID page link
        await page.keyboard.press('Escape'); ok(await page.$eval('#nh-sheet', m => m.hidden), 'Esc closes the popup');
        await page.evaluate(() => dcOpenDetail('met')); await page.waitForTimeout(200); ok(!(await page.$('#dc-detail-body .nh-link')), 'a non-NSAID page has no 🩺 link');
        await page.evaluate(() => dcOpenDetail('ibu')); await page.waitForTimeout(250);
        ok(await page.$('#dc-detail-body [data-section-key="nsaid"] .nh-link') !== null, 'an NSAID page has the 🩺 quick link in its ⚠️ section');
        await page.evaluate(() => NsaidHistory.act(NsaidHistory.state, 'reset'));
        await page.click('#dc-detail-body .nh-link'); await page.waitForTimeout(150);
        ok(await page.$eval('#nh-sheet', m => !m.hidden) && await page.evaluate(() => NsaidHistory.state.nsaids.has('ibuprofen')), 'the link opens the helper with Ibuprofen already ticked');
        await page.click('#nh-sheet [data-act="close"]');
        ok(errors.filter(e => /nsaid|Nsaid|nh-|nx|dc/i.test(e)).length === 0, 'no page errors: ' + errors.join(' | '));
        await page.close();
        // dark mode (phone setting)
        const dk = await boot(browser, 390, { colorScheme: 'dark' });
        await dk.page.evaluate(() => NsaidHistory.open()); await dk.page.waitForTimeout(120);
        const bg = await dk.page.$eval('#nh-sheet .nh-card', c => getComputedStyle(c).backgroundColor);
        const chipC = await dk.page.$eval(chipSel('dur', 'lt3'), c => [getComputedStyle(c).color, getComputedStyle(c).backgroundColor]);
        ok(bg === 'rgb(17, 26, 43)' && chipC[0] === 'rgb(241, 245, 249)', 'dark mode: dark card, light text (' + bg + ')');
        await dk.page.close();
        const lt = await boot(browser, 390); await lt.page.evaluate(() => NsaidHistory.open());
        ok(await lt.page.$eval('#nh-sheet .nh-card', c => getComputedStyle(c).backgroundColor) === 'rgb(255, 255, 255)', 'light mode: white card');
        await lt.page.close();
        // K84 3-language review (OB-MAC): Korean must break between words, never inside one ("아스피 / 린", "알 / 레르기"), step 2 and the ≥ 30 wk result, 320 / 390
        for (const w of [320, 390]) {
            const kp = await boot(browser, w); await kp.page.evaluate(() => { NsaidHistory.open(); NsaidHistory.setLang('kr'); });
            const split = () => kp.page.evaluate(() => { const bad = [], card = document.querySelector('#nh-sheet .nh-card'), tw = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
                for (let n; (n = tw.nextNode());) { const re = /[\uac00-\ud7a3]{2,}/g; let m; while ((m = re.exec(n.data))) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
                    const tops = new Set([...r.getClientRects()].filter(x => x.width > 0).map(x => Math.round(x.top))); if (tops.size > 1) bad.push(m[0]); } }
                return { bad, keep: getComputedStyle(card).wordBreak, sw: card.scrollWidth - card.clientWidth }; });
            await kp.page.click('#nh-sheet .nh-seg[data-k="1"]'); await kp.page.waitForTimeout(80);
            const s2 = await split();
            await kp.page.evaluate(() => { const S = NsaidHistory.state; S.ind = 'headtooth'; S.dur = 'lt3'; S.nsaids.add('ibuprofen'); S.contra.add('preg_30'); S.coMeds.add('antiplatelet'); S.none.comorbid = true; });
            await kp.page.click('#nh-sheet .nh-seg[data-k="4"]'); await kp.page.waitForTimeout(120);
            const s5 = await split();
            ok(s2.keep === 'keep-all' && !s2.bad.length && !s5.bad.length && s2.sw <= 0 && s5.sw <= 0, `K84 review (kr, ${w} px): no Korean word is split across lines on step 2 or the ≥ 30 wk result, no side scroll (${s2.bad.concat(s5.bad).join(', ')})`);
            await kp.page.close();
        }
        // V101.596 sample: step 2 picture chips (owner "ใช้ AI สร้างภาพ ช่วยลด text") — picture + the same name, the second line once picked
        for (const f of Object.values(H.PIC.contra)) { const fp = path.resolve('public/assets/nsaid-history', f + '.webp'); ok(fs.existsSync(fp) && fs.statSync(fp).size <= 4096, 'step 2 picture ' + f + '.webp is there and small'); }
        for (const [, f] of H.ORGAN) { const fp = path.resolve('public/assets/nsaid-history', f + '.webp'); ok(fs.existsSync(fp) && fs.statSync(fp).size <= 6144, 'K84 step 3 organ icon ' + f + '.webp is there and small'); }
        for (const [w, l] of [[320, 'th'], [390, 'en'], [390, 'kr']]) {
            const pg = await boot(browser, w, { colorScheme: 'dark' }); await pg.page.evaluate((l) => { NsaidHistory.open(); NsaidHistory.setLang(l); }, l);
            await pg.page.click('#nh-sheet .nh-seg[data-k="1"]'); await pg.page.waitForTimeout(80);
            await pg.page.waitForFunction(() => [...document.querySelectorAll('#nh-sheet .nh-chip.pic img')].every((i) => i.complete), null, { timeout: 5000 });
            const v = await pg.page.evaluate((l) => [...document.querySelectorAll('#nh-sheet .nh-chip.pic')].map((b) => { const row = NsaidHistory.CONTRA.find((r) => r[0] === b.dataset.k), i = b.querySelector('img'), lay = b.querySelector('.lay'), li = { th: 0, en: 1, kr: 2 }[l];
                return { k: b.dataset.k, name: b.querySelector('.pt > span').textContent.replace(/\u00a0/g, ' ').replace(/\u2060/g, '') === row[1][li], img: i.naturalWidth === 128 && i.alt === '', hid: !!lay && !lay.classList.contains('sr') && lay.textContent === row[2][li] && lay.getBoundingClientRect().width > 40, top: Math.round(b.getBoundingClientRect().top), hh: Math.round(b.getBoundingClientRect().height), src: i.getAttribute('src'), wk: (b.querySelector('.nh-pi .wk') || {}).textContent || '', h: b.getBoundingClientRect().height >= 43.5, fit: b.getBoundingClientRect().right <= document.documentElement.clientWidth }; }), l);
            const rows = {}; v.forEach((x) => (rows[x.top] = rows[x.top] || []).push(x.hh));
            ok(Object.values(rows).every((hs) => Math.max(...hs) - Math.min(...hs) <= 1), `K84 step 2 (${l}, ${w} px): chips in one row share one height ` + JSON.stringify(rows));
            const pg3 = v.filter((x) => /^preg_/.test(x.k));
            ok(pg3.length === 3 && new Set(pg3.map((x) => x.src)).size === 1 && pg3.map((x) => x.wk).join() === '<20,20–29,≥30' && v.filter((x) => !/^preg_/.test(x.k)).every((x) => !x.wk), `K84 step 2 (${l}): the 3 pregnancy chips share one picture with their weeks on it`);
            ok(await pg.page.$eval('#nh-sheet .nh-chip.pic[data-k="asthma_polyp"] .nw', (e) => e.textContent === 'ริดสีดวงจมูก' && getComputedStyle(e).whiteSpace === 'nowrap').catch(() => l !== 'th') , `K84 step 2 (${l}): "ริดสีดวงจมูก" never breaks before จมูก`);
            ok(v.length === 7 && v.every((x) => x.name && x.img && x.hid && x.h && x.fit), `step 2 (${l}, ${w} px): 7 picture chips, the name word for word (numbers kept), picture loaded with empty alt, the second line always shown (K84), ≥ 44 px, inside the screen ` + JSON.stringify(v.filter((x) => !(x.name && x.img && x.hid && x.h && x.fit))));
            const before = await pg.page.$$eval('#nh-sheet .nh-chip.pic', (bs) => bs.map((b) => Math.round(b.getBoundingClientRect().top + document.querySelector('#nh-sheet .nh-body').scrollTop) + ':' + Math.round(b.getBoundingClientRect().height)).join());
            await pg.page.click('#nh-sheet .nh-chip.pic[data-k="preg_30"]'); await pg.page.waitForTimeout(60);
            ok(await pg.page.$$eval('#nh-sheet .nh-chip.pic', (bs) => bs.map((b) => Math.round(b.getBoundingClientRect().top + document.querySelector('#nh-sheet .nh-body').scrollTop) + ':' + Math.round(b.getBoundingClientRect().height)).join()) === before, `K84 step 2 (${l}, ${w} px): picking a chip moves no chip`);
            ok(await pg.page.$eval('#nh-sheet .nh-chip.pic[data-k="preg_30"]', (b) => b.getAttribute('aria-pressed') === 'true' && !b.querySelector('.lay').classList.contains('sr') && b.querySelector('.lay').getBoundingClientRect().width > 40) && await pg.page.evaluate(() => NsaidHistory.state.contra.has('preg_30')), `step 2 (${l}): a picked picture chip shows its second line and counts like before`);
            // K84 step 3: 9 chips under 5 organ icons (GI · kidney · heart · liver · age), no picture on step 4
            await pg.page.click('#nh-sheet .nh-seg[data-k="2"]'); await pg.page.waitForTimeout(80);
            await pg.page.waitForFunction(() => [...document.querySelectorAll('#nh-sheet .nh-ogh img')].every((i) => i.complete), null, { timeout: 5000 });
            const og = await pg.page.evaluate(() => [...document.querySelectorAll('#nh-sheet .nh-og')].map((g) => ({ g: g.dataset.og, img: g.querySelector('.nh-ogh img').naturalWidth === 128 && g.querySelector('.nh-ogh img').alt === '', name: g.querySelector('.nh-ogh span').textContent, ks: [...g.querySelectorAll('[data-act="multi"]')].map((b) => b.dataset.k).join() })));
            ok(og.map((x) => x.g).join() === 'gi,kidney,cv,liver,age' && og.every((x) => x.img && x.name) && og.map((x) => x.ks).join('|') === 'gi_ulcer|egfr_u30,egfr_30_59,dehyd|cv_major,chf,htn_unc|cirrhosis|age65' && await pg.page.$$eval('#nh-sheet [data-act="multi"][data-g="comorbid"]', (b) => b.length) === 9, `K84 step 3 (${l}): 9 chips in 5 organ groups, each with its icon and name ` + JSON.stringify(og));
            await pg.page.click('#nh-sheet .nh-seg[data-k="3"]'); await pg.page.waitForTimeout(60);
            ok(await pg.page.$$eval('#nh-sheet .nh-body img', (i) => i.length) === 0, `K84 step 4 (${l}): no pictures on the medicine list`);
            await pg.page.close();
        }
        { const pg = await boot(browser, 320);
          await pg.page.evaluate(() => { NsaidHistory.open(); NsaidHistory.setLang('en'); });
          const seq = []; for (let i = 0; i < 3; i++) { await pg.page.click('#nh-sheet .nh-lb'); await pg.page.waitForTimeout(40); seq.push(await pg.page.evaluate(() => NsaidHistory.lang + ':' + (document.activeElement && document.activeElement.classList.contains('nh-lb')) + ':' + document.querySelectorAll('#nh-sheet .nh-lmenu').length)); }
          const sz = await pg.page.$eval('#nh-sheet .nh-lb', (b) => { const r = b.getBoundingClientRect(); return r.width >= 43.5 && r.height >= 43.5; });
          ok(seq.join() === 'kr:true:0,th:true:0,en:true:0' && sz, 'K84 v3 320 px: each tap goes EN → KR → TH → EN, no list opens, focus stays on the 44 px chip ' + seq.join());
          await pg.page.close(); }
        console.log(`\nnsaid-history-qa: ${n} checks passed`);
    } finally { await browser.close(); }
})().catch(e => { console.error('FAIL', e && e.message); process.exit(1); });
