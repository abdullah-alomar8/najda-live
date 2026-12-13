// Sentences with context: no, used to, if, jokes, two people, small talk around the problem. [expected, language, words]
// expected: a problem, "a|b" when either sends the right help, "off:gate" and so on, "hello" (only an introduction),
// "ask" (not understood: the kiosk searches for it or asks again). Run one batch with: node test/context.test.js test/context2.js
module.exports = [
  // --- related, with a story around it
  ['cardiac', 'en', 'I was walking from the hotel and suddenly my chest feels tight'], ['injury', 'en', 'my mother slipped near the gate and her knee is bleeding'],
  ['heat', 'en', 'we have been standing in the sun for three hours and my wife feels dizzy'], ['unconscious', 'en', 'an old man just collapsed next to the water coolers'],
  ['breath', 'en', 'my daughter has asthma and she forgot her inhaler and she is wheezing'], ['sugar', 'en', 'my father is diabetic, he did not eat and now he is shaking'],
  ['stomach', 'en', 'I ate at the restaurant last night and I have been vomiting since'], ['allergy', 'en', 'she ate nuts and now her face is swelling'],
  ['fracture|injury', 'en', 'I think I broke my wrist when somebody pushed me'], ['burn', 'en', 'I spilled hot tea on my hand'], ['labor', 'en', 'my wife is nine months pregnant and the contractions started'],
  ['stroke', 'en', 'my grandfather cannot lift his arm and his mouth is crooked'], ['seizure', 'en', 'a boy is shaking on the floor and foam is coming from his mouth'], ['pain|injury', 'en', 'my feet hurt so much from walking that I cannot go on'],
  ['headache', 'en', 'I did not sleep all night and I have a terrible headache'], ['fever', 'en', 'my baby is hot and crying and will not drink'], ['breath|choking', 'en', "I can't catch my breath after the stairs"],
  ['nosebleed', 'en', 'my nose will not stop bleeding'], ['cardiac', 'en', 'my heart is racing and I feel weird'],
  ['cardiac', 'ar', 'كنت أمشي من الفندق وفجأة أحسست بضيق في صدري'], ['unconscious', 'ar', 'رجل كبير سقط عند باب المسجد ولا يتحرك'], ['heat', 'ar', 'وقفنا في الشمس ثلاث ساعات وزوجتي تشعر بدوخة'], ['fever', 'ar', 'طفلي حرارته مرتفعة ويبكي'], ['stomach', 'ar', 'أكلت في المطعم أمس ومن وقتها وأنا أستفرغ'],
  ['unconscious', 'ur', 'ایک بزرگ دروازے کے پاس گر گئے اور بے ہوش ہیں'], ['heat', 'ur', 'ہم تین گھنٹے دھوپ میں کھڑے تھے اور میری بیوی کو چکر آ رہے ہیں'], ['stomach', 'ur', 'کل رات ہوٹل میں کھانا کھایا تھا تب سے الٹیاں ہو رہی ہیں'],
  ['cardiac', 'fa', 'داشتم از هتل می‌آمدم که یک دفعه سینه‌ام درد گرفت'], ['heat', 'fa', 'سه ساعت زیر آفتاب بودیم و همسرم سرگیجه دارد'],
  ['cardiac', 'id', 'saya jalan dari hotel lalu tiba-tiba dada saya sesak dan nyeri'], ['unconscious', 'id', 'ada bapak tua pingsan di dekat pintu masjid'], ['heat', 'id', 'kami berdiri di bawah matahari tiga jam dan istri saya pusing'],
  ['cardiac', 'hi', 'होटल से आते समय अचानक मेरे सीने में दर्द होने लगा'], ['unconscious', 'hi', 'गेट के पास एक बूढ़े आदमी बेहोश हो गए हैं'], ['stomach', 'hi', 'कल रात होटल में खाना खाया तब से उल्टी हो रही है'],
  ['cardiac', 'tr', 'otelden yürürken birden göğsüm sıkıştı'], ['unconscious', 'tr', 'kapının yanında yaşlı bir adam bayıldı'], ['heat', 'tr', 'üç saat güneşte bekledik eşimin başı dönüyor'],
  ['cardiac', 'bn', 'হোটেল থেকে হেঁটে আসার সময় হঠাৎ বুকে ব্যথা শুরু হয়েছে'], ['unconscious', 'bn', 'গেটের কাছে একজন বৃদ্ধ অজ্ঞান হয়ে গেছেন'], ['heat', 'bn', 'তিন ঘণ্টা রোদে দাঁড়িয়ে আমার স্ত্রীর মাথা ঘুরছে'],
  // --- "no" and "not": what they do not have must not decide
  ['pain|injury', 'en', "I don't have chest pain, my knee hurts"], ['stomach', 'en', 'no fever, just vomiting'], ['headache', 'en', 'I did not fall, I only have a headache'], ['injury|pain', 'en', 'he is not unconscious, he just twisted his ankle'],
  ['ask', 'en', 'I have a cough but no fever'], ['ask', 'en', 'I am not sick'], ['ask', 'en', 'nobody is hurt'], ['ask', 'en', 'I am fine, no pain'],
  ['pain', 'ar', 'ليس عندي ألم في الصدر، ركبتي تؤلمني'], ['stomach', 'ar', 'ما عندي حرارة بس عندي استفراغ'], ['pain', 'tr', 'göğsümde ağrı yok, dizim ağrıyor'], ['pain', 'id', 'dada saya tidak sakit, lutut saya sakit'], ['pain', 'ur', 'سینے میں درد نہیں ہے، گھٹنے میں درد ہے'], ['pain', 'hi', 'सीने में दर्द नहीं है, घुटने में दर्द है'],
  // "not breathing", "cannot move" are problems, not denials
  ['unconscious', 'en', 'he is not breathing'], ['unconscious', 'en', 'she does not wake up and does not answer'], ['unconscious', 'ar', 'أبي لا يتنفس'], ['breath', 'en', 'I have no air'], ['breath', 'ar', 'لا أستطيع التنفس'],
  // --- long ago against now
  ['pain|cardiac', 'en', 'I had a heart attack two years ago but today my back hurts'], ['headache', 'en', 'I had surgery last year and now I have a headache'], ['cardiac', 'en', 'I had a heart attack before and now my chest hurts again'],
  // --- everyday talk with a medical word inside
  ['ask|off:other|off:who', 'en', 'my phone died'], ['ask|off:other', 'en', 'my battery is dead'], ['ask', 'en', 'my heart is full of joy'], ['ask', 'en', 'this place is breathtaking'], ['ask|off:other', 'en', 'where is the heart of the mosque'],
  ['off:other', 'en', 'how do I charge my phone'], ['off:other', 'en', 'where can I buy cold water'], ['off:gate', 'en', 'which door is for women'], ['off:other', 'en', 'is there a bus to Mecca'], ['off:other', 'en', 'where can I leave my shoes'],
  ['off:other', 'en', 'can I take photos here'], ['off:other', 'en', 'when is the next prayer'], ['off:other', 'en', 'what time is fajr prayer'], ['off:other', 'en', 'where do I make wudu'], ['off:other', 'en', 'how much is a taxi to the airport'],
  ['off:other', 'en', 'do you speak French'], ['off:other', 'en', 'tell me a joke'], ['off:other', 'en', 'what is the weather today'], ['off:other', 'en', 'is the Rawdah open now'], ['off:who', 'en', 'thank you very much'], ['off:who', 'en', 'are you a robot'], ['off:who', 'en', 'good evening'],
  ['off:lost', 'en', 'I lost my wallet'], ['off:lost', 'en', 'my daughter is missing'], ['off:lost', 'en', 'I cannot find my group'], ['off:lost', 'en', 'I am lost'], ['off:lost', 'en', 'someone stole my bag'],
  ['off:hospital', 'en', 'where is the nearest pharmacy'], ['off:hospital', 'en', 'is there a doctor here'], ['off:number', 'en', 'what number do I call for an ambulance'],
  ['off:gate', 'ar', 'كيف أروح لبوابة النساء'], ['off:other', 'ar', 'متى صلاة العصر'], ['off:other', 'ar', 'وين أقرب مطعم'], ['off:other', 'ar', 'هل الروضة مفتوحة الآن'], ['off:lost', 'ar', 'ضاع ولدي'], ['off:lost', 'ar', 'فقدت جوالي'], ['off:lost', 'ar', 'ضيعت شنطتي'], ['off:hospital', 'ar', 'وين أقرب صيدلية'], ['off:time', 'ar', 'كم الوقت الآن'], ['off:other', 'ar', 'أبغى تاكسي'], ['off:other', 'ar', 'وين أقدر أتوضأ'],
  ['off:other', 'fa', 'نماز عصر ساعت چند است'], ['off:lost', 'fa', 'پسرم گم شده است'], ['off:lost', 'fa', 'کیفم را گم کردم'], ['off:other', 'fa', 'کجا می‌توانم وضو بگیرم'], ['off:hospital', 'fa', 'نزدیک‌ترین داروخانه کجاست'],
  ['off:other', 'ur', 'عصر کی نماز کب ہے'], ['off:lost', 'ur', 'میرا بیٹا گم ہو گیا ہے'], ['off:lost', 'ur', 'میرا موبائل کھو گیا'], ['off:other', 'ur', 'وضو خانہ کہاں ہے'], ['off:other', 'ur', 'ٹیکسی کہاں ملے گی'],
  ['off:other', 'id', 'kapan salat asar'], ['off:lost', 'id', 'anak saya hilang'], ['off:lost', 'id', 'dompet saya hilang'], ['off:other', 'id', 'tempat wudu di mana'], ['off:other', 'id', 'di mana saya bisa makan'], ['off:other', 'id', 'di mana bisa naik taksi'],
  ['off:other', 'hi', 'असर की नमाज़ कब है'], ['off:lost', 'hi', 'मेरा बेटा खो गया है'], ['off:lost', 'hi', 'मेरा फ़ोन खो गया'], ['off:other', 'hi', 'वज़ू कहाँ करें'], ['off:other', 'hi', 'टैक्सी कहाँ मिलेगी'],
  ['off:other', 'tr', 'ikindi namazı ne zaman'], ['off:lost', 'tr', 'oğlum kayboldu'], ['off:lost', 'tr', 'telefonumu kaybettim'], ['off:other', 'tr', 'nerede abdest alabilirim'], ['off:other', 'tr', 'taksi nerede bulabilirim'],
  ['off:other', 'bn', 'আসরের নামাজ কখন'], ['off:lost', 'bn', 'আমার ছেলে হারিয়ে গেছে'], ['off:lost', 'bn', 'আমার মোবাইল হারিয়ে গেছে'], ['off:other', 'bn', 'ওযু কোথায় করব'], ['off:other', 'bn', 'ট্যাক্সি কোথায় পাব'],
  // --- unrelated question and a real problem together: the problem wins
  ['cardiac', 'en', 'where is the gate my chest hurts'], ['pain|injury', 'en', 'I lost my group and my leg hurts'], ['heat', 'en', 'where can I buy water I feel dizzy'], ['injury', 'en', 'is there a pharmacy here I am bleeding'], ['diarrhea', 'en', 'where is the toilet I have diarrhea'],
  ['heat', 'ar', 'وين الحمام أحس بدوخة'], ['cardiac', 'ar', 'وين البوابة صدري يوجعني'], ['diarrhea', 'ar', 'أين الحمام عندي إسهال'], ['heat', 'ur', 'پانی کہاں ملے گا مجھے چکر آ رہے ہیں'], ['diarrhea', 'tr', 'tuvalet nerede ishal oldum'], ['heat', 'id', 'di mana pintu keluar saya pusing'], ['diarrhea', 'hi', 'शौचालय कहाँ है मुझे दस्त हो रहे हैं'], ['heat', 'bn', 'পানি কোথায় পাব আমার মাথা ঘুরছে'],
  // Never brushed off as unrelated
  ['ask', 'en', 'I need my insulin'], ['ask', 'en', 'I lost my medicine'], ['ask|unconscious', 'en', 'I lost my father, he has dementia and he is sick'], ['ask', 'en', 'where can I get insulin'], ['ask', 'en', 'I feel strange'], ['ask', 'en', 'please help me quickly'], ['ask', 'en', 'it is an emergency'],
  // --- introductions with context
  ['hello', 'en', "Hello, I'm Yusuf, nice to meet you"], ['hello', 'en', 'Good morning, my name is Maryam, I am 52 years old and I am from Egypt'], ['heat', 'en', 'Hi my name is Bilal, I am 19 and I feel dizzy'], ['off:gate', 'en', 'My name is Huda, where is gate 25?'],
  ['hello', 'ar', 'السلام عليكم، اسمي محمد وعمري 60 وأنا من مصر'], ['cardiac', 'ar', 'اسمي خديجة وعمري 70 وأحس بألم في صدري'], ['fever', 'ur', 'میرا نام بلال ہے، میری عمر 40 سال ہے اور مجھے بخار ہے'], ['headache|heat', 'id', 'Nama saya Dewi, umur 35, kepala saya pusing dan sakit'], ['stomach', 'tr', 'Benim adım Fatma, 58 yaşındayım, midem bulanıyor'], ['heat', 'hi', 'मेरा नाम सलीम है, उम्र 45, मुझे चक्कर आ रहा है'], ['fever', 'bn', 'আমার নাম ফাতেমা, বয়স ৩০, আমার জ্বর'],
];
