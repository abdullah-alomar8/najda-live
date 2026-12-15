# Fair-day checklist

## The day before

- [ ] **PIN:** set your own `DEMO_PIN` in Render → najda-live → Environment (8+ digits). Write it on paper, not in the code.
- [ ] **ElevenLabs credit:** log in at elevenlabs.io and check you have credit left. Without it the mic falls back to Chrome's own speech recognition, which is weaker.
- [ ] **Practice the demo** at least twice, start to finish, on the real laptop, phone and tablet.
- [ ] **Charge** the laptop, phone and tablet. Bring chargers and a power strip.
- [ ] **Chrome on every device**, updated. On the laptop, allow the microphone for the site when asked (the first tap on the start screen asks).
- [ ] **Download the backup:** the project folder (or the GitHub zip) on the laptop, with Node.js installed, for plan B below.
- [ ] Ask a friend to try 5 sentences in their own language, by voice. Note anything it gets wrong.

## 30 minutes before judges

1. Open `https://najda-live.onrender.com` on the laptop. The free plan sleeps after 15 minutes, so the first load can take about a minute. That's normal.
2. Open **Demo panel** (bottom of the kiosk screen after choosing a language) and scan the two QR codes with the phone (driver) and tablet (hospital). Enter the PIN on each.
3. Send one test request ("my chest hurts") and check it appears on the phone and tablet within a few seconds. Then finish the trip on the phone so the list is clean.
4. Keep the hospital tablet on the page: it keeps the server awake.
5. Press the full-screen button on the kiosk. Let it rest on the star screen; a tap wakes it.
6. Turn the laptop volume up (the kiosk speaks) and the phone volume up (the driver gets an alert sound).

## The demo, in 2 minutes

1. **Tap the star:** the arches light up and the microphone appears. Each arch says "speak" in its language.
2. **Speak** (or tap a language arch): "My father fell and hit his head and he is bleeding."
3. Show it **asks where it hurts** and about health conditions, then **sends help**.
4. Show the **driver phone** (Arabic) and **hospital tablet** (English) updating live.
5. Try a **different language** (an Arabic or Urdu sentence), and an **unrelated question** ("Where is gate 21?").
6. Open `/results` to show **how it works and the test results**.

## Plan B: the internet is bad

- **Run it on the laptop:** open PowerShell in the project folder and run `node server.js` (to use a PIN, first `$env:DEMO_PIN="your PIN"`). Open `http://localhost:3000`.
- **Connect the phone and tablet** to the laptop's hotspot (Windows: Settings → Network & internet → Mobile hotspot). If Windows asks whether Node.js may use the network, allow it on private networks.
- On the phone open `http://192.168.137.1:3000/driver`, on the tablet `http://192.168.137.1:3000/hospital` (192.168.137.1 is the usual address of a Windows hotspot; `ipconfig` shows it). Don't use the QR codes here: they point to "localhost", which only works on the laptop itself.
- Without internet, voice and translation do not work. **Typing and the example sentences still do**, and the kiosk still understands all 8 languages on its own.

## If something goes wrong

| Problem | Fix |
|---|---|
| "No connection to the server" | Wait a minute (Render waking up), then reload. |
| The mic does nothing | Click the lock icon in the address bar → allow Microphone → reload. Or type instead. |
| Wrong PIN box keeps coming back | Enter the PIN again; after 10 wrong tries a device is locked out for 10 minutes. |
| It picked the wrong problem | Say it more simply, or tap where it hurts. Point out that it never brushes off a real problem: it asks again instead. |
| Phone or tablet not updating | Reload the page on that device. |

## If judges ask

- **Is it real?** No, it is a working simulation; no real driver or hospital is connected. See `/legal`.
- **How accurate?** 87% right on the first try on the latest batch it had never seen; 1,176 test sentences pass now. See `/results`.
- **Who checked the medical tips?** Say honestly whether a doctor or nurse has reviewed them yet.
- **What about privacy?** Nothing is stored; requests live in memory and vanish on restart.
- **What's next?** Testing with real voices, a medical review, native speakers checking the translations.
