// Najda Live connection, shared by the kiosk, driver and hospital apps:
// demo PIN (asked once, kept on the device), API calls, and the live event stream with auto-reconnect.
var Live = (function () {
  var KEY = "najda-pin", pin = localStorage.getItem(KEY) || "", asking = null;
  var css = document.createElement("style");
  css.textContent = ".pinbox{position:fixed;inset:0;z-index:99;display:grid;place-items:center;background:rgba(13,18,28,.6);padding:16px}" +
    ".pinbox form{background:var(--surface,#fff);color:var(--ink,#161616);border-radius:24px;padding:28px;width:min(380px,100%);display:flex;flex-direction:column;gap:12px;font:16px/1.5 'IBM Plex Sans Arabic',system-ui,sans-serif;box-shadow:0 24px 48px -12px rgb(16 24 40 / .18)}" +
    ".pinbox b{font-size:18px;font-weight:600}.pinbox span{color:var(--muted,#6C737F);font-size:14px}.pinbox span:empty{display:none}" +
    ".pinbox input{font-size:24px;letter-spacing:8px;text-align:center;padding:8px 12px;border:1px solid var(--input,#D2D6DB);border-radius:12px;background:var(--surface,#fff);color:inherit}" +
    ".pinbox button{font:inherit;font-size:16px;font-weight:500;color:#fff;background:#0E7A4E;border:0;border-radius:12px;padding:8px 16px;min-height:48px;cursor:pointer}.pinbox button:hover{background:#0B633F}";
  document.head.appendChild(css);

  // Ask for the PIN in a small overlay; one prompt at a time.
  function ask(msg) {
    if (asking) return asking;
    asking = new Promise(function (done) {
      var d = document.createElement("div");
      d.className = "pinbox";
      d.innerHTML = '<form dir="auto"><b>Demo PIN · رمز العرض</b><span></span><input inputmode="numeric" autocomplete="off" aria-label="PIN" required><button>OK</button></form>';
      d.querySelector("span").textContent = msg;
      document.body.appendChild(d);
      var input = d.querySelector("input");
      input.focus();
      d.querySelector("form").onsubmit = function (e) {
        e.preventDefault();
        pin = input.value.trim();
        localStorage.setItem(KEY, pin);
        d.remove();
        asking = null;
        done();
      };
    });
    return asking;
  }

  // Give up on a request that hangs, instead of waiting forever.
  function limit(ms) { return window.AbortSignal && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined; }
  function api(method, url, body) {
    return fetch(url, { method: method, headers: { "content-type": "application/json", "x-pin": pin }, body: body && JSON.stringify(body), signal: limit(20000) })
      .then(function (r) {
        if (r.status === 401) return ask("Wrong PIN · رمز خاطئ").then(function () { return api(method, url, body); });
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      });
  }

  // onState({requests}) on connect and after every change; onConn(true|false) for the status dot.
  function connect(onState, onConn) {
    var es, last = 0;
    function open() {
      if (es) es.close();
      last = Date.now();
      es = new EventSource("/events?pin=" + encodeURIComponent(pin));
      es.addEventListener("ping", function () { last = Date.now(); });
      es.addEventListener("state", function (e) { last = Date.now(); onConn && onConn(true); onState(JSON.parse(e.data)); });
      es.onerror = function () {
        onConn && onConn(false);
        if (es.readyState !== 2) return; // the browser retries dropped connections by itself
        fetch("/api/ping", { headers: { "x-pin": pin } }).then(function (r) {
          if (r.status === 401) ask("Wrong PIN · رمز خاطئ").then(open); else setTimeout(open, 3000);
        }).catch(function () { setTimeout(open, 3000); });
      };
    }
    // The server pings every 10 s. Silence for 25 s means the connection died without telling us (Wi-Fi change, sleeping phone).
    setInterval(function () { if (last && !asking && Date.now() - last > 25000) { onConn && onConn(false); open(); } }, 5000);
    (pin ? Promise.resolve() : ask("Enter the demo PIN · أدخل رمز العرض")).then(open);
  }

  // Short two-tone alert for new requests; browsers allow sound only after the first tap.
  var ac = null;
  function unlock() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} }
  document.addEventListener("pointerdown", unlock);
  // Keep the screen on while the page is open (the phone and the tablet would otherwise go dark between patients).
  function awake() { try { if (navigator.wakeLock && !document.hidden) navigator.wakeLock.request("screen").catch(function () {}); } catch (e) {} }
  document.addEventListener("visibilitychange", awake); document.addEventListener("pointerdown", awake, { once: true }); awake();
  // Browsers keep a page silent until it is touched once: show that, so nobody misses a patient.
  function soundBar(text) {
    var b = document.createElement("button"); b.className = "soundbar"; b.textContent = text; var m = document.querySelector("main"); m.insertBefore(b, m.firstChild);
    document.addEventListener("pointerdown", function () { b.remove(); }, { once: true });
  }
  function toast(text) {
    var t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "alert"); t.textContent = text; document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 5000);
  }
  function beep(urgent) {
    try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
    if (!ac) return;
    (urgent ? [880, 660, 880, 660, 880] : [880, 660]).forEach(function (f, i) {
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.22;
      o.frequency.value = f; o.connect(g); g.connect(ac.destination);
      g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.start(t); o.stop(t + 0.2);
    });
  }
  // Soft bells on the kiosk: "light" when the arch opens, "ok" when help is confirmed, "tap" on the body picture.
  var BELLS = { light: [523, 659, 784, 1047], ok: [659, 988], tap: [880] };
  function chime(k) {
    if (!ac || ac.state !== "running") return;
    BELLS[k].forEach(function (f, i) {
      [1, 2.76].forEach(function (m, j) {
        var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.13, d = k === "tap" ? 0.18 : 1.5 / (j + 1);
        o.frequency.value = f * m; o.connect(g); g.connect(ac.destination);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(j ? 0.012 : 0.06, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.start(t); o.stop(t + d);
      });
    });
  }
  // A spoken message from the server, as an address the player can use.
  function sound(url) { return fetch(url, { headers: { "x-pin": pin }, signal: limit(8000) }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.blob(); }).then(function (b) { return URL.createObjectURL(b); }); }
  // Send recorded audio as the raw body (used for speech to text).
  function upload(url, blob) {
    return fetch(url, { method: "POST", headers: { "content-type": blob.type || "audio/webm", "x-pin": pin }, body: blob, signal: limit(45000) })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  }

  // Backup translation from this device. The free services can refuse the server's shared address but still answer a phone or tablet.
  function getJson(url) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 6000);
    return fetch(url, { signal: c.signal }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .finally(function () { clearTimeout(t); });
  }
  function translate(text, to, from) {
    var q = encodeURIComponent(text);
    return getJson("https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&dt=t&tl=" + to + "&q=" + q)
      .then(function (d) { var t = d[0].map(function (x) { return x[0]; }).join("").trim(); if (!t) throw new Error("empty"); return t; })
      .catch(function () {
        return getJson("https://api.mymemory.translated.net/get?langpair=" + from + "|" + to + "&q=" + q)
          .then(function (d) { return d.responseStatus == 200 && d.responseData.translatedText.trim() || null; });
      }).catch(function () { return null; });
  }
  // Fill in words_<to> on requests the server could not translate. Each request is tried once; redraw runs when an answer arrives.
  var tried = {};
  function fillWords(requests, to, redraw) {
    var f = "words_" + to;
    requests.forEach(function (r) {
      if (!r.translated || r[f] || r.lang === to) return;
      if (r.id in tried) { r[f] = tried[r.id]; return; }
      tried[r.id] = null;
      translate(r.words, to, r.lang).then(function (t) { tried[r.id] = t; redraw(); });
    });
  }

  return { api: api, connect: connect, beep: beep, chime: chime, soundBar: soundBar, toast: toast, upload: upload, sound: sound, fillWords: fillWords, translate: translate };
})();
