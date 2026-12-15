// Najda Live server: serves the kiosk, driver and hospital apps and relays requests between them.
// No dependencies. Run: node server.js   (env: PORT, default 3000; DEMO_PIN, default 8591)
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');

const PORT = process.env.PORT || 3000;
const PIN = String(process.env.DEMO_PIN || '8591'); // temporary built-in PIN (15 Dec 2026): set DEMO_PIN on Render to replace it
const PUB = path.join(__dirname, 'public');
const LANGS = ['en', 'ar', 'fa', 'ur', 'id', 'hi', 'tr', 'bn'];
const STATUS = ['accepted', 'picked_up', 'arrived'];
const PAGES = { '/': 'index.html', '/driver': 'driver.html', '/hospital': 'hospital.html', '/legal': 'legal.html', '/results': 'results.html' };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mp3': 'audio/mpeg', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };

let requests = []; // newest first, in memory only: resets on restart
const clients = new Set();

const state = () => JSON.stringify({ requests });
function broadcast() { const msg = `event: state\ndata: ${state()}\n\n`; for (const c of clients) c.write(msg); }
function send(res, code, obj) { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); }

// ---- Security ----
// Browser rules for every page: only our own scripts, no framing by other sites, microphone only here, no referrer leaks.
const SAFE = {
  'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' blob: data:; connect-src 'self' https://translate.googleapis.com https://api.mymemory.translated.net; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
  'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer',
  'cross-origin-opener-policy': 'same-origin', 'cross-origin-resource-policy': 'same-origin',
  'permissions-policy': 'microphone=(self), camera=(), geolocation=(), payment=(), usb=()' };
// Who is asking. Behind Render's proxy the real address is in a header; on this computer (tests) there are no limits.
const ipOf = req => String(req.headers['cf-connecting-ip'] || req.headers['true-client-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0] || req.socket.remoteAddress || '?').trim().slice(0, 64);
const local = req => !req.headers['x-forwarded-for'] && !req.headers['cf-connecting-ip'] && /^(::1|127\.|::ffff:127\.)/.test(req.socket.remoteAddress || '');
// Simple counters: at most "max" uses per "ms" for each address (and one shared count for everyone, key '*').
const hits = new Map();
function over(key, max, ms) { const now = Date.now(); let h = hits.get(key); if (!h || h.end < now) hits.set(key, h = { n: 0, end: now + ms }); return ++h.n > max; }
setInterval(() => { const now = Date.now(); for (const [k, h] of hits) if (h.end < now) hits.delete(k); }, 60000).unref();
const MIN = 60000, LIMITS = { requests: [10, MIN], lookup: [60, MIN], factors: [60, MIN], stt: [20, MIN], say: [60, MIN], status: [60, MIN] };
// Paid services (ElevenLabs, Groq): a shared cap per hour so nobody can spend the whole credit.
const PAID = { stt: [300, 60 * MIN], say: [300, 60 * MIN] };
// The PIN: compared in constant time; 10 wrong guesses from one address locks it for 10 minutes,
// and 100 wrong guesses from everyone together lock the API for 10 minutes (a 4-digit PIN cannot be guessed in a day).
const digest = s => crypto.createHash('sha256').update(String(s)).digest();
const PIN_HASH = digest(PIN);
const pinOf = (req, url) => req.headers['x-pin'] || (url.pathname === '/events' ? url.searchParams.get('pin') : '') || ''; // the live stream cannot send headers
const okPin = (req, url) => crypto.timingSafeEqual(digest(pinOf(req, url)), PIN_HASH);
const full = (key, max) => { const h = hits.get(key); return !!h && h.end > Date.now() && h.n >= max; };
const locked = req => !local(req) && (full('pin ' + ipOf(req), 10) || full('pin *', 100));
function wrongPin(req) { if (local(req)) return; over('pin ' + ipOf(req), 10, 10 * MIN); over('pin *', 100, 10 * MIN); }
// Pilgrims' words go to other screens: drop invisible control and text-direction characters that could disguise them.
const tidy = s => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f‪-‮⁦-⁩﻿]/g, '');
const MAX_STREAMS = 100, MAX_STREAMS_EACH = 10, streams = new Map();

function readBody(req) {
  return new Promise((resolve, reject) => {
    const parts = []; let size = 0; // joined as bytes: a letter can be split between two pieces
    req.on('data', c => { size += c.length; if (size > 10000) reject(new Error('too big')); else parts.push(c); });
    req.on('end', () => { try { const b = JSON.parse(Buffer.concat(parts).toString() || '{}'); if (!b || typeof b !== 'object') throw new Error('not an object'); resolve(b); } catch (e) { reject(e); } });
    req.on('error', reject); req.on('close', () => reject(new Error('cut off')));
  });
}

// Who the patient said they are: a name and an age, both optional. Anything odd is dropped, never the request.
function person(p) {
  if (!p || typeof p !== 'object') return null;
  const name = typeof p.name === 'string' ? p.name.replace(/[^\p{L}\p{M}' \u200c-]/gu, '').trim().slice(0, 60) : '', age = Number.isInteger(p.age) && p.age >= 1 && p.age <= 120 ? p.age : null;
  return name || age ? { name, age, other: p.other === true } : null;
}

// Validate a kiosk request; returns a clean record or null.
function clean(b) {
  const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  if (typeof b.words === 'string') b.words = tidy(b.words);
  if (!LANGS.includes(b.lang) || typeof b.words !== 'string' || b.words.length > 500 || !b.words.trim() || !PROBLEMS.includes(b.problem) ||
    !int(b.urgency, 0, 2) || !Array.isArray(b.factors) || b.factors.length > 9 || !b.factors.every(f => int(f, 0, 8)) ||
    !HOSPITALS.includes(b.hospital) || !int(b.eta, 1, 60) ||
    (b.parts !== undefined && (!Array.isArray(b.parts) || b.parts.length > 8 || !b.parts.every(p => BODY_IDS.includes(p))))) return null;
  return { key: /^[\w-]{8,40}$/.test(b.key) ? b.key : '', id: crypto.randomUUID().slice(0, 8), created: Date.now(), lang: b.lang, words: b.words, problem: b.problem, urgency: b.urgency,
    topic: typeof b.topic === 'string' ? tidy(b.topic).slice(0, 80) : '', factors: [...new Set(b.factors)], hospital: b.hospital, eta: b.eta,
    parts: [...new Set(b.parts || [])], pointed: b.pointed === true, person: person(b.person), status: 'new', ready: false, times: {} };
}

// Speech to text: the kiosk sends the recording here and the server passes it to a speech service.
// Needs one key, kept on the server: GROQ_API_KEY (Whisper large v3) or ELEVENLABS_API_KEY (used first if both are set).
const XI = process.env.ELEVENLABS_API_KEY || '', GROQ = process.env.GROQ_API_KEY || '';
// Language names and codes the two services answer with -> ours
const SPOKEN = { ara: 'ar', eng: 'en', fas: 'fa', per: 'fa', urd: 'ur', ind: 'id', msa: 'id', hin: 'hi', tur: 'tr', ben: 'bn',
  arabic: 'ar', english: 'en', persian: 'fa', urdu: 'ur', indonesian: 'id', malay: 'id', hindi: 'hi', turkish: 'tr', bengali: 'bn' };
// Languages people here speak that sound close to one of ours -> the closest one
const NEAR = { pan: 'ur', pnb: 'ur', snd: 'ur', punjabi: 'ur', sindhi: 'ur', aze: 'tr', azerbaijani: 'tr', tgk: 'fa', tajik: 'fa', jav: 'id', javanese: 'id', nep: 'hi', mar: 'hi', nepali: 'hi', marathi: 'hi', asm: 'bn', assamese: 'bn' };
// The kiosk's own problem matcher and language check: a transcript that makes medical sense is probably in the right language.
const { match, det, C, G, H, hn, BODY, OFF, off, offText, question, denied } = vm.runInNewContext(['data.js', 'body.js'].map(f => fs.readFileSync(path.join(PUB, f), 'utf8')).join('\n') + ';({ match, det, C, G, H, hn, BODY, OFF, off, offText, question, denied })', { cur: 'en' });
const PROBLEMS = [...C].map(c => c.k), HOSPITALS = [...H].map(h => h.n), BODY_IDS = [...BODY.ids], OFFS = Object.keys(OFF).filter(k => k !== 'time').map(k => 'off-' + k);

const SCRIPT = { en: /[a-z]/i, id: /[a-z]/i, tr: /[a-z]/i, ar: /[\u0600-\u06ff]/, fa: /[\u0600-\u06ff]/, ur: /[\u0600-\u06ff]/, hi: /[\u0900-\u097f]/, bn: /[\u0980-\u09ff]/ };

// One call to the speech service. lang null: it detects the language.
// conf: how sure it is of the words (mean log probability); p: how sure it is of the language, when it says.
async function transcribe(audio, type, lang, ms) {
  const form = new FormData();
  form.append('file', new Blob([audio], { type }), 'speech.' + (type.includes('mp4') ? 'mp4' : type.includes('ogg') ? 'ogg' : 'webm'));
  let url, headers;
  if (XI) {
    url = 'https://api.elevenlabs.io/v1/speech-to-text'; headers = { 'xi-api-key': XI };
    form.append('model_id', 'scribe_v2'); form.append('tag_audio_events', 'false'); form.append('no_verbatim', 'true'); // speech only, no "(laughter)" or "um"
    if (lang) form.append('language_code', lang);
  } else {
    url = 'https://api.groq.com/openai/v1/audio/transcriptions'; headers = { authorization: 'Bearer ' + GROQ };
    form.append('model', 'whisper-large-v3'); form.append('response_format', 'verbose_json'); form.append('temperature', '0');
    if (lang) form.append('language', lang);
  }
  const r = await fetch(url, { method: 'POST', headers, body: form, signal: AbortSignal.timeout(ms) });
  if (!r.ok) { console.log('speech service refused:', r.status, (await r.text()).slice(0, 200)); throw new Error('HTTP ' + r.status); }
  const d = await r.json(), l = String(d.language_code || d.language || '').toLowerCase();
  const probs = (d.words || []).filter(w => w.type === 'word').map(w => w.logprob).concat((d.segments || []).map(s => s.avg_logprob)).filter(Number.isFinite);
  const conf = probs.length ? probs.reduce((a, b) => a + b, 0) / probs.length : 0;
  let text = (d.text || '').trim();
  if (lang === 'ur' && SCRIPT.hi.test(text)) text = await translate(text, 'ur', 'hi') || text; // told Urdu, it sometimes still writes Hindi letters
  return { text, lang: lang || SPOKEN[l] || NEAR[l] || (LANGS.includes(l) ? l : null), exact: !!(SPOKEN[l] || LANGS.includes(l)), conf, p: d.language_probability ?? Math.exp(conf) };
}

// Work out the language. Sure: { text, lang }. Not sure: also "choices", best first, and the kiosk asks with one tap.
async function detect(audio, type) {
  const first = await transcribe(audio, type, null, 15000);
  if (!first.text) return { text: '', lang: null };
  const twins = first.lang === 'hi' || first.lang === 'ur'; // spoken Hindi and Urdu sound the same: only the person can say which
  if (!twins && first.lang && first.exact && (first.p >= 0.95 || (match(first.text) && (first.p >= 0.5 || det(first.text) === first.lang)))) return { text: first.text, lang: first.lang, p: first.p };
  // Hear the same recording again in each language it could be, then rank the results.
  const langs = twins && first.p >= 0.5 ? ['ur', 'hi'] : LANGS;
  const tried = await Promise.all(langs.map(l => (l === first.lang && first.exact ? first : transcribe(audio, type, l, 8000).catch(() => null))));
  // Told the wrong language, the service often still writes the real one: drop results in the wrong letters, join equal ones.
  const seen = new Map();
  for (const t of tried) {
    if (!t || !SCRIPT[t.lang].test(t.text)) continue;
    const key = t.text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), same = seen.get(key);
    const score = +(t.conf + (match(t.text) ? 1 : 0) + (t.lang === first.lang ? first.p : 0)).toFixed(2);
    seen.set(key, same ? { lang: det(t.text), text: t.text, score: Math.max(score, same.score) } : { lang: t.lang, text: t.text, score });
  }
  const ranked = [...seen.values()].sort((a, b) => b.score - a.score).filter((t, i, all) => all.findIndex(x => x.lang === t.lang) === i);
  if (!ranked.length || (ranked.length === 1 && !match(ranked[0].text) && first.p < 0.5)) return { text: first.text, lang: null, p: first.p }; // no idea: the kiosk asks for an arch
  let [best, next] = ranked, choices = ranked.slice(0, 3);
  if (best.lang === 'hi' || best.lang === 'ur') choices = [best, ranked.find(t => t !== best && (t.lang === 'hi' || t.lang === 'ur')) || { lang: best.lang === 'hi' ? 'ur' : 'hi', text: best.text }]; // always offer both
  else if (match(best.text) && (!next || best.score - next.score >= 0.5)) choices = [];
  return { text: best.text, lang: best.lang, p: first.p, ...(choices.length > 1 && { choices }) };
}

async function stt(req, res, lang) {
  if (req.method === 'GET') return send(res, 200, { ok: !!(XI || GROQ) });
  if (!XI && !GROQ) return send(res, 503, { error: 'no speech key' });
  const chunks = []; let size = 0;
  try {
    for await (const c of req) { size += c.length; if (size > 4e6) return send(res, 413, { error: 'too long' }); chunks.push(c); }
    const audio = Buffer.concat(chunks), type = req.headers['content-type'] || 'audio/webm';
    if (!LANGS.includes(lang)) return send(res, 200, await detect(audio, type));
    const { text } = await transcribe(audio, type, lang, 20000);
    send(res, 200, { text, lang });
  } catch (e) { console.log('speech to text failed:', e.message); send(res, 502, { error: 'stt failed' }); }
}

// The spoken "help is coming" message, one per language and hospital, made once by ElevenLabs and kept in memory.
// Only these fixed sentences can be spoken. Without it the kiosk uses the browser's own voice.
const VOICE = process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL', spoken = new Map();
async function say(res, lang, h) { // h: a hospital, "where" for the question "Where does it hurt?", or "off-gate" and so on for the answer to an unrelated question
  if (!XI || !LANGS.includes(lang) || !(h === 'where' || HOSPITALS.includes(h) || OFFS.includes(h))) return send(res, 404, { error: 'no voice' });
  const key = lang + h;
  if (!spoken.has(key)) {
    const made = fetch('https://api.elevenlabs.io/v1/text-to-speech/' + VOICE + '?output_format=mp3_44100_64', { method: 'POST', headers: { 'xi-api-key': XI, 'content-type': 'application/json' }, body: JSON.stringify({ text: h === 'where' ? BODY.T[lang].q : OFFS.includes(h) ? offText(h.slice(4), lang) : G[lang].reply(hn(h, lang)), model_id: 'eleven_v3' }), signal: AbortSignal.timeout(15000) })
      .then(async r => { if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + (await r.text()).slice(0, 200)); return Buffer.from(await r.arrayBuffer()); });
    spoken.set(key, made); made.catch(() => setTimeout(() => spoken.delete(key), 60000)); // failed: wait a minute before asking again
  }
  try { const b = await spoken.get(key); res.writeHead(200, { 'content-type': 'audio/mpeg' }); res.end(b); }
  catch (e) { console.log('voice message failed:', e.message); send(res, 502, { error: 'no voice' }); }
}

// Translation without a key: Google's free endpoint first, MyMemory as a backup (it needs the source language).
// Returns null when both fail, so the original words still show.
async function translate(text, to, from) {
  if (!text || from === to) return null;
  try {
    const r = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&dt=t&tl=' + to + '&q=' + encodeURIComponent(text), { signal: AbortSignal.timeout(4000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const t = (await r.json())[0].map(x => x[0]).join('').trim();
    if (t) return t;
  } catch (e) { console.log('google translate failed:', e.message); }
  try {
    const r = await fetch('https://api.mymemory.translated.net/get?langpair=' + from + '|' + to + '&q=' + encodeURIComponent(text), { signal: AbortSignal.timeout(4000) });
    const d = await r.json();
    if (d.responseStatus == 200 && d.responseData && d.responseData.translatedText) return d.responseData.translatedText.trim();
    console.log('mymemory failed:', d.responseStatus);
  } catch (e) { console.log('mymemory failed:', e.message); }
  return null;
}
// Spoken answer -> health factor indexes, same order as the kiosk's list. Understands all 8 languages directly.
const FACTOR_WORDS = [
  /diabet|sugar|سكر|دیابت|قند|شوگر|شگر|شوگار|ذیابیطس|kencing manis|gula darah|penyakit gula|मधुमेह|शुगर|डायबि|डायाबि|diyabet|şeker|ডায়াবে|সুগার|ডাযাবে|ডাযবে|শুগার/,
  /heart|قلب|دل ک[يیا]|jantung|हृदय|दिल|हार्ट|kalp|kalb|হৃদ|হার্ট/,
  /pressure|hypertens|ضغط|فشار|پریشر|بی پی|tekanan darah|darah tinggi|hipertensi|रक्तचाप|प्रेशर|बीपी|tansiyon|রক্তচাপ|প্রেসার|প্রেশার/,
  /asthma|lung|breath|ربو|رئة|الرئ|آسم|ریه|تنگی نفس|دمہ|دمے|پھیپھڑ|asma|paru|दमा|अस्थमा|फेफड़|astım|akciğer|হাঁপানি|ফুসফুস|অ্যাজমা/,
  /kidney|كلى|كلية|کلیه|کلیوی|گردے|گردوں|گردہ|ginjal|गुर्द|किडनी|böbre[kğ]|কিডনি/,
  /pregnan|حامل|باردار|حمل|hamil|गर्भ|प्रेग|গর্ভ|প্রেগ/,
  /thinner|warfarin|aspirin|anticoag|blood thin|مميع|ميعات|سيولة|أسبرين|وارفارين|رقیق|پتلا|پتلی|pengen ?cer|पतला|sulandır|পাতলা/,
  /allerg|حساسي|حساسیت|آلرژی|الرجی|alergi|एलर्जी|alerji|অ্যালার্জি|এলার্জি/,
  /elderly|old age|\b(6\d|[7-9]\d|1[01]\d)\b|ستين|سبعين|ثمانين|شصت|هفتاد|هشتاد|ساٹھ|enam puluh|tujuh puluh|साठ|सत्तर|altmış|yetmiş|ষাট|সত্তর/];
// Arabic, Persian, Hindi and Bengali digits -> 0-9; split letters (dot below) -> joined, so spellings match.
const NFC = re => new RegExp(re.source.normalize('NFC').replace(/\u09af\u09bc/g, '\u09df').replace(/\u0921\u093c/g, '\u095c'));
const FACTORS = FACTOR_WORDS.map(NFC);
const plain = t => t.normalize('NFC').toLowerCase().replace(/[٠-٩۰-۹०-९০-৯]/g, c => { const n = c.charCodeAt(0); return n - [0x9e6, 0x966, 0x6f0, 0x660].find(z => n >= z); }).replace(/\u09af\u09bc/g, '\u09df').replace(/\u0921\u093c/g, '\u095c');
// "I don't have diabetes, but I take blood thinners": read it piece by piece and skip the pieces that say no (an age always counts).
const PIECES = /[.,;!?،؛؟۔।\n]+|\b(?:but|and|tapi|dan|ama|fakat|ve)\b| (?:لكن|ولكن|ولی|اما|و|لیکن|مگر|اور|लेकिन|और|কিন্তু|আর|এবং) /;
const NO = /\b(?:no|not|never|without|don'?t|doesn'?t|haven'?t|tidak|bukan|tanpa|gak|nggak|yok|de\u011fil|hayır|kullanmıyorum)\b| (?:لا|ليس|ليست|لست|مش|مو|بدون|ما عندي|ما عنده|نہیں|नहीं|নেই|নাই|না) |ندار|نیست/;
const factorsOf = t => { const said = plain(t).replace(/’/g, "'").split(PIECES).map(s => ' ' + s.trim() + ' '); return FACTORS.map((re, i) => (said.some(s => re.test(s) && (i === 8 || !NO.test(s))) ? i : -1)).filter(i => i >= 0); };

// Words the kiosk does not know: read them in English, and if that is not enough, search MedlinePlus
// (US National Library of Medicine, free, no key) for the health topic they are about. Only the key words are sent.
const FILLER = new Set('i im my me mine we our you your he she his her it its is am are was were be been being a an the and or but of in on at to for from with so very much really bad badly severe severely lot have has had having feel feels feeling felt get got gets getting some something someone there here this that do does not no cant cannot can dont help please need want think since day days today yesterday now hour hours ago been just like all too also husband wife son daughter mother father friend child baby man woman crazy able lost medicine where what how who when will would should could than then'.split(' '));
const SAME = { hurts: 'pain', hurt: 'pain', hurting: 'pain', aches: 'pain', ache: 'pain', aching: 'pain', painful: 'pain', stung: 'sting', stings: 'sting', bit: 'bite', bitten: 'bite', bites: 'bite', feet: 'foot', teeth: 'tooth', itchy: 'itching', itches: 'itching', swollen: 'swelling', coughing: 'cough', pee: 'urine', peeing: 'urine', urinate: 'urine', poop: 'bowel' };
const VAGUE = /^(tea|coffee|cup|long|line|beautiful|enter|stone|little|body|girl|boy|lady|uncle|aunt|brother|sister|family|friends?|dress|pink|red|white|black|green|home|house|test|testing|one|three|air|conditioning|cold|hot|warm|pressure|forget|forgot|forgotten|prevent|song|rain|even|step|steps|street|road|fire|seen|saw|wall|language|languages|speak|talk|visit|prophet|pilgrim|umrah|hajj|good|fine|great|happy|nice|deep|broken|shoes|sun|walk|walking|travel|glass|back|came|pain|sore|swelling|left|right|side|big|small|skin|health|disease|sick|ill|problem|hospital|doctor|water|food|well|feeling|phone|battery|dead|died|dying|emergency|turning|blue|joy|full|alone|anymore|group|crying|open|section|gate|door|mosque|women|woman|men|people|quickly|something|wrong|stop|place|time|send|come|separated|tired|hotel|room|floor|near|inside|outside)$/;
async function searchHealth(en) {
  const words = en.toLowerCase().replace(/['’]/g, '').replace(/([a-z]+)ache\b/g, '$1 pain').split(/[^a-z]+/).filter(w => w.length > 2 && !FILLER.has(w)).map(w => SAME[w] || w).slice(0, 5);
  const key = words.filter(w => !VAGUE.test(w));
  if (!key.length) return null;
  return await searchTopic(words, key) || (await Promise.all((words.length > 1 ? key.slice(0, 3) : []).map(w => searchTopic([w], [w])))).find(Boolean) || null;
}
async function searchTopic(words, key) {
  const r = await fetch('https://wsearch.nlm.nih.gov/ws/query?db=healthTopics&retmax=8&term=' + encodeURIComponent(words.join(' ')), { signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const strip = s => s.replace(/&lt;.*?&gt;/g, '').replace(/&amp;(#39;|apos;)?/g, m => (m === '&amp;' ? '&' : "'")).trim();
  const topics = [...(await r.text()).matchAll(/<document [\s\S]*?<\/document>/g)].map(([d]) => [...d.matchAll(/name="(?:title|altTitle)">([\s\S]*?)<\/content>/g)].map(m => strip(m[1])));
  // Keep only a topic that names what the person said, and never guess at cancers, operations or children's topics.
  const names = t => key.some(w => t.some(n => new RegExp('\\b' + w.slice(0, 7), 'i').test(n)));
  const hit = topics.find(t => t[0] && !/cancer|tumor|leukemia|surgery|replacement|child|infant|pregnan|sexual|pet health/i.test(t[0]) && names(t));
  return hit ? hit[0].slice(0, 80) : null;
}
async function lookup(b) {
  const text = tidy(String(b.text || '')).slice(0, 300), lang = LANGS.includes(b.lang) ? b.lang : 'en';
  const en = lang === 'en' ? text : String(b.en || '').slice(0, 300) || await translate(text, 'en', lang);
  if (!en) return { problem: null };
  const m = match(en);
  if (m) return { problem: m.k, en };
  const o = off(en); if (o) return { problem: null, off: o, en }; // "where is the gate?"
  // Asking for a place, a time or a price is not a symptom: never search for that ("When does the museum open?" found a spine disease).
  if (question(en) && /^\W*(?:where|when|which|who|how (?:late|early|much|many|far|long|old)|is there|are there|is it|can (?:i|you|we|children|kids|women|men|people)|(?:i|we) (?:want|need|would like) to (?:go|buy|change|see|visit|eat|pray|charge|find))\b/i.test(en)) return { problem: null, off: 'other', en };
  // "My mother is not feeling well": no need to know more to send help.
  if (/\b(?:not (?:feeling|doing|very|so) ?(?:very |so )?(?:well|good)|is not well|am not well|unwell|feel(?:ing|s)? (?:very |so |really )?(?:bad|ill|sick|unwell|terrible|awful)|(?:is|am|very|got) (?:very |so |really )?(?:sick|ill)|(?:very|so|too) weak|(?:cannot|can'?t|can not|unable to) (?:stand|get) up|(?:condition|health) is (?:very )?(?:bad|poor|not good))\b/i.test(denied(en))) return { problem: 'other', topic: '', en };
  if (/\b(?:too many|wrong) (?:of )?(?:my |his |her |the )?(?:pills?|tablets?|medicines?|medications?|drugs?)\b/i.test(en)) return { problem: 'other', topic: 'Medicines', en };
  if (/\b(?:(?:have|has|got|caught|with) (?:a |an? bad |the )?(?:cold|flu|infection)|(?:forgot|left|lost|need|out of|without|missed)\b.*\b(?:pills?|tablets?|medicines?|medications?))\b/i.test(en)) return { problem: 'other', topic: /cold|flu/i.test(en) ? 'Common Cold' : /infection/i.test(en) ? 'Infections' : 'Medicines', en };
  try { const topic = await searchHealth(denied(en)); return topic ? { problem: 'other', topic, en } : { problem: null, en, ...(question(en) && { off: 'other' }) }; }
  catch (e) { console.log('health search failed:', e.message); return { problem: null, en }; }
}

function serveFile(res, pathname) {
  const file = path.join(PUB, PAGES[pathname] || path.normalize(decodeURIComponent(pathname)).replace(/^([/\\])+/, ''));
  if (!file.startsWith(PUB + path.sep)) return send(res, 404, { error: 'not found' });
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, { error: 'not found' });
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  for (const k in SAFE) res.setHeader(k, SAFE[k]);
  if (req.headers['x-forwarded-proto'] === 'https') res.setHeader('strict-transport-security', 'max-age=31536000');
  handle(req, res).catch(e => { // one bad message must never stop the server
    console.log('bad request:', e.message);
    if (!res.headersSent) send(res, 400, { error: 'bad request' }); else res.end();
  });
}).listen(PORT, () => console.log(`Najda Live on http://localhost:${PORT}  (driver: /driver, hospital: /hospital, PIN ${PIN === '8591' ? 'built-in default' : 'set'})`));
server.headersTimeout = 20000; server.requestTimeout = 60000; // slow senders cannot hold connections open
if (PIN === '8591' && process.env.RENDER) console.log('WARNING: DEMO_PIN is not set, so the built-in PIN from server.js is used. Set a long DEMO_PIN in Render > Environment.');

async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  if (!p.startsWith('/api/') && p !== '/events') {
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'not allowed' });
    return serveFile(res, p);
  }
  if (locked(req)) return send(res, 429, { error: 'too many wrong PINs, wait 10 minutes' });
  if (!okPin(req, url)) { wrongPin(req); return send(res, 401, { error: 'wrong PIN' }); }
  // Per-address limits, and a shared hourly cap on the paid voice services.
  const kind = p === '/api/requests' ? 'requests' : p.startsWith('/api/requests/') ? 'status' : p.slice(5);
  if (!local(req) && ((LIMITS[kind] && over(kind + ' ' + ipOf(req), ...LIMITS[kind])) || (PAID[kind] && over(kind + ' *', ...PAID[kind])))) return send(res, 429, { error: 'too many requests, wait a minute' });

  if (p === '/events') {
    const ip = ipOf(req), mine = streams.get(ip) || 0;
    if (!local(req) && (clients.size >= MAX_STREAMS || mine >= MAX_STREAMS_EACH)) return send(res, 429, { error: 'too many screens' });
    streams.set(ip, mine + 1);
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive', 'x-accel-buffering': 'no' });
    res.write(`event: state\ndata: ${state()}\n\n`); // full state so late joiners catch up
    const beat = setInterval(() => res.write('event: ping\ndata: 1\n\n'), 10000); // keeps proxies (Render) from closing the stream and tells the screens it is alive
    clients.add(res);
    req.on('close', () => { clearInterval(beat); clients.delete(res); const n = (streams.get(ip) || 1) - 1; if (n > 0) streams.set(ip, n); else streams.delete(ip); });
    return;
  }
  if (p === '/api/ping' && req.method === 'GET') return send(res, 200, { ok: true });
  if (p === '/api/say' && req.method === 'GET') return say(res, url.searchParams.get('lang'), url.searchParams.get('hospital'));
  if (p === '/api/stt') {
    if (req.method !== 'GET' && !/^(audio|video)\//.test(req.headers['content-type'] || 'audio/webm')) return send(res, 415, { error: 'audio only' });
    return stt(req, res, url.searchParams.get('lang'));
  }

  let body;
  try { body = await readBody(req); } catch { return send(res, 400, { error: 'bad body' }); }

  if (p === '/api/requests' && req.method === 'POST') {
    const r = clean(body);
    if (!r) return send(res, 400, { error: 'invalid request' });
    const twin = r.key && requests.find(x => x.key === r.key); // the kiosk sends again when an answer got lost
    if (twin) return send(res, 200, { id: twin.id });
    requests = [r, ...requests];
    while (requests.length > 50) { // forget finished trips first, never a waiting patient (until 200)
      const old = requests.findLastIndex(x => x.status === 'arrived');
      if (old < 0 && requests.length <= 200) break;
      requests.splice(old < 0 ? requests.length - 1 : old, 1);
    }
    broadcast();
    send(res, 200, { id: r.id });
    // Translate the pilgrim's words for the driver (Arabic) and the hospital (English), then update everyone.
    // "translated" means the server has finished trying; a screen still missing its text then translates it itself (live.js).
    [r.words_ar, r.words_en] = await Promise.all([translate(r.words, 'ar', r.lang), translate(r.words, 'en', r.lang)]);
    r.translated = true;
    broadcast();
    return;
  }
  if (p === '/api/lookup' && req.method === 'POST') return send(res, 200, await lookup(body));
  if (p === '/api/factors' && req.method === 'POST') return send(res, 200, { factors: factorsOf(String(body.text || '').slice(0, 500)) });
  const m = p.match(/^\/api\/requests\/([\w-]+)$/);
  if (m && req.method === 'POST') {
    const r = requests.find(x => x.id === m[1]);
    if (!r) return send(res, 404, { error: 'unknown request' });
    if (body.ready === true) { r.ready = true; r.times.ready = Date.now(); }
    else if (STATUS.includes(body.status)) {
      if (STATUS.indexOf(body.status) !== STATUS.indexOf(r.status) + 1) return send(res, 409, { error: 'out of order' }); // one step forward only
      r.status = body.status; r.times[body.status] = Date.now(); }
    else return send(res, 400, { error: 'bad status' });
    broadcast();
    return send(res, 200, { ok: true });
  }
  send(res, 404, { error: 'not found' });
}
