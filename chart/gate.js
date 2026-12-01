/* SPACEZ Chart — sign-in gate (2026-12-01)
   The app's code is shipped encrypted (app.bin = "SPZC1" + iv(12) + AES-256-GCM). This small file shows
   the sign-in card, asks the SPACEZ Worker for a chart token (POST /api/chart/login), gets the key with
   it (POST /api/chart/key), decrypts app.bin in the browser and runs it.
     Admin            → stays signed in on this device (365 days)
     Editor/Reviewer  → signs in again every 3 days
     Member / LINE / Telegram → until the trial ends (15 Dec 2026), then closed
   Only the chart token is kept (localStorage spz.chart.gate) — never a password or the key. */
(function () {
  'use strict';
  var W = 'https://spacez-line-link.spacezblack.workers.dev';
  var KEY = 'spz.chart.gate';
  var lang = 'th';
  try { var st = JSON.parse(localStorage.getItem('spz.chart.layout.v1') || 'null'); if (st && st.lang === 'en') lang = 'en'; } catch (e) { /* default */ }
  var T = {
    th: {
      title: 'เข้าสู่ SPACEZ Chart', sub: 'ใช้บัญชีเดียวกับ SPACEZ TERMINAL', line: 'LINE', tg: 'Telegram', mem: 'สมาชิก', rev: 'ผู้ประเมิน', ed: 'Editor', ad: 'แอดมิน',
      adL: 'รหัสแอดมิน (รหัสหน้า Connected Users)', edL: 'รหัส Editor', revL: 'รหัสผู้ประเมิน', user: 'ชื่อผู้ใช้', pass: 'รหัสผ่าน', go: 'เข้าสู่ระบบ',
      qr: 'สแกน QR ด้วยมือถือ หรือกดปุ่มด้านล่าง', open: 'เปิด {p} เพื่อเข้าสู่ระบบ', wait: 'รอการยืนยันจาก {p}…', bad: 'รหัสไม่ถูกต้อง ลองอีกครั้งนะคะ',
      locked: 'ลองผิดหลายครั้ง พักสัก 15 นาทีแล้วลองใหม่นะคะ', net: 'ต่ออินเทอร์เน็ตไม่ได้ ลองใหม่อีกครั้งนะคะ', over: 'หมดช่วงทดลองใช้แล้วค่ะ',
      overSub: 'ช่วงทดลองใช้สำหรับสมาชิก LINE และ Telegram สิ้นสุดวันที่ 15 ธ.ค. 2569 · แอดมิน Editor และผู้ประเมินยังเข้าได้ตามปกติ',
      trial: 'ทดลองใช้ได้ถึง 15 ธ.ค. 2569', every3: 'ระบบจะให้เข้าสู่ระบบใหม่ทุก 3 วัน', forever: 'เครื่องนี้จะจำไว้ ไม่ต้องเข้าใหม่',
      loading: 'กำลังเปิด SPACEZ Chart…', fail: 'เปิดแอปไม่สำเร็จ', retry: 'ลองใหม่', other: 'ใช้บัญชีอื่น', note: 'เพื่อการศึกษาเท่านั้น ไม่ใช่คำแนะนำการลงทุน'
    },
    en: {
      title: 'Sign in to SPACEZ Chart', sub: 'Same accounts as SPACEZ TERMINAL', line: 'LINE', tg: 'Telegram', mem: 'Member', rev: 'Reviewer', ed: 'Editor', ad: 'Admin',
      adL: 'Admin key (the Connected Users key)', edL: 'Editor code', revL: 'Reviewer code', user: 'Username', pass: 'Password', go: 'Sign in',
      qr: 'Scan the QR with your phone, or use the button below', open: 'Open {p} to sign in', wait: 'Waiting for {p}…', bad: 'That code is not right. Please try again.',
      locked: 'Too many tries. Please wait 15 minutes.', net: "Can't reach the internet. Please try again.", over: 'The trial has ended',
      overSub: 'The trial for members, LINE and Telegram ended on 15 Dec 2026 · Admin, Editor and Reviewer can still sign in',
      trial: 'Trial until 15 Dec 2026', every3: 'You will sign in again every 3 days', forever: 'This device stays signed in',
      loading: 'Opening SPACEZ Chart…', fail: "Couldn't open the app", retry: 'Try again', other: 'Use another account', note: 'Educational use only, not financial advice.'
    }
  };
  var t = function (k, v) { var s = (T[lang] && T[lang][k]) || T.th[k] || k; if (v) Object.keys(v).forEach(function (n) { s = s.replace('{' + n + '}', v[n]); }); return s; };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var store = {
    get: function () { try { var v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v && v.token && v.exp > Date.now() ? v : null; } catch (e) { return null; } },
    set: function (v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* private window: one visit only */ } },
    clear: function () { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }
  };
  // text/plain = no preflight (also works from the owner's local copy)
  function post(path, body) {
    return fetch(W + path, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body || {}), cache: 'no-store' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._s = r.status; return j; }); });
  }

  // ---------- look ----------
  var css = '' +
    '#spzGate{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:20px;overflow:auto;' +
    'background:radial-gradient(120% 80% at 50% -10%,#16244a 0%,#070b16 45%,#000 100%);color:#e8eef8;font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans Thai",sans-serif;}' +
    '#spzGate *{box-sizing:border-box}' +
    '#spzGate .g-card{position:relative;width:min(440px,100%);padding:26px 24px 20px;border-radius:24px;background:rgba(12,17,30,.78);' +
    'border:1px solid rgba(255,255,255,.08);box-shadow:0 30px 80px -30px rgba(0,0,0,.9),0 0 0 1px rgba(245,185,66,.08) inset;-webkit-backdrop-filter:blur(22px);backdrop-filter:blur(22px);}' +
    '#spzGate .g-card::before{content:"";position:absolute;inset:-1px;border-radius:inherit;padding:1px;pointer-events:none;' +
    'background:linear-gradient(140deg,rgba(96,165,250,.55),rgba(167,139,250,.25),rgba(245,185,66,.55));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;}' +
    '#spzGate .g-top{display:flex;align-items:center;gap:12px;margin-bottom:16px}' +
    '#spzGate .g-top img{width:46px;height:46px;border-radius:13px;box-shadow:0 8px 22px -8px rgba(96,165,250,.7)}' +
    '#spzGate h1{margin:0;font-size:19px;letter-spacing:.2px}#spzGate .g-sub{margin:2px 0 0;color:#93a1b8;font-size:12.5px}' +
    '#spzGate .g-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 14px}' +
    '#spzGate .g-tabs button{flex:1 1 auto;height:32px;padding:0 10px;border-radius:16px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.04);color:#c9d4e6;font-weight:600;font-size:12.5px;font-family:inherit;cursor:pointer}' +
    '#spzGate .g-tabs button.on{background:linear-gradient(180deg,rgba(96,165,250,.28),rgba(96,165,250,.12));border-color:rgba(147,197,253,.6);color:#fff}' +
    '#spzGate .g-tabs button.rv.on{background:linear-gradient(180deg,rgba(245,185,66,.32),rgba(245,185,66,.12));border-color:rgba(245,185,66,.7)}' +
    '#spzGate label{display:block;margin:10px 0 6px;color:#9fb0c8;font-size:12px;font-weight:600}' +
    '#spzGate input{width:100%;height:44px;padding:0 14px;border-radius:12px;border:1px solid rgba(255,255,255,.1);background:rgba(0,0,0,.35);color:#fff;font-size:15px;font-family:inherit;outline:none}' +
    '#spzGate input:focus{border-color:rgba(147,197,253,.7);box-shadow:0 0 0 3px rgba(96,165,250,.18)}' +
    '#spzGate .g-go{width:100%;height:46px;margin-top:14px;border:0;border-radius:14px;cursor:pointer;color:#0a0f1c;font-weight:700;font-size:15px;font-family:inherit;' +
    'background:linear-gradient(90deg,#93c5fd,#c4b5fd 50%,#f5c56a);box-shadow:0 12px 28px -12px rgba(147,197,253,.8)}' +
    '#spzGate .g-go[disabled]{opacity:.6;cursor:default}' +
    '#spzGate .g-msg{min-height:20px;margin-top:10px;font-size:12.5px;color:#fca5a5}' +
    '#spzGate .g-hint{margin-top:8px;font-size:12px;color:#93a1b8}' +
    '#spzGate .g-qr{display:grid;justify-items:center;gap:10px;margin-top:6px;text-align:center;color:#b7c4d8;font-size:12.5px}' +
    '#spzGate .g-qr img{width:180px;height:180px;border-radius:14px;background:#fff;padding:8px}' +
    '#spzGate .g-qr a{display:inline-flex;align-items:center;justify-content:center;height:40px;padding:0 16px;border-radius:12px;background:rgba(255,255,255,.08);color:#fff;text-decoration:none;font-weight:700}' +
    '#spzGate .g-foot{margin-top:16px;text-align:center;color:#6b7a92;font-size:11px}' +
    '#spzGate .g-spin{width:44px;height:44px;margin:6px auto 12px;border-radius:50%;border:3px solid rgba(147,197,253,.18);border-top-color:#93c5fd;animation:gSpin .9s linear infinite}' +
    '#spzGate .g-over{text-align:center}#spzGate .g-over h2{margin:6px 0;font-size:18px;color:#fcd34d}#spzGate .g-over p{color:#b7c4d8;font-size:13px}' +
    '#spzGate .g-link{background:none;border:0;color:#93c5fd;font-weight:600;font-size:12.5px;font-family:inherit;cursor:pointer;margin-top:10px}' +
    '@keyframes gSpin{to{transform:rotate(360deg)}}' +
    '@media (prefers-reduced-motion:reduce){#spzGate .g-spin{animation-duration:3s}}';
  var root = null;
  function mount() {
    if (root) return root;
    var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    root = document.createElement('div'); root.id = 'spzGate'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    document.body.appendChild(root);
    return root;
  }
  function unmount() { if (root) { root.remove(); root = null; } }
  function card(inner) {
    mount().innerHTML = '<div class="g-card"><div class="g-top"><img src="icons/icon-192.png" alt=""><div><h1>' + esc(t('title')) + '</h1><p class="g-sub">' + esc(t('sub')) + '</p></div></div>' + inner +
      '<div class="g-foot">' + esc(t('note')) + '</div></div>';
  }
  function busy(text) { card('<div class="g-spin"></div><p style="text-align:center;color:#b7c4d8">' + esc(text || t('loading')) + '</p>'); }

  // ---------- the sign-in card ----------
  var TABS = ['line', 'tg', 'mem', 'rev', 'ed', 'ad'];
  var tab = 'ad';
  try { tab = localStorage.getItem('spz.chart.gate.tab') || 'ad'; } catch (e) { /* default */ }
  var poll = null;
  function form(msg) {
    clearInterval(poll);
    var tabs = '<div class="g-tabs">' + TABS.map(function (k) { return '<button type="button" data-tab="' + k + '" class="' + (k === tab ? 'on' : '') + (k === 'rev' ? ' rv' : '') + '">' + esc(t(k)) + '</button>'; }).join('') + '</div>';
    var body = '';
    if (tab === 'ad' || tab === 'ed' || tab === 'rev') {
      body = '<form data-f="code"><label for="gCode">' + esc(t(tab === 'ad' ? 'adL' : tab === 'ed' ? 'edL' : 'revL')) + '</label>' +
        '<input id="gCode" type="password" autocomplete="current-password" required><button class="g-go" type="submit">' + esc(t('go')) + '</button></form>' +
        '<div class="g-hint">' + esc(t(tab === 'ad' ? 'forever' : 'every3')) + '</div>';
    } else if (tab === 'mem') {
      body = '<form data-f="acc"><label for="gUser">' + esc(t('user')) + '</label><input id="gUser" autocomplete="username" required>' +
        '<label for="gPass">' + esc(t('pass')) + '</label><input id="gPass" type="password" autocomplete="current-password" required>' +
        '<button class="g-go" type="submit">' + esc(t('go')) + '</button></form><div class="g-hint">' + esc(t('trial')) + '</div>';
    } else {
      body = '<div class="g-qr" id="gQr"><div class="g-spin"></div></div><div class="g-hint" style="text-align:center">' + esc(t('trial')) + '</div>';
    }
    card(tabs + body + '<div class="g-msg" id="gMsg">' + esc(msg || '') + '</div>');
    if (tab === 'line' || tab === 'tg') startQr(tab === 'tg' ? 'telegram' : 'line');
    var first = root.querySelector('input'); if (first) setTimeout(function () { first.focus(); }, 30);
  }
  function setMsg(m) { var e = document.getElementById('gMsg'); if (e) e.textContent = m || ''; }
  function errText(j) { return j && j.error === 'trial_over' ? null : j && (j._s === 429 || j.error === 'locked' || j.error === 'too_many') ? t('locked') : t('bad'); }
  function signIn(body) {
    var btn = root && root.querySelector('.g-go'); if (btn) btn.disabled = true;
    return post('/api/chart/login', body).then(function (j) {
      if (j.ok && j.token) { store.set({ token: j.token, role: j.role, exp: j.exp }); return open(); }
      if (j.error === 'trial_over') { over(); return; }
      if (btn) btn.disabled = false;
      setMsg(errText(j));
    }, function () { if (btn) btn.disabled = false; setMsg(t('net')); });
  }
  function startQr(provider) {
    var p = provider === 'telegram' ? 'Telegram' : 'LINE';
    fetch(W + '/api/session/new?provider=' + provider, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var box = document.getElementById('gQr'); if (!box || !j.code) { setMsg(t('net')); return; }
      box.innerHTML = '<img alt="QR" src="https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=0&data=' + encodeURIComponent(j.loginUrl) + '">' +
        '<div>' + esc(t('qr')) + '</div><a href="' + esc(j.loginUrl) + '" target="_blank" rel="noopener">' + esc(t('open', { p: p })) + '</a><div id="gWait">' + esc(t('wait', { p: p })) + '</div>';
      var tries = 0;
      poll = setInterval(function () {
        if (++tries > 150) { clearInterval(poll); return; }
        fetch(W + '/api/session/status?code=' + encodeURIComponent(j.code), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (s) {
          if (s && s.status === 'linked') { clearInterval(poll); signIn({ sess: j.code }); }
        }, function () { /* keep polling */ });
      }, 2000);
    }, function () { setMsg(t('net')); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#spzGate [data-tab]');
    if (b) { tab = b.dataset.tab; try { localStorage.setItem('spz.chart.gate.tab', tab); } catch (x) { /* ignore */ } form(); return; }
    if (e.target.closest && e.target.closest('#spzGate [data-act="retry"]')) { boot(); return; }
    if (e.target.closest && e.target.closest('#spzGate [data-act="other"]')) { store.clear(); form(); }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target.closest && e.target.closest('#spzGate form'); if (!f) return;
    e.preventDefault();
    setMsg('');
    if (f.dataset.f === 'code') { var c = (document.getElementById('gCode').value || '').trim(); if (c) signIn({ key: c }); return; }
    var u = (document.getElementById('gUser').value || '').trim(), pw = (document.getElementById('gPass').value || '').trim();
    if (!u || !pw) return;
    var btn = f.querySelector('.g-go'); if (btn) btn.disabled = true;
    post('/api/acc/login', { username: u, password: pw }).then(function (j) {
      if (j.ok && j.token) return signIn({ key: 'acc.' + j.token });
      if (btn) btn.disabled = false;
      setMsg(j.error === 'locked' ? t('locked') : t('bad'));
    }, function () { if (btn) btn.disabled = false; setMsg(t('net')); });
  });
  function over() {
    store.clear();
    card('<div class="g-over"><h2>' + esc(t('over')) + '</h2><p>' + esc(t('overSub')) + '</p><button class="g-link" type="button" data-act="other">' + esc(t('other')) + '</button></div>');
  }

  // ---------- open the app ----------
  function b64(s) { var bin = atob(s), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  function open() {
    var s = store.get();
    if (!s) { form(); return; }
    busy();
    return Promise.all([
      post('/api/chart/key', { token: s.token }),
      fetch('app.bin', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('bin'); return r.arrayBuffer(); })
    ]).then(function (x) {
      var j = x[0], buf = new Uint8Array(x[1]);
      if (j.error === 'trial_over') { over(); return; }
      if (!j.ok || !j.key) { store.clear(); form(j._s === 401 ? '' : t('net')); return; }
      if (String.fromCharCode.apply(null, buf.subarray(0, 5)) !== 'SPZC1') throw new Error('fmt');
      return crypto.subtle.importKey('raw', b64(j.key), 'AES-GCM', false, ['decrypt'])
        .then(function (k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.subarray(5, 17) }, k, buf.subarray(17)); })
        .then(function (plain) {
          window.__SPZ_GATE = { role: j.role, exp: s.exp, trialEnd: j.trialEnd, logout: logout };
          var url = URL.createObjectURL(new Blob([plain], { type: 'text/javascript' }));
          var sc = document.createElement('script');
          sc.src = url;
          sc.onload = function () { URL.revokeObjectURL(url); unmount(); };
          sc.onerror = function () { fail(); };
          document.body.appendChild(sc);
        });
    }).catch(function () { fail(); });
  }
  function fail() {
    card('<div class="g-over"><h2>' + esc(t('fail')) + '</h2><p>' + esc(t('net')) + '</p><button class="g-go" type="button" data-act="retry">' + esc(t('retry')) + '</button>' +
      '<button class="g-link" type="button" data-act="other">' + esc(t('other')) + '</button></div>');
  }
  function logout() {
    var s = store.get();
    store.clear();
    if (s) post('/api/chart/logout', { token: s.token }).catch(function () { /* gone anyway */ });
    location.reload();
  }
  function boot() { if (store.get()) open(); else form(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
