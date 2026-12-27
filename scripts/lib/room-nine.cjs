// A friends room with 9 people on a small phone (owner 2026-12-26: rooms hold up to 9), shared by the *-online-qa.cjs tests.
// One real phone hosts; the other 8 people join through the same in-memory referee. After Start the seats must stay readable at
// 320 × 568 and 360 × 640: nothing sideways, no seat past its row, no short name cut. Not a test itself.
const assert = require('node:assert/strict');
const NAMES = ['Mint', 'Poom', 'ต้นข้าว', 'Fern', 'ภูมิ', 'Nana', 'น้ำฝน', 'Bank', 'Praewa'];

/** o: { browser, phone, store, call(uid, data), game, pre: 'sbo', modal: '#sbModal', open: 'JS that shows the rooms', seats, item, lobby(page, n), down: also no scroll } */
module.exports = async function nine(o) {
  NAMES.forEach((n, i) => { o.store.set('user_auth_links/nine' + i, { effectiveUserId: 'N' + i, verified: true, verifiedUserId: 'N' + i }); o.store.set('users/N' + i, { nickName: n }); });
  const p = await o.phone(o.browser, 'nine0'), id = (s) => '#' + o.pre + '-' + s, wait = (fn, arg) => p.waitForFunction(fn, arg, { timeout: 8000 });
  await p.evaluate(o.open); await p.waitForSelector(id('new')); await p.click(id('new')); await p.waitForSelector(id('roomcode'));
  const code = (await p.textContent(id('roomcode'))).replace(/\D/g, '');
  for (let i = 1; i < 9; i++) {
    await o.call('nine' + i, { game: o.game, action: 'join', code });
    if (o.lobby && i === 1) { await wait(([s]) => /Start · [23]/.test(document.querySelector(s).textContent), [id('start')]); await o.lobby(p, 2); }
  }
  await wait(([s]) => /Start · 9/.test(document.querySelector(s).textContent), [id('start')]);
  if (o.lobby) await o.lobby(p, 9);
  if (o.seats) {
    await p.click(id('start')); await p.waitForSelector(o.seats);
    for (const [w, h] of [[320, 568], [360, 640]]) {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(100);
      const f = await p.evaluate(([modal, seats, item]) => {
        const c = document.querySelector(modal + ' .modal-content'), box = document.querySelector(seats), it = [...box.querySelectorAll(item)], right = box.getBoundingClientRect().right;
        return { n: it.length, side: c.scrollWidth - c.clientWidth, down: c.scrollHeight - c.clientHeight, over: Math.round(Math.max(...it.map((e) => e.getBoundingClientRect().right)) - right),
          cut: it.map((e) => e.querySelector('.nm')).filter((e) => e && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent) };
      }, [o.modal, o.seats, o.item]);
      assert.ok(f.n === 9 && f.side <= 1 && f.down <= 1 && f.over <= 1 && !f.cut.length, o.game + ', 9 people at ' + w + ' px: every seat fits ' + JSON.stringify(f));
    }
  }
  assert.deepEqual(p.errors, []); await p.close();
};
