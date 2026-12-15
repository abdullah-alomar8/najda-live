# Security

Najda is a student science-fair demo, not a real medical service. Full disclaimer, terms, rules of conduct and privacy: `/legal` on the live site (`public/legal.html`).

## Reporting a problem

Please report security problems privately: use **Security → Report a vulnerability** on this GitHub repository if it is available. Otherwise open an issue that only says "security report, please contact me", without the details. Please do not test attacks against the live site.

## What the app does to protect itself

- **PIN:** every API call and the live stream need the demo PIN. It is compared in constant time. 10 wrong PINs from one address block that address for 10 minutes; 100 wrong PINs from everyone together block the API for 10 minutes.
- **Rate limits per address, per minute:** 10 new requests, 20 voice recordings, 60 lookups, 60 spoken messages, 60 status changes, 10 live screens. Paid services (ElevenLabs, Groq) also have a shared cap of 300 uses an hour, so nobody can spend the whole credit.
- **Browser rules on every page:** a content security policy (only this site's scripts; fonts from Google Fonts; translation calls only to Google Translate and MyMemory), no framing by other sites, `nosniff`, no referrer, microphone allowed only on this site, HTTPS enforced (HSTS) behind Render.
- **Input checks:** every request is checked against fixed lists (language, problem, hospital, body parts); text is length-limited; hidden control and text-direction characters are removed; patients' words are shown with `textContent`, never as HTML; uploads are size-limited (10 KB JSON, 4 MB audio, audio types only).
- **Files:** only files inside `public/` are served; only GET and HEAD.
- **Slow connections** are cut after 20 seconds of headers or 60 seconds of upload.
- **Keys** (`ELEVENLABS_API_KEY`, `GROQ_API_KEY`) stay on the server, in Render's environment settings. They are never sent to the browser or stored in the repository.

## Things to set on Render

- `DEMO_PIN`: use a long PIN (8 or more digits; the PIN box on phones shows a number pad). The built-in PIN in `server.js` is temporary and public, because the code is public; the server prints a warning if it is used on Render.

## Known limits

- One shared PIN for every screen: anyone with it can see all requests and move any trip forward.
- Requests are kept in memory only and vanish on restart (on purpose: no patient data is stored).
- The live stream sends the PIN in its address (browsers cannot add headers to it), so it can appear in Render's request logs.
