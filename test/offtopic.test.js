// Unrelated questions get one sentence; anything that could be a health problem never does. Run: node test/offtopic.test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const { CASES } = require('./cases');
const { match, off, question, offText, OFF, LANGS } = vm.runInNewContext(['data.js', 'body.js'].map(f => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8')).join('\n') + ';({ match, off, question, offText, OFF, LANGS })', { cur: 'en' });
let bad = 0; const check = (ok, m) => { if (!ok) { bad++; console.log('FAIL', m); } };
const answer = s => match(s) ? 'health:' + match(s).k : off(s) || (question(s) ? 'other' : null);

const UNRELATED = { gate: ['Where is the gate?', 'which gate is this', 'أين الباب؟', 'وين البوابة', 'دروازه کجاست؟', 'گیٹ کہاں ہے؟', 'Di mana gerbangnya?', 'गेट कहाँ है?', 'Kapı nerede?', 'গেট কোথায়?'],
  other: ['Where is the toilet?', 'أين الحمام؟', 'دستشویی کجاست؟', 'باتھ روم کہاں ہے؟', 'Toilet di mana?', 'शौचालय कहाँ है?', 'Tuvalet nerede?', 'টয়লেট কোথায়?', 'where can I buy food', 'how do I get to the hotel', 'What is the capital of France?', 'when does the museum open'],
  time: ['What time is it?', 'كم الساعة؟', 'ساعت چند است؟', 'کتنے بجے ہیں؟', 'Jam berapa sekarang?', 'कितने बजे हैं?', 'Saat kaç?', 'কয়টা বাজে?'],
  who: ['Who are you?', 'Hello', 'من أنت؟', 'شكراً', 'آپ کون ہیں؟', 'Siapa kamu?', 'आप कौन हैं?', 'Sen kimsin?', 'আপনি কে?'],
  hospital: ['Where is the hospital?', 'I need a doctor', 'أين المستشفى؟', 'بیمارستان کجاست؟', 'ہسپتال کہاں ہے؟', 'Di mana rumah sakit?', 'अस्पताल कहाँ है?', 'Hastane nerede?', 'হাসপাতাল কোথায়?'],
  number: ['What is the ambulance number?', 'ما رقم الإسعاف؟', 'Nomor ambulans berapa?'], lost: ['I lost my phone', 'My son is lost', "I can't find my wife"] };
for (const k in UNRELATED) for (const s of UNRELATED[k]) check(answer(s) === k, `"${s}" -> ${answer(s)}, want ${k}`);

// Never brushed off. Not understood (null) is fine: the kiosk then searches for it or asks again.
const HEALTH = ['there is blood when I go to the toilet', 'I keep going to the bathroom', 'I lost a lot of blood', 'I lost my vision', 'he lost his balance', 'I lost my insulin', 'I lost feeling in my hand', 'my father is dying at the gate', 'someone is dying at gate 5', 'I feel strange near the gate', 'what should I do he is not moving',
  "I can't move", 'what is wrong with me', 'what is happening to me', 'who can help me', 'how do I stop the bleeding', 'can I take my medicine', 'I feel sick after the food', 'I fell at the door', 'my chest hurts where is the gate', 'صدري يؤلمني عند الباب', 'أشعر بشيء غريب عند البوابة', 'أنا مريض عند الباب', 'گیٹ پر میری طبیعت خراب ہے میں بیمار ہوں', 'Kapıda düştüm', 'kendimi kötü hissediyorum kapıdayım', 'saya merasa aneh di gerbang', 'गेट पर खून है', 'গেটে রক্ত'];
for (const s of HEALTH) { const a = answer(s); check(a === null || a.startsWith('health:'), `"${s}" must not be brushed off, got ${a}`); }
for (const [k, ...t] of CASES) for (const s of t) check((answer(s) || '').startsWith('health:'), `"${s}" (${k}) -> ${answer(s)}`);
for (const k in OFF) for (const l of LANGS) check(OFF[k].length === 8 && !/undefined|\{t\}/.test(offText(k, l, '10:30')), `text ${k} ${l}`);
console.log(bad ? bad + ' FAILED' : 'OFF-TOPIC ALL PASS'); process.exit(bad ? 1 : 0);
