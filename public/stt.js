// Free voice recognition on the kiosk laptop itself: starts stt-worker.js and passes recordings to it.
// The model is a large one-time download, so it only starts when someone asks for it; after that it loads by itself.
var Whisper = (function () {
  var KEY = "najda-voice", worker = null, waiting = {}, n = 0;
  var me = { state: "off", pct: 0, device: "", onchange: null };
  function set(state) { me.state = state; if (me.onchange) me.onchange(); }
  function fail(why) {
    console.warn("Voice setup failed:", why);
    Object.keys(waiting).forEach(function (id) { waiting[id](null); }); waiting = {};
    worker = null; set("error");
  }
  me.enable = function () {
    if (me.state === "loading" || me.state === "ready") return;
    me.pct = 0; set("loading");
    var stt = (location.search.match(/[?&]stt=(cpu)/) || [])[1];
    worker = new Worker("stt-worker.js" + (stt ? "?stt=" + stt : ""), { type: "module" });
    worker.onerror = function (e) { fail(e.message || "could not start"); };
    worker.onmessage = function (e) {
      var d = e.data;
      if (d.type === "progress") { me.pct = d.pct; set("loading"); }
      else if (d.type === "ready") { me.device = d.device; try { localStorage.setItem(KEY, "1"); } catch (x) {} set("ready"); }
      else if (d.type === "error") fail(d.message);
      else if (d.type === "result") { var f = waiting[d.id]; delete waiting[d.id]; if (f) f(d.error ? null : d); }
    };
    worker.postMessage({ type: "load" });
  };
  // The free model garbles Bengali letters but writes Bengali speech down well in Hindi letters. The two alphabets
  // sit in the same order in Unicode, so each letter moves across by a fixed step.
  me.toBengali = function (t) {
    return t.normalize("NFD").replace(/([क-ठण-ह])़/g, "$1").replace(/[ऀ-ॣ०-९]/g, function (c) {
      var n = c.charCodeAt(0);
      return { 0x935: "ব", 0x933: "ল", 0x911: "ও", 0x949: "ো", 0x90d: "এ", 0x945: "ে" }[n] || String.fromCharCode(n + 0x80);
    });
  };
  // blob: a recording. lang: a language code, or null to detect it. Gives {text, lang}, or null.
  me.run = function (blob, lang) {
    return blob.arrayBuffer().then(function (b) { return new OfflineAudioContext(1, 16000, 16000).decodeAudioData(b); }).then(function (a) {
      return new Promise(function (done) {
        if (!worker) return done(null);
        var id = ++n; waiting[id] = function (r) {
          if (r && r.lang === "bn") r.text = me.toBengali(r.text);
          done(r);
        };
        worker.postMessage({ type: "run", id: id, audio: a.getChannelData(0).slice(), lang: lang });
      });
    });
  };
  me.wanted = function () { try { return localStorage.getItem(KEY) === "1"; } catch (x) { return false; } };
  return me;
})();
