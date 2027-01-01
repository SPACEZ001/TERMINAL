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
      brand: 'SPACEZ CHART', gateT: 'ACCESS GATE', status: 'ตรวจสอบสิทธิ์การเข้าถึง', sub: 'ใช้บัญชีเดียวกับ SPACEZ TERMINAL',
      mem: 'สมาชิก', rev: 'ผู้ประเมิน', team: 'ทีมงาน', memD: 'ทุกคนที่อยากใช้', revD: 'อาจารย์ ผู้ตรวจ', teamD: 'Editor แอดมิน', ed: 'Editor', ad: 'แอดมิน', line: 'LINE', tg: 'Telegram',
      quick: 'เข้าใช้ครั้งแรก กดได้เลย ระบบสร้างบัญชีให้เอง เริ่มที่ยศ {r}', orU: 'หรือใช้ชื่อผู้ใช้ที่แอดมินให้มา', back: 'กลับ', ranks: 'แต่ละยศทำอะไรได้บ้าง', gNo: 'เปิดลิงก์นี้ใน Safari หรือ Chrome ถึงจะเข้าด้วย Google ได้', gNet: 'โหลดปุ่ม Google ไม่ได้ ลองใหม่หรือใช้ LINE แทนนะคะ',
      closed: 'ตอนนี้ยังไม่เปิดรับสมาชิกใหม่ ติดต่อแอดมินนะคะ', full: 'วันนี้มีคนสมัครเต็มแล้ว ลองใหม่พรุ่งนี้นะคะ', gBad: 'Google ยืนยันตัวตนไม่สำเร็จ ลองใหม่อีกครั้งนะคะ', soon: 'ปุ่ม Google จะมาเร็ว ๆ นี้', as: 'กำลังเข้าในชื่อ {n}…',
      adT: 'ADMIN LOGIN', adS: 'รหัสผ่าน 50 ช่อง · นำเข้าไฟล์ .txt หรือพิมพ์เอง', edT: 'EDITOR LOGIN', edS: 'รหัส Editor', revT: 'REVIEWER LOGIN', revS: 'ชื่อผู้ใช้ + รหัสผ่านผู้ประเมินที่ได้รับจากแอดมิน', notRev: 'บัญชีนี้ไม่ใช่บัญชีผู้ประเมิน ให้เข้าที่แท็บสมาชิกแทนนะคะ',
      memT: 'MEMBER LOGIN', memS: 'ชื่อผู้ใช้ + รหัสผ่านที่ได้รับจากแอดมิน', lineT: 'LINE LOGIN', tgT: 'TELEGRAM LOGIN', qrS: 'สแกน QR ด้วยมือถือ หรือกดปุ่มด้านล่าง',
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
      brand: 'SPACEZ CHART', gateT: 'ACCESS GATE', status: 'Checking access', sub: 'Same accounts as SPACEZ TERMINAL',
      mem: 'Member', rev: 'Reviewer', team: 'Team', memD: 'Everyone', revD: 'Lecturers', teamD: 'Editor, admin', ed: 'Editor', ad: 'Admin', line: 'LINE', tg: 'Telegram',
      quick: 'First time here? Just press one: your account is made for you and starts as {r}', orU: 'or use the username the admin gave you', back: 'Back', ranks: 'What each rank may do', gNo: 'Open this link in Safari or Chrome to sign in with Google', gNet: "Couldn't load the Google button. Try again, or use LINE",
      closed: 'New members are not open right now. Please ask the admin.', full: 'Sign-ups are full for today. Please try again tomorrow.', gBad: "Google couldn't confirm it is you. Please try again.", soon: 'The Google button is coming soon', as: 'Signing in as {n}…',
      adT: 'ADMIN LOGIN', adS: '50 fields · import the .txt file or type them in', edT: 'EDITOR LOGIN', edS: 'Editor code', revT: 'REVIEWER LOGIN', revS: 'The reviewer username + password the admin gave you', notRev: 'This is not a reviewer account. Use the Member tab for it.',
      memT: 'MEMBER LOGIN', memS: 'The username + password the admin gave you', lineT: 'LINE LOGIN', tgT: 'TELEGRAM LOGIN', qrS: 'Scan the QR with your phone, or use the button below',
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
  var css = '' +
    '#spzGate{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:20px 14px;overflow:auto;background:#03050b;color:#e8eef8;' +
    'font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans Thai",sans-serif;}' +
    '#spzGate *{box-sizing:border-box}' +
    /* moving background: aurora blobs + canvas (stars, a drifting price line, candles) */
    '#spzGate .g-bg{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:0}' +
    '#spzGate .g-bg i{position:absolute;width:62vmax;height:62vmax;border-radius:50%;filter:blur(70px);opacity:.38;mix-blend-mode:screen;animation:gDrift 26s ease-in-out infinite alternate}' +
    '#spzGate .g-bg i:nth-child(1){left:-18vmax;top:-22vmax;background:radial-gradient(circle,#2563eb,transparent 62%)}' +
    '#spzGate .g-bg i:nth-child(2){right:-22vmax;top:8vmax;background:radial-gradient(circle,#7c3aed,transparent 62%);animation-duration:32s;animation-delay:-8s}' +
    '#spzGate .g-bg i:nth-child(3){left:12vmax;bottom:-30vmax;background:radial-gradient(circle,#b45309,transparent 60%);opacity:.26;animation-duration:38s;animation-delay:-14s}' +
    '#spzGate .g-bg canvas{position:absolute;inset:0;width:100%;height:100%}' +
    '#spzGate .g-bg b{position:absolute;inset:0;background:radial-gradient(rgba(255,255,255,.055) 1px,transparent 1.4px) 0 0/26px 26px;-webkit-mask:radial-gradient(70% 60% at 50% 45%,#000,transparent);mask:radial-gradient(70% 60% at 50% 45%,#000,transparent)}' +
    '@keyframes gDrift{0%{transform:translate3d(0,0,0) scale(1)}50%{transform:translate3d(6vmax,4vmax,0) scale(1.12)}100%{transform:translate3d(-4vmax,7vmax,0) scale(.95)}}' +
    /* card */
    '#spzGate .g-card{position:relative;z-index:1;width:min(560px,100%);padding:22px 22px 18px;border-radius:26px;background:rgba(10,12,18,.82);' +
    'border:1px solid rgba(255,255,255,.07);box-shadow:0 40px 100px -40px rgba(0,0,0,.95),0 0 0 1px rgba(255,255,255,.02) inset;-webkit-backdrop-filter:blur(24px) saturate(140%);backdrop-filter:blur(24px) saturate(140%);}' +
    '#spzGate .g-card::before{content:"";position:absolute;inset:-1px;border-radius:inherit;padding:1px;pointer-events:none;' +
    'background:conic-gradient(from var(--ga,0deg),rgba(96,165,250,.7),rgba(167,139,250,.25),rgba(245,185,66,.65),rgba(74,222,128,.3),rgba(96,165,250,.7));' +
    '-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:gSpinEdge 9s linear infinite}' +
    '@property --ga{syntax:"<angle>";inherits:false;initial-value:0deg}@keyframes gSpinEdge{to{--ga:360deg}}' +
    '#spzGate .g-top{display:flex;align-items:center;justify-content:center;gap:12px;padding:2px 0 14px;border-bottom:1px solid rgba(255,255,255,.06)}' +
    '#spzGate .g-top img{width:48px;height:48px;border-radius:14px;box-shadow:0 0 0 1px rgba(255,255,255,.08),0 10px 26px -10px rgba(96,165,250,.8)}' +
    '#spzGate .g-brand b{display:block;font:800 21px/1.05 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;letter-spacing:.02em}' +
    '#spzGate .g-brand small{display:block;margin-top:5px;font:600 10.5px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.32em;color:#8b95a7}' +
    '#spzGate .g-stat{display:flex;align-items:center;justify-content:center;gap:8px;margin:12px 0 12px;font-size:12px;color:#a7b0c0}' +
    '#spzGate .g-stat i{width:7px;height:7px;border-radius:50%;background:#facc15;box-shadow:0 0 10px #facc15;animation:gPulse 1.8s ease-in-out infinite}' +
    '@keyframes gPulse{50%{opacity:.35}}' +
    /* three doors */
    '#spzGate .g-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:16px 0 18px}' +
    '#spzGate .g-tab{--c:#cbd5e1;display:grid;grid-template-columns:auto 1fr;align-items:center;column-gap:10px;min-width:0;min-height:62px;padding:9px 12px;border-radius:15px;cursor:pointer;text-align:left;' +
    'border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.025);color:#dbe3ee;font-family:inherit;transition:border-color .2s,background .2s}' +
    '#spzGate .g-tab .g-ic{grid-row:1/3;width:22px;height:22px;color:var(--c)}#spzGate .g-tab b{font-size:14.5px;line-height:1.25;font-weight:800;align-self:end}#spzGate .g-tab small{font-size:11.5px;line-height:1.3;color:#8b95a7;align-self:start}' +
    '#spzGate .g-tab:hover{border-color:color-mix(in srgb,var(--c) 45%,transparent)}#spzGate .g-tab.on{border-color:var(--c);background:color-mix(in srgb,var(--c) 13%,transparent);color:#fff}#spzGate .g-tab.on small{color:#c3cddc}' +
    '#spzGate .g-tab[data-tab=mem]{--c:#7db8ff}#spzGate .g-tab[data-tab=rev]{--c:#f5c56a}#spzGate .g-tab[data-tab=team]{--c:#c9a2ff}' +
    '#spzGate .g-sub{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;margin:0 0 14px;border-radius:13px;background:rgba(0,0,0,.34)}#spzGate .g-sub button{height:38px;border:0;border-radius:10px;background:none;color:#a7b0c0;font:700 13.5px/1 inherit;font-family:inherit;cursor:pointer}#spzGate .g-sub button.on{background:rgba(255,255,255,.1);color:#fff}' +
    /* sign up / sign in with one press */
    '#spzGate .g-lead{margin:0 0 12px;text-align:center;font-size:13.5px;line-height:1.55;color:#c3cddc;text-wrap:balance}#spzGate .g-goo{min-height:44px;display:grid;place-items:center;color-scheme:light}#spzGate .g-goo:empty{min-height:0}#spzGate .g-goo p{margin:0;font-size:12.5px;color:#a7b0c0;text-align:center}' +
    '#spzGate .g-soc{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}#spzGate .g-soc button{display:flex;align-items:center;justify-content:center;gap:9px;height:44px;border-radius:22px;border:1px solid color-mix(in srgb,var(--c) 45%,transparent);background:color-mix(in srgb,var(--c) 11%,transparent);color:#fff;font:700 14px/1 inherit;font-family:inherit;cursor:pointer}#spzGate .g-soc .g-ic{width:19px;height:19px;color:var(--c)}#spzGate .g-soc button:hover{background:color-mix(in srgb,var(--c) 20%,transparent)}' +
    '#spzGate .g-or{display:flex;align-items:center;gap:12px;margin:18px 0 2px;font-size:12.5px;color:#8b95a7}#spzGate .g-or::before,#spzGate .g-or::after{content:"";flex:1;height:1px;background:rgba(255,255,255,.09)}' +
    '#spzGate .g-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}#spzGate .g-bk{display:inline-flex;align-items:center;gap:4px;margin:0 0 8px;padding:6px 10px 6px 4px;border:0;background:none;color:#a7b0c0;font:700 13px/1 inherit;font-family:inherit;cursor:pointer}#spzGate .g-bk .g-ic{width:18px;height:18px}' +
    '#spzGate .g-rk{display:block;width:100%;height:42px;margin-top:12px;border-radius:13px;border:1px solid rgba(255,255,255,.1);background:none;color:#a9c8f5;font:700 13px/1 inherit;font-family:inherit;cursor:pointer}#spzGate .g-rk:hover{background:rgba(255,255,255,.05)}' +
    /* pane head */
    '#spzGate .g-ph{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;margin-bottom:8px}' +
    '#spzGate .g-ph b{display:block;font:800 15px/1.1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.06em}' +
    '#spzGate .g-ph small{display:block;margin-top:4px;font-size:11.5px;color:#8b95a7}' +
    '#spzGate .g-cnt{text-align:right;font:800 20px/1 ui-monospace,SFMono-Regular,Menlo,monospace}#spzGate .g-cnt small{font-size:11px;color:#8b95a7;margin:0}' +
    '#spzGate .g-prog{height:3px;border-radius:3px;background:rgba(255,255,255,.07);overflow:hidden;margin-bottom:12px}' +
    '#spzGate .g-prog i{display:block;height:100%;width:0;background:linear-gradient(90deg,#e2e8f0,#7dd3fc);box-shadow:0 0 12px #7dd3fc;transition:width .25s}' +
    /* 50 fields */
    '#spzGate .g-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px 12px;max-height:min(300px,38vh);overflow:auto;padding:10px;border-radius:14px;' +
    'border:1px solid rgba(255,255,255,.06);background:rgba(0,0,0,.28);scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.18) transparent}' +
    '#spzGate .g5-row{display:grid;grid-template-columns:22px 1fr;align-items:center;gap:7px}' +
    '#spzGate .g5-row em{font:600 10.5px ui-monospace,SFMono-Regular,Menlo,monospace;color:#6b7486;font-style:normal;text-align:right}' +
    '#spzGate .g5-row input{height:34px;padding:0 10px;font:600 13px ui-monospace,SFMono-Regular,Menlo,monospace;border-radius:9px}' +
    '#spzGate .g5-row input.f{border-color:rgba(125,211,252,.4);background:rgba(125,211,252,.05)}' +
    '#spzGate .g-tools{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-top:10px}' +
    '#spzGate .g-tool{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:36px;padding:0 6px;border-radius:11px;border:1px solid rgba(255,255,255,.08);' +
    'background:rgba(255,255,255,.03);color:#b9c2d0;font:600 11.5px/1.1 inherit;font-family:inherit;cursor:pointer;white-space:nowrap;overflow:hidden}' +
    '#spzGate .g-tool .g-ic{width:15px;height:15px;flex:none}' +
    '#spzGate .g-tool:hover{border-color:rgba(125,211,252,.55);color:#e0f2fe}' +
    '#spzGate .g-bulk{display:none;margin-top:8px}#spzGate .g-bulk.on{display:block}' +
    '#spzGate .g-bulk textarea{width:100%;height:96px;padding:10px;border-radius:11px;border:1px solid rgba(255,255,255,.1);background:rgba(0,0,0,.35);color:#fff;font:12.5px ui-monospace,SFMono-Regular,Menlo,monospace;resize:vertical;outline:none}' +
    '#spzGate .g-bulk .g-tool{width:100%;margin-top:6px}#spzGate .g-bulk small{display:block;margin-top:5px;font-size:11px;color:#8b95a7}' +
    /* inputs + buttons */
    '#spzGate label{display:block;margin:10px 0 6px;color:#9fb0c8;font-size:12px;font-weight:600}' +
    '#spzGate input{width:100%;height:46px;padding:0 14px;border-radius:12px;border:1px solid rgba(255,255,255,.09);background:rgba(0,0,0,.38);color:#fff;font-size:15px;font-family:inherit;outline:none}' +
    '#spzGate input:focus{border-color:rgba(147,197,253,.7);box-shadow:0 0 0 3px rgba(96,165,250,.16)}' +
    '#spzGate .g-go{width:100%;height:50px;margin-top:14px;border:0;border-radius:15px;cursor:pointer;color:#0b0f19;font-weight:800;font-size:15px;font-family:inherit;' +
    'background:linear-gradient(180deg,#f8fafc,#dfe5ee);box-shadow:0 14px 30px -14px rgba(226,232,240,.75),0 0 0 1px rgba(255,255,255,.5) inset;transition:transform .12s,filter .2s}' +
    '#spzGate .g-go:hover{filter:brightness(1.04)}#spzGate .g-go:active{transform:translateY(1px)}#spzGate .g-go[disabled]{opacity:.55;cursor:default}' +
    '#spzGate .g-msg{min-height:18px;margin-top:10px;font-size:12.5px;color:#fca5a5;text-align:center}#spzGate .g-msg.ok{color:#86efac}' +
    '#spzGate .g-hint{display:flex;align-items:center;justify-content:center;gap:7px;margin-top:8px;font-size:12px;color:#8b95a7;text-align:center}#spzGate .g-hint .g-ic{width:14px;height:14px;flex:none}' +
    '#spzGate .g-link{display:block;margin:10px auto 0;background:none;border:0;color:#7dd3fc;font-weight:700;font-size:12.5px;font-family:inherit;cursor:pointer}' +
    '#spzGate .g-qr{display:grid;justify-items:center;gap:10px;margin-top:6px;text-align:center;color:#b7c4d8;font-size:12.5px}' +
    '#spzGate .g-qr img{width:184px;height:184px;border-radius:16px;background:#fff;padding:9px;box-shadow:0 18px 40px -18px var(--qc,#4ade80)}' +
    '#spzGate .g-qr a{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:42px;padding:0 18px;border-radius:13px;background:color-mix(in srgb,var(--qc,#4ade80) 18%,transparent);' +
    'border:1px solid color-mix(in srgb,var(--qc,#4ade80) 55%,transparent);color:#fff;text-decoration:none;font-weight:700}' +
    '#spzGate .g-qr a .g-ic{width:18px;height:18px}' +
    '#spzGate .g-foot{margin-top:16px;padding-top:12px;border-top:1px solid rgba(255,255,255,.05);text-align:center;color:#5f6a7d;font-size:11px}' +
    '#spzGate .g-legal{display:block;margin-top:6px}#spzGate .g-legal a{color:#8fa3c0;text-decoration:underline;text-underline-offset:2px}' +
    '#spzGate .g-spin{width:46px;height:46px;margin:8px auto 12px;border-radius:50%;border:3px solid rgba(147,197,253,.16);border-top-color:#93c5fd;animation:gSpin .9s linear infinite}' +
    '#spzGate .g-over{text-align:center;padding:6px 0}#spzGate .g-over .g-ic{width:34px;height:34px;color:#fcd34d}#spzGate .g-over h2{margin:6px 0;font-size:18px;color:#fcd34d}#spzGate .g-over p{color:#b7c4d8;font-size:13px}' +
    '@keyframes gSpin{to{transform:rotate(360deg)}}' +
    '@media (max-width:520px){#spzGate .g-card{padding:18px 14px 14px;border-radius:22px}#spzGate .g-tabs{gap:6px}#spzGate .g-tab{grid-template-columns:1fr;justify-items:center;text-align:center;row-gap:2px;min-height:78px;padding:9px 4px}#spzGate .g-tab .g-ic{grid-row:auto;width:21px;height:21px}#spzGate .g-tab b{font-size:13.5px}#spzGate .g-tab small{font-size:10.5px}' +
    '#spzGate .g-grid{grid-template-columns:1fr}#spzGate .g-tools{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
    '@media (prefers-reduced-motion:reduce){#spzGate .g-bg i,#spzGate .g-card::before,#spzGate .g-stat i{animation:none}#spzGate .g-spin{animation-duration:3s}}';
  var root = null, bgRaf = 0;
  function mount() {
    if (root) return root;
    var s = document.createElement('style'); s.id = 'spzGateCss'; s.textContent = css; document.head.appendChild(s);
    root = document.createElement('div'); root.id = 'spzGate'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    root.innerHTML = '<div class="g-bg"><i></i><i></i><i></i><b></b><canvas></canvas></div><div class="g-host"></div>';
    document.body.appendChild(root);
    startBg(root.querySelector('.g-bg canvas'));
    return root;
  }
  function unmount() { cancelAnimationFrame(bgRaf); bgRaf = 0; if (root) { root.remove(); root = null; } var s = document.getElementById('spzGateCss'); if (s) s.remove(); }
  // stars that twinkle + a slow price line with candles drifting left along the bottom
  function startBg(cv) {
    if (!cv || !cv.getContext) return;
    var g = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1), Wd = 0, Ht = 0, stars = [], pts = [], off = 0, last = 0;
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function size() {
      Wd = cv.clientWidth; Ht = cv.clientHeight; cv.width = Wd * dpr; cv.height = Ht * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = []; for (var i = 0; i < Math.round(Wd * Ht / 9000); i++) stars.push({ x: Math.random() * Wd, y: Math.random() * Ht, r: Math.random() * 1.1 + .2, p: Math.random() * 6.3, s: .5 + Math.random() });
      pts = []; var v = 0; for (var k = 0; k < Math.ceil(Wd / 14) + 4; k++) { v += (Math.random() - .48) * 16; v *= .94; pts.push(v); }
    }
    function step(ts) {
      var dt = last ? Math.min(50, ts - last) : 16; last = ts;
      g.clearRect(0, 0, Wd, Ht);
      for (var i = 0; i < stars.length; i++) { var s = stars[i]; var a = .25 + .55 * (.5 + .5 * Math.sin(ts / 900 * s.s + s.p)); g.fillStyle = 'rgba(210,225,255,' + a.toFixed(3) + ')'; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 6.283); g.fill(); }
      off += dt * .012; if (off >= 14) { off -= 14; pts.shift(); var v = pts[pts.length - 1] + (Math.random() - .48) * 16; pts.push(v * .94); }
      var base = Ht * .8, amp = Math.min(1.6, Ht / 500);
      g.lineWidth = 1.6; var gr = g.createLinearGradient(0, 0, Wd, 0); gr.addColorStop(0, 'rgba(96,165,250,0)'); gr.addColorStop(.35, 'rgba(96,165,250,.45)'); gr.addColorStop(.7, 'rgba(167,139,250,.45)'); gr.addColorStop(1, 'rgba(245,185,66,.5)');
      g.strokeStyle = gr; g.beginPath();
      for (var k = 0; k < pts.length; k++) { var x = k * 14 - off, y = base - pts[k] * amp * 3; if (k) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();
      for (var c = 1; c < pts.length; c += 3) { var x2 = c * 14 - off, o = base - pts[c - 1] * amp * 3, cl = base - pts[c] * amp * 3, up = cl < o; g.fillStyle = up ? 'rgba(74,222,128,.16)' : 'rgba(248,113,113,.15)'; g.fillRect(x2 - 3, Math.min(o, cl), 6, Math.max(2, Math.abs(o - cl))); g.fillRect(x2 - .5, Math.min(o, cl) - 6, 1, Math.abs(o - cl) + 12); }
      if (!still && root) bgRaf = requestAnimationFrame(step);
    }
    size(); window.addEventListener('resize', function () { if (root) size(); });
    bgRaf = requestAnimationFrame(step);
  }
  function card(inner) {
    mount().querySelector('.g-host').innerHTML = '<div class="g-card"><div class="g-top"><img src="icons/icon-192.png" alt=""><div class="g-brand"><b>' + esc(t('brand')) + '</b><small>' + esc(t('gateT')) + '</small></div></div>' +
      inner + '<div class="g-foot">' + esc(t('sub')) + ' · ' + esc(t('note')) + '<span class="g-legal"><a href="../SPACEZ_PRIVACY.html" target="_blank" rel="noopener">' + esc(t('priv')) + '</a> · <a href="../SPACEZ_SOURCES.html" target="_blank" rel="noopener">' + esc(t('srcs')) + '</a></span></div></div>';
  }
  function busy(text) { card('<div class="g-spin"></div><p style="text-align:center;color:#b7c4d8">' + esc(text || t('loading')) + '</p>'); }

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
  function hint(k) { return '<div class="g-hint">' + ic('lock') + '<span>' + esc(t(k)) + '</span></div>'; }
  function accForm(rev) {
    return '<form data-f="acc"><div class="g-two"><div><label for="gUser">' + esc(t('user')) + '</label><input id="gUser" autocomplete="username" autocapitalize="characters" spellcheck="false" placeholder="' + esc(t('userPh')) + '"></div>' +
      '<div><label for="gPass">' + esc(t('pass')) + '</label><input id="gPass" type="password" autocomplete="current-password" autocapitalize="characters" spellcheck="false"></div></div>' +
      '<button class="g-go" type="submit">' + esc(t('go')) + '</button></form>' + hint(rev ? 'hEd' : 'hMem');
  }
  function form(msg) {
    clearInterval(poll); selfUpdate();
    var tabs = '<div class="g-tabs" role="tablist">' + TABS.map(function (k) {
      return '<button type="button" role="tab" class="g-tab' + (k === tab ? ' on' : '') + '" data-tab="' + k + '" aria-selected="' + (k === tab) + '">' + ic(k) + '<b>' + esc(t(k)) + '</b><small>' + esc(t(k + 'D')) + '</small></button>';
    }).join('') + '</div>';
    var body = '';
    if (tab === 'mem' && way) {
      body = '<button type="button" class="g-bk" data-act="back">' + ic('back') + esc(t('back')) + '</button>' + head(way === 'tg' ? 'tgT' : 'lineT', 'qrS') + '<div class="g-qr" id="gQr" style="--qc:' + (way === 'tg' ? '#38bdf8' : '#4ade80') + '"><div class="g-spin"></div></div>';
    } else if (tab === 'mem') {
      body = '<p class="g-lead" id="gLead">' + esc(t('quick', { r: 'Free' })) + '</p><div class="g-goo" id="gGoo"></div>' +
        '<div class="g-soc"><button type="button" data-way="line" style="--c:#4ade80">' + ic('line') + 'LINE</button><button type="button" data-way="tg" style="--c:#38bdf8">' + ic('tg') + 'Telegram</button></div>' +
        '<div class="g-or">' + esc(t('orU')) + '</div>' + accForm(false);
    } else if (tab === 'rev') {
      body = head('revT', 'revS') + accForm(true);
    } else {
      body = '<div class="g-sub" role="tablist">' + ['ed', 'ad'].map(function (k) { return '<button type="button" role="tab" data-sub="' + k + '" aria-selected="' + (k === sub) + '" class="' + (k === sub ? 'on' : '') + '">' + esc(t(k)) + '</button>'; }).join('') + '</div>';
      if (sub === 'ad' && !useKey) {
        var rows = '';
        for (var i = 1; i <= 50; i++) { var nn = (i < 10 ? '0' : '') + i; rows += '<div class="g5-row"><em>' + nn + '</em><input type="password" data-i="' + (i - 1) + '" placeholder="' + nn + '" autocomplete="off" spellcheck="false"></div>'; }
        body += '<form data-f="a50">' + head('adT', 'adS', '<div class="g-cnt"><span id="g50n">0</span><small> / 50</small></div>') + '<div class="g-prog"><i id="g50b"></i></div>' +
          '<div class="g-grid" id="g50">' + rows + '</div>' +
          '<div class="g-tools"><button type="button" class="g-tool" data-tool="imp">' + ic('imp') + '<span>' + esc(t('imp')) + '</span></button>' +
          '<button type="button" class="g-tool" data-tool="bulk">' + ic('bulk') + '<span>' + esc(t('bulk')) + '</span></button>' +
          '<button type="button" class="g-tool" data-tool="mask">' + ic('mask') + '<span>' + esc(t('mask')) + '</span></button>' +
          '<button type="button" class="g-tool" data-tool="clear">' + ic('clear') + '<span>' + esc(t('clear')) + '</span></button></div>' +
          '<input type="file" id="g50f" accept=".txt,text/plain" hidden>' +
          '<div class="g-bulk" id="g50k"><textarea id="g50t" spellcheck="false"></textarea><button type="button" class="g-tool" data-tool="spread">' + ic('bulk') + '<span>' + esc(t('spread')) + '</span></button><small>' + esc(t('bulkHint')) + '</small></div>' +
          '<button class="g-go" type="submit">' + esc(t('go')) + '</button></form>' + hint('hAd') + '<button type="button" class="g-link" data-act="usekey">' + esc(t('useKey')) + '</button>';
      } else {
        body += '<form data-f="code">' + head(sub === 'ad' ? 'adT' : 'edT', sub === 'ad' ? 'keyL' : 'edS') + '<input id="gCode" type="password" autocomplete="current-password" spellcheck="false" placeholder="' + esc(t('code')) + '">' +
          '<button class="g-go" type="submit">' + esc(t('go')) + '</button></form>' + hint(sub === 'ad' ? 'hAd' : 'hEd') +
          (sub === 'ad' ? '<button type="button" class="g-link" data-act="use50">' + esc(t('use50')) + '</button>' : '');
      }
    }
    card(tabs + body + '<div class="g-msg" id="gMsg">' + esc(msg || '') + '</div><button type="button" class="g-rk" data-act="ranks">' + esc(t('ranks')) + '</button>');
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
    card('<div class="g-over">' + ic('lock') + '<h2>' + esc(t(ex ? 'expT' : 'over')) + '</h2><p>' + esc(t(ex ? 'expS' : 'overSub')) + '</p>' + (ex ? '<button class="g-go" type="button" data-act="free">' + esc(t('expB')) + '</button>' : '') + '<button class="g-link" type="button" data-act="other">' + esc(t('other')) + '</button></div>');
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
