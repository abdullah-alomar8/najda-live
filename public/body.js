// The body picture: tap where it hurts. Shared by the kiosk (tap), the driver and hospital screens (show), and the server (check the ids).
// Needs data.js (LANGS, clean, has). Left and right are always the patient's own: on the front view the patient's right is on the viewer's left.
var BODY=(function(){
// Names in the order of LANGS. Persian names of two-sided parts are written ready for "left" or "right" after them.
var MID={head:["Head","الرأس","سر","سر","Kepala","सिर","Baş","মাথা"],headback:["Back of the head","مؤخرة الرأس","پشت سر","سر کا پچھلا حصہ","Belakang kepala","सिर का पिछला हिस्सा","Başın arkası","মাথার পিছন"],
neck:["Neck","الرقبة","گردن","گردن","Leher","गर्दन","Boyun","ঘাড়"],chest:["Chest","الصدر","قفسه سینه","سینہ","Dada","छाती","Göğüs","বুক"],belly:["Belly","البطن","شکم","پیٹ","Perut","पेट","Karın","পেট"],
hip:["Hips","الحوض","لگن","کولہے","Pinggul","कूल्हे","Kalça","নিতম্ব"],upperback:["Upper back","أعلى الظهر","بالای کمر","کمر کا اوپری حصہ","Punggung atas","पीठ का ऊपरी हिस्सा","Sırt","পিঠের উপরের অংশ"],lowerback:["Lower back","أسفل الظهر","پایین کمر","کمر کا نچلا حصہ","Punggung bawah","पीठ का निचला हिस्सा","Bel","কোমর"]};
var TWO={shoulder:["shoulder","الكتف","شانه","کندھا","Bahu","कंधा","omuz","কাঁধ"],upperarm:["upper arm","أعلى الذراع","بازوی","بازو","Lengan atas","ऊपरी बाँह","üst kol","উপরের বাহু"],elbow:["elbow","المرفق","آرنج","کہنی","Siku","कोहनी","dirsek","কনুই"],
forearm:["forearm","الساعد","ساعد","بازو کا نچلا حصہ","Lengan bawah","निचली बाँह","ön kol","নিচের বাহু"],wrist:["wrist","المعصم","مچ دست","کلائی","Pergelangan tangan","कलाई","el bileği","কব্জি"],hand:["hand","اليد","دست","ہاتھ","Tangan","हाथ","el","হাত"],
thigh:["thigh","الفخذ","ران","ران","Paha","जाँघ","uyluk","উরু"],knee:["knee","الركبة","زانوی","گھٹنا","Lutut","घुटना","diz","হাঁটু"],shin:["shin","الساق","ساق پای","پنڈلی کا اگلا حصہ","Tulang kering","पिंडली का अगला हिस्सा","kaval kemiği","পায়ের নিচের অংশ"],
calf:["calf","ربلة الساق","پشت ساق پای","پنڈلی","Betis","पिंडली","baldır","পায়ের পিছনের অংশ"],ankle:["ankle","الكاحل","مچ پای","ٹخنہ","Pergelangan kaki","टखना","ayak bileği","গোড়ালি"],foot:["foot","القدم","پای","پاؤں","Kaki","पाँव","ayak","পায়ের পাতা"]};
// Arabic, Urdu and Hindi change "left" and "right" with the word's gender.
var FEM={ar:" hand knee shin calf foot ",ur:" elbow forearm wrist thigh shin calf ",hi:" upperarm elbow forearm wrist thigh shin calf "};
var SIDE={en:{l:"Left",r:"Right"},ar:{l:["الأيسر","اليسرى"],r:["الأيمن","اليمنى"]},fa:{l:"چپ",r:"راست"},ur:{l:["بایاں","بائیں"],r:["دایاں","دائیں"]},id:{l:"kiri",r:"kanan"},hi:{l:["बायाँ","बायीं"],r:["दायाँ","दायीं"]},tr:{l:"Sol",r:"Sağ"},bn:{l:"বাম",r:"ডান"}};
var T={
en:{q:"Where does it hurt?",sub:"Tap the picture. You can tap more than one place.",f:"Front",b:"Back",l:"Left",r:"Right",skip:"Skip",point:"Show where it hurts",none:"Nothing tapped yet",at:"Where it hurts",sending:"Sending…",min:"min"},
ar:{q:"أين تشعر بالألم؟",sub:"اضغط على الصورة. يمكنك اختيار أكثر من مكان.",f:"الأمام",b:"الخلف",l:"اليسار",r:"اليمين",skip:"تخطَّ",point:"أرِنا مكان الألم",none:"لم تختر مكاناً بعد",at:"مكان الألم",sending:"جارٍ الإرسال…",min:"دقائق"},
fa:{q:"کجا درد می‌کند؟",sub:"روی تصویر بزنید. می‌توانید چند جا را انتخاب کنید.",f:"جلو",b:"پشت",l:"چپ",r:"راست",skip:"رد کردن",point:"محل درد را نشان دهید",none:"هنوز جایی انتخاب نشده",at:"محل درد",sending:"در حال ارسال…",min:"دقیقه"},
ur:{q:"درد کہاں ہے؟",sub:"تصویر پر دبائیں۔ آپ ایک سے زیادہ جگہ چن سکتے ہیں۔",f:"سامنے",b:"پیچھے",l:"بایاں",r:"دایاں",skip:"چھوڑیں",point:"دکھائیں درد کہاں ہے",none:"ابھی کوئی جگہ نہیں چنی",at:"درد کی جگہ",sending:"بھیجا جا رہا ہے…",min:"منٹ"},
id:{q:"Di mana yang sakit?",sub:"Ketuk gambar. Anda bisa memilih lebih dari satu tempat.",f:"Depan",b:"Belakang",l:"Kiri",r:"Kanan",skip:"Lewati",point:"Tunjukkan yang sakit",none:"Belum ada yang dipilih",at:"Tempat yang sakit",sending:"Mengirim…",min:"menit"},
hi:{q:"दर्द कहाँ है?",sub:"तस्वीर पर टैप करें। आप एक से ज़्यादा जगह चुन सकते हैं।",f:"आगे",b:"पीछे",l:"बायाँ",r:"दायाँ",skip:"छोड़ें",point:"दिखाएँ दर्द कहाँ है",none:"अभी कोई जगह नहीं चुनी",at:"दर्द की जगह",sending:"भेजा जा रहा है…",min:"मिनट"},
tr:{q:"Neresi ağrıyor?",sub:"Resme dokunun. Birden fazla yer seçebilirsiniz.",f:"Ön",b:"Arka",l:"Sol",r:"Sağ",skip:"Geç",point:"Ağrıyan yeri gösterin",none:"Henüz bir yer seçilmedi",at:"Ağrıyan yer",sending:"Gönderiliyor…",min:"dk"},
bn:{q:"কোথায় ব্যথা?",sub:"ছবিতে ট্যাপ করুন। একাধিক জায়গা বেছে নিতে পারেন।",f:"সামনে",b:"পিছনে",l:"বাম",r:"ডান",skip:"এড়িয়ে যান",point:"কোথায় ব্যথা দেখান",none:"এখনও কিছু বাছা হয়নি",at:"ব্যথার জায়গা",sending:"পাঠানো হচ্ছে…",min:"মিনিট"}};
var ids=Object.keys(MID);Object.keys(TWO).forEach(function(k){ids.push(k+"_l",k+"_r")});
function name(id,l){var i=LANGS.indexOf(l),p=id.split("_"),n;if(MID[id])return MID[id][i];if(!TWO[p[0]])return id;
n=TWO[p[0]][i];var s=SIDE[l][p[1]];if(s.pop)s=s[FEM[l].indexOf(" "+p[0]+" ")>-1?1:0];return/^(ar|fa|id)$/.test(l)?n+" "+s:s+" "+n}
function names(list,l){return list.map(function(x){return name(x,l)}).join(l==="ar"||l==="fa"||l==="ur"?"، ":", ")}

// Shapes on a 200 x 420 sheet. Arms and legs are drawn once, on the viewer's left, and mirrored.
var P={head:"M100 8c14 0 22 11 21 27-1 15-11 26-21 26S80 50 79 35C78 19 86 8 100 8z",neck:"M90 62q10 6 20 0l3 11q-13-4-26 0z",
chest:"M73 79q27-8 54 0 7 23 2 48-29 7-58 0-5-25 2-48z",belly:"M71.500 131q28.500 7 57 0-3 22 0 45-28.500 6-57 0 3-23 0-45z",hip:"M71.500 180q28.500 6 57 0 6 12 7 28-16 4-31 12-4 2-8 0-15-8-31-12 1-16 7-28z",
shoulder:"M69 79q-19-2-22 16-1 6 4 8 7 3 14 0 4-2 4-9 0-8 0-15z",upperarm:"M46.500 106q8 4 18 .5 0 18-6 33-8 3-15.500-1 0-17 3.500-32.500z",elbow:"M42.500 142q8 4 15.500 1 1 7-3 13-7 3-14-.5-1-7 1.500-13.500z",
forearm:"M40 159q7 4 14.500 1-1 18-8 34-6 2-11-1 0-18 4.500-34z",wrist:"M35 196.500q5.500 3 11 1l-2 9q-5.500 2-10.500-1z",hand:"M33 208.500q5.500 3 11 1 4 8 2 17-2 12-9 13-8 1-10-9-1-11 6-22z",
thigh:"M65 212q15 4 30 12 2 2 2 6 0 28-4 54-11 4-22 0-8-34-6-72z",knee:"M71 288q11 4 22 0 3 9 0 18-11 4-22 0-3-9 0-18z",shin:"M70.500 310q11.500 4 22.500 0 4 30-3.500 62-6 2-12 0-10-31-7-62z",
ankle:"M77.500 376q6 2 12 0 1.500 6 .5 11-6.500 2-12.500 0-1-5 0-11z",foot:"M77 391q6.500 2 13 0 3 8 3 15-1 8-13 8-14 0-13-8 3-8 10-15z"};
var LIMB=["shoulder","upperarm","elbow","forearm","wrist","hand","thigh","knee","shin","ankle","foot"];
// view "f" or "b"; on: ids to mark; hint: ids to pulse; l: language for tappable parts (none: just a picture).
function svg(view,on,hint,l){on=on||[];hint=hint||[];
var g=function(id,d,flip){return'<path d="'+d+'"'+(flip?' transform="matrix(-1 0 0 1 200 0)"':"")+' class="bp'+(on.indexOf(id)>-1?" on":hint.indexOf(id)>-1?" hint":"")+'"'+(l?' data-p="'+id+'" role="button" tabindex="0" aria-pressed="'+(on.indexOf(id)>-1)+'" aria-label="'+name(id,l)+'"':"")+"/>"};
var f=view==="f",h=g(f?"head":"headback",P.head)+g("neck",P.neck)+g(f?"chest":"upperback",P.chest)+g(f?"belly":"lowerback",P.belly)+g("hip",P.hip);
LIMB.forEach(function(k){var id=k==="shin"&&!f?"calf":k;h+=g(id+(f?"_r":"_l"),P[k])+g(id+(f?"_l":"_r"),P[k],true)});
return'<svg class="body" viewBox="14 0 172 420" '+(l?'role="group"':'aria-hidden="true"')+">"+h+'<path class="bd" d="'+(f?"M91 34h3M106 34h3M94 47q6 4 12 0M100 152v3":"M100 86v36M100 138v32M100 188v24")+'"/></svg>'}

// What the words already say: which parts to pulse, and the exact part when side and part are both named.
var W=[["wrist",["wrist","معصم","رسغ","مچ دست","کلائی","pergelangan tangan","कलाई","el bileğ","কব্জি"]],["ankle",["ankle","كاحل","مچ پا","ٹخن","pergelangan kaki","टखन","ayak bileğ","গোড়ালি"]],
["elbow",["elbow","مرفق","كوع","آرنج","کہنی","siku","कोहनी","dirseğ","dirsek","কনুই"]],["shoulder",["shoulder","كتف","شانه","کندھ","bahu","कंध","कन्ध","omuz","omzu","কাঁধ"]],["knee",["knee","ركب","زانو","گھٹن","lutut","घुटन","dizim","dizi ","dizler","diz ","হাঁটু"]],
["hand",["hand ","hands ","palm","finger","thumb","يدي","اليد","يده ","يدها","يد ","إيدي","كف ","اصبع","اصابع","انگشت","انگلی","انگلیا","tangan","jari","उंगल","elim ","elimi","parmak","parmağ","আঙুল"]],["foot",["foot","feet","toe ","toes","heel","قدم","پاؤں","telapak kaki","पाँव","पांव","ayağ","ayak","পায়ের পাতা"]],
["arm",["arm ","arms ","ذراع","بازو","دست","ہاتھ","lengan","बाँह","बांह","बाजू","हाथ","kolum","kolu","kol ","হাত","বাহু"]],["leg",["leg ","legs ","thigh","shin","calf","رجل","ساق","فخذ","پام ","پایم","پا ","پای ","ٹانگ","kaki","paha","betis","पैर","टाँग","टांग","bacağ","bacak","পা ","পায়ে"]],
["neck",["neck","رقب","گردن","leher","गर्दन","boynum","boyun","ঘাড়"]],["back",["back ","spine","ظهر","کمر","پشت","punggung","pinggang","पीठ","कमर","sırt","belim","কোমর","পিঠ"]],["hip",["hip ","hips","pelvis","حوض","ورك","لگن","کولہ","pinggul","कूल्ह","kalça","নিতম্ব"]],
["head",["head ","رأس","سرم ","kepala","सिर","kafam","başım","মাথা"]],["chest",["chest","صدر","سینه","سینے","dada","छाती","सीने","göğs","বুক"]],["belly",["stomach","belly","بطن","شکم","پیٹ","perut","पेट","karnım","পেট"]]];
var MORE={arm:["shoulder","upperarm","elbow","forearm","wrist","hand"],leg:["thigh","knee","shin","calf","ankle","foot"],back:["upperback","lowerback"]};
var L=["left","يسار","ايسر","يسرى","چپ","بائی","بایا","kiri","बाय","बाएं","sol ","বাম"],R=["right ","يمين","ايمن","يمنى","راست","دائی","دایا","kanan","दाय","दाएं","sağ ","ডান"];
function guess(s){var x="  "+(" "+clean(s)+" ").replace(/ right (now|here|away|after|before|next)(?= )/g," ").replace(/ +/g,"  ").trim()+"  ",hint=[],pick=[],l=has(x,L),r=has(x,R),side=l===r?"":l?"_l":"_r";
W.forEach(function(w){if(!has(x,w[1]))return;w[1].forEach(function(k){x=x.replace(rx(k)," ")});
(MORE[w[0]]||[w[0]]).forEach(function(b){if(!TWO[b]){hint.push(b);if(!MORE[w[0]])pick.push(b)}else{(side?[side]:["_l","_r"]).forEach(function(q){hint.push(b+q)});if(side&&!MORE[w[0]])pick.push(b+side)}})});
var back=hint.length&&hint.every(function(h){return/back$/.test(h)});return{hint:hint,pick:pick,view:back?"b":"f"}}
function pic(list,l){var bk=list.some(function(p){return/back$|^calf/.test(p)}),fr=list.some(function(p){return!/back$|^calf/.test(p)});
return'<div class="pic" dir="ltr">'+(fr?"<figure>"+svg("f",list)+"<figcaption>"+T[l].f+"</figcaption></figure>":"")+(bk?"<figure>"+svg("b",list)+"<figcaption>"+T[l].b+"</figcaption></figure>":"")+"</div>"}
return{pic:pic,ids:ids,name:name,names:names,svg:svg,guess:guess,T:T}})();
