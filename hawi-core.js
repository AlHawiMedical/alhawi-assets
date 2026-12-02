/*! © 2026 Dr. Hassan Alduvayhi — All rights reserved. Unauthorized copying or reuse is prohibited. */
/*! Core: i18n helpers (ar/en/tr), tabs engine, accordion, modal, storage (progress + mistakes log), related posts, tab order,
    tooltip shortcodes [[…]] (loads hawi-tt.js on demand), SHAM Cards membership (H.cards) | v0.5.6
    v0.5: H.cards (add / has / off / due) + every new mistake in H.log becomes a card automatically (any app)
    v0.5.1: section crumb in the theme breadcrumb (H.SECTIONS): Home › Mind Maps › Internal Medicine
    v0.5.2: H.fav — one favourites store for every section (+ heart on section posts without an app, e.g. ECG lessons)
    v0.5.3: heart on every post (theme "Read later" hidden site-wide)
    v0.5.4: H.MM_CATS — mind map categories; on a map post the 3rd crumb = its category (Home › Mind Maps › Cardiology)
    v0.5.5: mind maps join the log and the cards — H.mmBranches (stable branch keys); H.log.put(…, {only}) for partial
            attempts; a mistake may point to an existing card (m.card) instead of a log:… snapshot card
    v0.5.6: an icon per mind map category (MM_CATS[k].i) + H.mmIco(k, px) — used by the home page and the mind maps hub */
(function (w, d) {
  'use strict';
  var H = w.Hawi = w.Hawi || {};
  H.version = '0.5.5';
  /* where this file came from: sibling files (hawi-tt.js, hawi-glossary.json) load from the same folder with the same ?v= */
  (function () {
    var s = d.currentScript && d.currentScript.src || '', m = s.match(/^(.*\/)hawi-core\.js(\?[^#]*)?/);
    H.base = m ? m[1] : 'https://alhawimedical.github.io/alhawi-assets/'; H.ver = m && m[2] || '';
  })();
  H.apps = H.apps || {};

  /* ---------- text & i18n ---------- */
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  H.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); };
  /* minimal markup: **bold** */
  H.fmt = function (s) { return H.tt(H.esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')); };
  /* tooltip shortcodes on already-escaped text (so nothing here can inject markup):
     [[term]] -> glossary lookup by name/alias · [[term|#key]] -> glossary entry · [[term|explanation]] -> inline (Syria24News form) */
  var TT = /\[\[([^\[\]|]{1,120}?)(?:\|([^\[\]]{1,600}?))?\]\]/g;
  H.tt = function (html) {
    if (html.indexOf('[[') < 0) return html;
    return html.replace(TT, function (all, t, x) {
      t = t.trim(); if (!t) return all;
      x = x == null ? '' : x.trim();
      var at = x.charAt(0) === '#' ? ' data-k="' + H.slug(x.slice(1)) + '"' : x ? ' data-d="' + x + '"' : '';
      H.needTT();
      return '<span class="hw-tt" tabindex="0" role="button"' + at + '>' + t + '</span>';
    });
  };
  /* load hawi-tt.js once, only on pages that actually have tooltips */
  H.needTT = function () {
    if (H._ttLoad) return; H._ttLoad = 1;
    setTimeout(function () {
      if (H.ttInit) return;
      var e = d.createElement('script'); e.src = H.base + 'hawi-tt.js' + H.ver; (d.body || d.head).appendChild(e);
    }, 0);
  };
  H.LANGS = ['ar', 'en', 'tr'];
  H.lang = function () {
    if (w.hawiLang && w.hawiLang.get) return w.hawiLang.get();
    var l = d.documentElement.getAttribute('data-lang');
    return H.LANGS.indexOf(l) > -1 ? l : 'ar';
  };
  function has(s) { return s != null && String(s).trim() !== ''; }
  /* multilingual value -> one span per language (switching needs no re-render).
     tr is optional: when missing, Turkish readers see the English span (CSS fallback). */
  H.bi = function (v) {
    if (v == null) return '';
    if (typeof v !== 'object') return H.fmt(v);
    var ar = v.ar != null ? v.ar : v.en, en = v.en != null ? v.en : v.ar, tr = has(v.tr) ? v.tr : null;
    if (ar === en && (tr == null || tr === en)) return H.fmt(ar);
    return '<span class="lng-ar" lang="ar">' + H.fmt(ar) + '</span><span class="lng-en" lang="en">' + H.fmt(en) + '</span>' +
      (tr != null ? '<span class="lng-tr" lang="tr">' + H.fmt(tr) + '</span>' : '');
  };
  /* plain text in the current language (attributes, aria) */
  H.t = function (v) {
    if (v == null) return '';
    if (typeof v !== 'object') return String(v);
    var l = H.lang();
    if (l === 'tr' && has(v.tr)) return v.tr;
    return (l === 'ar' ? (v.ar != null ? v.ar : v.en) : (v.en != null ? v.en : v.ar)) || '';
  };

  /* ---------- data encoding (HW1) ----------
     Obfuscates case data inside posts so answers are not readable in page source
     or copyable by scrapers. Not cryptographic security: it raises the bar. */
  var SECRET = 'alHawi.v1#الحاوي-في-الطب';
  function mixBytes(bytes) {
    var key = new TextEncoder().encode(SECRET), k = key.length, out = new Uint8Array(bytes.length);
    for (var i = 0; i < bytes.length; i++) out[i] = bytes[i] ^ key[i % k] ^ ((i * 31 + 7) & 255);
    return out;
  }
  H.encode = function (obj) {
    var bytes = mixBytes(new TextEncoder().encode(typeof obj === 'string' ? obj : JSON.stringify(obj)));
    var bin = '', CH = 0x8000;
    for (var i = 0; i < bytes.length; i += CH) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    return 'HW1.' + btoa(bin);
  };
  H.decode = function (str) {
    str = String(str || '').trim();
    if (str.indexOf('HW1.') !== 0) return JSON.parse(str);
    var bin = atob(str.slice(4).replace(/\s+/g, '')), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(mixBytes(bytes)));
  };

  /* ---------- storage (safe) ----------
     One storage layer for every app, so accounts (Firebase) can plug in later without touching the apps.
     Keys: hawi:<app>:prog (progress) · hawi:<app>:log (mistakes) · hawi:<app>:<other> (synced data)
           hawi:<app>:pref (this device only) · hawi:meta (version, device id).
     Every write fires window event 'hawi:store' {key, sync}; a future sync layer listens to it
     (and batches writes) — apps never talk to the server directly. */
  function emit(k) {
    try { w.dispatchEvent(new CustomEvent('hawi:store', { detail: { key: k, sync: H.store.sync(k) } })); } catch (e) {}
  }
  H.store = {
    get: function (k, def) { try { var v = localStorage.getItem('hawi:' + k); return v ? JSON.parse(v) : def; } catch (e) { return def; } },
    set: function (k, v) { try { localStorage.setItem('hawi:' + k, JSON.stringify(v)); } catch (e) {} emit(k); },
    del: function (k) { try { localStorage.removeItem('hawi:' + k); } catch (e) {} emit(k); },
    /* keys (without 'hawi:') that start with a prefix */
    keys: function (pre) {
      var out = [];
      try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('hawi:' + (pre || '')) === 0) out.push(k.slice(5)); } } catch (e) {}
      return out;
    },
    /* goes to the account? only <app>:prog|log|train|data — device prefs, meta and pre-v0.4 keys stay local */
    sync: function (k) { return /^[a-z0-9-]+:(prog|log|train|data)$/.test(k); }
  };
  /* meta: data version + random device id (to tell devices apart when merging) */
  H.meta = function () {
    var m = H.store.get('meta', null);
    if (!m || !m.dev) {
      m = m || {};
      m.v = 2; m.dev = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); m.mig = m.mig || {};
      H.store.set('meta', m);
    }
    return m;
  };
  /* run an app's one-time migration (fn) once per device; old keys are kept (removed in a later version) */
  H.migrate = function (name, fn) {
    var m = H.meta(); if (m.mig && m.mig[name]) return;
    try { fn(); } catch (e) { return; }
    m = H.meta(); m.mig = m.mig || {}; m.mig[name] = Date.now(); H.store.set('meta', m);
  };
  H.path = function () { return location.pathname; };

  /* progress per item: H.prog(app) -> { get(id), set(id, rec), score(id, score, extra), all(), del(id), clear() }
     record: { best, last, n, at, ...app fields } ; merge rule later: best/n = max, the rest from the newest 'at' */
  H.prog = function (app) {
    var K = app + ':prog';
    function load() { var x = H.store.get(K, null); return x && x.r ? x : { v: 1, r: {} }; }
    return {
      get: function (id) { return load().r[id] || null; },
      all: function () { return load().r; },
      set: function (id, rec) { var x = load(); rec.at = Date.now(); x.r[id] = rec; H.store.set(K, x); return rec; },
      score: function (id, score, extra) {
        var x = load(), r = x.r[id] || { best: null, n: 0 };
        r.best = r.best == null ? score : Math.max(r.best, score); r.last = score; r.n = (r.n || 0) + 1; r.at = Date.now();
        if (extra) for (var k in extra) r[k] = extra[k];
        x.r[id] = r; H.store.set(K, x); return r;
      },
      del: function (id) { var x = load(); delete x.r[id]; H.store.set(K, x); },
      clear: function () { H.store.del(K); }
    };
  };

  /* mistakes log, one shape for every app (the general log reads them all):
     entry { id:'app:item:ref', app, it, k:'miss'|'bad'|'step', ref, x:{ar,en,tr} short text, t:{..} item title,
             tags:[], sp, lv, u: path (+#hash) to retry, c: times repeated, at, d: app data }
     H.log.put(app, item, mistakes[{k, ref, x, d}], info{t, tags, sp, lv, u}) keeps the LAST attempt only:
     mistakes no longer made are removed, repeated ones get c+1. Max H.log.MAX per app (oldest dropped).
     v0.5.5: info.only = [refs] — a partial attempt (e.g. one part of a mind map) replaces only those refs;
             m.card = 'source:key' — the mistake's card is that existing card (no copied log:… card). */
  H.log = {
    MAX: 2000,
    APPS: ['case', 'ecg', 'mindmap'],
    _load: function (app) { var x = H.store.get(app + ':log', null); return x && x.e ? x : { v: 1, e: {} }; },
    put: function (app, item, list, info) {
      var x = H.log._load(app), now = Date.now(), keep = {}, fresh = [];
      info = info || {};
      (list || []).forEach(function (m) {
        var id = app + ':' + item + ':' + m.ref, old = x.e[id];
        keep[id] = 1;
        x.e[id] = {
          id: id, app: app, it: item, k: m.k || 'miss', ref: String(m.ref), x: m.x || null, t: info.t || null,
          tags: (info.tags || []).slice(0, 8), sp: info.sp || null, lv: info.lv || 0, u: info.u || H.path(),
          c: old ? (old.c || 1) + 1 : 1, at: now, d: m.d || null
        };
        if (m.card) x.e[id].card = String(m.card);
        fresh.push(x.e[id]);
      });
      var only = info.only ? info.only.map(String) : null;
      Object.keys(x.e).forEach(function (id) { if (x.e[id].it === item && !keep[id] && (!only || only.indexOf(x.e[id].ref) > -1)) delete x.e[id]; });
      var ids = Object.keys(x.e);
      if (ids.length > H.log.MAX) {
        ids.sort(function (a, b) { return x.e[a].at - x.e[b].at; }).slice(0, ids.length - H.log.MAX).forEach(function (id) { delete x.e[id]; });
      }
      H.store.set(app + ':log', x);
      if (fresh.length && H.cards) H.cards.fromLog(fresh);
    },
    /* H.log.list({app, it, tag, sp}) -> entries, newest first */
    list: function (f) {
      f = f || {};
      var apps = f.app ? [f.app] : H.log.APPS, out = [];
      apps.forEach(function (a) { var e = H.log._load(a).e; Object.keys(e).forEach(function (id) { out.push(e[id]); }); });
      return out.filter(function (e) {
        var sp = e.sp && typeof e.sp === 'object' ? e.sp.en : e.sp;
        return (!f.it || e.it === f.it) && (!f.tag || (e.tags || []).indexOf(f.tag) > -1) && (!f.sp || sp === f.sp);
      }).sort(function (a, b) { return b.at - a.at; });
    },
    count: function (app) { return Object.keys(H.log._load(app).e).length; },
    clear: function (app, item) {
      if (!item) { H.store.del(app + ':log'); return; }
      var x = H.log._load(app); Object.keys(x.e).forEach(function (id) { if (x.e[id].it === item) delete x.e[id]; }); H.store.set(app + ':log', x);
    }
  };

  /* ---------- SHAM Cards: which cards a student has (the review engine itself is in hawi-cards.js) ----------
     A card is a reference 'source:key' — gloss:stemi · ecg:af · deck:<deck>:<card> · log:<mistake id> · later qbank:…, ddx:… —
     so any app (now or future) adds cards with one call: H.cards.add(ref, {how, z}). Its schedule (FSRS) lives in
     H.prog('cards') = account document apps/cards; the merge keeps the newest review of each card on every device.
     rec { st: 0 new|1 learning|2 review|3 relearning, s, df, due, lr, n, l, add, how, x: 1 = removed }
     Mistake cards keep the mistake text (it outlives the log once corrected) in H.prog('cardz') = a second account
     document, so thousands of mistake cards never push the schedules past Firestore's document size:
     cardz rec { z: { k, x:{ar,en,tr}, d } } — title and link come from the app's own progress record (H.prog(app)). */
  function dayEnd(t) { var x = new Date(t || Date.now()); if (x.getHours() >= 4) x.setDate(x.getDate() + 1); x.setHours(4, 0, 0, 0); return +x; }
  H.cards = {
    MAXZ: 2500,
    dayEnd: dayEnd,
    p: function () { return H.prog('cards'); },
    pref: function () { var p = H.store.get('cards:pref', null) || {}; return { auto: p.auto !== false, perDay: p.perDay > 0 ? +p.perDay : 20 }; },
    get: function (ref) { return H.cards.p().get(ref); },
    has: function (ref) { var r = H.cards.get(ref); return !!(r && !r.x); },
    /* add (or bring back a removed card with its history); returns the record */
    add: function (ref, o) {
      o = o || {}; var P = H.cards.p(), r = P.get(ref);
      if (o.z) H.prog('cardz').set(ref, { z: o.z });
      if (r && !r.x) return r;
      if (r) { delete r.x; return P.set(ref, r); }
      return P.set(ref, { st: 0, due: Date.now(), n: 0, l: 0, add: Date.now(), how: o.how || 'add' });
    },
    z: function (ref) { var r = H.prog('cardz').get(ref); return r && r.z || null; },
    off: function (ref) { var P = H.cards.p(), r = P.get(ref); if (r && !r.x) { r.x = 1; P.set(ref, r); } },
    /* due now: learning + reviews due before the day ends (new cards count separately, up to the daily limit) */
    due: function () {
      var all = H.cards.p().all(), end = dayEnd(), now = Date.now(), o = { rev: 0, learn: 0, fresh: 0 };
      Object.keys(all).forEach(function (k) {
        var r = all[k]; if (!r || r.x) return;
        if (!r.st) o.fresh++; else if (r.st === 2 ? r.due < end : r.due <= now + 20 * 60000) r.st === 2 ? o.rev++ : o.learn++;
      });
      return o;
    },
    /* mistakes -> cards (called by H.log.put; works for every app). A repeated or returning mistake is due again now. */
    fromLog: function (list) {
      if (!H.cards.pref().auto) return;
      function load(k) { var x = H.store.get(k, null); return x && x.r ? x : { v: 1, r: {} }; }
      var x = load('cards:prog'), zs = load('cardz:prog'), now = Date.now(), n = 0, zw = 0;
      list.forEach(function (e) {
        var ref = e.card || 'log:' + e.id, r = x.r[ref], z = { k: e.k, x: e.x };
        if (e.d) z.d = e.d;
        if (r && r.x) return; /* the student removed this card: respect it */
        if (!r) r = { st: 0, due: now, n: 0, l: 0, add: now, how: 'auto' };
        else if (r.st) r.due = now;
        r.at = now; x.r[ref] = r; n++;
        if (!e.card) { zs.r[ref] = { z: z, at: now }; zw = 1; } /* a content card (e.card) renders itself: no snapshot */
      });
      if (!n) return;
      /* keep the account documents small: past MAXZ mistake texts, the oldest well-learned mistake cards retire
         (removed like a card the student deleted; mature = review state with stability >= 21 days), then the oldest */
      var ids = Object.keys(zs.r), over = ids.length - H.cards.MAXZ;
      if (over > 0) {
        function mature(k) { var c = x.r[k]; return c && c.st === 2 && c.s >= 21 ? 0 : 1; }
        ids.sort(function (a, b) { return mature(a) - mature(b) || (zs.r[a].at || 0) - (zs.r[b].at || 0); }).slice(0, over).forEach(function (k) {
          delete zs.r[k]; if (x.r[k]) { x.r[k].x = 1; x.r[k].at = now; }
        });
      }
      if (zw || over > 0) H.store.set('cardz:prog', zs);
      H.store.set('cards:prog', x);
    }
  };

  /* ---------- icons ---------- */
  var I = {
    lock: '<path d="M7 11V8a5 5 0 0 1 10 0v3"/><rect x="4.5" y="11" width="15" height="10" rx="2.5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    alert: '<circle cx="12" cy="12" r="9.5"/><path d="M12 7.5v5.5M12 16.5v.01"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    bolt: '<path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12L13 2z"/>',
    redo: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>'
  };
  H.icon = function (n) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (I[n] || '') + '</svg>';
  };

  /* ---------- tabs engine ----------
     H.tabs(root, {
       id, variant: 'steps'|'pills'|'line', numbered: bool, hash: bool,
       tabs: [{ id, label:{ar,en}, locked, done, render(panel, api) | html }],
       active, onChange(id), onLocked(id)
     }) -> api
     Panels render lazily on first open; any render() may create nested H.tabs. */
  var uidN = 0;
  H.tabs = function (root, o) {
    o = o || {};
    var uid = o.id || ('hwt' + (++uidN));
    var tabs = o.tabs || [];
    var byId = {}, current = null;
    root.classList.add('hw-tabs', 'hw-tabs--' + (o.variant || 'pills'));
    var list = d.createElement('div');
    list.className = 'hw-tablist'; list.setAttribute('role', 'tablist');
    var panels = d.createElement('div'); panels.className = 'hw-panels';
    root.innerHTML = ''; root.appendChild(list); root.appendChild(panels);

    tabs.forEach(function (t, i) {
      var b = d.createElement('button');
      b.type = 'button'; b.className = 'hw-tab'; b.id = uid + '-tab-' + t.id;
      b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', uid + '-panel-' + t.id);
      b.innerHTML = (o.numbered ? '<span class="hw-tab-num">' + (i + 1) + '</span>' : '') +
        '<span class="hw-tab-l">' + H.bi(t.label) + '</span><span class="hw-tab-lock" hidden>' + H.icon('lock') + '</span>';
      var p = d.createElement('div');
      p.className = 'hw-panel'; p.id = uid + '-panel-' + t.id; p.hidden = true;
      p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); p.tabIndex = 0;
      list.appendChild(b); panels.appendChild(p);
      byId[t.id] = { t: t, b: b, p: p, i: i, rendered: false };
      setLock(t.id, !!t.locked); setDone(t.id, !!t.done);
      b.addEventListener('click', function () {
        if (byId[t.id].locked) { shake(b); if (o.onLocked) o.onLocked(t.id); return; }
        api.select(t.id);
      });
    });

    list.addEventListener('keydown', function (e) {
      var k = e.key, ids = tabs.map(function (t) { return t.id; }).filter(function (id) { return !byId[id].locked; });
      if (!ids.length) return;
      var rtl = getComputedStyle(root).direction === 'rtl';
      var idx = ids.indexOf(current), n = null;
      if (k === 'ArrowRight') n = idx + (rtl ? -1 : 1);
      else if (k === 'ArrowLeft') n = idx + (rtl ? 1 : -1);
      else if (k === 'Home') n = 0; else if (k === 'End') n = ids.length - 1;
      if (n === null) return;
      e.preventDefault();
      n = (n + ids.length) % ids.length;
      api.select(ids[n], { focus: true });
    });

    function shake(b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
    function setLock(id, v) {
      var x = byId[id]; if (!x) return; x.locked = v;
      x.b.classList.toggle('is-locked', v); x.b.setAttribute('aria-disabled', v ? 'true' : 'false');
      x.b.querySelector('.hw-tab-lock').hidden = !v;
    }
    function setDone(id, v) { var x = byId[id]; if (x) x.b.classList.toggle('is-done', v); }
    function render(x) {
      x.p.innerHTML = '';
      if (typeof x.t.render === 'function') x.t.render(x.p, api); else x.p.innerHTML = x.t.html || '';
      x.rendered = true;
    }

    var api = {
      el: root,
      get active() { return current; },
      select: function (id, opt) {
        var x = byId[id]; if (!x || x.locked) return false;
        tabs.forEach(function (t) {
          var y = byId[t.id], on = t.id === id;
          y.b.setAttribute('aria-selected', on ? 'true' : 'false');
          y.b.tabIndex = on ? 0 : -1; y.p.hidden = !on;
        });
        if (!x.rendered) render(x);
        var changed = current !== id; current = id;
        if (opt && opt.focus) x.b.focus();
        if (x.b.scrollIntoView && list.scrollWidth > list.clientWidth) x.b.scrollIntoView({ block: 'nearest', inline: 'center' });
        if (o.hash && changed && !(opt && opt.silent)) { try { history.replaceState(null, '', '#' + id); } catch (e) {} }
        if (changed && o.onChange) o.onChange(id);
        return true;
      },
      lock: function (id) { setLock(id, true); },
      unlock: function (id) { setLock(id, false); },
      done: function (id, v) { setDone(id, v !== false); },
      isLocked: function (id) { return !!(byId[id] && byId[id].locked); },
      panel: function (id) { return byId[id] && byId[id].p; },
      rerender: function (id) { var x = byId[id]; if (x) { if (x.p.hidden) x.rendered = false; else render(x); } }
    };

    var start = o.active || (tabs[0] && tabs[0].id);
    if (o.hash && location.hash) {
      var h = location.hash.slice(1);
      if (byId[h] && !byId[h].locked) start = h;
    }
    if (start) api.select(start, { silent: true });
    return api;
  };

  /* ---------- accordion (native <details>) ----------
     H.accordion(root, [{ id, title:{ar,en}, open, count, render(body) | html }], { soft }) */
  H.accordion = function (root, items, o) {
    o = o || {};
    root.classList.add('hw-acc'); if (o.soft) root.classList.add('hw-acc--soft');
    var out = {};
    items.forEach(function (it) {
      var det = d.createElement('details'); if (it.open) det.open = true;
      det.innerHTML = '<summary><span class="hw-acc-t">' + H.bi(it.title) + '</span><span class="hw-acc-c"></span>' + H.icon('chev').replace('<svg ', '<svg class="hw-chev" ') + '</summary><div class="hw-acc-b"></div>';
      var body = det.querySelector('.hw-acc-b');
      var done = false;
      function fill() { if (done) return; done = true; if (typeof it.render === 'function') it.render(body); else body.innerHTML = it.html || ''; }
      if (it.open) fill();
      det.addEventListener('toggle', function () { if (det.open) fill(); });
      root.appendChild(det);
      out[it.id] = { el: det, body: body, fill: fill, count: function (html) { det.querySelector('.hw-acc-c').innerHTML = html || ''; } };
    });
    return out;
  };

  /* ---------- modal ----------
     H.modal({ icon, title:{ar,en}, body: html, actions:[{label, kind, onClick(close)}] }) -> close() */
  H.modal = function (o) {
    var prev = d.activeElement;
    var m = d.createElement('div');
    m.className = 'hw-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = '<div class="hw-modal-box"><div class="hw-modal-h">' + (o.icon ? H.icon(o.icon) : '') +
      '<span>' + H.bi(o.title) + '</span><button type="button" class="hw-modal-x" aria-label="×">×</button></div>' +
      '<div class="hw-modal-c">' + (o.body || '') + '</div><div class="hw-modal-acts"></div></div>';
    var acts = m.querySelector('.hw-modal-acts');
    function close() { d.removeEventListener('keydown', onKey); m.remove(); if (prev && prev.focus) prev.focus(); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    (o.actions || []).forEach(function (a) {
      var b = d.createElement('button'); b.type = 'button';
      b.className = 'hw-btn' + (a.kind ? ' hw-btn--' + a.kind : '');
      b.innerHTML = (a.icon ? H.icon(a.icon) : '') + H.bi(a.label);
      b.addEventListener('click', function () { if (a.onClick) a.onClick(close); else close(); });
      acts.appendChild(b);
    });
    if (!acts.children.length) acts.remove();
    m.querySelector('.hw-modal-x').addEventListener('click', close);
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    d.addEventListener('keydown', onKey);
    d.body.appendChild(m);
    var f = acts.querySelector('button') || m.querySelector('.hw-modal-x'); if (f) f.focus();
    return close;
  };

  /* tab order chosen on the page: <div data-hawi-app="…" data-order="lessons,train,cases"> ;
     listed ids come first in that order, the rest keep their place after them; unknown ids are ignored */
  H.order = function (tabs, attr) {
    var ids = String(attr || '').split(/[\s,]+/).filter(Boolean);
    if (!ids.length) return tabs;
    var by = {}; tabs.forEach(function (t) { by[t.id] = t; });
    var first = ids.filter(function (id, i) { return by[id] && ids.indexOf(id) === i; }).map(function (id) { return by[id]; });
    return first.concat(tabs.filter(function (t) { return first.indexOf(t) < 0; }));
  };

  /* ---------- Blogger label feeds (same origin) ----------
     Works on any domain: only runs on Blogger pages (they carry an Atom feed link). */
  H.isBlog = function () { return !!d.querySelector('link[type="application/atom+xml"]'); };
  H.slug = function (s) { return String(s || '').toLowerCase().replace(/[^a-z0-9-]/g, ''); };
  var feedCache = {};
  /* H.feed(label, max) -> Promise<[{u, t:{ar,en,tr}}]> ; post titles "Arabic | English | Türkçe" are split per language */
  H.feed = function (label, max) {
    var k = label + '|' + (max || 8);
    if (feedCache[k]) return feedCache[k];
    if (!H.isBlog()) return Promise.resolve([]);
    feedCache[k] = fetch('/feeds/posts/summary/-/' + encodeURIComponent(label) + '?alt=json&max-results=' + (max || 8))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        return ((j && j.feed && j.feed.entry) || []).map(function (e) {
          var lk = (e.link || []).filter(function (l) { return l.rel === 'alternate'; })[0];
          var parts = String((e.title && e.title.$t) || '').split(' | ');
          return lk ? { u: lk.href, t: { ar: parts[0], en: parts[1] || parts[0], tr: parts[2] || '' } } : null;
        }).filter(Boolean);
      })
      .catch(function () { return []; });
    return feedCache[k];
  };
  /* H.related(box, tags, selfUrl): fills box with posts sharing any of the tags (max 3 tags, 8 links);
     removes box (and an emptied parent <details>) when nothing is found. */
  var RELATED = { ar: 'مواد ذات صلة', en: 'Related Content', tr: 'İlgili İçerik' };
  H.related = function (box, tags, selfUrl) {
    function drop() { var det = box.closest && box.closest('details'); box.remove(); if (det && !det.querySelector('a')) det.remove(); }
    tags = (tags || []).map(H.slug).filter(Boolean).slice(0, 3);
    selfUrl = selfUrl || location.href.split('#')[0].split('?')[0];
    if (!tags.length || !H.isBlog()) { setTimeout(drop, 0); return; }
    Promise.all(tags.map(function (t) { return H.feed(t, 8); })).then(function (lists) {
      var seen = {}, items = [];
      lists.forEach(function (l) { l.forEach(function (x) {
        if (seen[x.u] || x.u.split('?')[0] === selfUrl) return; seen[x.u] = 1; items.push(x);
      }); });
      if (!items.length) { drop(); return; }
      box.innerHTML = '<div class="hw-res-h">' + H.bi(RELATED) + '</div><ul class="hw-links">' + items.slice(0, 8).map(function (x) {
        return '<li><a href="' + H.esc(x.u) + '">' + H.bi(x.t) + '</a></li>'; }).join('') + '</ul>';
    });
  };

  /* ---------- one-time migrations of pre-v0.4 data (here so any page — even the log page — migrates) ---------- */
  /* pre-v0.4: hawi:case:<id> {best, attempts, last:{inv,mgmt,score}} + hawi:case-log {id:{u,t,sp,lv,miss[],bad[],at}} */
  H.migrate('case-v04', function () {
    var old = H.store.get('case-log', {}) || {}, ids = {};
    H.store.keys('case:').forEach(function (k) { var id = k.slice(5); if (id && !/^preview-/.test(id) && !/^(prog|log)$/.test(id)) ids[id] = 1; });
    Object.keys(old).forEach(function (id) { ids[id] = 1; });
    Object.keys(ids).forEach(function (id) {
      var sv = H.store.get('case:' + id, null) || {}, lg = old[id] || {}, at = lg.at || Date.now(), u = H.path();
      try { if (lg.u) u = new URL(lg.u, location.href).pathname; } catch (e) {}
      if (sv.best == null && lg.best == null) return;
      var x = { best: sv.best != null ? sv.best : lg.best, n: sv.attempts || lg.n || 1, last: sv.last ? sv.last.score : lg.last,
        ans: sv.last ? { inv: sv.last.inv || [], mgmt: sv.last.mgmt || [] } : null, t: lg.t || id, sp: lg.sp || null, lv: lg.lv || 0, u: u };
      H.prog('case').set(id, x);
      var list = (lg.miss || []).map(function (t, i) { return { k: 'miss', ref: 'old-m' + i, x: t }; })
        .concat((lg.bad || []).map(function (t, i) { return { k: 'bad', ref: 'old-b' + i, x: t }; }));
      if (list.length) H.log.put('case', id, list, { t: x.t, sp: x.sp, lv: x.lv, u: u });
    });
  });

  /* ---------- auto-init: <div data-hawi-app="case" data-src="json-id"> ---------- */
  H.boot = function (scope) {
    (scope || d).querySelectorAll('[data-hawi-app]:not([data-hawi-ready])').forEach(function (el) {
      var name = el.getAttribute('data-hawi-app'), app = H.apps[name];
      if (!app) return;
      var src = el.getAttribute('data-src'), node = src ? d.getElementById(src) : el.querySelector('script[type="text/hawi"],script[type="application/json"]');
      var data = null;
      try { data = node ? H.decode(node.textContent) : null; } catch (e) { el.setAttribute('data-hawi-error', 'data'); return; }
      el.setAttribute('data-hawi-ready', '');
      app(el, data);
    });
  };
  /* ---------- favourites, one store for every section (v0.5.2) ----------
     H.prog('fav') = account document apps/fav; record key '<app>:<id>' { app, id, t, u, sp, on: 1|0, at } —
     removal keeps the record (on: 0) so the newest choice wins when devices merge. The page /p/favourites.html lists them.
     apps now: case · mindmap · ecg (ECG case) · ecg-lib (library rhythm) · lesson (section post without its own app) */
  var FAVL = { add: { ar: 'أضف إلى المفضلة', en: 'Add to favourites', tr: 'Favorilere ekle' }, del: { ar: 'أزل من المفضلة', en: 'Remove from favourites', tr: 'Favorilerden çıkar' } };
  H.HEART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.7 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.3 0 5.6 3.1 4.3 6.6-1.8 4.8-9.3 9.4-9.3 9.4z"/></svg>';
  H.fav = {
    has: function (app, id) { var r = H.prog('fav').get(app + ':' + id); return !!(r && r.on); },
    set: function (app, id, on, info) {
      var P = H.prog('fav'), k = app + ':' + id, r = P.get(k) || { app: app, id: String(id) };
      info = info || {}; ['t', 'u', 'sp'].forEach(function (f) { if (info[f] != null) r[f] = info[f]; });
      r.on = on ? 1 : 0; P.set(k, r); return !!on;
    },
    toggle: function (app, id, info) { return H.fav.set(app, id, !H.fav.has(app, id), info); },
    /* newest first; app optional */
    list: function (app) {
      var all = H.prog('fav').all();
      return Object.keys(all).map(function (k) { return all[k]; }).filter(function (r) { return r && r.on && r.u && (!app || r.app === app); })
        .sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    },
    /* wire a <button>: heart icon, pressed state, trilingual label; preview = on screen only */
    btn: function (b, app, id, info, preview) {
      var on = !preview && H.fav.has(app, id);
      if (!b.innerHTML.trim()) b.innerHTML = H.HEART;
      function show() { b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.title = H.t(on ? FAVL.del : FAVL.add); b.setAttribute('aria-label', b.title); }
      show(); d.addEventListener('hawi:lang', show);
      b.addEventListener('click', function (e) { e.preventDefault(); on = preview ? !on : H.fav.toggle(app, id, typeof info === 'function' ? info() : info); show(); });
      return b;
    }
  };
  /* older hearts: cases (case:data.fav by post path) and mind maps (fav in mindmap:prog) — copied once, old data kept */
  H.migrate('fav-v1', function () {
    var cf = (H.store.get('case:data', null) || {}).fav || {};
    Object.keys(cf).forEach(function (u) { H.fav.set('case', u, 1, { t: cf[u] && cf[u].t, u: u }); });
    var mm = H.prog('mindmap').all();
    Object.keys(mm).forEach(function (id) { var r = mm[id]; if (r && r.fav && r.u) H.fav.set('mindmap', id, 1, { t: r.t, u: r.u, sp: r.sp }); });
  });

  /* ---------- breadcrumb on section posts: Home › <section hub> › <specialty> (v0.5.1) ----------
     The theme's breadcrumb shows only the specialty (or ECG → label page). A post carrying a section label gets its
     section crumb linking to the section's hub page. NEW SECTION = one line here (label, hub page, name). */
  H.SECTIONS = [
    ['Clinical Cases', '/p/clinical-cases.html', { ar: 'الحالات السريرية', en: 'Clinical Cases', tr: 'Klinik Vakalar' }],
    ['Mind Maps', '/p/mind-maps.html', { ar: 'الخرائط الذهنية', en: 'Mind Maps', tr: 'Zihin Haritaları' }],
    ['ECG', '/p/ecg-academy.html#lessons', { ar: 'أكاديمية تخطيط القلب', en: 'ECG Academy', tr: 'EKG Akademisi' }]
  ];
  /* mind map categories (v0.5.4) — the map's own grouping, written once in the encoder ("# cat:") and carried by the
     post's hidden card line "mm.<cat>.<nodes>.<red>". Not a Blogger label. NEW CATEGORY = one line here (colour, icon path, name) + one in the encoder. */
  H.MM_CATS = {
    cardio: { c: '#d0393e', i: 'M19.5 13.57l-7.5 7.43l-2.9-2.87M3 10a5 5 0 0 1 9-3a5 5 0 1 1 7.5 6.57M3 13h2l2 3l2-6l1 3h3', n: { ar: 'أمراض القلب', en: 'Cardiology', tr: 'Kardiyoloji' } },
    resp: { c: '#2f80c9', i: 'M6.08 20c1.61 0 2.92-1.34 2.92-2.98v-9.76c0-.7-.55-1.26-1.23-1.26c-.21 0-.41.05-.59.15l-.13.08c-1.46 1.06-2.43 2.65-3.4 5.82c-.42 1.37-.64 2.96-.65 4.78c-.01 1.67 1.26 3.05 2.88 3.16zM17.92 20c-1.61 0-2.92-1.34-2.92-2.98v-9.76c0-.7.55-1.26 1.23-1.26c.2 0 .4.05.58.15l.13.08c1.46 1.06 2.43 2.65 3.41 5.82c.42 1.37.64 2.96.65 4.78c.01 1.67-1.26 3.05-2.88 3.16zM9 12a3 3 0 0 0 3-3a3 3 0 0 0 3 3M12 4v5', n: { ar: 'الأمراض التنفسية', en: 'Respiratory', tr: 'Göğüs Hastalıkları' } },
    haem: { c: '#a8326e', i: 'M12 3.5s-6 6.6-6 11a6 6 0 0 0 12 0c0-4.4-6-11-6-11zM9.5 15a2.5 2.5 0 0 0 2.5 2.5', n: { ar: 'أمراض الدم', en: 'Haematology', tr: 'Hematoloji' } },
    gi: { c: '#c27c0e', i: 'M10 3v3c0 1.7-1.3 2.5-2.6 3.4C5.8 10.5 5 12 5 14a6 6 0 0 0 6 6h2a6 6 0 0 0 6-6v-1a4 4 0 0 0-4-4h-1a2 2 0 0 1-2-2V3', n: { ar: 'الجهاز الهضمي', en: 'Gastroenterology', tr: 'Gastroenteroloji' } },
    renal: { c: '#7a5ad1', i: 'M8 3.5C5 3.5 3.5 7 3.5 11.5S5 20.5 8 20.5c2 0 3.5-1.6 3.5-3.6c0-1.6-1.5-2.4-1.5-4.9s1.5-3.3 1.5-4.9c0-2-1.5-3.6-3.5-3.6zM16 3.5c3 0 4.5 3.5 4.5 8s-1.5 9-4.5 9c-2 0-3.5-1.6-3.5-3.6c0-1.6 1.5-2.4 1.5-4.9s-1.5-3.3-1.5-4.9c0-2 1.5-3.6 3.5-3.6z', n: { ar: 'أمراض الكلى', en: 'Renal', tr: 'Nefroloji' } },
    endo: { c: '#0f9a8a', i: 'M12 7v10M12 10c-1-3-3-5-5-5c-2 0-3 2-3 5.5S5.5 19 8 19c2 0 3.5-2 4-4c.5 2 2 4 4 4c2.5 0 4-3 4-8.5S19 5 17 5c-2 0-4 2-5 5z', n: { ar: 'الغدد الصم', en: 'Endocrinology', tr: 'Endokrinoloji' } },
    neuro: { c: '#4a5bd6', i: 'M15.5 13a3.5 3.5 0 0 0-3.5 3.5v1a3.5 3.5 0 0 0 7 0v-1.8M8.5 13a3.5 3.5 0 0 1 3.5 3.5v1a3.5 3.5 0 0 1-7 0v-1.8M17.5 16a3.5 3.5 0 0 0 0-7h-.5M19 9.3v-2.8a3.5 3.5 0 0 0-7 0M6.5 16a3.5 3.5 0 0 1 0-7h.5M5 9.3v-2.8a3.5 3.5 0 0 1 7 0v10', n: { ar: 'الأمراض العصبية', en: 'Neurology', tr: 'Nöroloji' } },
    obgyn: { c: '#c2417a', i: 'M5 6c1.5 0 2 1 2.5 2.5S9 12 12 12s4-2 4.5-3.5S17.5 6 19 6M7.5 8.5c0 3 1.5 5 2.5 6V20h4v-5.5c1-1 2.5-3 2.5-6M3 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M17 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0', n: { ar: 'النسائية والتوليد', en: 'Obstetrics & Gynaecology', tr: 'Kadın Hastalıkları ve Doğum' } },
    derm: { c: '#b5603a', i: 'M3 9c2-1.5 4-1.5 6 0s4 1.5 6 0s4-1.5 6 0M3 9v10h18V9M3 14h18M8 17h.01M15 17h.01M10 4v3.5M15.5 3.5v3.5', n: { ar: 'الأمراض الجلدية', en: 'Dermatology', tr: 'Dermatoloji' } },
    msk: { c: '#5b7a2e', i: 'M15 3a3 3 0 0 1 3 3a3 3 0 1 1-2.12 5.12l-4.76 4.76a3 3 0 1 1-5.12 2.3v-.18h-.18a3 3 0 1 1 2.3-5.12l4.76-4.76a3 3 0 0 1 2.12-5.12z', n: { ar: 'الجهاز العضلي الهيكلي', en: 'Musculoskeletal', tr: 'Kas-İskelet Sistemi' } },
    psych: { c: '#6d5bd0', i: 'M15.5 20v-2.5h2a1.5 1.5 0 0 0 1.5-1.5v-2.5l1.6-.6c.4-.2.5-.6.3-1L19 9a7 7 0 0 0-14 1.5c0 2.2 1 4 2.5 5.3V20M10 9.5a2 2 0 1 1 2 2v1M12 15v.01', n: { ar: 'الطب النفسي', en: 'Psychiatry', tr: 'Psikiyatri' } },
    ent: { c: '#1f8fb0', i: 'M6 10a7 7 0 1 1 13 3.6a10 10 0 0 1-2 2a8 8 0 0 0-2 3a4.5 4.5 0 0 1-6.8 1.4M10 10a3 3 0 1 1 5 2.2', n: { ar: 'الأنف والأذن والحنجرة', en: 'Otolaryngology (ENT)', tr: 'Kulak Burun Boğaz' } },
    ophth: { c: '#2a7d5f', i: 'M10 12a2 2 0 1 0 4 0a2 2 0 0 0-4 0M21 12c-2.4 4-5.4 6-9 6s-6.6-2-9-6c2.4-4 5.4-6 9-6s6.6 2 9 6', n: { ar: 'طب العيون', en: 'Ophthalmology', tr: 'Göz Hastalıkları' } },
    paeds: { c: '#d9730d', i: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M9 10h.01M15 10h.01M9.5 15a3.5 3.5 0 0 0 5 0M12 3a2 2 0 0 0 0 4', n: { ar: 'طب الأطفال', en: 'Paediatrics', tr: 'Çocuk Sağlığı ve Hastalıkları' } }
  };
  /* v0.5.6: the category icon (24×24 stroke path in MM_CATS[k].i) as inline SVG; a map with no category gets the
     generic mind map icon. Inline width/height + max-width:none: the theme shrinks every svg otherwise (rule §7-21). */
  H.mmIco = function (k, px) {
    var c = k && H.MM_CATS[k], s = (px || 24) + 'px';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:' + s + ';height:' + s + ';max-width:none;flex:none"><path d="' +
      (c && c.i || 'M10 12h-3M7 12v-5h3M7 12v5h3M10 5h8v4h-8zM10 15h8v4h-8zM3 10h4v4h-4z') + '"/></svg>';
  };
  /* branches of a map = its card / quiz items (v0.5.5): every node with children, root first, reading order.
     Key = the English name made url-safe ('Non-ischaemic' -> 'non-ischaemic'), so inserting or reordering nodes keeps
     every student's progress; a repeated name gets -2, -3… Shared by the map post (hawi-mindmap.js) and SHAM Cards. */
  H.mmKey = function (s) { return String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48); };
  H.mmBranches = function (root) {
    var out = [], seen = {}, i = 0;
    (function walk(x, path) {
      var kids = x && x.c || [];
      i++;
      if (kids.length) {
        var k = H.mmKey(x.n && x.n.en) || 'n' + i, b = k, j = 1;
        while (seen[k]) k = b + '-' + (++j);
        seen[k] = 1; out.push({ k: k, node: x, path: path });
      }
      kids.forEach(function (ch) { walk(ch, path.concat([x])); });
    })(root, []);
    return out;
  };
  /* category of the map on this page: data.cat, else the hidden card line */
  H.mmCat = function (data) {
    var k = data && data.cat;
    if (!k) { var sn = d.querySelector('.hw-snip'), m = sn && /‖\s*mm\.([a-z]+)\./.exec(sn.textContent); k = m && m[1]; }
    return k && H.MM_CATS[k] ? k : null;
  };
  /* every post: our heart replaces the theme's "Read later" (hidden by CSS; its labels attribute is still read by crumb());
     posts with their own heart (case, mind map) get none here (v0.5.3) */
  function postFav() {
    var lb = d.querySelector('[data-bm-labels]'); if (!lb || d.querySelector('.hw-pfav')) return;
    if (d.querySelector('[data-hawi-app=case],[data-hawi-app=mindmap]')) return;
    var h1 = d.querySelector('h1.pTtl'), t = {};
    H.LANGS.forEach(function (l) { var x = h1 && h1.querySelector('.lng-' + l); if (x) t[l] = x.textContent.trim(); });
    if (!t.ar && h1) t.ar = t.en = h1.textContent.trim();
    var fb = d.createElement('button'); fb.type = 'button'; fb.className = 'tIc hw-fav hw-pfav';
    lb.parentNode.insertBefore(fb, lb);
    H.fav.btn(fb, 'lesson', H.path(), { t: t, u: H.path() });
  }
  function crumb() {
    var bc = d.querySelector('.brdCmb'), lb = d.querySelector('[data-bm-labels]');
    if (!bc || !lb || bc.getAttribute('data-hw')) return;
    var labels; try { labels = JSON.parse(lb.getAttribute('data-bm-labels')) || []; } catch (e) { return; }
    var s = H.SECTIONS.filter(function (x) { return labels.indexOf(x[0]) > -1; })[0]; if (!s) return;
    bc.setAttribute('data-hw', '1');
    var html = '<a href="' + s[1] + '" itemprop="item"><span itemprop="name" style="display:none">' + H.esc(s[2].en) + '</span>' + H.bi(s[2]) + '</a><meta content="2" itemprop="position">';
    /* the theme already shows this section's own label (ECG): turn that crumb into the hub crumb */
    var same = bc.querySelector('.lb a[href$="/label/' + encodeURIComponent(s[0]) + '"]');
    if (same) { var sl = same.parentNode; sl.innerHTML = html; if (s[0] === 'Mind Maps') catCrumb(bc, sl); return; }
    var it = d.createElement('div'); it.className = 'lb'; it.setAttribute('itemprop', 'itemListElement'); it.setAttribute('itemscope', ''); it.setAttribute('itemtype', 'https://schema.org/ListItem');
    it.innerHTML = html;
    var hm = bc.querySelector('.hm'); bc.insertBefore(it, hm ? hm.nextSibling : bc.firstChild);
    if (s[0] === 'Mind Maps') catCrumb(bc, it);
    bc.querySelectorAll('.lb [itemprop=position]').forEach(function (m, i) { m.setAttribute('content', i + 2); });
  }
  /* mind map post: the theme's specialty crumb (or its fallback label) becomes the map's category, linking to the
     filtered hub; no specialty crumb → the category is added after "Mind Maps" (v0.5.4) */
  function catCrumb(bc, sec) {
    var k = H.mmCat(), c = k && H.MM_CATS[k]; if (!c) return;
    var html = '<a href="/p/mind-maps.html?cat=' + k + '" itemprop="item"><span itemprop="name" style="display:none">' + H.esc(c.n.en) + '</span>' + H.bi(c.n) + '</a><meta content="3" itemprop="position">';
    var lbs = [].filter.call(bc.querySelectorAll('.lb'), function (x) { return x !== sec; }), last = lbs[lbs.length - 1];
    if (last) { last.innerHTML = html; return; }
    var it = d.createElement('div'); it.className = 'lb'; it.setAttribute('itemprop', 'itemListElement'); it.setAttribute('itemscope', ''); it.setAttribute('itemtype', 'https://schema.org/ListItem');
    it.innerHTML = html; bc.insertBefore(it, sec.nextSibling);
  }

  /* plain posts (lessons, articles) written with [[…]] in the Blogger editor */
  function bootTT() { var pb = d.getElementById('postBody'); if (pb && pb.textContent.indexOf('[[') > -1) H.needTT(); }
  /* crumb() before boot: a map's card line (hw-snip, category) sits inside its app and is replaced when the app renders */
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function () { crumb(); H.boot(); bootTT(); postFav(); });
  else setTimeout(function () { crumb(); H.boot(); bootTT(); postFav(); }, 0);
})(window, document);
