// "Hi, my name is Ahmed and I am 45": finds a name and an age in what somebody said, in the kiosk's 8 languages. Needs data.js.
// intro(text) -> null, or { name, age, other, need, rest }
//   other: they speak about somebody else and the name may be their own, so the hospital must ask whose it is
//   need:  an age was mentioned but not as a number ("عمري ستون"): translate to English and read it again
//   rest:  the words without the name and age
var intro = (function () {
  var B = "(^|[\\s,.!?;:،؛؟۔।\"“«(-])";
  function re(s, f) { return new RegExp((B + "(?:" + s + ")").normalize("NFC"), f || "i"); }
  // Somebody else's name comes first: that is the patient.
  var THEIRS = re("(?:his|her|their|(?:the )?patient'?s?|\\w+'s) name(?:'s| is)|و?(?:اسمه|اسمها|إسمه|إسمها)|و?اسم (?:ابني|ابنتي|بنتي|أبي|ابي|أمي|امي|والدي|والدتي|زوجي|زوجتي|أخي|اخي|أختي|اختي|صديقي|صديقتي|المريض|المريضة)(?: هو| هي)?|اسمش|(?:اسم|نام) (?:پسرم|دخترم|پدرم|مادرم|همسرم|شوهرم|برادرم|خواهرم|دوستم|بیمار)|(?:اس|ان|بیٹے|بیٹی|والد|والدہ|شوہر|بیوی|بھائی|بہن|دوست|مریض) کا نام|namanya(?: adalah)?|nama (?:anak|ayah|ibu|suami|istri|teman|kakak|adik)(?: saya|ku)?(?: adalah)?|(?:उसका|उनका|इसका|इनका|(?:बेटे|बेटी|पिता|माँ|मां|पति|पत्नी|भाई|बहन|दोस्त|मरीज़|मरीज) का) नाम|(?:adı|ismi)|(?:তার|ওর|তাঁর|উনার|ছেলের|মেয়ের|বাবার|মায়ের|স্ত্রীর|স্বামীর|ভাইয়ের|বোনের|বন্ধুর|রোগীর) নাম") ;
  var MINE = re("my name(?:'s| is)|و?(?:أنا |انا )?(?:اسمي|إسمي|أسمي|اسمى)(?: هو)?|(?:اسم|نام) من|اسمم|نامم|(?:میرا|ميرا) نام|nama ?(?:ku|saya|aku)(?: adalah| ialah)?|मेरा नाम|(?:benim )?(?:adım|ismim)|আমার নাম(?: হলো| হল| হচ্ছে)?");
  // "I'm Ahmed" counts only with a capital letter and nothing unclear after it.
  var IAM = /(^|[\s,.!?])(?:[Ii]'?m|[Ii] am|[Cc]all me|[Ss]aya|[Bb]en) (?=\p{Lu}\p{Ll}+(?:\s\p{Lu}\p{Ll}+){0,2}\s*(?:$|[,.!?]|and |from |dan |ve |\d))/u;
  var IAM_AR = /(^|[\s,.!?،؛])(?:أنا|انا) (?=\S+(?: \S+)? و?عمري )/;
  var NOTNAME = /^(?:muslim|christian|pilgrim|indones|malay|turk|türk|egypt|pakistan|india|iran|irani|saudi|bangla|bengal|arab|english|british|american|syria|afghan|nigeria|french|german|diabeti|pregnan|allerg|asthma|hamil|hamile|sick|ill|okay|ok|fine|sorry|lost|not|very|so|here|alone|old|an?$|the$)/i;
  // A name ends at any of these words.
  var STOP = new RegExp(("^(?:and|i|i'm|im|i've|my|me|age|aged|from|years?|the|he|she|he's|she's|his|her|is|was|am|it|it's|we|but|have|has|because|please|help|not|what|who|with|for|an?|or|there|this|" +
    "و|وأنا|وانا|أنا|انا|و?عمري|و?عمره|و?عمرها|و?عندي|و?سني|و?أشعر|و?اشعر|و?لدي|و?أعاني|و?اعاني|من|في|ما|ماذا|هو|هي|و?هو|و?هي|ولكن|وقد|" +
    "است|هستم|هست|ه|سن|سنم|سنش|دارم|دارد|ساله|سال|چیست|چیه|ہے|ہیں|ہوں|اور|میں|میری|میرے|میرا|مجھے|عمر|وہ|کیا|" +
    "dan|umur|usia|umurku|umurnya|saya|aku|berumur|berusia|dari|dia|apa|siapa|tahun|yang|tapi|" +
    "है|हैं|हूँ|हूं|और|मैं|मेरी|मेरा|मेरे|मुझे|उम्र|वह|वो|क्या|से|" +
    "ve|yaşım|yaşında|yaşındayım|ben|benim|bana|ne|nedir|o|onun|ata[mr]\\S*|att\\S*|atı\\S*|" +
    "এবং|আর|ও|আমি|আমার|বয়স|সে|কী|কি|হলো|হল)$").normalize("NFC"), "i");
  var TWO = /^(?:عبد|عبدال|أبو|ابو|أم|ام|بن|ابن|abdul|abu|umm|bin|al|el|md\.?|mohd)$/i;
  var AB = "(?: about| around| almost| only| just)?", UN = "(?![\\d%:/]|[.,]\\d|\\s*(?:months?|weeks?|days?|hours?|minutes?|mins?|meters?|metres?|km|kilos?|kg|percent|degrees?|times|am|pm|شهر|شهرا|أشهر|اشهر|يوم|ماه|ماهه|مہینے|ماہ|bulan|minggu|hari|महीने|दिन|মাস|দিন|aylık)(?:$|[\\s,.!?]))";
  var AGES = [
    "(?:i'?m|i am|he'?s|he is|she'?s|she is|age(?:d)?(?: is)?)" + AB + " (\\d{1,3})" + UN + "(?!\\s*years? (?!old|of|and|my|i ))(?: years?(?: old| of age)?)?", "(\\d{1,3})[- ]years?[- ](?:old|of age)",
    "و?(?:عمري|عمره|عمرها|سني|عمر (?:ابني|ابنتي|بنتي|أبي|أمي|والدي|والدتي|زوجي|زوجتي|المريض))(?: هو| حوالي| تقريبا)? (\\d{1,3})" + UN + "(?: سنة| عاما?| سنوات)?",
    "(?:سنم|سنش|سن من)(?: حدود)? (\\d{1,3})" + UN + "(?: سال)?(?: است)?", "(\\d{1,3}) ?سالم?ه(?=\\s*(?:هستم|ام|است|$|[،,.]))", "(\\d{1,3}) ?سال(?:ه هستم|ه ام| سن دارم| دارم(?!\\S))", "(\\d{1,3}) ?سالمه",
    "عمر(?: تقریبا)? (\\d{1,3})" + UN + "(?: سال)?(?: ہے)?", "(\\d{1,3}) سال ک[اےی] (?:ہوں|ہے|ہیں)",
    "(?:umur|usia|berumur|berusia)(?:ku|nya)?(?: saya| dia| anak saya)?(?: sekitar| adalah)? (\\d{1,3})" + UN + "(?: tahun)?",
    "उम्र(?: है| लगभग| करीब)? (\\d{1,3})" + UN + "(?: साल| वर्ष)?(?: है)?", "(\\d{1,3}) (?:साल|वर्ष) (?:का|की|के) (?:हूँ|हूं|है|हैं)",
    "(\\d{1,3}) ?yaş(?:ında\\S*|ım\\S*)", "yaşım (\\d{1,3})" + UN, "বয়স(?: প্রায়| হলো| হল)? (\\d{1,3})" + UN + "(?: বছর)?", "(\\d{1,3}) বছর বয়স\\S*"].map(function (s) { return re(s); });
  var AGEWORD = re("و?(?:عمري|عمره|عمرها)|سنم|سنش|سالمه|عمر|umur\\S*|usia\\S*|berumur|berusia|उम्र|yaşım|\\S+ yaşında\\S*|বয়স|\\S+ (?:सालہ?|سال|साल) (?:ک[اےی]|का|की|के) ");
  var KIN = re("my (?:\\w+ )?(?:father|mother|dad|mom|mum|son|daughter|wife|husband|brother|sister|friend|child|kid|baby|uncle|aunt|grandfather|grandmother|grandma|grandpa)|و?(?:أبي|ابي|أمي|امي|والدي|والدتي|ابني|ابنتي|بنتي|زوجي|زوجتي|أخي|اخي|أختي|اختي|صديقي|صديقتي|جدي|جدتي|طفلي)|پدرم|مادرم|پسرم|دخترم|همسرم|شوهرم|برادرم|خواهرم|دوستم|(?:میر[اےی]) (?:والد|والدہ|امی|ابو|بیٹا|بیٹے|بیٹی|بیوی|شوہر|بھائی|بہن|دوست|بچہ|بچے)|(?:ayah|ibu|bapak|anak|suami|istri|teman|kakak|adik)(?: saya|ku)|(?:मेर[ाेी]) (?:पिता|पापा|माँ|मां|माता|बेटा|बेटे|बेटी|पत्नी|पति|भाई|बहन|दोस्त|बच्चा|बच्चे)|(?:babam|annem|oğlum|kızım|eşim|kocam|karım|kardeşim|arkadaşım|çocuğum|dedem)|আমার (?:বাবা|মা|ছেলে|মেয়ে|স্ত্রী|স্বামী|ভাই|বোন|বন্ধু|বাচ্চা)") , END = /^(?:$|[\s,.!?;:،؛؟۔।])/;
  var TENS = { twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 }, UNIT = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"], TEEN = { thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  function medical(w) { var x = "  " + clean(w).trim() + "  "; return !!match(w) || [PAIN, HEAD, HEADWORD, THROAT, OTHERP, PARTS, UNWELL].some(function (l) { return has(x, l); }); }
  // The words after "my name is", up to the end of the name. More than three words without a break: only the first is safely a name.
  function read(after) {
    var lead = after.match(/^[\s,.:…-]*/)[0].length, words = after.slice(lead).split(/[,.!?;:،؛؟۔।()"”»\n]/)[0].split(/\s+/), out = [];
    for (var i = 0; i < words.length && out.length < 4; i++) { var w = words[i]; if (!/^[\p{L}\p{M}'‌-]{2,25}$/u.test(w) || STOP.test(w) || (i && medical(w))) break; out.push(w); }
    if (out.length > 3) out = out.slice(0, TWO.test(out[0]) ? 2 : 1);
    return out.length ? { name: out.join(" "), end: lead + after.slice(lead).indexOf(out.join(" ")) + out.join(" ").length } : null;
  }
  return function (s) {
    var t = String(s || "").normalize("NFC").replace(/[’`]/g, "'").replace(/[ً-ْ]/g, "").replace(/[\t ]+/g, " ").trim()
      .replace(/[٠-٩۰-۹०-९০-৯]/g, function (c) { var n = c.charCodeAt(0); return n - [0x9e6, 0x966, 0x6f0, 0x660].find(function (z) { return n >= z; }); })
      .replace(/\b(twenty|thirty|fou?rty|fifty|sixty|seventy|eighty|ninety)(?:[- ](one|two|three|four|five|six|seven|eight|nine))?\b/gi, function (m, a, b) { return TENS[a.toLowerCase()] + (b ? UNIT.indexOf(b.toLowerCase()) : 0); })
      .replace(/\b(?:thir|four|fif|six|seven|eigh|nine)teen\b/gi, function (m) { return TEEN[m.toLowerCase()]; });
    var name = "", age = null, theirs = false, kin = KIN.exec(t), cut = function (a, b) { t = (t.slice(0, a) + " , " + t.slice(b)).trim(); };
    if (kin && !END.test(t.slice(kin.index + kin[0].length))) kin = null;
    [THEIRS, MINE, IAM, IAM_AR].some(function (r, i) {
      var m = r.exec(t); if (!m) return false;
      var from = m.index + m[0].length, n = i < 2 && !/^[\s,.:…-]/.test(t.slice(from)) ? null : read(t.slice(from));
      if (!n || (i > 1 && (NOTNAME.test(n.name) || medical(n.name)))) return false;
      name = n.name; theirs = i === 0; cut(m.index + m[1].length, from + n.end); return true;
    });
    AGES.some(function (r) { var m = r.exec(t), n = m && +m[2]; if (!m || n < 1 || n > 120) return false; age = n; cut(m.index + m[1].length, m.index + m[0].length); return true; });
    var need = !age && AGEWORD.test(t);
    if (!name && !age && !need) return null;
    return { name: name, age: age, other: !!kin && !theirs, need: need, rest: t.replace(/( ,)+/g, " ,").replace(/^[\s,]+|[\s,]+$/g, "") };
  };
})();
// Nothing left but greetings and small words: they only introduced themselves.
function onlyIntro(rest) {
  var W = " hi hello hey good morning evening afternoon and i am my age is years old salam assalam assalamu alaikum peace be upon you السلام عليكم ورحمة الله وبركاته مرحبا أهلا و أنا سنة عام سلام من هستم است ساله سال و ہے اور میں میری السلام علیکم ہوں halo hai dan saya tahun selamat pagi siang malam नमस्ते है और मैं मेरी हूँ हूं साल सलाम हैलो merhaba selam ve ben হ্যালো সালাম আসসালামু আলাইকুম এবং আর আমি আমার বছর ".normalize("NFC");
  return rest.toLowerCase().split(/[\s,.!?;:،؛؟۔।-]+/).every(function (w) { return !w || W.indexOf(" " + w + " ") > -1; });
}
