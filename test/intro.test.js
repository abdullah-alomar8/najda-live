// Names and ages from introductions, in 8 languages. A wrong name or age is worse than none. Run: node test/intro.test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const { CASES } = require('./cases');
const { intro, match, onlyIntro } = vm.runInNewContext(['data.js', 'body.js', 'intro.js'].map(f => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8')).join('\n') + ';({ intro, match, onlyIntro })', { cur: 'en' });
let bad = 0; const check = (ok, m) => { if (!ok) { bad++; console.log('FAIL', m); } };
const show = p => p ? `${p.name}|${p.age || ''}${p.other ? '|other' : ''}${p.need ? '|need' : ''}` : 'null';

const YES = { // text: name|age
  'Hi, my name is Ahmed and my age is 45.': 'Ahmed|45', 'hi my name is ahmed and my age is 45': 'ahmed|45', "Hello, I'm Sara, I'm 30 years old and I fell on the stairs": 'Sara|30',
  'My name is Muhammad Ali Khan and I have chest pain': 'Muhammad Ali Khan|', 'My name is John my chest hurts': 'John|', 'I am sixty-five years old and I feel dizzy': '|65', 'my name is Omar, forty five years old': 'Omar|45',
  'My name is Sara and my father collapsed': 'Sara||other', "My son's name is Yusuf, he is 8 years old and he has a fever": 'Yusuf|8', 'His name is Ali and he is 70': 'Ali|70', 'I am Budi, 33': 'Budi|',
  'مرحبا، اسمي أحمد وعمري 45 سنة': 'أحمد|45', 'اسمي فاطمة صدري يؤلمني': 'فاطمة|', 'أنا اسمي عبد الله وعمري ٦٢': 'عبد الله|62', 'أنا خالد وعمري 30 سنة ورأسي يؤلمني': 'خالد|30', 'اسمي أحمد وعمري خمسة وأربعون سنة': 'أحمد||need', 'ابني سقط، اسمه يوسف وعمره 7 سنوات': 'يوسف|7',
  'سلام، اسم من رضا است و سنم ۵۰ سال است': 'رضا|50', 'اسمم مریم است، ۳۵ سالمه': 'مریم|35', 'من ۴۰ ساله هستم': '|40',
  'میرا نام عائشہ ہے اور میری عمر 28 سال ہے': 'عائشہ|28', 'میں 60 سال کا ہوں': '|60',
  'Halo, nama saya Budi Santoso, umur saya 52 tahun': 'Budi Santoso|52', 'Nama saya Siti dan saya berusia 41 tahun, kepala saya sakit': 'Siti|41',
  'नमस्ते, मेरा नाम राहुल है और मेरी उम्र 33 साल है': 'राहुल|33', 'मैं 70 साल का हूँ': '|70', 'Merhaba, benim adım Mehmet, 64 yaşındayım': 'Mehmet|64', 'Adım Ayşe ve yaşım 29': 'Ayşe|29',
  'আমার নাম রহিম এবং আমার বয়স ৫৫ বছর': 'রহিম|55', 'আমার নাম করিম, আমার বয়স 40': 'করিম|40' };
for (const s in YES) check(show(intro(s)) === YES[s], `"${s}" -> ${show(intro(s))}, want ${YES[s]}`);

const NONE = ["I'm 5 months pregnant", 'I am 20 weeks pregnant', "I'm diabetic", 'I am Muslim', 'I am Indonesian', 'I have had diabetes for 20 years', 'I fell 10 minutes ago', 'call me an ambulance', 'I am not feeling well', 'What is your name?', 'ما اسمك', 'أنا مريض', 'عندي سكري منذ 10 سنوات',
  '۱۰ ساله که دیابت دارم', 'مجھے 10 سال سے شوگر ہے', 'saya sakit sudah 3 hari', 'Adım atamıyorum', 'मुझे 10 साल से शुगर है', '10 yıldır şeker hastasıyım', "I'm 100% sure", 'my name is not important', 'I am 2 km away', 'where is gate 21'];
for (const s of NONE) check(intro(s) === null, `"${s}" -> ${show(intro(s))}, want null`);
for (const [k, ...t] of CASES) for (const s of t) { const p = intro(s); if (p) check(match(p.rest) && match(p.rest).k === match(s).k, `"${s}" (${k}) changes with its introduction removed: ${show(p)} / ${p.rest}`); }

// The introduction alone is not a request; with a problem it is.
for (const s of ['Hi, my name is Ahmed and my age is 45.', 'مرحبا، اسمي أحمد وعمري 45 سنة', 'नमस्ते, मेरा नाम राहुल है और मेरी उम्र 33 साल है', 'Merhaba, benim adım Mehmet, 64 yaşındayım', 'আমার নাম রহিম এবং আমার বয়স ৫৫ বছর', 'Halo, nama saya Budi Santoso, umur saya 52 tahun', 'میرا نام عائشہ ہے اور میری عمر 28 سال ہے', 'سلام، اسم من رضا است و سنم ۵۰ سال است']) { const p = intro(s); check(!match(p.rest) && onlyIntro(p.rest), `only an introduction: "${s}" rest "${p.rest}"`); }
for (const [s, k] of [["Hello, I'm Sara, I'm 30 years old and I fell on the stairs", 'injury'], ['My name is John my chest hurts', 'cardiac'], ['اسمي فاطمة صدري يؤلمني', 'cardiac'], ['Nama saya Siti dan saya berusia 41 tahun, kepala saya sakit', 'headache']]) { const m = match(intro(s).rest); check(m && m.k === k, `"${s}" -> ${m && m.k}, want ${k}`); }
console.log(bad ? bad + ' FAILED' : 'INTRO ALL PASS'); process.exit(bad ? 1 : 0);
