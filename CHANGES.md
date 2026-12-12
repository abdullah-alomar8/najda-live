# What changed (12 December 2026)

A plain-English summary. The newest update is first.

## Update 2: voice and the new kiosk

### Why you could not speak to the app

Nothing could turn speech into text. The server has no speech key, and the Chrome on the kiosk laptop does not offer its own speech recognition. The button failed without saying why.

### Voice now runs through the server

- Nothing to install or download. The kiosk records, and the server gets the text from a speech service.
- It needs one key in Render: `ELEVENLABS_API_KEY` (set on 12 December) or `GROQ_API_KEY`. Without one, the start screen says voice is off.
- Tap a language arch and speak, or tap the big button to have the language detected.
- When the big button is unsure of the language, the server listens to the recording again in the likely languages and compares the results. If it is still unsure, the likely arches light up and one tap picks; the words are kept. With no tap, it continues with its best guess after 10 seconds.
- It knows everyday ways to say something hurts ("my head hurts", "رأسي يؤلمني") in all 8 languages. Headache, body pain and "other health problem" are new problem types. A headache alone is no longer called a possible stroke.
- Words it still does not know are translated to English and checked again, then searched in MedlinePlus, the free health site of the US National Library of Medicine. The kiosk shows what it understood, and the hospital sees the topic marked as not a diagnosis. Unrelated results and cancer topics are ignored.
- Spoken Hindi and Urdu sound almost the same, so it always asks between those two.
- If the microphone is blocked or silent, the kiosk says so.
- Spoken health answers ("I have diabetes") are understood directly in all 8 languages, without a translation service.
- Ticked health answers stay on screen for 3.5 seconds. Touch one to correct it.

An earlier version ran a speech model inside the browser. It needed a 1.4 GB download, so it was removed.

### New kiosk design, based on المسجد النبوي

The start screen shows the Green Dome, minarets, courtyard umbrellas and striped arches. Each language has its own arch. It is a daytime scene by day and lit at night. The speaking panel inside is an arch too.

### What was tested

- Recording, sending, language choice, health answers and error messages, in 7 languages, with a stand-in for the speech service.
- The server tests, the full trip between the three screens, 168 typed sentences, and accessibility checks in light and dark.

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
- The Groq option.
- Real phones and tablets, including their sounds.

## Before judging

1. Check that your ElevenLabs account still has credits. Voice stops without them.
2. Say one sentence in each language you plan to show.
3. Set your own `DEMO_PIN` in Render. If it is not set, the PIN is `1234`, which anyone can read in the README.
4. Open the site 2 to 3 minutes early so it can wake up.
5. Set the hospital tablet to **All**.
