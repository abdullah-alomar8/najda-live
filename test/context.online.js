// Batches 5 to 11 the way the real kiosk does it: what it cannot place itself goes to the server's lookup
// (translation and health search), so this needs internet. Run: node test/context.online.js [batch numbers]
const path = require('path'), { spawn } = require('child_process'), decide = require('./context.test.js'), P = 3968;
(async () => {
  const srv = spawn(process.execPath, [path.join(__dirname, '../server.js')], { env: { ...process.env, PORT: P, DEMO_PIN: '2468', GROQ_API_KEY: '', ELEVENLABS_API_KEY: '' }, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 900));
  let bad = 0, n = 0;
  for (const b of process.argv.slice(2).length ? process.argv.slice(2) : [5, 6, 7, 8, 9, 10, 11]) for (const [want, lang, s] of require('./context' + b)) {
    n++; let got = decide(s), en = '';
    if (got === 'ask') { const d = await fetch('http://localhost:' + P + '/api/lookup', { method: 'POST', headers: { 'x-pin': '2468', 'content-type': 'application/json' }, body: JSON.stringify({ text: s, lang }) }).then(r => r.json()); got = d.problem || (d.off ? 'off:' + d.off : 'ask'); en = d.en || 'no translation'; }
    if (!want.split('|').includes(got)) { bad++; console.log('MISS ' + b + ' ' + lang + ' "' + s + '" -> ' + got + (en && ' (' + en + ')') + ', want ' + want); }
  }
  console.log(bad ? bad + ' wrong of ' + n : 'ONLINE CONTEXT ALL PASS (' + n + ')'); srv.kill(); process.exit(bad ? 1 : 0);
})();
