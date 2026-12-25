// RJ Gallery (rj.html) checks: the counts per lane, old versions hidden until asked, the filters and
// search, the lightbox for multi-sheet sets, every thumbnail loads, view-only (no post/send/delete),
// no AI vendor names in the text, no network calls, no page errors, and no sideways scroll at 320/390 px.
// The expected numbers come from rj/rj-data.js itself, so a data refresh does not break the script.
// Usage: node scripts/rj-page-qa.cjs [public_dir] [shotDir]   (docs/features/rj-page.md)
const path = require('path'), fs = require('fs'), assert = require('assert');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const PUB = path.resolve(process.argv[2] || path.join(__dirname, '..', 'public'));
const SHOTS = process.argv[3] || '';
const URL = 'file:///' + path.join(PUB, 'rj.html').replace(/\\/g, '/');

(async () => {
  const browser = await chromium.launch();
  let fails = 0, checks = 0;
  const ok = (c, m) => { checks++; if (!c) { fails++; console.log('FAIL ' + m); } };
  for (const w of [1280, 390, 320]) {
    const page = await browser.newPage({ viewport: { width: w, height: 900 } });
    const errs = [], net = [];
    page.on('pageerror', e => errs.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    page.on('request', r => { if (!r.url().startsWith('file:')) net.push(r.url()); });
    await page.goto(URL);
    await page.waitForFunction(() => document.querySelectorAll('.row').length > 0);
    const s = await page.evaluate(() => {
      const c = id => +document.querySelector('#lane-' + id + ' .c').textContent;
      return { posted: c('posted'), todo: c('todo'), old: c('old'), oldHidden: document.getElementById('lane-old').hidden,
        sideways: document.documentElement.scrollWidth > innerWidth + 1,
        text: document.body.innerText, title: document.title, D: window.RJ_DATA };
    });
    const D = s.D, n = it => it.parts ? it.parts.length : 1;
    const sum = (lane, cat) => D.items.filter(i => i.lane === lane && (!cat || i.cat === cat)).reduce((a, i) => a + n(i), 0);
    const E = { posted: sum('posted'), todo: sum('todo'), old: sum('old') };
    ok(E.posted + E.todo + E.old + (D.hidden_rows || 0) === D.source_rows, w + ': every register row is on the page once, except the ' + (D.hidden_rows || 0) + ' the owner hid (' + D.source_rows + ' rows)');
    ok(!/Drink SOP/i.test(s.text), w + ': Drink SOP is hidden (owner 2026-12-25 "ซ่อน Drink SOP ก่อน")');
    ok(s.posted === E.posted, w + ': ลงเพจแล้ว shows ' + E.posted + ', got ' + s.posted);
    ok(s.todo === E.todo, w + ': ยังไม่ลง shows ' + E.todo + ', got ' + s.todo);
    ok(s.oldHidden, w + ': old versions are hidden until ดูฉบับเก่า');
    ok(!s.sideways, w + ': no sideways scroll');
    ok(!/Duet|Gemini|Grok|SciSpace|GPT|Claude|OpenAI|OB-MAC|Codex/i.test(s.text), w + ': no AI vendor names in the page text');
    ok(!/โพสต์เลย|ส่งออก|ลบ(?!จากเพจแล้ว)|Delete|Post now|Send/i.test(await page.evaluate(() => [...document.querySelectorAll('button')].map(b => b.textContent).join('|'))), w + ': view-only (no post/send/delete buttons)');
    if (w === 1280) {
      // every thumbnail actually loads (scroll through so lazy images load)
      await page.click('#rj-old');
      const oldN = await page.evaluate(() => +document.querySelector('#lane-old .c').textContent);
      ok(oldN === E.old, 'ดูฉบับเก่า shows ' + E.old + ' old versions, got ' + oldN);
      ok(await page.evaluate(() => !document.getElementById('lane-old').hidden), 'old lane visible after ดูฉบับเก่า');
      const bad = await page.evaluate(async () => {
        const imgs = [...document.querySelectorAll('.row img')];
        await Promise.all(imgs.map(i => { i.loading = 'eager'; return i.decode().catch(() => null); }));
        return imgs.filter(i => !i.naturalWidth).map(i => i.getAttribute('src'));
      });
      ok(bad.length === 0, 'all thumbnails load: ' + bad.join(','));
      const rows = await page.evaluate(() => document.querySelectorAll('.row').length);
      ok(rows === D.items.length, 'one card per item incl. old (sets grouped) = ' + D.items.length + ', got ' + rows);
      await page.click('#rj-old');
      // filters
      for (const cat of ['nrj', 'quiz', 'rj']) {
        const exp = [sum('posted', cat), sum('todo', cat)];
        await page.click('.chip[data-cat=' + cat + ']');
        const got = await page.evaluate(() => ['posted', 'todo'].map(l => +document.querySelector('#lane-' + l + ' .c').textContent));
        ok(got[0] === exp[0] && got[1] === exp[1], 'filter ' + cat + ' = ' + exp + ', got ' + got);
      }
      await page.click('.chip[data-cat=all]');
      await page.fill('#rj-q', 'agomelatine');
      const q = await page.evaluate(() => [...document.querySelectorAll('#lane-posted .row, #lane-todo .row')].map(r => r.dataset.code));
      const qe = D.items.filter(i => i.lane !== 'old' && /agomelatine/i.test(i.title + i.code)).map(i => i.code);
      ok(q.length === qe.length && q.length > 0, 'search agomelatine finds ' + qe + ', got ' + q);
      await page.fill('#rj-q', '');
      // grouped set opens all sheets
      const set = D.items.find(i => i.parts && i.lane !== 'old');
      await page.click('.row[data-code="' + set.code + '"] .th');
      const cap1 = await page.textContent('#rj-lb-cap');
      await page.click('#rj-lb-next');
      const cap2 = await page.textContent('#rj-lb-cap');
      const N = set.pages.length;
      ok(cap1.includes('(1/' + N + ')') && cap2.includes('(2/' + N + ')') && cap1.includes(set.parts[0].code), 'a grouped set opens all ' + N + ' sheets: ' + cap1 + ' → ' + cap2);
      await page.keyboard.press('Escape');
      ok(await page.evaluate(() => document.getElementById('rj-lb').hidden), 'Esc closes the viewer');
      const nb = await page.textContent('.row[data-code="' + set.code + '"] .th .n');
      ok(nb === N + ' แผ่น', 'the set card says ' + N + ' แผ่น, got ' + nb);
      const posts = await page.evaluate(() => [...document.querySelectorAll('#lane-posted a')].filter(a => a.textContent.includes('โพสต์')).length);
      const pe = D.items.filter(i => i.lane === 'posted' && i.post).length;
      ok(posts === pe, 'posted cards with a post link = ' + pe + ', got ' + posts);
      ok(D.items.every(i => !i.post || /^https:\/\//.test(i.post)), 'post links are https only');
    }
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'rj-' + w + '.png'), fullPage: false });
    ok(errs.length === 0, w + ': no page errors ' + errs.join(' | '));
    ok(net.length === 0, w + ': no network calls ' + net.slice(0, 3).join(' '));
    await page.close();
  }
  await browser.close();
  console.log(fails ? 'FAILED ' + fails + '/' + checks : 'ALL OK ' + checks + ' checks');
  process.exit(fails ? 1 : 0);
})();
