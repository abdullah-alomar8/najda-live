# Najda Live

> **Student science-fair demo, not a real medical or emergency service.** It is not connected to any hospital, the Ministry of Health or any government body. In a real emergency call 997 or 911. Full disclaimer, terms of use, rules of conduct and privacy: [`/legal`](public/legal.html). Security: [SECURITY.md](SECURITY.md). For judges: [`/results`](public/results.html). Before the fair: [FAIR-DAY.md](FAIR-DAY.md).

Three screens that talk to each other in real time:

| Device | URL | Language |
|---|---|---|
| Kiosk (laptop) | `/` | the pilgrim's language (8 languages) |
| Driver (phone) | `/driver` | Arabic |
| Hospital (tablet) | `/hospital` | English |

The pilgrim speaks or types at the kiosk. The driver phone beeps and reads the request out in Arabic. The hospital sees the full briefing. Every step (accepted, picked up, arrived, bed ready) shows up live on the kiosk in the pilgrim's language.

Uses plain Node 20 with no packages to install. Requests are kept in memory and cleared on restart (about 50 are kept, and finished trips are dropped first).

Independent student project. Not affiliated with the Ministry of Health or any health app. Simulation with sample data.

---

## Option A: Render (free, https, works anywhere)

1. Put this folder in a GitHub repo (github.com → New repository → upload these files).
2. Go to render.com → **New → Blueprint** and pick the repo. It reads `render.yaml`.
3. When it asks for `DEMO_PIN`, type a long PIN (8 or more digits is safest). If you leave it empty, the built-in PIN from `server.js` is used, which anyone who reads the code can see.
4. Wait for "Live". Your URL looks like `https://najda-live-xxxx.onrender.com`.
5. On the kiosk laptop, open that URL in **Chrome**. Open **Demo panel** and scan the two QR codes with the phone and the tablet. Enter the PIN once on each device.

**Before judging:** the free plan sleeps after 15 minutes idle and takes about 1 minute to wake. Open the URL 2–3 minutes before judges arrive, and keep the hospital tab open so it stays awake.

## Voice (speech to text)

The kiosk records the pilgrim and sends the recording to the server. The server passes it to a speech service and gets the text back. Nothing is installed on the kiosk. The server needs **one** key:

| Env var | Service |
|---|---|
| `GROQ_API_KEY` | Groq, running Whisper large v3. Get a key at console.groq.com → API Keys. |
| `ELEVENLABS_API_KEY` | ElevenLabs. The key needs the Speech to Text permission. Used first if both are set. |

To add it: Render dashboard → najda-live → **Environment** → add the variable → save and deploy. Never put a key in the code or in GitHub.

Without a key, the start screen says voice is off, unless Chrome offers its own recognition. Typing and the example sentences always work.

## Translation

The server translates the pilgrim's words to Arabic for the driver and English for the hospital. It uses Google's free endpoint, with MyMemory as a backup; neither needs a key. These services can refuse Render's shared address, so if the server gets no answer, the driver phone and hospital tablet each ask the same services themselves. If that fails too, the original words still show.

## Option B: Laptop backup (no internet needed, except for voice and translation)

1. Install Node 20+ from nodejs.org.
2. In this folder run:
   ```
   node server.js
   ```
   To set your own PIN: `DEMO_PIN=4826 node server.js` (Windows PowerShell: `$env:DEMO_PIN=4826; node server.js`).
3. Turn on the laptop's **mobile hotspot** and join it with the phone and the tablet.
4. Find the laptop's IP address (Windows: `ipconfig`; Mac: System Settings → Wi-Fi → Details). It looks like `192.168.137.1`.
5. Kiosk: open `http://localhost:3000` in Chrome on the laptop. Use **localhost** so the microphone works.
6. Phone: `http://LAPTOP-IP:3000/driver`. Tablet: `http://LAPTOP-IP:3000/hospital`.
   (The QR codes in the kiosk's Demo panel show `localhost`, which won't work from the other devices, so type these addresses instead.)
7. If Windows asks about the firewall, click **Allow**.

## Demo flow

Before you start, set the hospital tablet to **All**. If it is set to one hospital, a notice tells you when a patient is going to another one.

1. Kiosk: tap a language arch and speak, or tap the big button to have the language detected. If it does not know the words, it translates them and searches MedlinePlus. It stops listening when you go quiet, then asks the health question out loud. Answer by voice (or say no).
   For pain, falls, burns and broken bones it first shows a body picture: tap where it hurts. "Show where it hurts" opens it without any words.
2. Phone: beep, then Arabic voice. Tap **قبول الطلب** → **تم استلام المريض** → **وصلنا إلى المستشفى**.
3. Tablet: the card appears with urgency, health factors and alerts. Tap **Mark bed ready**.
4. Kiosk: the tracker ticks through every step in the pilgrim's language.

Tip: tap anywhere on the driver phone once at the start so the browser allows the beep.

## Notes

- The microphone needs https or localhost.
- If voice fails, the Render log says why (look for `speech service refused`).
- The kiosk returns to the start screen after 2 minutes untouched, unless a patient is still waiting for pickup. The A+ button enlarges text until the next reset.
- Styles: `public/theme.css` holds the shared colors and fonts; `kiosk.css`, `driver.css` and `hospital.css` hold each screen's layout.
- One theme that follows Madinah time: dark from Maghrib, light from Fajr (Umm al-Qura 18.5°), worked out offline in `public/theme.js`. Add `?theme=dark` or `?theme=light` to a page URL to force one.
- `public/body.js` holds the body picture and the names of the parts in 8 languages. The server only accepts parts listed there.
- Trip status only moves one step forward (accepted, picked up, arrived); anything else gets 409.
- Requests live in memory: a restart or Render's free-plan sleep clears them.
- Spoken questions are ElevenLabs clips in `public/audio/`. The "help is coming" message is made by the server (`/api/say`) with `ELEVENLABS_API_KEY` and kept in memory. If one fails to play, the browser's own voice is used instead.
- Tests: `node test/server.test.js` (API). `node test/e2e.test.js` needs Playwright.
