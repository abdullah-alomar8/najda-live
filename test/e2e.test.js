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
  const srv = spawn('node', [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT, DEMO_PIN: PIN }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { await fetch(BASE); break; } catch { await wait(100); } }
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
    await kiosk.click('#pick'); await kiosk.click('.tile[data-k=tr]');
    await kiosk.fill('#said', 'Sanırım kolum kırıldı <b>x</b>');
    await kiosk.click('#go');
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
    check(dt.includes('البوابة 21') && dt.includes('Hospital'), 'driver: pickup and destination');
    check(await drv.evaluate(() => document.documentElement.dir) === 'rtl', 'driver RTL');
    check(await drv.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'driver fits phone');

    // Hospital sees full briefing, words as text
    await hosp.waitForSelector('.card');
    let ht = await hosp.innerText('#list');
    check(ht.includes('Possible broken bone') && ht.includes('Very high urgency') && ht.includes('Turkish'), 'hospital: problem, urgency, language');
    check(ht.includes('Blood thinners: bleeding risk'), 'hospital: alert');
    check(ht.includes('<b>x</b>'), 'hospital: words shown as text');

    // A filter that hides a waiting patient says so, and one tap brings them back
    const away = await hosp.evaluate(() => ['Hospital A', 'Hospital B', 'Hospital C'].find(h => h !== REQ[0].hospital));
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
    const other = ['A', 'B', 'C'].find(h => 'Hospital ' + h !== chosen);
    await hosp.click(`#seg button[data-h="Hospital ${other}"]`);
    check((await hosp.innerText('#list')).includes('No incoming patients'), 'hospital filter hides other hospitals');
    check(await hosp.isHidden('#oth'), 'finished patients do not trigger the filter notice');

    // Wrong PIN: asks for it
    const bad = await (await ctx({}, '0000')).newPage();
    await bad.goto(BASE + '/driver');
    await bad.waitForSelector('.pinbox', { timeout: 5000 }).catch(() => check(false, 'wrong PIN did not ask again'));
    await bad.fill('.pinbox input', PIN); await bad.click('.pinbox button');
    await bad.waitForSelector('#conn.on', { timeout: 5000 }).catch(() => check(false, 'right PIN did not connect'));

    // Server down: kiosk shows offline message instead of pretending
    srv.kill(); await wait(300);
    await kiosk.click('#again'); if (await kiosk.isHidden('.tile[data-k=en]')) await kiosk.click('#pick'); await kiosk.click('.tile[data-k=en]');
    await kiosk.fill('#said', 'I have a high fever'); await kiosk.click('#go'); await kiosk.click('#cont');
    await kiosk.waitForFunction(() => sendFail, null, { timeout: 5000 }).catch(() => check(false, 'no offline message'));
    check((await kiosk.innerText('#trk')).includes('Could not reach the server'), 'offline text');
  } catch (e) { check(false, e.stack); }
  finally { await browser.close(); srv.kill(); }
  console.log(fails ? `${fails} FAILED` : 'E2E ALL PASS');
  process.exit(fails ? 1 : 0);
})();
