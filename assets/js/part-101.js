/* ===========================================================================
   SPACEZ COMPLIANCE (2026-12-04, owner's requests after the legal check)
   * IC + CEWA practice exams are for the admin + editor team (+ reviewers since 2026-12-04 b; written as r 'editor') only: every link to them (menu, exam room,
     Exam Arena, apps list, search, home) is hidden for everyone else (html.spz-exstaff = may see them),
     and a short-lived mark in localStorage `spz.staff` lets the stand-alone exam pages (CEWA*.html, IC_*.html,
     IC_License.html, SPACEZ_EXAM_PORTAL.html) open for the team only. The mark is only a door sign for
     ordinary visitors — the files themselves are still public on GitHub Pages.
   * The exam room and the Exam Arena show a large "practice material, not the real exam, not affiliated with
     Elliott Wave International" notice, and a set opens only after the notice is confirmed.
   * The footer, the first-visit notice and the sign-in card link to the privacy notice (SPACEZ_PRIVACY.html)
     and to the data sources page (SPACEZ_SOURCES.html); the footer also carries the credits the data
     providers ask for (FRED®, Exchange Rate API, ECB, Binance …).
   =========================================================================== */
(function(){
  'use strict';
  if(window.__SPZ_COMPLY) return;
  window.__SPZ_COMPLY = true;

  function L(){ return document.documentElement.getAttribute('lang') === 'th' ? 'th' : 'en'; }
  function B(en, th){ return { en:en, th:th }; }
  function T(o){ return o ? (o[L()] !== undefined ? o[L()] : o.en) : ''; }
  function esc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  var TX = {
    priv: B('Privacy notice', 'นโยบายความเป็นส่วนตัว'),
    src: B('Data sources & credits', 'แหล่งข้อมูลและการอ้างอิง'),
    credits: B('Economic data: FRED®, Federal Reserve Bank of St. Louis — this site is not endorsed or certified by the Federal Reserve Bank of St. Louis. Some FRED series belong to their owners (Cboe, University of Michigan, Freddie Mac, Moody’s, ICE Data Indices, S&P Dow Jones Indices). Exchange rates: ',
               'ข้อมูลเศรษฐกิจ: FRED® ของ Federal Reserve Bank of St. Louis — เว็บนี้ไม่ได้รับการรับรองหรือสนับสนุนจาก Federal Reserve Bank of St. Louis · ข้อมูลบางชุดใน FRED เป็นลิขสิทธิ์ของเจ้าของ (Cboe, University of Michigan, Freddie Mac, Moody’s, ICE Data Indices, S&P Dow Jones Indices) · อัตราแลกเปลี่ยน: '),
    credits2: B(' and the European Central Bank (via Frankfurter) · crypto prices: Binance public market data · world data: IMF, OECD, BIS, BLS.',
                ' และธนาคารกลางยุโรป (ผ่าน Frankfurter) · ราคาคริปโต: ข้อมูลตลาดสาธารณะของ Binance · ข้อมูลโลก: IMF, OECD, BIS, BLS'),
    exH: B('Please read before you start', 'โปรดอ่านก่อนเริ่มทำข้อสอบ'),
    exCewa: B('The CEWA-style sets are practice papers written by SPACEZ (drafted with AI help) to learn the Elliott Wave Principle. They are NOT the real CEWA exam, were not taken from any exam or book on purpose, and SPACEZ is not affiliated with, endorsed by or sponsored by Elliott Wave International (EWI). CEWA and CEWA-M are designations of Elliott Wave International; the name is used here only to say what kind of exam the practice is for.',
              'ชุดสไตล์ CEWA เป็น “แนวข้อสอบฝึกทำ” ที่ SPACEZ เขียนขึ้นเอง (มี AI ช่วยร่าง) เพื่อฝึกความเข้าใจทฤษฎีคลื่น Elliott — ไม่ใช่ข้อสอบ CEWA จริง ไม่ได้ตั้งใจคัดลอกมาจากข้อสอบหรือหนังสือของผู้ใด และ SPACEZ ไม่มีส่วนเกี่ยวข้อง ไม่ได้รับการรับรองหรือสนับสนุนจาก Elliott Wave International (EWI) · CEWA และ CEWA-M เป็นชื่อคุณวุฒิของ Elliott Wave International ใช้ในที่นี้เพื่อบอกว่าเป็นแนวข้อสอบของการสอบนั้นเท่านั้น'),
    exIc: B('The IC Plain sets are practice questions written by SPACEZ (drafted with AI help). They are NOT the real licence exam and SPACEZ is not affiliated with the SEC Thailand or any body that runs the exam.',
            'ชุด IC Plain เป็นแนวข้อสอบที่ SPACEZ เขียนขึ้นเอง (มี AI ช่วยร่าง) ไม่ใช่ข้อสอบใบอนุญาตจริง และ SPACEZ ไม่มีส่วนเกี่ยวข้องกับสำนักงาน ก.ล.ต. หรือหน่วยงานใดที่จัดสอบ'),
    exScore: B('A practice score does not mean you will pass the real exam. If you find text that copies someone else’s work, tell us on Instagram @spczterminal and it will be fixed.',
               'คะแนนที่ได้ไม่ได้บอกว่าจะสอบจริงผ่าน · หากพบข้อความที่ซ้ำกับงานของผู้อื่น แจ้งได้ที่ Instagram @spczterminal เพื่อแก้ไขทันที'),
    exOk: B('I understand — open the set', 'เข้าใจแล้ว — เปิดข้อสอบ'),
    exNo: B('Not now', 'ยังไม่เปิด'),
    exTag: B('Practice material only · not affiliated with EWI', 'แนวข้อสอบฝึกทำ · ไม่เกี่ยวข้องกับ EWI')
  };

  /* ---------------------------------------------------------- 1. who may see the exams */
  var STAFF_KEY = 'spz.staff';
  function isStaff(){ try { return !!(window.__SPZ_EXSTAFF && window.__SPZ_EXSTAFF()); } catch(e){ return false; } }
  function isAdmin(){ try { return window.__SPZ_TIER && window.__SPZ_TIER() === 'full'; } catch(e){ return false; } }
  var lastStaff = null;
  function syncStaff(){
    var on = isStaff();
    document.documentElement.classList.toggle('spz-exstaff', on);
    try {
      if(on) localStorage.setItem(STAFF_KEY, JSON.stringify({ r: isAdmin() ? 'admin' : 'editor', exp: Date.now() + 3 * 86400000 }));
      else if(lastStaff !== false) localStorage.removeItem(STAFF_KEY);
    } catch(e){}
    syncExKey(on);
    lastStaff = on;
  }
  /* 2026-12-04 (c, owner: "ยืนยันเข้ารหัส"): the IC / CEWA pages are encrypted in the repo (assets/js/spz-exlock.js).
     For the team only, ask the Worker for the key once and keep the derived exam key for 3 days:
     spz.exk = { k: base64(HMAC-SHA256(BRAIN_CODE_KEY, "spacez-exams-v1")), exp }. The Brain key itself is not kept. */
  var EXK = 'spz.exk', WORKER = 'https://spacez-line-link.spacezblack.workers.dev', exBusy = false, exFailAt = 0, t0 = Date.now();
  function exKeyOK(){ try { var m = JSON.parse(localStorage.getItem(EXK) || 'null'); return !!(m && m.k && m.exp > Date.now() + 86400000); } catch(e){ return false; } }
  function b64(u8){ var s = ''; for(var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
  function syncExKey(on){
    if(!on){
      if(lastStaff === true || Date.now() - t0 > 10000){ try { localStorage.removeItem(EXK); } catch(e){} }
      return;
    }
    if(exKeyOK() || exBusy || Date.now() - exFailAt < 600000 || !(window.crypto && crypto.subtle)) return;
    var k = window.__SPZ_READKEY && window.__SPZ_READKEY();
    if(!k) return;
    exBusy = true;
    fetch(WORKER + '/api/brain/code-key', { headers:{ 'X-Admin-Key':k }, cache:'no-store' })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){
        if(!j || !j.key) throw new Error('no key');
        var raw = Uint8Array.from(atob(j.key), function(c){ return c.charCodeAt(0); });
        return crypto.subtle.importKey('raw', raw, { name:'HMAC', hash:'SHA-256' }, false, ['sign'])
          .then(function(h){ return crypto.subtle.sign('HMAC', h, new TextEncoder().encode('spacez-exams-v1')); });
      })
      .then(function(sig){ localStorage.setItem(EXK, JSON.stringify({ k:b64(new Uint8Array(sig)), exp:Date.now() + 3 * 86400000 })); })
      .catch(function(){ exFailAt = Date.now(); })
      .then(function(){ exBusy = false; });
  }
  syncStaff();
  setInterval(syncStaff, 1500);
  ['spz:tier', 'spz:acc', 'spz:line', 'spz:tg', 'storage', 'focus'].forEach(function(ev){ window.addEventListener(ev, function(){ setTimeout(syncStaff, 60); }); });

  /* ---------------------------------------------------------- 2. the notice before an exam set opens */
  function noticeHTML(){
    return '<div class="spzc-ex"><span class="spzc-exi" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17h.01"/></svg></span>' +
      '<div><b>' + esc(T(TX.exH)) + '</b><p>' + esc(T(TX.exCewa)) + '</p><p>' + esc(T(TX.exIc)) + '</p><p class="spzc-exs">' + esc(T(TX.exScore)) + '</p></div></div>';
  }
  function mountNotice(){
    ['exams', 'arena'].forEach(function(id){
      var sec = document.getElementById(id);
      if(!sec) return;
      var box = sec.querySelector('.spzc-ex');
      var want = noticeHTML();
      if(box && box.getAttribute('data-l') === L()) return;
      if(box) box.remove();
      var host = sec.querySelector('.ex-wrap, .ar-wrap, .container, .wrap') || sec;
      var d = document.createElement('div');
      d.innerHTML = want;
      var n = d.firstChild;
      n.setAttribute('data-l', L());
      /* after the page heading when there is one */
      var hd = host.querySelector('.ex-hero, .ex-head, header, h1, h2');
      if(hd && hd.parentNode === host && hd.nextSibling) host.insertBefore(n, hd.nextSibling);
      else host.insertBefore(n, host.firstChild);
    });
  }
  setInterval(mountNotice, 1200);
  window.addEventListener('spz:lang', function(){ setTimeout(mountNotice, 50); });

  var pendingHref = null;
  function askOpen(href){
    var m = document.getElementById('spzcAsk');
    if(!m){
      m = document.createElement('div');
      m.id = 'spzcAsk';
      m.setAttribute('role', 'dialog');
      document.body.appendChild(m);
      m.addEventListener('click', function(e){
        if(e.target === m || e.target.closest('[data-spzc="no"]')){ m.classList.remove('show'); pendingHref = null; return; }
        if(e.target.closest('[data-spzc="ok"]')){
          m.classList.remove('show');
          if(pendingHref){ var w = window.open(pendingHref, '_blank', 'noopener'); if(!w) location.href = pendingHref; }
          pendingHref = null;
        }
      });
    }
    pendingHref = href;
    syncExKey(isStaff());
    var ic = /IC_/i.test(href);
    m.innerHTML = '<div class="spzc-askc"><span class="spzc-exi big" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17h.01"/></svg></span>' +
      '<h3>' + esc(T(TX.exH)) + '</h3><p>' + esc(T(ic ? TX.exIc : TX.exCewa)) + '</p><p class="spzc-exs">' + esc(T(TX.exScore)) + '</p>' +
      '<div class="spzc-acts"><button type="button" data-spzc="no">' + esc(T(TX.exNo)) + '</button><button type="button" class="ok" data-spzc="ok">' + esc(T(TX.exOk)) + '</button></div></div>';
    requestAnimationFrame(function(){ m.classList.add('show'); });
  }
  /* any link to a practice set, wherever it is clicked from */
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a[href]');
    if(!a) return;
    var h = a.getAttribute('href') || '';
    if(!/(^|\/)(CEWA[0-9]+x[0-9a-f]+|IC_[1-6])\.html/i.test(h)) return;
    if(e.defaultPrevented) return;
    e.preventDefault();
    e.stopPropagation();
    askOpen(h);
  }, true);
  /* the exam room's "random set" button opens a set by script: catch window.open too */
  var _open = window.open;
  window.open = function(u){
    try {
      if(typeof u === 'string' && /(^|\/)(CEWA[0-9]+x[0-9a-f]+|IC_[1-6])\.html/i.test(u) && u !== pendingHref){ askOpen(u); return null; }
    } catch(e){}
    return _open.apply(window, arguments);
  };

  /* ---------------------------------------------------------- 3. privacy + sources links, credits */
  function linksHTML(cls){
    return '<span class="' + cls + '"><a href="SPACEZ_PRIVACY.html" target="_blank" rel="noopener">' + esc(T(TX.priv)) + '</a><i>·</i><a href="SPACEZ_SOURCES.html" target="_blank" rel="noopener">' + esc(T(TX.src)) + '</a></span>';
  }
  function creditsHTML(){
    return '<span class="spzc-cred">' + esc(T(TX.credits)) + '<a href="https://www.exchangerate-api.com" target="_blank" rel="noopener">Rates By Exchange Rate API</a>' + esc(T(TX.credits2)) + '</span>';
  }
  function paintLinks(){
    var f = document.querySelector('body > footer');
    if(f){
      var row = f.querySelector('.spzc-foot');
      if(!row || row.getAttribute('data-l') !== L()){
        if(row) row.remove();
        row = document.createElement('div');
        row.className = 'spzc-foot';
        row.setAttribute('data-l', L());
        row.innerHTML = linksHTML('spzc-links') + creditsHTML();
        f.appendChild(row);
      }
    }
    var g = document.querySelector('#spzGate .gate-box');
    if(g){
      var x = g.querySelector('.spzc-glinks');
      if(!x || x.getAttribute('data-l') !== L()){
        if(x) x.remove();
        var d = document.createElement('div'); d.innerHTML = linksHTML('spzc-glinks'); x = d.firstChild; x.setAttribute('data-l', L()); g.appendChild(x);
      }
    }
    var c = document.querySelector('#spzAuthGate .cag-card');
    if(c){
      var y = c.querySelector('.spzc-glinks');
      if(!y || y.getAttribute('data-l') !== L()){
        if(y) y.remove();
        var d2 = document.createElement('div'); d2.innerHTML = linksHTML('spzc-glinks'); y = d2.firstChild; y.setAttribute('data-l', L()); c.appendChild(y);
      }
    }
  }
  paintLinks();
  setInterval(paintLinks, 1500);
  window.addEventListener('spz:lang', function(){ setTimeout(paintLinks, 50); });

  window.__SPZ_COMPLIANCE = { staff: isStaff, sync: syncStaff, ask: askOpen, tx: TX, exKey: exKeyOK };
})();
