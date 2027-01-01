/* SPACEZ Chart — sign-in gate (2026-12-01, v2 the same evening)
   The app's code is shipped encrypted (app.bin = "SPZC1" + iv(12) + AES-256-GCM). This small file shows
   the sign-in card, asks the SPACEZ Worker for a chart token (POST /api/chart/login), gets the key with
   it (POST /api/chart/key), decrypts app.bin in the browser and runs it.
     Admin (50-field code or the Connected Users key) → signs in again every 3 days
     Editor / Reviewer                                → signs in again every 3 days, no end date
     Member (Google · LINE · Telegram · username)     → 30 days at a time, until the date the admin set (none: no end)
   v3 (2026-12-31, owner: "tabs and ranks together are confusing"): three doors only — Member, Reviewer, Team. Anyone can sign up by Google / LINE /
   Telegram; the Worker makes the account (ID SPZ-123456, rank Free) and the admin changes the rank. One account for both sites: the member's token is
   shared with SPACEZ TERMINAL (localStorage spz.acc.token, same address), so signing in on one side is enough. ../assets/js/spz-login.js = Google button + rights table.
   Only tokens are kept — never a password, a code or the key. */
(function () {
  'use strict';
  var W = 'https://spacez-line-link.spacezblack.workers.dev';
  var KEY = 'spz.chart.gate';
  var lang = 'th';
  try { var st = JSON.parse(localStorage.getItem('spz.chart.layout.v1') || 'null'); if (st && st.lang === 'en') lang = 'en'; } catch (e) { /* default */ }
  var T = {
    th: {
      priv: 'นโยบายความเป็นส่วนตัว', srcs: 'แหล่งข้อมูลและการอ้างอิง',
      hiT: 'เข้าสู่ระบบ', hiS: 'บัญชีเดียว ใช้ได้ทั้งสองเว็บ', toT: 'ไปที่ SPACEZ TERMINAL',
      mem: 'สมาชิก', rev: 'ผู้ประเมิน', team: 'ทีมงาน', memD: 'ทุกคนที่อยากใช้', revD: 'อาจารย์ ผู้ตรวจ', teamD: 'Editor แอดมิน', ed: 'Editor', ad: 'แอดมิน', line: 'LINE', tg: 'Telegram',
      quick: 'เข้าใช้ครั้งแรก กดได้เลย ระบบสร้างบัญชีให้เอง เริ่มที่ยศ {r}', orU: 'หรือใช้ชื่อผู้ใช้ที่แอดมินให้มา', back: 'กลับ', ranks: 'แต่ละยศทำอะไรได้บ้าง', gNo: 'เปิดลิงก์นี้ใน Safari หรือ Chrome ถึงจะเข้าด้วย Google ได้', gNet: 'โหลดปุ่ม Google ไม่ได้ ลองใหม่หรือใช้ LINE แทนนะคะ',
      closed: 'ตอนนี้ยังไม่เปิดรับสมาชิกใหม่ ติดต่อแอดมินนะคะ', full: 'วันนี้มีคนสมัครเต็มแล้ว ลองใหม่พรุ่งนี้นะคะ', gBad: 'Google ยืนยันตัวตนไม่สำเร็จ ลองใหม่อีกครั้งนะคะ', soon: 'ปุ่ม Google จะมาเร็ว ๆ นี้', as: 'กำลังเข้าในชื่อ {n}…',
      adT: 'รหัสแอดมิน', adS: 'รหัสผ่าน 50 ช่อง นำเข้าไฟล์ .txt หรือพิมพ์เอง', edT: 'รหัส Editor', edS: 'รหัสที่ได้รับจากแอดมิน', revS: 'สำหรับอาจารย์และผู้ประเมิน ใช้ชื่อผู้ใช้และรหัสผ่านที่แอดมินให้มา', notRev: 'บัญชีนี้ไม่ใช่บัญชีผู้ประเมิน ให้เข้าที่แท็บสมาชิกแทนนะคะ',
      memT: 'MEMBER LOGIN', memS: 'ชื่อผู้ใช้ + รหัสผ่านที่ได้รับจากแอดมิน', lineT: 'เข้าด้วย LINE', tgT: 'เข้าด้วย Telegram', qrS: 'สแกน QR ด้วยมือถือ หรือกดปุ่มด้านล่าง',
      user: 'ชื่อผู้ใช้', userPh: 'เช่น SPZ-AB2CD', pass: 'รหัสผ่าน', code: 'รหัส', go: 'เข้าสู่ระบบ',
      imp: 'นำเข้าไฟล์ .txt', bulk: 'วางทีเดียว 50 ชุด', mask: 'แสดง/ซ่อน', clear: 'ล้างทั้งหมด', spread: 'กระจายลงช่องทั้ง 50',
      bulkHint: '1 บรรทัด = 1 ช่อง ตัวเลขนำหน้าแบบ "01. " จะถูกตัดออกให้เอง', impOk: 'นำเข้าแล้ว {n} ช่อง', impBad: 'อ่านไฟล์นี้ไม่ได้ ใช้ไฟล์ SPACEZ_ADMIN_CODES_....txt',
      useKey: 'ใช้รหัสหน้า Connected Users แทน', use50: 'กลับไปใช้รหัส 50 ช่อง', keyL: 'รหัสหน้า Connected Users',
      open: 'เปิด {p} เพื่อเข้าสู่ระบบ', wait: 'รอการยืนยันจาก {p}…', bad: 'รหัสไม่ถูกต้อง ลองอีกครั้งนะคะ', empty: 'กรอกรหัสก่อนนะคะ',
      locked: 'ลองผิดหลายครั้ง พักสัก 15 นาทีแล้วลองใหม่นะคะ', net: 'ต่ออินเทอร์เน็ตไม่ได้ ลองใหม่อีกครั้งนะคะ',
      over: 'บัญชีสมาชิกยังเข้าไม่ได้ในตอนนี้', overSub: 'แอดมินกำลังอัปเดตระบบบัญชี ลองใหม่ภายหลังนะคะ',
      expT: 'บัญชีนี้หมดอายุแล้วค่ะ', expS: 'ถึงวันที่แอดมินตั้งไว้แล้ว บัญชีจึงถูกลบเอง ใช้ต่อแบบ Free ได้เลยด้วยบัญชี Google, LINE หรือ Telegram ของตัวเอง ถ้าต้องการสิทธิ์เดิมให้ติดต่อแอดมิน', expB: 'ใช้ต่อแบบ Free',
      noSite: 'บัญชีนี้ไม่ได้รับสิทธิ์เข้า SPACEZ Chart ติดต่อแอดมินนะคะ', off: 'บัญชีนี้ถูกปิดใช้งาน',
      hAd: 'ระบบจะให้เข้าสู่ระบบใหม่ทุก 3 วัน', hEd: 'เข้าสู่ระบบใหม่ทุก 3 วัน · ไม่มีวันหมดอายุ', hMem: 'บัญชีเดียวใช้ได้ทั้ง SPACEZ Chart และ SPACEZ TERMINAL',
      loading: 'กำลังเปิด SPACEZ Chart…', fail: 'เปิดแอปไม่สำเร็จ', old: 'เบราว์เซอร์นี้เก่าเกินไป · อัปเดต Safari / Chrome เป็นรุ่นล่าสุดแล้วลองใหม่นะคะ', retry: 'ลองใหม่', other: 'ใช้บัญชีอื่น', note: 'เพื่อการศึกษาเท่านั้น ไม่ใช่คำแนะนำการลงทุน'
    },
    en: {
      priv: 'Privacy notice', srcs: 'Data sources & credits',
      hiT: 'Sign in to', hiS: 'One account for both sites', toT: 'Go to SPACEZ TERMINAL',
      mem: 'Member', rev: 'Reviewer', team: 'Team', memD: 'Everyone', revD: 'Lecturers', teamD: 'Editor, admin', ed: 'Editor', ad: 'Admin', line: 'LINE', tg: 'Telegram',
      quick: 'First time here? Just press one: your account is made for you and starts as {r}', orU: 'or use the username the admin gave you', back: 'Back', ranks: 'What each rank may do', gNo: 'Open this link in Safari or Chrome to sign in with Google', gNet: "Couldn't load the Google button. Try again, or use LINE",
      closed: 'New members are not open right now. Please ask the admin.', full: 'Sign-ups are full for today. Please try again tomorrow.', gBad: "Google couldn't confirm it is you. Please try again.", soon: 'The Google button is coming soon', as: 'Signing in as {n}…',
      adT: 'Admin codes', adS: '50 fields: import the .txt file or type them in', edT: 'Editor code', edS: 'The code the admin gave you', revS: 'For lecturers and reviewers. Use the username and password the admin gave you.', notRev: 'This is not a reviewer account. Use the Member tab for it.',
      memT: 'MEMBER LOGIN', memS: 'The username + password the admin gave you', lineT: 'Sign in with LINE', tgT: 'Sign in with Telegram', qrS: 'Scan the QR with your phone, or use the button below',
      user: 'Username', userPh: 'e.g. SPZ-AB2CD', pass: 'Password', code: 'Code', go: 'Sign in',
      imp: 'Import .txt file', bulk: 'Paste all 50 at once', mask: 'Show / hide', clear: 'Clear all', spread: 'Spread into all 50 fields',
      bulkHint: '1 line = 1 field. Leading numbering like "01. " is stripped automatically.', impOk: 'Imported {n} fields', impBad: 'Could not read that file. Use the SPACEZ_ADMIN_CODES_....txt file.',
      useKey: 'Use the Connected Users key instead', use50: 'Back to the 50-field code', keyL: 'Connected Users key',
      open: 'Open {p} to sign in', wait: 'Waiting for {p}…', bad: 'That is not right. Please try again.', empty: 'Please fill in the code first.',
      locked: 'Too many tries. Please wait 15 minutes.', net: "Can't reach the internet. Please try again.",
      over: "Member accounts can't come in right now", overSub: 'The admin is updating the account system. Please try again later.',
      expT: 'This account has ended', expS: 'It reached the date the admin set, so it was deleted by itself. Carry on with Free using your own Google, LINE or Telegram account. Ask the admin if you need the old rights.', expB: 'Carry on with Free',
      noSite: 'This account is not allowed on SPACEZ Chart. Please ask the admin.', off: 'This account is turned off.',
      hAd: 'You will sign in again every 3 days', hEd: 'Sign in again every 3 days · no end date', hMem: 'One account for SPACEZ Chart and SPACEZ TERMINAL',
      loading: 'Opening SPACEZ Chart…', fail: "Couldn't open the app", old: 'This browser is too old · please update Safari / Chrome and try again', retry: 'Try again', other: 'Use another account', note: 'Educational use only, not financial advice.'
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

  // ---------- icons (line icons, no emoji) ----------
  var P = {
    line: '<path d="M12 3.5c-5 0-9 3.2-9 7.2 0 3.6 3.2 6.6 7.5 7.1l-.4 2.7c-.1.5.4.8.8.6 2.9-1.6 6.5-4.2 8.2-6.6 1.2-1.4 1.9-2.6 1.9-3.8 0-4-4-7.2-9-7.2z"/>',
    tg: '<path d="M21.5 4.5L2.8 11.6c-.8.3-.7 1.4.1 1.6l4.6 1.3 1.7 5.3c.2.7 1.1.9 1.6.3l2.5-2.6 4.6 3.4c.6.4 1.4.1 1.6-.6l3-14.4c.2-.9-.6-1.6-1.4-1.2z"/><path d="M7.5 14.5L18 7.5l-8.2 8.4"/>',
    mem: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5c.9-4 3.9-6.2 7.5-6.2s6.6 2.2 7.5 6.2"/>',
    rev: '<path d="M22 9.5L12 4.5 2 9.5l10 5 10-5z"/><path d="M6 11.5v5c3.5 2.4 8.5 2.4 12 0v-5"/><path d="M22 9.5v5"/>',
    team: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.6-3.4 3-5.2 6-5.2s5.4 1.8 6 5.2"/><path d="M15.5 5.7a3 3 0 0 1 0 5.7M17.5 14.7c2 .7 3.2 2.3 3.5 4.8"/>',
    back: '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
    ed: '<path d="M4 20l1.2-4.6L15.6 5a2.1 2.1 0 0 1 3 0l.4.4a2.1 2.1 0 0 1 0 3L8.6 18.8 4 20z"/><path d="M13.5 7l3.5 3.5M4 20h16"/>',
    ad: '<path d="M12 2.8l7.5 3v5.6c0 4.7-3.2 8.3-7.5 9.8-4.3-1.5-7.5-5.1-7.5-9.8V5.8l7.5-3z"/><path d="M8.8 12l2.2 2.2 4.4-4.6"/>',
    imp: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2h7.5A2.5 2.5 0 0 1 21 9.5v8A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5z"/><path d="M12 10.5v6M9.5 14l2.5 2.5 2.5-2.5"/>',
    bulk: '<rect x="7" y="4" width="10" height="4" rx="1.2"/><path d="M15.5 6H18a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2.5"/><path d="M8.5 13h7M8.5 16.5h4.5"/>',
    mask: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    clear: '<path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4.5h6V7"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8.5-8.5M16 7l2.5 2.5M14 9l2 2"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>'
  };
  function ic(k, cls) { return '<svg class="' + (cls || 'g-ic') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P[k] + '</svg>'; }

  // ---------- look ----------
  // 2027-01-01 (owner: why do the two sites look different when signing in?): a full page over the moving black hole, the same one as SPACEZ TERMINAL (assets/nl/skin.css, .out). Both are made from one sheet: change both.
  var css = '' +
    '@font-face{font-family:spzAnu;font-weight:100 700;font-display:swap;src:url(../assets/nl/font/anuphan-thai.woff2) format("woff2");unicode-range:U+02D7,U+0303,U+0331,U+0E01-0E5B,U+200C-200D,U+25CC}' +
    '@font-face{font-family:spzInter;font-weight:100 900;font-display:swap;src:url(../assets/nl/font/inter-latin.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-200B,U+200E-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215}' +
    '@font-face{font-family:spzBai;font-weight:600 700;font-display:swap;src:url(../assets/nl/font/bai-thai.woff2) format("woff2");unicode-range:U+02D7,U+0303,U+0331,U+0E01-0E5B,U+200C-200D,U+25CC}' +
    '@font-face{font-family:spzBai;font-weight:600 700;font-display:swap;src:url(../assets/nl/font/bai-latin.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-200B,U+200E-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215}' +
    '#spzGate{z-index:99999}#spzGate *{box-sizing:border-box}' +
    '#spzGate .g-bg{position:fixed;inset:0;z-index:-1;pointer-events:none;background:#04050a center/cover no-repeat}#spzGate .g-bg.still{background-image:url(../assets/nl/img/pl-hole.jpg);background-position:right center;background-size:cover}#spzGate .g-bg canvas{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 1.1s}#spzGate .g-bg canvas.on{opacity:1}' +
    '#spzGate{--ac:#f3d3a0;--mu:#bdb6aa;--F:spzInter,spzAnu,"Noto Sans Thai",system-ui,sans-serif;--D:spzBai,spzAnu,spzInter,sans-serif;position:fixed;inset:0;display:block;padding:0;overflow:auto;overscroll-behavior:contain;background:#04050a;-webkit-backdrop-filter:none;backdrop-filter:none;color:#f8f4ec;font:400 15px/1.55 var(--F);-webkit-font-smoothing:antialiased}' +
    '#spzGate::before{content:"";display:block;position:fixed;inset:0;z-index:0;opacity:1;animation:none;pointer-events:none;background:linear-gradient(90deg,rgba(4,5,9,.95) 0,rgba(4,5,9,.9) 29%,rgba(4,5,9,.3) 45%,rgba(4,5,9,0) 60%)}' +
    '#spzGate .g-in{position:relative;z-index:1;display:flex;flex-direction:column;align-items:stretch;justify-content:center;gap:0;width:400px;max-width:none;min-height:100vh;min-height:100dvh;margin:0 0 0 clamp(28px,8.500vw,168px);padding:36px 0 30px;border:0;border-radius:0;background:none;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;text-align:left}' +
    '#spzGate .g-in>*{flex:none}' +
    '#spzGate .g-logo{display:flex;align-items:center;justify-content:flex-start;gap:11px;align-self:flex-start;margin:0 0 24px;padding:0;border:0}' +
    '#spzGate .g-logo svg{width:19px;height:30px}' +
    '#spzGate .g-logo b{display:block;font:600 15px/1.2 var(--D);letter-spacing:.01em;color:#fff}' +
    '#spzGate .g-hi h1{margin:0;font:700 52px/1.17 var(--D);letter-spacing:-.01em;color:#fff;text-align:left}' +
    '#spzGate .g-hi h1 span{display:block;width:max-content;padding-bottom:.06em;white-space:nowrap;background:linear-gradient(95deg,#ffb26b,#ff4d3d 78%);-webkit-background-clip:text;background-clip:text;color:transparent}' +
    '#spzGate .g-hi p{margin:10px 0 0;font-size:16px;color:#d9d3c8}' +
    '#spzGate .g-tabs{display:flex;flex-direction:row;gap:4px;width:100%;margin:24px 0 18px;padding:4px;border:0;border-radius:27px;background:rgba(255,255,255,.1)}' +
    '#spzGate .g-tab{flex:1 1 0;display:flex;align-items:center;justify-content:center;min-width:0;min-height:0;height:44px;margin:0;padding:0 6px;border:0;border-radius:22px;background:none;box-shadow:none;color:#eee8dd;cursor:pointer;transform:none;transition:background .25s,color .25s}' +
    '#spzGate .g-tab b{display:block;align-self:center;margin:0;font:600 15px/1 var(--F);letter-spacing:0;color:inherit;-webkit-text-fill-color:currentColor;background:none}' +
    '#spzGate .g-tab svg,#spzGate .g-tab small{display:none}' +
    '#spzGate .g-tab:hover{background:rgba(255,255,255,.09)}' +
    '#spzGate .g-tab.on{background:linear-gradient(180deg,#fff3da,#f0cf96);color:#17111d}' +
    '#spzGate .g-tab.on b{color:#17111d}' +
    '#spzGate .g-sub{display:flex;gap:22px;width:100%;margin:0 0 12px;padding:0 4px;border-radius:0;background:none}' +
    '#spzGate .g-sub button{height:36px;padding:0;border:0;border-bottom:2px solid transparent;border-radius:0;background:none;color:var(--mu);font:600 15px/1 var(--F);cursor:pointer}' +
    '#spzGate .g-sub button.on{color:#fff;border-bottom-color:var(--ac);background:none}' +
    '#spzGate .g-lead{margin:0 0 12px;font:400 15px/1.55 var(--F);letter-spacing:0;color:#d9d3c8;text-align:left;text-wrap:pretty}' +
    '#spzGate .g-goo{display:block;width:100%;min-height:44px;color-scheme:light}' +
    '#spzGate .g-goo:empty{min-height:0}' +
    '#spzGate .g-goo p{margin:0;font-size:14px;color:#d9d3c8;text-align:left}' +
    '#spzGate .g-soc{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;margin:10px 0 0}' +
    '#spzGate .g-soc button{display:flex;align-items:center;justify-content:center;gap:9px;width:auto;height:48px;margin:0;padding:0;border:0;border-radius:24px;background:rgba(255,255,255,.12);color:#fff;font:600 15px/1 var(--F);cursor:pointer;transition:background .2s}' +
    '#spzGate .g-soc button:hover{background:rgba(255,255,255,.2)}' +
    '#spzGate .g-soc button svg{width:20px;height:20px;color:var(--c)}' +
    '#spzGate .g-or{display:flex;align-items:center;gap:12px;grid-column:1/-1;width:100%;margin:16px 0 2px;font:400 14px/1.4 var(--F);letter-spacing:0;color:var(--mu);text-align:left}' +
    '#spzGate .g-or::before{display:none}' +
    '#spzGate .g-or::after{content:"";flex:1;height:1px;background:rgba(255,255,255,.16)}' +
    '#spzGate .g-two{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;margin:0;padding:0;border:0}' +
    '#spzGate .g-two>*{min-width:0;margin-top:0;margin-bottom:0}' +
    '#spzGate .g-two>.w{grid-column:1/-1}' +
    '#spzGate .g-i{display:block;width:100%;max-width:none;height:50px;margin:0;padding:0 20px;border:1px solid rgba(255,255,255,.24);border-radius:25px;background:rgba(0,0,0,.46);color:#fff;font:400 16px/1.2 var(--F);letter-spacing:0;text-align:left;outline:none;box-shadow:none;transition:border-color .2s,box-shadow .2s}' +
    '#spzGate .g-i::placeholder{color:#a79f92;opacity:1}' +
    '#spzGate .g-i:focus{border-color:var(--ac);box-shadow:0 0 0 3px rgba(243,211,160,.24)}' +
    '#spzGate .g-go{display:flex;align-items:center;justify-content:center;width:100%;height:52px;margin:12px 0 0;padding:0;border:0;border-radius:26px;cursor:pointer;color:#1a120a;font:700 16px/1 var(--F);letter-spacing:0;background:linear-gradient(180deg,#fff3da,#f0cf96);box-shadow:0 14px 34px -14px rgba(243,211,160,.6);transition:filter .2s,transform .12s}' +
    '#spzGate .g-go:hover{filter:brightness(1.05)}' +
    '#spzGate .g-go:active{transform:translateY(1px)}' +
    '#spzGate .g-go[disabled]{opacity:.55;cursor:default}' +
    '#spzGate .g-msg{margin:10px 0 0;font:500 14.5px/1.45 var(--F);letter-spacing:0;color:#ffb4ac;text-align:left}' +
    '#spzGate .g-rk{display:block;align-self:flex-start;width:auto;height:40px;margin:12px 0 0;padding:0;border:0;border-radius:0;background:none;color:#f3d3a0;font:600 15px/1 var(--F);letter-spacing:0;text-decoration:underline;text-decoration-color:rgba(243,211,160,.45);text-underline-offset:5px;cursor:pointer}' +
    '#spzGate .g-rk:hover{color:#fff;background:none}' +
    '#spzGate .g-ph{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;width:100%;margin:0 0 10px}' +
    '#spzGate .g-ph b{display:block;font:600 17px/1.3 var(--F);letter-spacing:0;color:#fff}' +
    '#spzGate .g-ph small{display:block;margin:3px 0 0;font:400 14px/1.4 var(--F);letter-spacing:0;color:var(--mu)}' +
    '#spzGate .g-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px 12px;width:100%;max-height:min(300px,36vh);overflow:auto;padding:12px;border:1px solid rgba(255,255,255,.14);border-radius:20px;background:rgba(0,0,0,.42);scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.24) transparent}' +
    '#spzGate .g5-row input{width:100%;height:36px;padding:0 12px;border:1px solid rgba(255,255,255,.16);border-radius:12px;background:rgba(255,255,255,.05);color:#fff;font:500 14px/1 var(--F)}' +
    '#spzGate .g5-row input:focus{border-color:var(--ac)}' +
    '#spzGate .g-tools{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%;margin:10px 0 0}' +
    '#spzGate .g-tool{display:flex;align-items:center;justify-content:center;gap:8px;width:auto;height:42px;padding:0 10px;border:0;border-radius:21px;background:rgba(255,255,255,.1);color:#eee8dd;font:500 14px/1.2 var(--F);letter-spacing:0;cursor:pointer;white-space:nowrap}' +
    '#spzGate .g-tool:hover{background:rgba(255,255,255,.18);color:#fff}' +
    '#spzGate .g-tool svg{width:17px;height:17px}' +
    '#spzGate .g-foot{width:100%;margin:10px 0 0;padding:0;border:0;font:400 13.5px/1.6 var(--F);letter-spacing:0;color:var(--mu);text-align:left}' +
    '#spzGate .g-foot a{color:#d9d3c8;text-decoration:underline;text-decoration-color:rgba(255,255,255,.3);text-underline-offset:3px}' +
    '#spzGate .g-out{position:fixed;z-index:3;right:28px;top:24px;left:auto;display:flex;align-items:center;gap:9px;width:auto;height:44px;padding:0 20px;border:0;border-radius:22px;background:rgba(20,20,28,.72);box-shadow:inset 0 0 0 1px rgba(255,255,255,.2);color:#f8f4ec;font:600 15px/1 var(--F);text-decoration:none;cursor:pointer;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}' +
    '#spzGate .g-out:hover{background:rgba(48,48,60,.86);color:#fff}' +
    '@media (min-width:761px) and (max-height:820px){#spzGate .g-in{padding:24px 0 22px}#spzGate .g-logo{margin-bottom:16px}#spzGate .g-hi h1{font-size:42px}#spzGate .g-hi p{margin-top:6px}#spzGate .g-tabs{margin:18px 0 14px}#spzGate .g-or{margin-top:12px}#spzGate .g-rk{margin-top:6px}#spzGate .g-foot{margin-top:4px}}' +
    '@media (min-width:761px) and (max-width:1000px){#spzGate .g-in{margin-left:28px}#spzGate::before{background:linear-gradient(90deg,rgba(4,5,9,.95) 0,rgba(4,5,9,.86) 46%,rgba(4,5,9,.35) 78%,rgba(4,5,9,.1))}}' +
    '@media (max-width:760px){#spzGate::before{display:none}#spzGate .g-in{width:100%;min-height:100dvh;margin:0;padding:236px 20px 26px;justify-content:flex-start;background:linear-gradient(180deg,rgba(4,5,9,0) 70px,rgba(4,5,9,.72) 226px,rgba(4,5,9,.94) 300px,#05060a 380px)}#spzGate .g-logo{position:absolute;left:20px;top:22px;margin:0}#spzGate .g-hi h1{font-size:min(40px,10.200vw)}#spzGate .g-hi p{font-size:15.5px}#spzGate .g-tabs{margin:20px 0 16px}#spzGate .g-two{grid-template-columns:1fr}#spzGate .g-grid{grid-template-columns:1fr}#spzGate .g-out{position:absolute;right:16px;top:16px;height:42px;padding:0 16px}}' +
    '@media (prefers-reduced-motion:reduce){#spzGate .g-in *{transition:none}}' +
    '#spzGate .g-ic{fill:none}#spzGate .g-bk{display:inline-flex;align-items:center;gap:5px;height:40px;margin:0 0 6px;padding:0 10px 0 0;border:0;background:none;color:#f3d3a0;font:600 15px/1 var(--F);cursor:pointer}#spzGate .g-bk .g-ic{width:19px;height:19px}' +
    '#spzGate .g-hint{margin:12px 0 0;font-size:14px;color:var(--mu)}#spzGate .g-msg:empty{display:none}#spzGate .g-msg.ok{color:#9fe8bd}#spzGate .g-cnt{font:600 15px/1.3 var(--F);color:var(--mu);white-space:nowrap}#spzGate .g-cnt span{color:#fff}' +
    '#spzGate .g5-row{display:grid;grid-template-columns:22px minmax(0,1fr);align-items:center;gap:7px}#spzGate .g5-row em{font:500 13px/1 var(--F);color:#a79f92;text-align:right}#spzGate .g5-row input.f{border-color:rgba(243,211,160,.6)}' +
    '#spzGate .g-bulk{display:none;margin-top:10px}#spzGate .g-bulk.on{display:block}#spzGate .g-bulk textarea{display:block;width:100%;height:96px;padding:12px 14px;border:1px solid rgba(255,255,255,.2);border-radius:18px;background:rgba(0,0,0,.45);color:#fff;font:500 14px/1.5 var(--F);resize:vertical;outline:none}#spzGate .g-bulk .g-tool{width:100%;margin-top:8px}#spzGate .g-bulk small{display:block;margin-top:6px;font-size:13px;color:var(--mu)}' +
    '#spzGate .g-link{display:block;align-self:flex-start;height:40px;margin:6px 0 0;padding:0;border:0;background:none;color:#f3d3a0;font:600 15px/1 var(--F);text-decoration:underline;text-decoration-color:rgba(243,211,160,.45);text-underline-offset:5px;cursor:pointer}' +
    '#spzGate .g-qr{display:grid;justify-items:start;gap:12px;font-size:15px;color:#d9d3c8}#spzGate .g-qr img{width:196px;height:196px;padding:10px;border-radius:22px;background:#fff}#spzGate .g-qr a{display:inline-flex;align-items:center;justify-content:center;gap:9px;height:48px;padding:0 24px;border-radius:24px;background:rgba(255,255,255,.13);color:#fff;font-weight:600;text-decoration:none}#spzGate .g-qr a .g-ic{width:20px;height:20px;color:var(--qc,#4ade80)}' +
    '#spzGate .g-over h2{margin:22px 0 8px;font:600 24px/1.35 var(--D);color:#fff}#spzGate .g-over p{margin:0 0 6px;font-size:15.5px;color:#d9d3c8}' +
    '#spzGate .g-spin{width:30px;height:30px;border-radius:50%;border:2.5px solid rgba(255,255,255,.18);border-top-color:#f3d3a0;animation:gSpin .9s linear infinite}@keyframes gSpin{to{transform:rotate(360deg)}}' +
    '#spzGate .g-busy{position:fixed;inset:0;z-index:1;display:grid;place-content:center;justify-items:center;gap:20px;text-align:center;font-size:15.5px;color:#d9d3c8}#spzGate .g-busy svg{width:44px;height:69px}#spzGate.calm::before{background:rgba(4,5,9,.62)}' +
    '@media (max-width:760px){#spzGate .g-bg.still{background-image:url(../assets/nl/img/pl-hole-ph.jpg);background-size:auto 340px;background-position:center top}#spzGate .g-bg{position:absolute;height:100vh}}' +
    '@media (prefers-reduced-motion:reduce){#spzGate .g-spin{animation-duration:3s}}';
  var root = null, bgRaf = 0;
  function mount() {
    if (root) return root;
    var s = document.createElement('style'); s.id = 'spzGateCss'; s.textContent = css; document.head.appendChild(s);
    root = document.createElement('div'); root.id = 'spzGate'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    root.innerHTML = '<div class="g-bg"><canvas aria-hidden="true"></canvas></div><div class="g-host"></div>';
    document.body.appendChild(root);
    return root;
  }
  // the living black hole of SPACEZ TERMINAL (assets/nl/scene.js); only behind the sign-in page, never while the app opens. No WebGL 2 = a picture of it
  var sky = 0;
  function skyLook() {
    if (!root || sky !== 2 || !window.SPZ_SCENE) return; var w = innerWidth, h = innerHeight, ph = w <= 760;
    SPZ_SCENE.look(ph ? { x: w * .6, y: 138, z: .32, h: 190 } : { x: w * .735, y: h * .42, z: Math.min(.6, w / h * .4), h: h * .48 }, true);
  }
  function skyOn() {
    if (sky || !root) { skyLook(); return; } sky = 1;
    var cv = root.querySelector('.g-bg canvas'); cv.id = 'sky';
    var s = document.createElement('script'); s.src = '../assets/nl/scene.min.js'; var no = function () { if (root) root.querySelector('.g-bg').classList.add('still'); };
    s.onload = function () { if (!root) return; var ok = false; try { ok = window.SPZ_SCENE && SPZ_SCENE.set('hole'); } catch (e) { ok = false; } if (!ok) { no(); return; } sky = 2; SPZ_SCENE.market(.24, true); skyLook(); };
    s.onerror = no; document.head.appendChild(s);
  }
  addEventListener('resize', function () { skyLook(); });
  function skyOff() { if (!sky) return; try { var cv = root.querySelector('#sky'), g = cv && cv.getContext('webgl2'), x = g && g.getExtension('WEBGL_lose_context'); if (window.SPZ_SCENE) SPZ_SCENE.set(''); if (x) x.loseContext(); } catch (e) { /* it ends with the page */ } sky = 0; }
  function unmount() { if (root) { skyOff(); root.remove(); root = null; } var s = document.getElementById('spzGateCss'); if (s) s.remove(); }
  var MARK = '<svg viewBox="0 0 64 100" fill="#fff" aria-hidden="true"><path d="M30.8 0L3.6 64.9L30.8 92.6V74.5L18.3 61.7L30.8 33.2Z M33.2 0L60.4 64.9L33.2 92.6V74.5L45.7 61.7L33.2 33.2Z M6.4 49.6L0 56V64.5Z M57.6 49.6L64 56V64.5Z M0 65.8V70.9L3.8 74.9L4.2 72.1L32 100L59.8 72.1L60.2 74.9L64 70.9V65.8L32 97.7Z"/></svg>';
  function card(inner) {
    mount().classList.remove('calm'); skyOn();
    root.querySelector('.g-host').innerHTML = '<a class="g-out" href="../SPACEZ_TERMINAL.html">' + esc(t('toT')) + '</a><div class="g-in"><div class="g-logo">' + MARK + '<b>SPACEZ Chart</b></div><div class="g-hi"><h1>' + esc(t('hiT')) + '<span>SPACEZ Chart</span></h1><p>' + esc(t('hiS')) + '</p></div>' +
      inner + '<div class="g-foot"><a href="../SPACEZ_PRIVACY.html" target="_blank" rel="noopener">' + esc(t('priv')) + '</a> · <a href="../SPACEZ_SOURCES.html" target="_blank" rel="noopener">' + esc(t('srcs')) + '</a><br>' + esc(t('note')) + '</div></div>';
  }
  function busy(text) { mount().classList.add('calm'); root.querySelector('.g-host').innerHTML = '<div class="g-busy" role="status">' + MARK + '<div class="g-spin"></div><div>' + esc(text || t('loading')) + '</div></div>'; }

  // ---------- the sign-in card ----------
  var TABS = ['mem', 'rev', 'team'];
  var tab = 'mem', sub = 'ad', way = '', useKey = false, poll = null;   // sub = Editor or admin · way = 'line' / 'tg' while its QR is open
  try {
    var sv = localStorage.getItem('spz.chart.gate.tab') || '';
    if (sv === 'ed' || sv === 'ad') { tab = 'team'; sub = sv; } else if (sv === 'rev') tab = 'rev';
  } catch (e) { /* default */ }
  function keepTab() { try { localStorage.setItem('spz.chart.gate.tab', tab === 'team' ? sub : tab); } catch (e) { /* ignore */ } }
  function helper() {   // Google button + rights table, shared with SPACEZ TERMINAL
    if (window.__SPZ_LOGIN) return Promise.resolve(window.__SPZ_LOGIN);
    return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = '../assets/js/spz-login.js'; s.onload = function () { ok(window.__SPZ_LOGIN); }; s.onerror = no; document.head.appendChild(s); });
  }
  function head(k1, k2, right) { return '<div class="g-ph"><div><b>' + esc(t(k1)) + '</b><small>' + esc(t(k2)) + '</small></div>' + (right || '') + '</div>'; }
  function hint(k) { return '<div class="g-hint">' + esc(t(k)) + '</div>'; }
  function accForm(rev) {
    return '<form data-f="acc"><div class="g-two"><input class="g-i" id="gUser" autocomplete="username" autocapitalize="characters" spellcheck="false" placeholder="' + esc(t('user')) + '" aria-label="' + esc(t('user')) + '">' +
      '<input class="g-i" id="gPass" type="password" autocomplete="current-password" autocapitalize="characters" spellcheck="false" placeholder="' + esc(t('pass')) + '" aria-label="' + esc(t('pass')) + '"></div>' +
      '<div class="g-msg" id="gMsg" role="status"></div><button class="g-go" type="submit">' + esc(t('go')) + '</button></form>' + (rev ? hint('hEd') : '');
  }
  function form(msg) {
    clearInterval(poll); selfUpdate();
    var tabs = '<div class="g-tabs" role="tablist">' + TABS.map(function (k) {
      return '<button type="button" role="tab" class="g-tab' + (k === tab ? ' on' : '') + '" data-tab="' + k + '" aria-selected="' + (k === tab) + '"><b>' + esc(t(k)) + '</b></button>';
    }).join('') + '</div>';
    var body = '';
    if (tab === 'mem' && way) {
      body = '<button type="button" class="g-bk" data-act="back">' + ic('back') + esc(t('back')) + '</button>' + head(way === 'tg' ? 'tgT' : 'lineT', 'qrS') + '<div class="g-qr" id="gQr" style="--qc:' + (way === 'tg' ? '#38bdf8' : '#4ade80') + '"><div class="g-spin"></div></div>';
    } else if (tab === 'mem') {
      body = '<p class="g-lead" id="gLead">' + esc(t('quick', { r: 'Free' })) + '</p><div class="g-goo" id="gGoo"></div>' +
        '<div class="g-soc"><button type="button" data-way="line" style="--c:#4ade80">' + ic('line') + 'LINE</button><button type="button" data-way="tg" style="--c:#38bdf8">' + ic('tg') + 'Telegram</button></div>' +
        '<div class="g-or">' + esc(t('orU')) + '</div>' + accForm(false);
    } else if (tab === 'rev') {
      body = '<p class="g-lead">' + esc(t('revS')) + '</p>' + accForm(true);
    } else {
      body = '<div class="g-sub" role="tablist">' + ['ed', 'ad'].map(function (k) { return '<button type="button" role="tab" data-sub="' + k + '" aria-selected="' + (k === sub) + '" class="' + (k === sub ? 'on' : '') + '">' + esc(t(k)) + '</button>'; }).join('') + '</div>';
      if (sub === 'ad' && !useKey) {
        var rows = '';
        for (var i = 1; i <= 50; i++) { var nn = (i < 10 ? '0' : '') + i; rows += '<div class="g5-row"><em>' + nn + '</em><input type="password" data-i="' + (i - 1) + '" placeholder="' + nn + '" autocomplete="off" spellcheck="false"></div>'; }
        body += '<form data-f="a50">' + head('adT', 'adS', '<div class="g-cnt"><span id="g50n">0</span> / 50</div>') +
          '<div class="g-grid" id="g50">' + rows + '</div>' +
          '<div class="g-tools"><button type="button" class="g-tool" data-tool="imp">' + ic('imp') + '<span>' + esc(t('imp')) + '</span></button>' +
          '<button type="button" class="g-tool" data-tool="bulk">' + ic('bulk') + '<span>' + esc(t('bulk')) + '</span></button>' +
          '<button type="button" class="g-tool" data-tool="mask">' + ic('mask') + '<span>' + esc(t('mask')) + '</span></button>' +
          '<button type="button" class="g-tool" data-tool="clear">' + ic('clear') + '<span>' + esc(t('clear')) + '</span></button></div>' +
          '<input type="file" id="g50f" accept=".txt,text/plain" hidden>' +
          '<div class="g-bulk" id="g50k"><textarea id="g50t" spellcheck="false"></textarea><button type="button" class="g-tool" data-tool="spread">' + ic('bulk') + '<span>' + esc(t('spread')) + '</span></button><small>' + esc(t('bulkHint')) + '</small></div>' +
          '<div class="g-msg" id="gMsg" role="status"></div><button class="g-go" type="submit">' + esc(t('go')) + '</button></form>' + hint('hAd') + '<button type="button" class="g-link" data-act="usekey">' + esc(t('useKey')) + '</button>';
      } else {
        body += '<form data-f="code">' + head(sub === 'ad' ? 'adT' : 'edT', sub === 'ad' ? 'keyL' : 'edS') + '<input class="g-i" id="gCode" type="password" autocomplete="current-password" spellcheck="false" placeholder="' + esc(t('code')) + '" aria-label="' + esc(t('code')) + '">' +
          '<div class="g-msg" id="gMsg" role="status"></div><button class="g-go" type="submit">' + esc(t('go')) + '</button></form>' + hint(sub === 'ad' ? 'hAd' : 'hEd') +
          (sub === 'ad' ? '<button type="button" class="g-link" data-act="use50">' + esc(t('use50')) + '</button>' : '');
      }
    }
    card(tabs + body + (body.indexOf('id="gMsg"') < 0 ? '<div class="g-msg" id="gMsg" role="status"></div>' : '') + '<button type="button" class="g-rk" data-act="ranks">' + esc(t('ranks')) + '</button>'); if (msg) setMsg(msg);
    if (tab === 'mem' && way) startQr(way === 'tg' ? 'telegram' : 'line');
    else if (tab === 'mem') googleBtn();
    var first = tab === 'mem' ? null : root.querySelector('.g-host input:not([type=file])'); if (first && window.innerWidth > 700) setTimeout(function () { first.focus(); }, 30);
  }
  function googleBtn() {
    helper().then(function (H) {
      var box = document.getElementById('gGoo'); if (!H || !box) return;
      H.options().then(function (o) { var l = document.getElementById('gLead'); if (l && o && !o.old) l.textContent = o.open === false ? t('closed') : t('quick', { r: { free: 'Free', pro: 'Pro', ultra: 'Ultra', elite: 'Elite', hole: 'Singularity' }[o.rank] || 'Free' }); });
      return H.google(box, { lang: lang, site: 'chart', width: Math.min(400, box.clientWidth), wait: function (on) { setMsg(on ? t('loading') : '', true); }, ok: accIn, bad: function (e) { setMsg(errText({ error: e })); } }).then(function (r) {
        if (r === 'inapp') box.innerHTML = '<p>' + esc(t('gNo')) + '</p>'; else if (r === 'net') box.innerHTML = '<p>' + esc(t('gNet')) + '</p>';
      });
    }).catch(function () { /* the other ways still work */ });
  }
  // a member account answered: keep its token for SPACEZ TERMINAL too, then open the chart with it
  function accIn(j) {
    var a = j.account || {}, s = a.sites || {};
    if (a.role !== 'editor' && a.role !== 'reviewer' && s.terminal !== false) { try { localStorage.setItem('spz.acc.token', j.token); } catch (e) { /* ignore */ } }
    return signIn({ key: 'acc.' + j.token });
  }
  function setMsg(m, ok) { var e = document.getElementById('gMsg'); if (e) { e.textContent = m || ''; e.classList.toggle('ok', !!ok); } }
  function errText(j) {
    if (j && j.error === 'no_site') return t('noSite');
    if (j && j.error === 'disabled') return t('off');
    if (j && j.error === 'signup_closed') return t('closed');
    if (j && j.error === 'signup_full') return t('full');
    if (j && j.error === 'net') return t('net');
    if (j && (j.error === 'google_down' || j.error === 'not_configured')) return t('gBad');
    return j && (j._s === 429 || j.error === 'locked' || j.error === 'too_many') ? t('locked') : t('bad');
  }
  var fresh = false;
  function signIn(body) {
    var btn = root && root.querySelector('.g-go'); if (btn) btn.disabled = true;
    return post('/api/chart/login', body).then(function (j) {
      if (j.ok && j.token) { fresh = true; store.set({ token: j.token, role: j.role, exp: j.exp, at: Date.now(), until: j.until || 0, name: j.name || '', as: j.as || '', id: j.id || (body.key && body.key.indexOf('acc.') === 0 ? 1 : '') }); return open(); }
      if (j.error === 'trial_over') { over('trial'); return; }
      if (j.error === 'expired') { over('exp'); return; }
      if (btn) btn.disabled = false;
      setMsg(errText(j));
    }, function () { if (btn) btn.disabled = false; setMsg(t('net')); });
  }
  function startQr(provider) {
    var p = provider === 'telegram' ? 'Telegram' : 'LINE';
    fetch(W + '/api/session/new?provider=' + provider, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var box = document.getElementById('gQr'); if (!box || !j.code) { setMsg(t('net')); return; }
      box.innerHTML = '<img alt="QR" src="https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=0&data=' + encodeURIComponent(j.loginUrl) + '">' +
        '<a href="' + esc(j.loginUrl) + '" target="_blank" rel="noopener">' + ic(provider === 'telegram' ? 'tg' : 'line') + esc(t('open', { p: p })) + '</a><div id="gWait">' + esc(t('wait', { p: p })) + '</div>';
      var tries = 0;
      poll = setInterval(function () {
        if (++tries > 150) { clearInterval(poll); return; }
        fetch(W + '/api/session/status?code=' + encodeURIComponent(j.code), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (s) {
          if (s && s.status === 'linked') { clearInterval(poll); post('/api/acc/app', { sess: j.code, site: 'chart' }).catch(function () { return {}; }).then(function (a) {
            if (a && a.ok && a.token) return accIn(a);   // the person's own account: one ID and one rank on both sites
            if (a && a.error === 'expired') { over('exp'); return; }
            if (a && /^(disabled|no_site|signup_closed|signup_full)$/.test(a.error || '')) { setMsg(errText(a)); return; }
            signIn({ sess: j.code });   // an older server
          }); }
        }, function () { /* keep polling */ });
      }, 2000);
    }, function () { setMsg(t('net')); });
  }
  // ---- the 50 fields (same reading rules as the SPACEZ TERMINAL admin sign-in) ----
  function f50() { return root ? Array.prototype.slice.call(root.querySelectorAll('#g50 input')) : []; }
  function count50() {
    var a = f50(), n = 0;
    a.forEach(function (x) { var on = x.value.trim().length > 0; x.classList.toggle('f', on); if (on) n++; });
    var c = document.getElementById('g50n'), b = document.getElementById('g50b');
    if (c) c.textContent = n; if (b) b.style.width = (n / 50 * 100) + '%';
  }
  function spread(text) {
    var by = {}, hits = 0;
    String(text || '').split(/\r?\n/).forEach(function (ln) {
      var m = /^\s*(\d{1,2})\s*[.)]\s?(.*?)\s*$/.exec(ln);
      if (m && m[2]) { var q = parseInt(m[1], 10); if (q >= 1 && q <= 50) { by[q] = m[2]; hits++; } }
    });
    if (hits < 2) {
      by = {}; var re = /(?:^|\s)(\d{1,2})\s*[.)]\s*(\S+)/g, m2;
      while ((m2 = re.exec(text))) { var q2 = parseInt(m2[1], 10); if (q2 >= 1 && q2 <= 50) by[q2] = m2[2]; }
      if (!Object.keys(by).length) String(text || '').split(/\s+/).filter(Boolean).forEach(function (tk, i) { if (i < 50) by[i + 1] = tk; });
    }
    var a = f50(), n = 0;
    Object.keys(by).forEach(function (k) { var i = parseInt(k, 10) - 1; if (a[i]) { a[i].value = by[k]; n++; } });
    count50();
    return n;
  }
  document.addEventListener('input', function (e) { if (e.target.closest && e.target.closest('#g50')) count50(); });
  document.addEventListener('keydown', function (e) {
    var x = e.target.closest && e.target.closest('#g50 input'); if (!x || e.key !== 'Enter') return;
    var i = +x.dataset.i; if (i < 49) { e.preventDefault(); f50()[i + 1].focus(); }
  });
  document.addEventListener('change', function (e) {
    if (!e.target || e.target.id !== 'g50f') return;
    var f = e.target.files && e.target.files[0]; if (!f) return;
    if (f.size > 200000) { setMsg(t('impBad')); e.target.value = ''; return; }
    var rd = new FileReader();
    rd.onload = function () { var n = spread(rd.result); e.target.value = ''; setMsg(n ? t('impOk', { n: n }) : t('impBad'), n > 0); };
    rd.onerror = function () { e.target.value = ''; setMsg(t('impBad')); };
    rd.readAsText(f);
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('#spzGate')) return;
    var b = e.target.closest('[data-tab]');
    if (b) { tab = b.dataset.tab; way = ''; keepTab(); form(); return; }
    b = e.target.closest('[data-sub]'); if (b) { sub = b.dataset.sub; keepTab(); form(); return; }
    b = e.target.closest('[data-way]'); if (b) { way = b.dataset.way; form(); return; }
    var tl = e.target.closest('[data-tool]');
    if (tl) {
      var k = tl.dataset.tool;
      if (k === 'imp') { var fi = document.getElementById('g50f'); if (fi) { fi.value = ''; fi.click(); } }
      else if (k === 'bulk') { var bx = document.getElementById('g50k'); if (bx) { bx.classList.toggle('on'); if (bx.classList.contains('on')) document.getElementById('g50t').focus(); } }
      else if (k === 'mask') { var a = f50(), show = a[0] && a[0].type === 'password'; a.forEach(function (x) { x.type = show ? 'text' : 'password'; }); }
      else if (k === 'clear') { f50().forEach(function (x) { x.value = ''; }); count50(); setMsg(''); }
      else if (k === 'spread') { var n = spread(document.getElementById('g50t').value); setMsg(n ? t('impOk', { n: n }) : t('impBad'), n > 0); }
      return;
    }
    var act = e.target.closest('[data-act]'); if (!act) return;
    var w = act.dataset.act;
    if (w === 'retry') boot();
    else if (w === 'other') { store.clear(); form(); }
    else if (w === 'free') { store.clear(); tab = 'mem'; way = ''; form(); }
    else if (w === 'back') { way = ''; form(); }
    else if (w === 'ranks') helper().then(function (H) { H.ranks(lang); }, function () { setMsg(t('net')); });
    else if (w === 'usekey') { useKey = true; form(); }
    else if (w === 'use50') { useKey = false; form(); }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target.closest && e.target.closest('#spzGate form'); if (!f) return;
    e.preventDefault();
    setMsg('');
    if (f.dataset.f === 'a50') {
      var pw = f50().map(function (x) { return x.value.trim(); }).join('');
      if (!pw) { setMsg(t('empty')); return; }
      signIn({ key50: pw }).then(function () { /* codes are never kept */ });
      return;
    }
    if (f.dataset.f === 'code') { var c = (document.getElementById('gCode').value || '').trim(); if (c) signIn({ key: c }); else setMsg(t('empty')); return; }
    var u = (document.getElementById('gUser').value || '').trim(), p2 = (document.getElementById('gPass').value || '').trim();
    if (!u || !p2) { setMsg(t('empty')); return; }
    var btn = f.querySelector('.g-go'); if (btn) btn.disabled = true;
    post('/api/acc/login', { username: u, password: p2, site: 'chart' }).then(function (j) {
      if (j.ok && j.token && tab === 'rev' && (!j.account || j.account.role !== 'reviewer')) {
        post('/api/acc/logout', { token: j.token }).catch(function () { /* ignore */ });
        if (btn) btn.disabled = false; setMsg(t('notRev')); return;
      }
      if (j.ok && j.token) return accIn(j);
      if (j.error === 'expired') { over('exp'); return; }
      if (btn) btn.disabled = false;
      setMsg(errText(j));
    }, function () { if (btn) btn.disabled = false; setMsg(t('net')); });
  });
  function over(kind) {
    store.clear();
    var ex = kind === 'exp';
    card('<div class="g-over"><h2>' + esc(t(ex ? 'expT' : 'over')) + '</h2><p>' + esc(t(ex ? 'expS' : 'overSub')) + '</p>' + (ex ? '<button class="g-go" type="button" data-act="free">' + esc(t('expB')) + '</button>' : '') + '<button class="g-link" type="button" data-act="other">' + esc(t('other')) + '</button></div>');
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
      if (j.error === 'trial_over') { over('trial'); return; }
      if (j.error === 'expired') { over('exp'); return; }
      if (j.error === 'no_site') { store.clear(); form(t('noSite')); return; }
      if (!j.ok || !j.key) { store.clear(); form(j._s === 401 ? '' : t('net')); return; }
      if (String.fromCharCode.apply(null, buf.subarray(0, 5)) !== 'SPZC1') throw new Error('fmt');
      return crypto.subtle.importKey('raw', b64(j.key), 'AES-GCM', false, ['decrypt'])
        .then(function (k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.subarray(5, 17) }, k, buf.subarray(17)); })
        .then(function (plain) {
          // 4.2.2: the code inside may be gzip-packed (smaller download); unpack it in the browser
          var u = new Uint8Array(plain, 0, 2);
          if (u[0] !== 0x1f || u[1] !== 0x8b) return plain;
          if (typeof DecompressionStream === 'undefined') throw new Error('old');
          return new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
        })
        .then(function (plain) {
          window.__SPZ_GATE = { role: j.role, as: j.as || s.as || '', exp: s.exp, at: s.at || 0, until: j.until || 0, name: j.name || s.name || '', id: typeof s.id === 'string' ? s.id : '', trialEnd: j.until ? j.trialEnd : 0, fresh: fresh, logout: logout };
          var url = URL.createObjectURL(new Blob([plain], { type: 'text/javascript' }));
          var sc = document.createElement('script');
          sc.src = url;
          sc.onload = function () { URL.revokeObjectURL(url); unmount(); };
          sc.onerror = function () { fail(); };
          document.body.appendChild(sc);
        });
    }).catch(function (e) { fail(e && e.message === 'old'); });
  }
  function fail(old) {
    card('<div class="g-over"><h2>' + esc(t('fail')) + '</h2><p>' + esc(t(old ? 'old' : 'net')) + '</p><button class="g-go" type="button" data-act="retry">' + esc(t('retry')) + '</button>' +
      '<button class="g-link" type="button" data-act="other">' + esc(t('other')) + '</button></div>');
  }
  function logout() {
    var s = store.get();
    store.clear();
    // one sign-in for both sites: the team's sign-in on SPACEZ TERMINAL (this tab) ends as well
    try { ['spacez.auth', 'spz_editor_code', 'spz.role', 'spz_admin_users_key', 'spz.cht', 'spz.pass'].forEach(function (k) { sessionStorage.removeItem(k); }); } catch (e) { /* ignore */ }
    if (s) post('/api/chart/logout', { token: s.token }).catch(function () { /* gone anyway */ });
    if (s && s.role !== 'admin') { var k = null; try { k = localStorage.getItem('spz.acc.token'); localStorage.removeItem('spz.acc.token'); } catch (e) { /* ignore */ } if (k) post('/api/acc/logout', { token: k }).catch(function () { /* gone anyway */ }); }
    location.reload();
  }
  // 2027-01-01: the sign-in page takes a new version at once. Only the opened app used to do that, so a browser that stood at this page kept an old one for weeks (the owner's
  // Windows computer showed the page of early December: no Google button, no sign-in carried over). Never while somebody is typing, and never once the app runs (p8_boot waits for a calm moment).
  var typed = false, asked = false;
  document.addEventListener('input', function (e) { if (e.isTrusted && e.target.closest && e.target.closest('#spzGate')) typed = true; });
  function selfUpdate() {
    if (asked || !('serviceWorker' in navigator) || location.protocol === 'file:') return;
    asked = true;
    var sw = navigator.serviceWorker, had = !!sw.controller, gone = false, here = function () { return !!root && !store.get(); };
    sw.addEventListener('controllerchange', function () { if (!had || gone || typed || way || !here()) return; gone = true; location.reload(); });
    sw.register('sw.js').then(function (reg) {
      var go = function (w) { if (w && sw.controller && here()) w.postMessage({ type: 'SKIP_WAITING' }); };
      go(reg.waiting);
      reg.addEventListener('updatefound', function () { var w = reg.installing; if (w) w.addEventListener('statechange', function () { if (w.state === 'installed') go(w); }); });
      reg.update().catch(function () { /* offline */ });
    }).catch(function () { /* no service worker in this browser */ });
  }
  // signed in on SPACEZ TERMINAL already? Then no second sign-in here
  function boot() {
    if (store.get()) { open(); return; }
    var tk = ''; try { tk = sessionStorage.getItem('spz_admin_users_key') || sessionStorage.getItem('spz_editor_code') || ''; } catch (e) { /* ignore */ }
    if (tk && !/^cht\./.test(tk)) {   // the team signed in on SPACEZ TERMINAL in this tab (2026-12-31, owner's request: no second sign-in)
      busy();
      post('/api/chart/login', { key: tk }).then(function (q) {
        if (!q.ok || !q.token) { member(); return; }
        fresh = true; store.set({ token: q.token, role: q.role, exp: q.exp, at: Date.now(), until: q.until || 0, name: q.name || '', as: q.as || '', id: q.id || '' }); return open();
      }).catch(function () { member(); });
      return;
    }
    member();
  }
  function member() {
    var k = null; try { k = localStorage.getItem('spz.acc.token'); } catch (e) { /* ignore */ }
    if (!k) { form(); return; }
    busy();
    post('/api/acc/me', { token: k }).then(function (j) {
      var a = j && j.ok && j.account;
      if (!a || (a.sites && a.sites.chart === false)) { form(); return; }   // 2027-01-01: reviewer and Editor accounts too, one sign-in is enough (owner)
      busy(t('as', { n: a.displayName || a.username }));
      return post('/api/chart/login', { key: 'acc.' + k }).then(function (q) {
        if (!q.ok || !q.token) { form(q.error === 'trial_over' ? '' : errText(q)); return; }
        fresh = true; store.set({ token: q.token, role: q.role, exp: q.exp, at: Date.now(), until: q.until || 0, name: q.name || '', as: q.as || '', id: q.id || a.username }); return open();
      });
    }).catch(function () { form(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
