// Najda Live connection, shared by the kiosk, driver and hospital apps:
// demo PIN (asked once, kept on the device), API calls, and the live event stream with auto-reconnect.
var Live = (function () {
  var KEY = "najda-pin", pin = localStorage.getItem(KEY) || "", asking = null;
  var css = document.createElement("style");
  css.textContent = ".pinbox{position:fixed;inset:0;z-index:99;display:grid;place-items:center;background:rgba(5,20,14,.6);padding:20px}" +
    ".pinbox form{background:#fff;color:#13221B;border-radius:16px;padding:24px;width:min(340px,100%);display:flex;flex-direction:column;gap:10px;font:16px system-ui,sans-serif}" +
    ".pinbox input{font-size:24px;letter-spacing:6px;text-align:center;padding:10px;border:1px solid #cfdcd5;border-radius:12px}" +
    ".pinbox button{font-size:17px;font-weight:600;color:#fff;background:#0F7A52;border:0;border-radius:10px;padding:12px;min-height:48px}";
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

  function api(method, url, body) {
    return fetch(url, { method: method, headers: { "content-type": "application/json", "x-pin": pin }, body: body && JSON.stringify(body) })
      .then(function (r) {
        if (r.status === 401) return ask("Wrong PIN · رمز خاطئ").then(function () { return api(method, url, body); });
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      });
  }

  // onState({requests}) on connect and after every change; onConn(true|false) for the status dot.
  function connect(onState, onConn) {
    var es;
    function open() {
      es = new EventSource("/events?pin=" + encodeURIComponent(pin));
      es.addEventListener("state", function (e) { onConn && onConn(true); onState(JSON.parse(e.data)); });
      es.onerror = function () {
        onConn && onConn(false);
        if (es.readyState !== 2) return; // the browser retries dropped connections by itself
        fetch("/api/ping", { headers: { "x-pin": pin } }).then(function (r) {
          if (r.status === 401) ask("Wrong PIN · رمز خاطئ").then(open); else setTimeout(open, 3000);
        }).catch(function () { setTimeout(open, 3000); });
      };
    }
    (pin ? Promise.resolve() : ask("Enter the demo PIN · أدخل رمز العرض")).then(open);
  }

  // Short two-tone alert for new requests; browsers allow sound only after the first tap.
  var ac = null;
  function unlock() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} }
  document.addEventListener("pointerdown", unlock);
  function beep() {
    try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
    if (!ac) return;
    [880, 660].forEach(function (f, i) {
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.22;
      o.frequency.value = f; o.connect(g); g.connect(ac.destination);
      g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.start(t); o.stop(t + 0.2);
    });
  }
  // Send recorded audio as the raw body (used for speech to text).
  function upload(url, blob) {
    return fetch(url, { method: "POST", headers: { "content-type": blob.type || "audio/webm", "x-pin": pin }, body: blob })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  }

  return { api: api, connect: connect, beep: beep, upload: upload };
})();
