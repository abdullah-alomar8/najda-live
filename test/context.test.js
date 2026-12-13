// Runs the sentences in context.js, context2.js, context3.js and context4.js through the same steps as the kiosk. Run: node test/context.test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const { intro, match, off, question, onlyIntro, BODY } = vm.runInNewContext(['data.js', 'body.js', 'intro.js'].map(f => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8')).join('\n') + ';({ intro, match, off, question, onlyIntro, BODY })', { cur: 'en' });
function decide(s) { // same order as run() in index.html
  const it = intro(s), named = it && (it.name || it.age) ? it : null, rest = named ? named.rest : s, m = match(rest);
  if (m) return m.k;
  if (named && onlyIntro(rest)) return 'hello';
  const o = off(rest); if (o) return named && o === 'who' ? 'hello' : 'off:' + o;
  if (rest.split(/\s+/).length < 4 && BODY.guess(rest).hint.length) return 'pain';
  if (question(rest)) return 'off:other'; // the server asks this of the English words, after the health search
  return named ? 'hello' : 'ask';
}
module.exports = decide;
if (require.main === module) {
  let bad = 0; const list = process.argv[2] ? require(path.resolve(process.argv[2])) : ['', 2, 3, 4].flatMap(n => require('./context' + n)) /* context5 also needs the online step */;
  for (const [want, lang, s] of list) { const got = decide(s); if (!want.split('|').includes(got)) { bad++; console.log(`FAIL ${lang} "${s}" -> ${got}, want ${want}`); } }
  console.log(bad ? `${bad} wrong of ${list.length}` : `CONTEXT ALL PASS (${list.length})`); process.exit(bad ? 1 : 0);
}
