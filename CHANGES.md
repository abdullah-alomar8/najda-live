# What changed (12 December 2026)

A plain-English summary. The newest update is first.

## Update 2: voice and the new kiosk

### Why you could not speak to the app

The kiosk had nothing that could turn speech into text. The server has no ElevenLabs key, and the Chrome on the kiosk laptop does not offer its own speech recognition. The button failed without saying why.

### Voice now works without a key

- The kiosk can run a free speech model (Whisper) on the laptop itself. Recordings stay on the laptop.
- **Set it up once:** tap **Set up voice** at the bottom of the start screen. It downloads up to 1.4 GB, then loads by itself every time after that.
- Tap a language arch and speak, or tap the big button and it works out the language.
- If the microphone is blocked or silent, the kiosk now says so.
- Spoken health answers ("I have diabetes") are understood directly in all 8 languages, without a translation service.
- Ticked health answers stay on screen for 3.5 seconds. Touch one to correct it.

### New kiosk design, based on المسجد النبوي

The start screen shows the Green Dome, minarets, courtyard umbrellas and striped arches. Each language has its own arch. It is a daytime scene by day and lit at night. The speaking panel inside is an arch too.

### What was tested

Spoken test sentences were played into the kiosk's microphone code, on a laptop with an NVIDIA RTX 3050:

| | Result |
|---|---|
| English, Arabic, Urdu, Indonesian, Hindi, Turkish, Bengali | All 3 problems and the health answer understood, both ways of starting |
| Persian | Existing Persian clips were written down correctly, but no spoken problem was tested |
| Waiting time | About 5 to 10 seconds from tap to answer, including the speaking |

Also passed: the server tests, the full trip between the three screens, 168 typed sentences, and accessibility checks in light and dark.

### Good to know

- The test voices were computer voices in a quiet setting. Real people and crowd noise will be harder.
- **Urdu and Hindi sound alike.** With the big button, Urdu may show up in Hindi. Tapping the اردو arch avoids this.
- **Bengali** is understood, but its spelling on screen is rough.
- **Laptops without a suitable graphics card** use a smaller model. It did well in English, but made mistakes in Arabic and other languages. Use ElevenLabs there.

## Update 1: fixes and first restyle

1. The driver gets the patient's words in Arabic, even when the translation services refuse the server.
2. The kiosk no longer resets while a patient is waiting.
3. The hospital screen warns you when its filter hides a patient.
4. "Please have a translator ready" no longer appears for English speakers.
5. The hospital sentence reads in the right direction in Arabic, Persian and Urdu.
6. The server test no longer crashes on Windows.
7. New look on all three screens, with light and dark modes.

## Not tested yet

- A real person speaking into the real microphone.
- The ElevenLabs voice.
- Real phones and tablets, including their sounds.

## Before judging

1. On the kiosk laptop, tap **Set up voice** the day before, on good Wi-Fi. Use the same Chrome profile and web address on the day.
2. Say one sentence in each language you plan to show.
3. Set your own `DEMO_PIN` in Render. If it is not set, the PIN is `1234`, which anyone can read in the README.
4. Open the site 2 to 3 minutes early so it can wake up.
5. Set the hospital tablet to **All**.
