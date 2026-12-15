# What changed (12 and 13 December 2026)

A plain-English summary. The newest update is first.

## Update 4: motion and real hospital names (13 December)

- The start screen builds itself: minarets and the Green Dome rise, the courtyard umbrellas open, the arches lift into place. Then clouds drift and birds pass by day, and stars twinkle at night. The gateway says "tap and speak" in each language in turn.
- Tapping a language walks through its arch: it grows to fill the screen and settles as the arch around the microphone. "Start over" goes back the same way. Nothing waits for the animation, and devices set to "reduce motion" skip it.
- Hospitals A, B and C are now Al Haram Hospital, Al Safiyah Health Center and Al Salam Waqf Hospital, shown in each person's language. They are real places near the Prophet's Mosque. Their load and services in Najda are made up, and the screens say so.
- The "help is coming" voice message is now made by the server with ElevenLabs the first time it is needed, because the old recordings said "Hospital A". `ELEVENLABS_VOICE_ID` can change the voice.
- A dead connection is noticed in about 25 seconds. Very long words no longer break the hospital screen.

## Update 3: bug hunt (13 December)

### Server
- Six kinds of broken message could stop the whole server and wipe every request. Three of them did not need the PIN. They are now refused.
- A waiting patient is never pushed off the list by newer ones. Finished trips make room first.
- Arabic and other non-English text can no longer be garbled when a message arrives in pieces.

### Understanding
- When someone names two problems, the more dangerous one wins. "Chest pain and nausea" used to be sent as a stomach problem.
- Words hidden in other words no longer count. "Where is the Haram gate" was read as heat illness.
- Many missing everyday phrases were added: "fainted", "hit her head", "I broke my arm", "دوخة", "غثيان", "لا يستجيب".
- "I don't have diabetes" no longer ticks diabetes.
- `test/tricky.js` holds about 200 such sentences and runs with the server test.

### Kiosk, driver and hospital
- The kiosk only says "help is coming" after the server has the request. If sending fails it says so, keeps trying, and the same request never arrives twice.
- If the server restarts, the kiosk sends its current patient again.
- A late voice answer from one person can no longer tick boxes for the next person.
- Changing the language redraws the question and the result.
- Missing hospital units are named in the person's language.
- Screens notice a dead connection by themselves and reconnect.
- The on-screen note now says that online services process the voice and that the driver and hospitals see the request.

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

## Update 5: the arches bow when you speak

Tap the big microphone and speak. The middle arch glows gold while you talk. Once the kiosk recognises the language, all the arches bow, that language's arch bows lowest, and golden light pours out of it, fills the screen and fades into the kiosk. Tapping a language arch still zooms into it as before.

## Update 6: tap where it hurts, and a new result page

- **Body picture.** "My hand hurts" (or pain, a fall, a burn or a broken bone) now opens a front and back body picture. Parts the person named pulse gold. If they said the side too ("my left knee"), it is already ticked. They tap up to 8 places, or say them.
- **No words needed.** "Show where it hurts" opens the picture straight away.
- **Sent to everyone.** The hospital and the driver see the same body with the places marked red and named. Left and right are always the patient's own.
- **Safer sorting.** Pain plus a tap on the chest is treated as a possible heart problem, and a fall plus a tap on the head as a head injury.
- **Never stuck.** By voice, if nobody touches the picture for about 20 seconds, the kiosk carries on without it.
- **Result page.** One big message ("Help is coming, 3 min") in green, amber or red by urgency, and a cart that drives to the gate and on to the hospital as the driver taps.
- **Microphone.** Gold rings and light grow with how loud the person speaks.
- **Health questions** are picture tiles.
- **Sky.** Dawn, day, sunset, dusk and night follow the sun in Madinah. Add `?sky=sunset` (or dawn, day, dusk, night) to the address to look at one.
- **Sounds.** Soft bells when the arch lights up, when a body part is tapped and when help is confirmed.
- **Driver and hospital screens** use the same striped arches and stone edges as the kiosk.
- The fall and injury tip now says "keep the injured part still" instead of "keep the leg still".

## Update 7: easier to use

- **Kiosk:** a progress bar, and a "Change" button that goes back with the words kept when Najda misunderstood. "None of these" on the health question. Error messages appear at the top. Only the current question is on the screen. On phones the whole body fits and the next button stays in reach.
- **Kiosk laptop:** a full screen button on the start screen, a notice when the server cannot be reached, and "Are you still there?" 20 seconds before it goes back to the start.
- **Driver:** the trip being driven comes first, then the most urgent. Only one order is open, the others are short until tapped.
- **Hospital:** shows how long ago each patient was sent, and fits more on the screen.
- **Driver and hospital:** the screen stays on, a gold bar reminds staff to tap once so the alert sound works, very urgent patients get a longer alert, and the browser tab shows how many are waiting.
- **Colours:** green, amber and red mean medium, high and very high urgency on all three screens.

## Update 8: answers unrelated questions

- If someone asks something that is not a health problem ("Where is the gate?"), the kiosk answers in one sentence in their language, asks what is wrong, and listens again. It does this up to three times in a row, then waits for a tap.
- It knows about: the gate, the time in Madinah, who Najda is, the ambulance number, hospitals and doctors, and lost people or things. Anything else gets "I only help with illness and injuries, so please ask a staff member about that."
- Health problems are always checked first. Words such as blood, sick or dying stop it from being treated as an unrelated question.
- Nothing is sent to the driver or the hospital for an unrelated question.
- New test: `node test/offtopic.test.js`.

## Update 9: names and ages from introductions

- If someone says "Hi, my name is Ahmed and I am 45", the kiosk remembers the name and age and sends them to the hospital. Works in all 8 languages (`public/intro.js`).
- An introduction alone gets "Thank you, Ahmed", then the kiosk asks what is wrong and listens again. The problem can also be in the same sentence.
- The hospital sees the name in English letters and as the patient said it, plus the age. "Age 60 or older" is ticked by itself.
- If the person talks about somebody else ("My name is Sara and my father collapsed"), the hospital is told to check the patient's own name and age.
- The kiosk shows the name and age as a tag. Tapping it removes them, in case they were heard wrong. The patient's own words are still sent as they were said.
- The driver screen does not show the name and age as a field, but they can appear in the patient's own words.
- Names are kept like everything else: in memory only, gone when the server restarts, never in the demo log.
- New test: `node test/intro.test.js`.

## Update 10: understands context better

Tested with 541 new sentences in 8 languages (`test/context.js` to `context5.js`): related, unrelated, and both mixed together.

- "I don't have chest pain, my knee hurts" is now a knee problem. What somebody says they do not have is ignored. "Not breathing" and "cannot move" still count as problems.
- "He fell by the door and is not moving" is an emergency, not a question about a door. Places and prayers only count as unrelated when the sentence asks or wants something.
- Many more unrelated questions are known in all languages: prayer times, washing for prayer, food, taxis, buses, the women's section, and lost or stolen things and people.
- The online health search no longer runs for ordinary questions. "When does the museum open?" used to find a spine disease and send a cart.
- "My mother is not feeling well" and "she took the wrong pills" send help right away.
- New words for problems: twisted, slipped, tripped, bruised, hot tea on the hand, foam at the mouth, a crooked mouth, cannot walk, swallowed a coin, turning blue, and more.
- New test: `node test/context.test.js`.

## Update 11: 541 more sentences (14 December)

Five new batches in all 8 languages, each scored before anything was fixed for it. First-try scores: 102 of 148, 72 of 130, 78 of 102, 66 of 81 and 40 of 60, then 20 trap sentences written against the new rules. No sentence about illness was answered as an unrelated question in the five batches. The traps did catch one new rule doing that, fixed before it went live. All pass now.

- "He fell and will not open his eyes" is an emergency in every language. It was only a fall.
- Something stuck in the throat is choking, a knock on the head is a head injury, hot tea spilled on a hand is a burn, and a finger caught in a door is an injury, whatever the word order.
- Asthma and a missing inhaler count as breathing trouble.
- "My leg is fine but my chest feels tight" goes by the chest.
- Arabic "my stomach is turning" was read as a heart problem, because the verb contains the word for heart.
- Forgotten medicine, missed dialysis and a cold send help. Forgotten bags and passports get the "lost" answer.
- A wheelchair, hot tea, the exit, shoes, the qibla, Quba and the weather are known as unrelated questions.
- The health search ignores more everyday words ("little girl" used to find dwarfism).
- `node test/context.online.js` runs batches 5 to 10 with the online step.

## Update 12: security, legal pages and 94 more sentences (15 December)

### Security
- **PIN guessing is blocked.** 10 wrong PINs from one address lock it out for 10 minutes. 100 wrong PINs from everyone together lock the API for 10 minutes, so a 4-digit PIN can no longer be guessed by trying them all. The PIN check also takes the same time whether it is right or wrong.
- **Limits per address, per minute:** 10 new requests, 20 voice recordings, 60 lookups, 60 spoken messages, 60 status changes, 10 open screens. The paid voice services (ElevenLabs, Groq) also have a shared cap of 300 uses an hour, so nobody can spend the whole credit.
- **Browser security rules on every page:** only the site's own scripts can run, other sites cannot put Najda inside a frame, the microphone works only on this site, no address is leaked to other sites, and HTTPS is enforced.
- Hidden control and text-direction characters are removed from the patient's words, so a message cannot be disguised on the driver or hospital screen.
- The voice upload accepts audio only. Pages accept only GET. Slow connections that hold the server open are cut. The PIN in the page address is accepted only for the live stream.
- The server warns in Render's log if `DEMO_PIN` was never set.
- `SECURITY.md` explains all of this and how to report a problem privately.

### Disclaimer, terms, rules of conduct and privacy
- New page `/legal`, linked from the notice bar on the kiosk, driver and hospital screens. It covers: not medical advice, not a real service, not affiliated with any hospital or government body, no warranty, not responsible for any loss or harm, terms of use, rules of conduct, what data goes where (translation, speech services, health search, fonts), and security. "Call 997 or 911 in a real emergency" in all 8 languages, and an Arabic summary.
- The README starts with the same disclaimer.
- These were written for a student project. They are not checked by a lawyer.

### Understanding (batch 11)
- 94 new sentences, mostly problems earlier batches rarely used: stroke, seizure, allergy, nosebleed, diarrhoea, eye, labour, low sugar, plus traps. **80 of 94 were right on the first try.** Two of the 14 misses were my own test being wrong ("good evening" gets a friendly "I am Najda" answer, which is fine), so the real score is 80 of 92 (87%), up from 67% last time.
- Fixed: "sand in my eye and it burns" was a burn, now an eye problem. "Suddenly cannot move his right arm" (Persian, Hindi, Bengali) was not understood, now a possible stroke. "Lying on the floor and not answering" is now unconscious. "Heard a crack, ankle looks bent" is now a possible broken bone. Swollen face or lips are now an allergy. "خون از دماغم" is now a nosebleed. Hitting the head on a door (Persian) and walking into a pillar are now head injuries.
- All 684 online sentences (batches 5 to 11) and the 492 offline ones pass.

## Update 13: waiting screen, "Speak" on every arch, results page, fair-day checklist (15 December)

- **Waiting screen.** The kiosk now rests until someone taps: a slowly turning gold star in the gateway, "Tap to start" changing language, arches slightly dimmed. The first tap wakes it: the microphone springs out, the arches light up from the middle outwards, and a soft chime plays. That tap also unlocks sound and asks for the microphone, so the first words aren't lost to a permission box. After a minute with nobody there it rests again. Tapping a language arch while it rests goes straight to that language.
- **"Speak" on every arch,** in that arch's language, above its name (Speak, تحدّث, بگویید, بولیے, Bicaralah, बोलिए, Konuşun, বলুন). When the gateway shows a language, that language's arch glows at the same time.
- Smoother arch movement when touched. Devices set to "reduce motion" skip all of it.
- **New page `/results`** for judges: what Najda does, a diagram of how the screens connect, how it understands, safety, a chart of first-try accuracy for each testing round (with a table version), and an honest "what is not proven yet" list. Linked from the Demo panel.
- **New `FAIR-DAY.md`:** what to do the day before and 30 minutes before, a 2-minute demo script, plan B for bad internet, quick fixes, and answers for judges.
- Tested: all earlier tests, plus 12 new checks for the waiting screen.

## Update 14: bright waiting screen (15 December)

- The star in the gateway is now filled bright white, like the microphone button, with a soft glow and a still microphone in its centre.
- While the kiosk rests, white bubbles saying "Speak for medical help" float up around the gateway, one language after another (all 8). They only appear in free space, never over the gateway or each other, and disappear the moment someone taps.

## Update 15: full-screen glowing waiting screen (15 December)

- While the kiosk waits, the whole screen is a warm white-and-gold glow with slowly turning light rays, the bright white star with its microphone in the middle, "Tap to start" in each language under it, and "Speak for medical help" bubbles floating around it in all 8 languages.
- A tap anywhere opens the glow outwards onto the Prophet's Mosque screen, where the microphone springs into the gateway and the arches light up. After a minute with nobody there, the glow comes back.

## Update 16: calmer, cleaner waiting screen (15 December)

- Redesigned after looking at kiosk design advice (one clear "touch to begin", little else, readable from a distance) and the Rub el Hizb, the eight-pointed star made of two squares inside a circle.
- A glowing white mihrab-shaped arch with a gold double line stands in the middle, on warm ivory with a faint eight-fold lattice around the edges. Inside: a true eight-pointed star (white, gold outline, microphone in the centre) turning very slowly, with a soft breathing glow and a gentle ripple, then "Tap to start" in Arabic and each language in turn.
- The eight languages' "Speak for medical help" now sit calmly around the arch, four on each side, gently floating. Each lights up in turn. On phones the arch shows them one at a time.
- Fixed: moving the mouse over the star made its animation jump and restart.

## Update 17: a waiting screen full of light (15 December)

- Replaced the arch-and-boxes design after feedback that it looked flat. It now follows the "aurora" and glow styles in current UI design: light needs something to glow against, so the screen runs from a pure white centre out to deep gold at the edges, and everything moves slowly (loops of about 8 to 20 seconds).
- Soft light rays turn very slowly from behind the star, and specks of light drift upwards across the screen.
- The eight-pointed star is now white and glowing, with a faint larger star of light turning the other way around it, a breathing glow, and a ring of light that ripples outwards.
- "Speak for medical help" in all 8 languages floats freely around the screen as glowing words, with no boxes. Each word drifts on its own slow path, and they brighten one at a time while "Tap to start" changes to that language.
- Everything stays still for people who turn off motion in their settings. Hovering over the star changes nothing.
