// End-to-end: kiosk, driver phone and hospital tablet as 3 separate browsers on one local server.
// Run: node test/e2e.test.js   (needs Playwright)
const { chromium, devices } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const { CASES, LANGS } = require('./cases');

const PORT = 3912, PIN = '2468', BASE = `http://localhost:${PORT}`;
let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.log('FAIL', msg); } };
const wait = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  let srv; const start = async () => { srv = spawn('node', [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT, DEMO_PIN: PIN }, stdio: 'ignore' }); for (let i = 0; i < 50; i++) { try { await fetch(BASE); break; } catch { await wait(100); } } };
  await start();
  const browser = await chromium.launch();
  const ctx = async (opts, pin = PIN) => { const c = await browser.newContext(opts); if (pin) await c.addInitScript(p => localStorage.setItem('najda-pin', p), pin); return c; };
  const errs = p => p.on('pageerror', e => check(false, 'page error: ' + e.message));
  try {
    const kiosk = await (await ctx({ viewport: { width: 1280, height: 800 } })).newPage(); errs(kiosk);
    const hosp = await (await ctx({ ...devices['iPad (gen 7)'] })).newPage(); errs(hosp);
    await kiosk.goto(BASE); await hosp.goto(BASE + '/hospital');

    // Matching + detection still work from the shared data file
    let n = 0;
    for (const [key, ...texts] of CASES) for (let i = 0; i < 8; i++) {
      const got = await kiosk.evaluate(([l, s]) => { cur = l; return [(match(s) || {}).k, det(s)]; }, [LANGS[i], texts[i]]);
      check(got[0] === key, `${LANGS[i]} "${texts[i]}": got ${got[0]}, want ${key}`);
      check(got[1] === LANGS[i], `${LANGS[i]} "${texts[i]}": detected ${got[1]}`);
      n++;
    }
    console.log(`matched ${n} cases`);

    // QR codes for the two devices
    check(await kiosk.$$eval('#qr svg', s => s.length) === 2, 'two QR codes');
    check((await kiosk.innerText('#qr')).includes(BASE + '/driver'), 'driver link shown');

    // Kiosk sends a Turkish fracture request with blood thinners; words contain markup that must stay text
    await kiosk.click('.tile[data-k=tr]');
    await kiosk.fill('#said', 'Sanırım kolum kırıldı <b>x</b>');
    await kiosk.click('#go');
    // "my arm is broken": the body picture asks where; the patient's left is on the viewer's right on the front view
    check(await kiosk.evaluate(() => !where.length && document.querySelectorAll('.bp.hint').length > 10), 'arm parts pulse, none ticked yet');
    check(await kiosk.evaluate(() => { const f = document.querySelector('figure[data-v=f]'), r = f.getBoundingClientRect(); return f.querySelector('[data-p=elbow_l]').getBoundingClientRect().left > r.left + r.width / 2; }), 'left elbow on the right of the front view');
    await kiosk.click('figure[data-v=f] [data-p=elbow_l]'); await kiosk.click('#whereok');
    await kiosk.click('#fch .chip[data-i="6"]');
    await kiosk.click('#cont');
    await kiosk.waitForFunction(() => myId);
    check((await kiosk.innerText('#trk')).includes('Sürücüye ve hastaneye gönderildi'), 'kiosk tracker in Turkish');

    // Driver opens AFTER the request was sent (late joiner) and sees it in Arabic
    const drv = await (await ctx({ ...devices['iPhone 13'] })).newPage(); errs(drv);
    await drv.goto(BASE + '/driver');
    await drv.waitForSelector('.card');
    const dt = await drv.innerText('#list');
    const ar = await drv.evaluate(() => [X.ar.fracture[0], G.ar.lv[2], G.ar.ft[6]]);
    check(dt.includes(ar[0]), 'driver: Arabic problem title');
    check(dt.includes('الأولوية: ' + ar[1]), 'driver: Arabic urgency (very high after blood thinners)');
    check(dt.includes(ar[2]), 'driver: Arabic health factor');
    check(dt.includes('المرفق الأيسر'), 'driver: body part in Arabic');
    check(dt.includes('البوابة 21') && /مستشفى (الحرم|السلام الوقفي)/.test(dt), 'driver: pickup and destination');
    check(await drv.evaluate(() => document.documentElement.dir) === 'rtl', 'driver RTL');
    check(await drv.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'driver fits phone');

    // Hospital sees full briefing, words as text
    await hosp.waitForSelector('.card');
    let ht = await hosp.innerText('#list');
    check(ht.includes('Possible broken bone') && ht.includes('Very high urgency') && ht.includes('Turkish'), 'hospital: problem, urgency, language');
    check(ht.includes('Blood thinners: bleeding risk'), 'hospital: alert');
    check(ht.includes('Left elbow') && await hosp.evaluate(() => document.querySelectorAll('.spot .bp.on').length) === 1, 'hospital: body part named and marked');
    check(ht.includes('<b>x</b>'), 'hospital: words shown as text');

    // A filter that hides a waiting patient says so, and one tap brings them back
    const away = await hosp.evaluate(() => H.map(h => h.n).find(h => h !== REQ[0].hospital));
    await hosp.click(`#seg button[data-h="${away}"]`);
    check((await hosp.innerText('#oth')).startsWith('1 patient is'), 'filter notice shown');
    await hosp.click('#oth');
    check(await hosp.isVisible('#list .rq'), 'show all brings the patient back');

    // Driver steps -> hospital timeline + kiosk tracker
    for (const [btn, kioskText] of [['قبول الطلب', 'Sürücü kabul etti'], ['تم استلام المريض', 'Alındınız'], ['وصلنا إلى المستشفى', 'Hastaneye varıldı']]) {
      await drv.click(`.go:has-text("${btn}")`);
      await kiosk.waitForFunction(t => [...document.querySelectorAll('#trk li.on')].some(l => l.textContent === t), kioskText, { timeout: 5000 }).catch(() => check(false, 'kiosk did not show ' + kioskText));
    }
    await hosp.waitForFunction(() => document.querySelectorAll('.tl li.on').length === 4, null, { timeout: 5000 }).catch(() => check(false, 'hospital timeline not complete'));
    check(await drv.waitForFunction(() => document.querySelector('#list').innerText.includes('لا توجد طلبات الآن'), null, { timeout: 5000 }).then(() => true, () => false), 'driver: finished trip leaves active list');

    // Hospital marks bed ready -> kiosk shows it
    await hosp.click('.ready');
    await kiosk.waitForFunction(() => [...document.querySelectorAll('#trk li.on')].some(l => l.textContent === 'Hastane sizin için hazır'), null, { timeout: 5000 }).catch(() => check(false, 'kiosk did not show bed ready'));

    // Hospital filter: the request went to one hospital; another hospital's view is empty
    const chosen = await hosp.evaluate(() => REQ[0].hospital);
    const other = await hosp.evaluate(c => H.map(h => h.n).find(h => h !== c), chosen);
    await hosp.click(`#seg button[data-h="${other}"]`);
    check((await hosp.innerText('#list')).includes('No incoming patients'), 'hospital filter hides other hospitals');
    check(await hosp.isHidden('#oth'), 'finished patients do not trigger the filter notice');

    // Wrong PIN: asks for it
    const bad = await (await ctx({}, '0000')).newPage();
    await bad.goto(BASE + '/driver');
    await bad.waitForSelector('.pinbox', { timeout: 5000 }).catch(() => check(false, 'wrong PIN did not ask again'));
    await bad.fill('.pinbox input', PIN); await bad.click('.pinbox button');
    await bad.waitForSelector('#conn.on', { timeout: 5000 }).catch(() => check(false, 'right PIN did not connect'));

    // Language changed on the result page: everything redraws, the patient's own language stays
    await kiosk.click('#again'); await kiosk.click('.tile[data-k=tr]'); await kiosk.fill('#said', 'annem bayıldı'); await kiosk.click('#go');
    await kiosk.click('#fch .chip[data-i="5"]'); await kiosk.selectOption('#lang', 'ar');
    check(await kiosk.evaluate(() => ticked().join() === '5' && document.querySelector('.askq h2').textContent === G.ar.q[0]), 'question redrawn, ticks kept');
    await kiosk.selectOption('#lang', 'tr'); await kiosk.click('#cont'); await kiosk.waitForFunction(() => myId);
    await kiosk.selectOption('#lang', 'ar'); const res = await kiosk.innerText('#out');
    check(res.includes('إغماء') && res.includes('الطوارئ ممتلئة') && res.includes('Patient speaks Turkish') && !res.includes('Anlaşıldı'), 'result redrawn in Arabic');

    // Two different needs: the missing unit is named in the person's language
    await kiosk.click('#again'); await kiosk.click('.tile[data-k=ar]'); await kiosk.fill('#said', 'عندي جلطة'); await kiosk.click('#go'); await kiosk.click('#cont');
    check(!/✕[^\n]*(neuro|undefined|maternity)/.test(await kiosk.innerText('#out')), 'missing unit translated');

    // A late answer about the last person must not touch the next one
    await kiosk.click('#again'); await kiosk.click('.tile[data-k=en]'); await kiosk.fill('#said', 'I have a fever'); let free; const held = new Promise(r => { free = r; });
    await kiosk.route('**/api/factors', async r => { await held; await r.fulfill({ json: { factors: [0, 5] } }); });
    await kiosk.evaluate(() => { window.oldHear = hear; window.oldSpeak = speak; speak = (a, b, then) => then && setTimeout(then, 10); hear = d => setTimeout(() => d({ text: 'diabetes' }), 10); voiceMode = true; run(); });
    await wait(300); await kiosk.evaluate(() => { hear = oldHear; speak = oldSpeak; reset(); }); await kiosk.click('.tile[data-k=en]'); await kiosk.fill('#said', 'I fell'); await kiosk.click('#go'); await kiosk.click('#whereok'); free(); await wait(4200);
    check(await kiosk.evaluate(() => !!$('fch') && !ticked().length), 'next person untouched by the last one');
    await kiosk.evaluate(() => reset()); await kiosk.unroute('**/api/factors');

    // Misunderstood: "Change" goes back with the words still there. Nothing ticked: the button says "None of these".
    await kiosk.click('.tile[data-k=en]'); await kiosk.fill('#said', 'my left knee hurts'); await kiosk.click('#go'); await kiosk.click('#chg');
    check(await kiosk.isVisible('#said') && await kiosk.inputValue('#said') === 'my left knee hurts' && await kiosk.isHidden('.where'), 'change goes back and keeps the words');
    await kiosk.click('#go'); check(await kiosk.evaluate(() => where.join()) === 'knee_l', 'side and part ticked again'); await kiosk.click('#whereok');
    check(await kiosk.innerText('#cont') === 'None of these', 'none button'); await kiosk.click('#fch .chip[data-i="0"]'); check(await kiosk.innerText('#cont') === 'Continue', 'continue once something is ticked');
    // Nobody there: it asks first, a tap keeps the screen, silence goes back to the start
    await kiosk.evaluate(() => { idleT = Date.now() - 110000; }); await kiosk.waitForSelector('#still', { timeout: 7000 }).catch(() => check(false, 'no "still there" question')); await kiosk.click('#still .go');
    check(await kiosk.isVisible('#fch') && !await kiosk.$('#still'), 'a tap keeps the screen'); await kiosk.evaluate(() => { idleT = Date.now() - 130000; });
    check(await kiosk.waitForSelector('#start', { timeout: 8000 }).then(() => true, () => false), 'goes back to the start'); await wait(1200); await kiosk.evaluate(() => reset());

    // The server restarts and forgets: the kiosk tells it again
    await kiosk.click('.tile[data-k=en]'); await kiosk.fill('#said', 'I fell ' + 'and it hurts '.repeat(60)); await kiosk.click('#go'); await kiosk.click('figure[data-v=b] [data-p=lowerback]'); await kiosk.click('#whereok'); await kiosk.click('#cont'); await kiosk.waitForFunction(() => myId);
    const id1 = await kiosk.evaluate(() => myId); srv.kill(); await wait(500); await start();
    check(await drv.waitForFunction(() => REQ.length === 1 && REQ[0].problem === 'injury' && REQ[0].parts.join() === 'lowerback', null, { timeout: 15000 }).then(() => true, () => false), 'patient is back after a restart, once');
    check(await kiosk.evaluate(i => myId !== i && !sendFail, id1), 'kiosk follows the new request');

    // Driver: the most urgent patient is open on top, the others are short until tapped
    for (const [problem, urgency] of [['unconscious', 2], ['fever', 0]]) await fetch(BASE + '/api/requests', { method: 'POST', headers: { 'x-pin': PIN, 'content-type': 'application/json' }, body: JSON.stringify({ lang: 'en', words: 'x', problem, urgency, factors: [], hospital: 'Al Haram Hospital', eta: 3 }) });
    await drv.waitForFunction(() => document.querySelectorAll('#list .rq').length === 3, null, { timeout: 5000 }).catch(() => check(false, 'three orders'));
    check(await drv.evaluate(() => document.querySelector('#list .rq').classList.contains('u2') && document.querySelectorAll('#list .rq.short').length === 2), 'urgent first, others short');
    await drv.click('#list .rq.short >> nth=1'); check(await drv.evaluate(() => document.querySelectorAll('#list .go').length === 1 && !document.querySelectorAll('#list .rq')[2].classList.contains('short')), 'tapping opens an order');

    // Server down: kiosk shows offline message instead of pretending
    srv.kill(); await wait(300);
    await kiosk.click('#again'); await kiosk.click('.tile[data-k=en]');
    await kiosk.fill('#said', 'I have a high fever'); await kiosk.click('#go'); await kiosk.click('#cont');
    await kiosk.waitForFunction(() => sendFail, null, { timeout: 5000 }).catch(() => check(false, 'no offline message'));
    const off = await kiosk.innerText('#out');
    check(off.includes('Could not reach the server') && !off.includes('cart is on its way') && !off.includes('Sent to'), 'offline text, no false promise');
    await start();
    check(await kiosk.waitForFunction(() => myId && !sendFail && document.querySelector('#out').innerText.includes('cart is on its way'), null, { timeout: 20000 }).then(() => true, () => false), 'sends by itself when the server is back');
  } catch (e) { check(false, e.stack); }
  finally { await browser.close(); srv.kill(); }
  console.log(fails ? `${fails} FAILED` : 'E2E ALL PASS');
  process.exit(fails ? 1 : 0);
})();
