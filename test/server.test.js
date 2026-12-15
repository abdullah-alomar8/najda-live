// Server API test. Run: node test/server.test.js
const { spawn } = require('child_process');
const path = require('path');
const http = require('http');
const assert = require('assert');

const PORT = 3911, PIN = '4321', BASE = `http://localhost:${PORT}`;
const req = (method, url, body, pin = PIN) => fetch(BASE + url, { method, headers: { 'content-type': 'application/json', ...(pin ? { 'x-pin': pin } : {}) }, body: body && JSON.stringify(body) });

// Read SSE "state" events from the stream.
function stream(pin = PIN) {
  const states = [];
  const r = http.get(`${BASE}/events?pin=${pin}`, res => {
    let buf = '';
    res.on('data', c => { buf += c; let i; while ((i = buf.indexOf('\n\n')) > -1) { const msg = buf.slice(0, i); buf = buf.slice(i + 2); const d = msg.split('\n').find(l => l.startsWith('data: ')); if (d) states.push(JSON.parse(d.slice(6))); } });
  });
  r.on('error', () => {}); // the stream is cut when the server stops
  return { states, close: () => r.destroy() };
}
const wait = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const srv = spawn('node', ['-r', path.join(__dirname, 'fake-groq.js'), path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT, DEMO_PIN: PIN, GROQ_API_KEY: 'test-key', ELEVENLABS_API_KEY: '' }, stdio: 'inherit' });
  try {
    for (let i = 0; i < 50; i++) { try { await fetch(BASE + '/'); break; } catch { await wait(100); } }
    assert.equal((await fetch(BASE + '/')).status, 200, 'kiosk page served');
    assert.equal((await fetch(BASE + '/driver')).status, 200, 'driver page served');
    assert.equal((await fetch(BASE + '/hospital')).status, 200, 'hospital page served');
    assert.equal((await fetch(BASE + '/../server.js')).status, 404, 'no path traversal');

    assert.equal((await req('GET', '/api/ping', null, null)).status, 401, 'no PIN -> 401');
    assert.equal((await req('GET', '/api/ping', null, '0000')).status, 401, 'wrong PIN -> 401');
    assert.equal((await req('GET', '/api/ping')).status, 200, 'right PIN -> 200');

    const s = stream();
    await wait(300);
    assert.deepEqual(s.states[0], { requests: [] }, 'full state on connect');

    const bad = await req('POST', '/api/requests', { lang: 'xx' });
    assert.equal(bad.status, 400, 'invalid request -> 400');

    const r = await req('POST', '/api/requests', { lang: 'ur', words: '<b>x</b>', problem: 'fracture', urgency: 1, factors: [6], hospital: 'Al Salam Waqf Hospital', eta: 3 });
    assert.equal(r.status, 200);
    for (const parts of [['<b>'], 'hand_l', Array(9).fill('head'), [null]]) assert.equal((await req('POST', '/api/requests', { lang: 'ur', words: 'x', problem: 'pain', urgency: 0, factors: [], hospital: 'Al Salam Waqf Hospital', eta: 3, parts })).status, 400, 'bad body parts -> 400');
    const { id } = await r.json();
    await wait(300);
    let last = s.states.at(-1).requests[0];
    assert.equal(last.id, id); assert.equal(last.status, 'new'); assert.equal(last.words, '<b>x</b>');

    assert.equal((await req('POST', `/api/requests/${id}`, { status: 'arrived' })).status, 409, 'cannot skip steps');
    for (const st of ['accepted', 'picked_up', 'arrived']) assert.equal((await req('POST', `/api/requests/${id}`, { status: st })).status, 200, st);
    assert.equal((await req('POST', `/api/requests/${id}`, { ready: true })).status, 200, 'ready');
    assert.equal((await req('POST', `/api/requests/${id}`, { status: 'accepted' })).status, 409, 'cannot go back');
    assert.equal((await req('POST', `/api/requests/${id}`, { status: 'flying' })).status, 400, 'bad status -> 400');
    assert.equal((await req('POST', '/api/requests/nope', { status: 'accepted' })).status, 404, 'unknown id -> 404');
    await wait(300);
    last = s.states.at(-1).requests[0];
    assert.equal(last.status, 'arrived'); assert.equal(last.ready, true);
    assert.ok(last.times.accepted && last.times.picked_up && last.times.arrived && last.times.ready, 'times stamped');

    // Spoken health answers, understood in every language without a translation service
    for (const [text, want] of [['I have diabetes and I take blood thinners', [0, 6]], ['عندي السكري وآخذ مميعات الدم', [0, 6]], ['دیابت دارم و باردار هستم', [0, 5]], ['مجھے شوگر ہے اور میں خون پتلا کرنے کی دوا لیتا ہوں', [0, 6]],
      ['Saya sakit jantung dan asma', [1, 3]], ['मुझे शुगर है और फेफड़ों की बीमारी', [0, 3]], ['Şeker hastasıyım ve kan sulandırıcı kullanıyorum', [0, 6]], ['আমার ডায়াবেটিস আছে আর রক্ত পাতলা করার ওষুধ খাই', [0, 6]],
      ['عمري ٦٥ سنة', [8]], ['میری عمر ۷۰ سال', [8]], ['मेरी उम्र ६५ साल', [8]], ['আমার বয়স ৬৫', [8]], ['I am 45', []], ['no', []]])
      assert.deepEqual((await (await req('POST', '/api/factors', { text })).json()).factors, want, 'factors: ' + text);

    // Everyday ways to say it, without medical words
    const { match } = require('vm').runInNewContext(require('fs').readFileSync(path.join(__dirname, '..', 'public', 'data.js'), 'utf8') + ';({ match })', { cur: 'en' });
    const SAY = { headache: ['رأسي يؤلمني بشدة', 'راسي يوجعني', 'my head hurts badly', 'سرم خیلی درد می‌کند', 'میرے سر میں بہت درد ہے', 'kepala saya sakit sekali', 'मेरे सिर में बहुत दर्द है', 'Başım çok ağrıyor', 'আমার মাথা খুব ব্যথা করছে', 'عندي صداع'],
      pain: ['ظهري يؤلمني', 'ركبتي توجعني', 'my back hurts', 'I twisted my ankle', 'کمرم درد می‌کند', 'میری کمر میں درد ہے', 'punggung saya sakit', 'मेरी पीठ में दर्द है', 'Sırtım ağrıyor', 'আমার কোমরে ব্যথা'],
      other: ['أسناني تؤلمني', 'حلقي يؤلمني', 'my tooth hurts', 'دندانم درد می‌کند', 'میرے گلے میں درد ہے', 'gigi saya sakit', 'मेरे गले में दर्द है', 'Dişim ağrıyor', 'আমার কানে ব্যথা', 'لدغتني عقرب', 'a dog bit me'],
      choking: ['मेरे गले में कुछ फँस गया', 'میرے گلے میں کچھ پھنس گیا', 'something is stuck in my throat and I am choking'], stomach: ['my tummy hurts', 'دلم درد می‌کند', 'بطني يوجعني'],
      none: ['I want pizza', 'Yedi tölemene', 'where is the bathroom', 'this is interesting', 'I am at the hotel', 'أين المستشفى', 'kursi'] };
    for (const k in SAY) for (const t of SAY[k]) { const m = match(t); assert.equal(m ? m.k : 'none', k, 'match: ' + t); }

    for (const [want, , text] of require('./tricky')) { const m = match(text); assert.equal(m ? m.k : 'none', want, 'tricky: ' + text); }

    // Saying no to a health question
    for (const [text, want] of [["I don't have diabetes, but I take blood thinners", [6]], ['no heart disease', []], ['لا أعاني من السكري', []], ['ما عندي سكري', []], ['دیابت ندارم', []], ['مجھے شوگر نہیں ہے لیکن بلڈ پریشر ہے', [2]],
      ['Saya tidak punya diabetes tapi punya asma', [3]], ['मुझे शुगर नहीं है', []], ['Şeker hastalığım yok ama astımım var', [3]], ['আমার ডায়াবেটিস নেই', []], ["no, I'm 70", [8]]])
      assert.deepEqual((await (await req('POST', '/api/factors', { text })).json()).factors, want, 'no: ' + text);

    // Broken messages are refused and never stop the server
    const raw = l => new Promise(done => { let o = ''; const c = require('net').connect(PORT, 'localhost', () => c.write(l + ' HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n')); c.on('data', d => o += d); c.on('close', () => done(o.slice(9, 12))); c.on('error', () => done('cut')); });
    for (const l of ['GET /%zz', 'GET //', 'GET /%00']) assert.equal(await raw(l), '400', l);
    for (const u of ['/api/requests', '/api/lookup', '/api/factors']) assert.equal((await fetch(BASE + u, { method: 'POST', headers: { 'x-pin': PIN }, body: 'null' })).status, 400, 'null to ' + u);
    const one = { lang: 'en', words: 'x', problem: 'fever', urgency: 0, factors: [1, 1], hospital: 'Al Haram Hospital', eta: 3, key: 'same-key-1' };
    assert.equal((await req('POST', '/api/requests', { ...one, problem: 'constructor' })).status, 400, 'unknown problem');
    const [k1, k2] = [await (await req('POST', '/api/requests', one)).json(), await (await req('POST', '/api/requests', one)).json()];
    assert.equal(k1.id, k2.id, 'sent twice, listed once');
    for (let i = 0; i < 55; i++) await req('POST', '/api/requests', { ...one, key: '' });
    assert.equal((await req('POST', '/api/requests/' + k1.id, { status: 'accepted' })).status, 200, 'a waiting patient is never dropped');

    // Words it does not know are looked up
    const look = async b => (await req('POST', '/api/lookup', b)).json();
    assert.equal((await look({ text: '???', en: 'My head is aching like crazy.', lang: 'tr' })).problem, 'headache', 'translated words are matched');
    const itch = await look({ text: 'I am so itchy and it aches', lang: 'en' });
    assert.deepEqual([itch.problem, itch.topic], ['other', 'Itching'], 'searched: names what was said, never cancer');
    assert.equal((await look({ text: 'where is the bathroom', lang: 'en' })).problem, null, 'unrelated result ignored');
    assert.equal((await look({ text: 'blorp', lang: 'en' })).problem, null, 'nothing found: ask again');

    // Speech to text, with a stand-in for Groq
    const say = (q, body, type = 'audio/webm;codecs=opus', pin = PIN) => fetch(BASE + '/api/stt' + q, { method: 'POST', headers: { 'content-type': type, 'x-pin': pin }, body });
    assert.deepEqual(await (await req('GET', '/api/stt')).json(), { ok: true }, 'voice is on');
    assert.deepEqual(await (await say('?lang=ur', 'hello')).json(), { text: 'hello [speech.webm whisper-large-v3 ur]', lang: 'ur' }, 'chosen language passed on');
    assert.deepEqual(await (await say('', 'hello', 'audio/mp4')).json(), { text: 'hello [speech.mp4 whisper-large-v3 detect]', lang: 'ar', p: 1 }, 'language detected');
    const twins = await (await say('', 'twins')).json();
    assert.deepEqual(twins.choices.map(c => c.lang).sort(), ['hi', 'ur'], 'Hindi or Urdu: the person picks');
    assert.match(twins.choices.find(c => c.lang === 'ur').text, /سینے/, 'Urdu choice in Urdu letters');
    assert.match((await (await say('?lang=ur', 'hindi')).json()).text, /سینے/, 'Urdu chosen: never Hindi letters');
    assert.deepEqual((await (await say('', 'hindi')).json()).choices.map(c => c.lang), ['hi', 'ur'], 'both still offered');
    const tr = await (await say('', 'unsure')).json();
    assert.deepEqual([tr.lang, tr.text, tr.choices], ['tr', 'Göğsüm ağrıyor', undefined], 'unsure: the language that makes sense wins');
    const lost = await (await say('', 'lost')).json();
    assert.deepEqual([lost.choices.length, lost.choices[0].lang], [3, 'id'], 'no clear winner: three choices, best first');
    const same = await (await say('', 'same')).json();
    assert.deepEqual([same.lang, same.choices], ['en', undefined], 'same English words whatever it was told: English');
    assert.equal((await (await say('', 'noise')).json()).lang, null, 'no idea: the kiosk asks for an arch');
    assert.equal((await say('?lang=xx', 'hello')).status, 200, 'unknown language -> detect');
    assert.equal((await say('', 'fail')).status, 502, 'service error -> 502');
    assert.equal((await say('', 'hello', 'audio/webm', '0000')).status, 401, 'voice needs the PIN');

    const late = stream(); await wait(300);
    assert.ok(late.states[0].requests.some(x => x.id === k1.id), 'late joiner gets existing requests');
    assert.ok(!late.states[0].requests.some(x => x.id === id), 'finished trips make room first');
    assert.equal((await new Promise(res => http.get(`${BASE}/events?pin=0000`, r => { r.resume(); res(r); }))).statusCode, 401, 'stream wrong PIN -> 401');
    s.close(); late.close();

    // Security (Update 12)
    const page = await fetch(BASE + '/');
    assert.match(page.headers.get('content-security-policy') || '', /frame-ancestors 'none'/, 'pages have a content security policy');
    assert.equal(page.headers.get('x-content-type-options'), 'nosniff', 'nosniff');
    assert.equal(page.headers.get('x-frame-options'), 'DENY', 'no framing');
    assert.equal((await fetch(BASE + '/legal')).status, 200, 'legal page served');
    assert.equal((await fetch(BASE + '/', { method: 'POST' })).status, 405, 'pages: GET only');
    assert.equal((await fetch(BASE + '/api/ping?pin=' + PIN)).status, 401, 'PIN in the address only for the live stream');
    assert.equal((await fetch(BASE + '/api/stt', { method: 'POST', headers: { 'x-pin': PIN, 'content-type': 'text/html' }, body: 'x' })).status, 415, 'voice: audio only');
    const bidi = await (await req('POST', '/api/requests', { lang: 'en', words: 'pain‮ in\u0007 leg', problem: 'fever', urgency: 0, factors: [], hospital: 'Al Haram Hospital', eta: 3 })).json();
    await wait(300); const got = (await new Promise(res => { const st = stream(); setTimeout(() => { st.close(); res(st.states[0]); }, 300); })).requests.find(x => x.id === bidi.id);
    assert.equal(got.words, 'pain in leg', 'hidden direction and control characters removed');
    const from = (ip, pin = PIN) => fetch(BASE + '/api/ping', { headers: { 'x-pin': pin, 'x-forwarded-for': ip } });
    for (let i = 0; i < 10; i++) assert.equal((await from('9.9.9.9', '0000')).status, 401, 'wrong PIN');
    assert.equal((await from('9.9.9.9')).status, 429, '10 wrong PINs: that address is locked, even with the right PIN');
    assert.equal((await from('9.9.9.8')).status, 200, 'other addresses still work');
    const send1 = () => fetch(BASE + '/api/requests', { method: 'POST', headers: { 'content-type': 'application/json', 'x-pin': PIN, 'x-forwarded-for': '8.8.8.8' }, body: JSON.stringify({ lang: 'en', words: 'x', problem: 'fever', urgency: 0, factors: [], hospital: 'Al Haram Hospital', eta: 3 }) });
    for (let i = 0; i < 10; i++) assert.equal((await send1()).status, 200, 'requests within the limit');
    assert.equal((await send1()).status, 429, 'the 11th request in a minute is refused');
    console.log('SERVER TESTS PASS');
  } catch (e) { console.error('FAIL', e.message); process.exitCode = 1; }
  finally { srv.kill(); }
})();
