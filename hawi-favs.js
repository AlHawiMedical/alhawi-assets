/*! © 2026 Dr. Hassan Alduvayhi — All rights reserved. Unauthorized copying or reuse is prohibited.
    My favourites: every heart on the site in one page, filtered by section | v0.1.0 (ar/en/tr) | requires hawi-core.js v0.5.2
    Page: <div data-hawi-app="favs"></div> on /p/favourites.html. Data: H.fav (account document apps/fav).
    NEW SECTION WITH HEARTS: one line in APPS below (app id as used in H.fav.btn / H.fav.set). */
(function (w, d) {
  'use strict';
  var H = w.Hawi; if (!H || !H.fav) return;
  var bi = H.bi, esc = H.esc;
  function B(ar, en, tr) { return { ar: ar, en: en, tr: tr }; }
  var APPS = {
    'case': B('الحالات السريرية', 'Clinical Cases', 'Klinik Vakalar'),
    mindmap: B('الخرائط الذهنية', 'Mind Maps', 'Zihin Haritaları'),
    'ecg-lib': B('مكتبة النظم', 'Rhythm Library', 'Ritim Kütüphanesi'),
    ecg: B('حالات تخطيط القلب', 'ECG Cases', 'EKG Vakaları'),
    lesson: B('الدروس والمقالات', 'Lessons & articles', 'Dersler ve yazılar')
  };
  var L = {
    all: B('الكل', 'All', 'Tümü'), n: B('في المفضلة', 'saved', 'kayıtlı'),
    empty: B('لا شيء في المفضلة بعد. اضغط القلب ♡ في أي حالة أو خريطة أو نظم أو درس ليظهر هنا.', 'Nothing saved yet. Tap the heart ♡ on any case, map, rhythm or lesson to see it here.', 'Henüz favori yok. Burada görmek için herhangi bir vaka, harita, ritim veya dersteki kalbe ♡ dokunun.'),
    rm: B('أزل من المفضلة', 'Remove from favourites', 'Favorilerden çıkar')
  };
  var CSS = '.hwf{display:grid;gap:12px}.hwf *{box-sizing:border-box}' +
    '.hwf-row{display:flex;flex-wrap:wrap;gap:6px}.hwf-chip{font:inherit;font-size:13px;padding:5px 12px;border-radius:999px;border:1px solid var(--hw-line);background:transparent;color:inherit;cursor:pointer}' +
    '.hwf-chip[aria-pressed=true]{background:var(--hw-accent);border-color:var(--hw-accent);color:#fff}.hwf-chip b{font-weight:600;opacity:.75;margin-inline-start:4px}' +
    '.hwf-n{font-size:13px;opacity:.7;margin:0}.hwf-g{display:grid;gap:10px;grid-template-columns:1fr;list-style:none;margin:0;padding:0}@media(min-width:640px){.hwf-g{grid-template-columns:1fr 1fr}}' +
    '.hwf-g>li{position:relative;margin:0!important;padding:0!important;list-style:none}' +
    '.hwf-c{display:block;height:100%;padding:12px 14px;padding-inline-end:48px;border-radius:14px;border:1px solid var(--hw-line);color:inherit;text-decoration:none}.hwf-c:hover{border-color:var(--hw-accent)}' +
    /* section name: its own line above the title, small soft text, no pill (Hassan's card rule) */
    '.hwf-s{display:block;font-size:12px;opacity:.65}.hwf-t{display:block;font-weight:700;margin-top:2px;line-height:1.5}' +
    '.hwf-g .hw-fav{position:absolute;top:8px;inset-inline-end:8px;margin:0}';

  H.apps.favs = function (mount) {
    if (!d.getElementById('hwf-css')) { var st = d.createElement('style'); st.id = 'hwf-css'; st.textContent = CSS; d.head.appendChild(st); }
    var cur = '*';
    function draw() {
      var all = H.fav.list(), by = {};
      all.forEach(function (r) { by[r.app] = (by[r.app] || 0) + 1; });
      if (cur !== '*' && !by[cur]) cur = '*';
      if (!all.length) { mount.innerHTML = '<div class="hw-case hwf"><p class="hwf-n">' + bi(L.empty) + '</p></div>'; return; }
      var apps = Object.keys(APPS).filter(function (a) { return by[a]; }), list = all.filter(function (r) { return cur === '*' || r.app === cur; });
      mount.innerHTML = '<div class="hw-case hwf">' +
        (apps.length > 1 ? '<div class="hwf-row">' + ['*'].concat(apps).map(function (a) {
          return '<button type="button" class="hwf-chip" data-a="' + a + '" aria-pressed="' + (cur === a) + '">' + bi(a === '*' ? L.all : APPS[a]) + '<b>' + (a === '*' ? all.length : by[a]) + '</b></button>';
        }).join('') + '</div>' : '') +
        '<p class="hwf-n">' + list.length + ' ' + bi(L.n) + '</p><ul class="hwf-g">' + list.map(function (r) {
          return '<li><a class="hwf-c" href="' + esc(r.u) + '">' + (APPS[r.app] ? '<span class="hwf-s">' + bi(APPS[r.app]) + '</span>' : '') +
            '<span class="hwf-t">' + bi(r.t || r.u) + '</span></a>' +
            '<button type="button" class="hw-fav" aria-pressed="true" data-k="' + esc(r.app + '\u0001' + r.id) + '" title="' + esc(H.t(L.rm)) + '" aria-label="' + esc(H.t(L.rm)) + '">' + H.HEART + '</button></li>';
        }).join('') + '</ul></div>';
    }
    mount.addEventListener('click', function (e) {
      var c = e.target.closest('[data-a]'); if (c) { cur = c.getAttribute('data-a'); draw(); return; }
      var b = e.target.closest('[data-k]'); if (!b) return;
      var k = b.getAttribute('data-k').split('\u0001'); H.fav.set(k[0], k[1], 0); draw();
    });
    /* hearts changed in another tab, or the account sync brought new ones */
    w.addEventListener('hawi:store', function (e) { if (e.detail && e.detail.key === 'fav:prog') draw(); });
    w.addEventListener('storage', function (e) { if (e.key === 'hawi:fav:prog') draw(); });
    draw();
  };
  if (d.readyState !== 'loading' && H.boot) H.boot();
})(window, document);
