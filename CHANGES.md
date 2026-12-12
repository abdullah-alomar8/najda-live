# What changed (12 December 2026)

A plain-English summary of this update.

## Problems fixed

1. **The driver now gets the patient's words in Arabic.**
   On the live site, the words stayed in English. The free translation services work from a normal computer, so they are probably refusing Render's shared address. Now, if the server gets no translation, the driver's phone and the hospital's tablet ask for it themselves. If that fails too, the driver sees the original words and a short note in Arabic.

2. **The kiosk no longer resets while a patient is waiting.**
   An old 90-second timer sent the kiosk back to the start screen even if nobody had picked the patient up. It is gone. The kiosk now waits for pickup, then resets after 2 minutes without a touch.

3. **The hospital screen warns you about hidden patients.**
   If the tablet is set to Hospital A and a patient is going to Hospital C, a notice says so. Tap it to show everyone.

4. **"Please have a translator ready" no longer appears for English speakers.**

5. **The hospital sentence now reads in the right direction** in Arabic, Persian and Urdu.

6. **The server test no longer crashes at the end on Windows.**

## New look

- **All screens:** deep green, a pattern of eight-pointed stars, and gold for what happens next. Headings use a bolder font that suits both Arabic and English. Light and dark modes are both updated.
- **Kiosk:** bigger start button and larger text. Speaking and typing sit side by side. The trip status runs across the top, with the result in two columns below it.
- **Driver phone:** pickup and destination stand out, and the main button stays on screen while you scroll.
- **Hospital tablet:** larger numbers, and the "very high urgency" box turns red when someone needs it.

## What was tested

Tested on a computer running the project locally, in Chrome:

- The full trip from kiosk to driver to hospital.
- 168 example sentences across the 8 languages.
- Translation with the server's own access blocked on purpose.
- Automatic accessibility checks (WCAG A and AA) in light and dark.
- Phone, tablet and laptop screen sizes.

## Not tested yet

- This version on the live Render site.
- A real microphone and the ElevenLabs voice.
- Real phones and tablets, including their sounds.

## Before judging

1. Set your own `DEMO_PIN` in Render. If it is not set, the PIN is `1234`, which anyone can read in the README.
2. Add `ELEVENLABS_API_KEY` in Render for the full voice feature.
3. Open the site 2 to 3 minutes early so it can wake up.
4. Set the hospital tablet to **All**.
5. Send one request in another language and check that the driver sees Arabic.
