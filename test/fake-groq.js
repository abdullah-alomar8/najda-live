// Stands in for Groq in tests (loaded with node -r), so they need no key and no internet.
// Answers with what it was sent: the recording's own bytes as text, plus the model and language it was asked for.
const real = globalThis.fetch;
globalThis.fetch = async (url, o) => {
  if (!String(url).startsWith('https://api.groq.com/')) return real(url, o);
  if (o.headers.authorization !== 'Bearer test-key') return Response.json({ error: { message: 'Invalid API Key' } }, { status: 401 });
  const f = o.body.get('file');
  const text = await f.text();
  if (text.startsWith('fail')) return Response.json({ error: { message: 'busy' } }, { status: 429 });
  return Response.json({ text: ` ${text} [${f.name} ${o.body.get('model')} ${o.body.get('language') || 'detect'}] `, language: o.body.get('language') ? 'Urdu' : 'Arabic' });
};
