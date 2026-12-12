const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const publicUrl = pathToFileURL(path.resolve(__dirname, '../public') + path.sep);
const answers = {
  'อาศัยใต้ผิวน้ำ': ['ปลาการ์ตูน', 'หมึกสาย'],
  'ตีให้ดัง': ['กลอง', 'ระนาด'],
  'หาทิศ': ['เข็มทิศ', 'แผนที่'],
  'รังของฝูง': ['ผึ้ง', 'มด'],
  'ร้อยหรือม้วนด้าย': ['เข็มเย็บผ้า', 'หลอดด้าย'],
  'อ่านเพื่อหาทาง': ['คู่มือท่องเที่ยว', 'ผังอาคาร'],
  'กันฝนขณะเดิน': ['ร่ม', 'เสื้อกันฝน'],
  'ถ่ายเก็บเป็นไฟล์': ['กล้องดิจิทัล', 'สมาร์ตโฟน'],
  'แช่เย็นเก็บอาหาร': ['ช่องแช่แข็ง', 'ตู้เย็น'],
};

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 740 }, isMobile: true, hasTouch: true });
    const errors = [];
    const network = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (request) => { if (!request.url().startsWith('file:')) network.push(request.url()); });
    const open = (file) => page.goto(new URL(file, publicUrl).href);
    const txt = (id) => page.locator('#' + id).textContent();
    const card = (name) => page.getByRole('button', { name, exact: true });
    const files = () => page.locator('#board .word').allTextContents();
    const clue = () => txt('clue');
    const credits = () => txt('credits');

    await open('word-vault.html');
    assert.equal(await page.locator('#back').isVisible(), false, 'standalone opens directly without a project return link');
    for (const width of [320, 390, 820, 1280]) {
      await page.setViewportSize({ width, height: 850 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no horizontal overflow at ' + width);
    }
    await page.setViewportSize({ width: 320, height: 568 });
    assert.equal(await page.getByText('แตะแฟ้มทีละใบให้ตรงคำใบ้ครบ 2 ใบ').isVisible(), true);
    assert.equal(await txt('credit-rule'), 'เปิดผิดเสีย 1 เครดิต · เครดิตหมดจบเกม');
    const seen = new Set();
    for (let game = 0; game < 3; game++) {
      assert.equal(await credits(), '4 / 4', 'replay restores all credits');
      assert.equal(await txt('total'), '0 / 6', 'replay clears the score');
      for (let round = 0; round < 3; round++) {
        assert.equal(await txt('turn'), (round + 1) + ' / 3');
        const label = await clue();
        assert.ok(!seen.has(label), 'no repeat in the first three sessions: ' + label);
        seen.add(label);
        const words = await files();
        assert.equal(new Set(words).size, 6);
        assert.ok(answers[label].every((word) => words.includes(word)));
        assert.equal(await page.locator('#board [data-result]').count(), 0, 'no answer styling before choosing');
        assert.equal(await txt('hint-text'), '', 'no extra hint text before spending');

        if (game === 0 && round === 0) {
          await page.locator('#hint').click();
          assert.equal(await credits(), '3 / 4');
          assert.ok((await txt('hint-text')).length > 0);
          assert.equal(await page.locator('#hint').isVisible(), false, 'the extra hint can only be used once per round');
          const wrong = words.find((word) => !answers[label].includes(word));
          await card(wrong).click();
          assert.equal(await credits(), '2 / 4');
          assert.ok((await txt('feedback')).includes(wrong) && (await txt('feedback')).includes('−1 เครดิต'));
          const feedbackBounds = await page.locator('#feedback').boundingBox();
          const boardBounds = await page.locator('#board').boundingBox();
          assert.ok(feedbackBounds.y >= 0 && feedbackBounds.y + feedbackBounds.height <= 568, 'feedback stays in the 320×568 viewport after a miss');
          assert.ok(feedbackBounds.y < boardBounds.y, 'feedback appears above the word cards');
          await page.locator('#board [data-result=miss]').press('Enter');
          assert.equal(await credits(), '2 / 4', 'selecting a revealed file again never spends a credit');
        }

        for (const word of [...answers[label]].reverse()) {
          await card(word).focus();
          await page.keyboard.press('Enter');
        }
        assert.equal(await txt('round-count'), '2 / 2');
        assert.equal(await page.locator('#board .word[aria-disabled=true]').count(), 6);
        await page.locator('#advance').click();
      }
      assert.equal(await txt('result-title'), 'เปิดคลังสำเร็จ');
      assert.equal(await txt('total'), '6 / 6');
      assert.equal(await page.locator('#review li').count(), 3);
      assert.equal(await page.locator('#review li p').count(), 6);
      await page.locator('#replay').click();
    }
    assert.equal(seen.size, 9);

    const currentAnswers = answers[await clue()];
    const wrong = (await files()).filter((word) => !currentAnswers.includes(word));
    for (const word of wrong.slice(0, 3)) await card(word).click();
    assert.equal(await credits(), '1 / 4');
    assert.equal(await page.locator('#hint').isDisabled(), true);
    assert.equal(await txt('hint'), 'เก็บเครดิตสุดท้ายไว้เปิดแฟ้ม');
    await card(wrong[3]).click();
    assert.equal(await txt('result-title'), 'เครดิตหมด');
    assert.equal(await credits(), '0 / 4');
    assert.ok((await txt('result-miss')).includes(wrong[3]), 'the final miss still gets an explanation');
    assert.equal(await page.locator('#review li').count(), 1, 'an early loss reveals only the round the player saw');
    assert.equal(await page.locator('#play').isVisible(), false);
    assert.deepEqual(errors, []);
    assert.deepEqual(network, [], 'the downloadable game runs offline');

    const index = await browser.newPage();
    await index.route('**/*', (route) => route.request().url().startsWith('file:') ? route.continue() : route.abort());
    await index.addInitScript(() => {
      // Same signed-out shell setup as the other game QAs. External services stay offline.
      window.firebase = {
        auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {} }),
        functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }),
        firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }),
      };
    });
    await index.goto(new URL('index.html', publicUrl).href);
    const link = index.locator('#word-vault-preview a');
    assert.equal(await index.locator('#word-vault-preview').getAttribute('hidden'), '');
    await index.goto(new URL('index.html?wordvault=1', publicUrl).href);
    await index.evaluate(() => {
      document.getElementById('main-app').style.setProperty('display', 'block', 'important');
      document.getElementById('loading-overlay').style.setProperty('display', 'none', 'important');
    });
    await link.click();
    assert.equal(await index.locator('h1').textContent(), 'คลังคำลับ');
    assert.equal(await index.locator('#back').isVisible(), true);
    await index.locator('#back').click();
    assert.equal(new URL(index.url()).searchParams.get('wordvault'), '1');
    console.log('word-vault-qa: OK — 9 distinct puzzles, keyboard, hint and miss, win/loss/replay, 320–1280 px, offline, project preview link');
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
