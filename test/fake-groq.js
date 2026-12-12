// Stands in for Groq in tests (loaded with node -r), so they need no key and no internet.
// Answers with what it was sent: the recording's own bytes as text, plus the model and language it was asked for.
const real = globalThis.fetch;
globalThis.fetch = async (url, o) => {
  if (String(url).startsWith('https://wsearch.nlm.nih.gov/')) { // MedlinePlus health topic search
    const t = new URL(url).searchParams.get('term'), doc = (...n) => '<document rank="0">' + n.map((x, i) => `<content name="${i ? 'altTitle' : 'title'}">${x}</content>`).join('') + '</document>';
    return new Response(t === 'itching pain' ? doc('Throat Cancer', 'Itching Cancer') + doc('Hepatitis A') + doc('&lt;span class="qt0"&gt;Itching&lt;/span&gt;', 'Pruritus') : t === 'bathroom' ? doc('Hepatitis A') : '');
  }
  if (String(url).includes('tl=ur')) return Response.json([[['میرے سینے میں درد ہے']]]); // Hindi letters to Urdu letters
  if (!String(url).startsWith('https://api.groq.com/')) return real(url, o);
  if (o.headers.authorization !== 'Bearer test-key') return Response.json({ error: { message: 'Invalid API Key' } }, { status: 401 });
  const f = o.body.get('file');
  const text = await f.text();
  if (text.startsWith('fail')) return Response.json({ error: { message: 'busy' } }, { status: 429 });
  const lang = o.body.get('language');
  if (text === 'twins') return Response.json({ text: lang === 'ur' ? 'میرے سینے میں درد ہے' : 'मेरे सीने में दर्द है', language: 'Hindi', segments: [{ avg_logprob: -0.1 }] });
  if (text === 'hindi') return Response.json({ text: 'मेरे सीने में दर्द है', language: 'Hindi' }); // Hindi letters even when told Urdu
  if (text === 'same' || text === 'noise') return Response.json({ text: text === 'same' ? 'My chest hurts' : 'zzz', language: lang || 'Welsh', segments: [{ avg_logprob: -2 }] });
  if (text === 'unsure' || text === 'lost') { // heard as Welsh; "unsure" only makes medical sense in Turkish
    if (text === 'unsure' && lang === 'tr') return Response.json({ text: 'Göğsüm ağrıyor', language: 'Turkish', segments: [{ avg_logprob: -0.2 }] });
    return Response.json({ text: 'blah ' + lang, language: lang || 'Welsh', segments: [{ avg_logprob: lang === 'id' ? -0.4 : -0.9 }] });
  }
  return Response.json({ text: ` ${text} [${f.name} ${o.body.get('model')} ${o.body.get('language') || 'detect'}] `, language: o.body.get('language') ? 'Urdu' : 'Arabic' });
};
