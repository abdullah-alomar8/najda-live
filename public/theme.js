// One theme that follows the day in Madinah: dark from Maghrib (sunset), light from Fajr (sun 18.5° below, Umm al-Qura).
// Times are worked out here, no internet needed. ?theme=dark or ?theme=light overrides for testing.
(function () {
  var LAT = 24.4686, LNG = 39.6142, TZ = 3, R = Math.PI / 180;
  function times(now) { // today's Fajr and Maghrib as Madinah clock hours
    var d = new Date(now.getTime() + TZ * 3600e3), D = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12) / 864e5 + 2440587.5 - 2451545;
    var g = (357.529 + 0.98560028 * D) * R, q = 280.459 + 0.98564736 * D, L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R, e = (23.439 - 3.6e-7 * D) * R;
    var ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / R / 15, dec = Math.asin(Math.sin(e) * Math.sin(L));
    var eqt = q / 15 - ((ra % 24) + 24) % 24; eqt = eqt - 24 * Math.round(eqt / 24);
    var noon = 12 + TZ - LNG / 15 - eqt, lat = LAT * R;
    var t = function (a) { return Math.acos((-Math.sin(a * R) - Math.sin(dec) * Math.sin(lat)) / (Math.cos(dec) * Math.cos(lat))) / R / 15; };
    return { fajr: noon - t(18.5), maghrib: noon + t(0.833), hour: d.getUTCHours() + d.getUTCMinutes() / 60 };
  }
  function night(now) { var x = times(now); return x.hour >= x.maghrib || x.hour < x.fajr; }
  function apply() {
    var o = (location.search.match(/[?&]theme=(dark|light)/) || [])[1];
    document.documentElement.classList.toggle('night', o ? o === 'dark' : night(new Date()));
  }
  apply(); setInterval(apply, 60000);
  window.NajdaTheme = { times: times, night: night };
})();
