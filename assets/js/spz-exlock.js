/* SPACEZ EXAM LOCK (2026-12-04, owner's order: "ยืนยันเข้ารหัส")
   The IC / CEWA practice sets, the IC guide, the old exam portal and the IC PDFs are stored ENCRYPTED in the
   public repo. Each page keeps its file name; the file is a small locked page that carries the real page as
   "SPZX1" + iv(12) + AES-256-GCM(gzip(html)) in <script id="spzEnc"> (base64). The PDFs are *.pdf.bin
   ("SPZX1" + iv + AES-GCM(pdf)).

   The key is never in the repo. SPACEZ TERMINAL (part-101) asks the Worker for it only for the team
   (admin · editor · reviewer, the same people who may see the exam room) and keeps a derived exam key
   in localStorage spz.exk = { k: base64, exp } for 3 days:  exam key = HMAC-SHA256(BRAIN_CODE_KEY, "spacez-exams-v1").

   This file is loaded by every locked page (it opens the page) and by SPACEZ_TERMINAL.html / SPACEZ_ISLAND.html
   (library only):  window.__SPZ_EX = { key(), has(), open(text|bytes) -> Promise<string>, fetchText(url) }.
   Inside an opened page, same-origin fetches of other locked pages are opened on the fly, and clicks on the
   IC PDFs download the decrypted file. */
(function(){
  'use strict';
  var LS = 'spz.exk', MAGIC = 'SPZX1';
  var LOCKED = /(^|\/)(CEWA[0-9]+x[0-9a-f]+|IC_[1-6]|IC_License|SPACEZ_EXAM_PORTAL)\.html(\?|#|$)/;
  function lang(){ try { return localStorage.getItem('ma.lang') === 'en' ? 'en' : 'th'; } catch(e){ return 'th'; } }
  function b64(s){ var bin = atob(s.replace(/\s+/g, '')), u = new Uint8Array(bin.length); for(var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  function keyB64(){
    try { var m = JSON.parse(localStorage.getItem(LS) || 'null'); if(m && m.k && m.exp > Date.now()) return m.k; } catch(e){}
    return null;
  }
  var KP = null;
  function aesKey(){
    var k = keyB64();
    if(!k || !(window.crypto && crypto.subtle)) return Promise.reject(new Error('no-key'));
    if(KP && KP.k === k) return KP.p;
    KP = { k:k, p:crypto.subtle.importKey('raw', b64(k), 'AES-GCM', false, ['decrypt']) };
    return KP.p;
  }
  function gunzip(bytes){
    if(typeof DecompressionStream === 'undefined') return Promise.reject(new Error('old-browser'));
    var ds = new DecompressionStream('gzip');
    return new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer();
  }
  function decBytes(u, zipped){
    for(var i = 0; i < 5; i++) if(u[i] !== MAGIC.charCodeAt(i)) return Promise.reject(new Error('bad-file'));
    return aesKey().then(function(key){
      return crypto.subtle.decrypt({ name:'AES-GCM', iv:u.slice(5, 17) }, key, u.slice(17));
    }).then(function(pt){ return zipped ? gunzip(new Uint8Array(pt)) : pt; });
  }
  function payloadOf(text){
    var m = /<script id="spzEnc" type="application\/octet-stream">([\s\S]*?)<\/script>/.exec(text || '');
    return m ? m[1] : null;
  }
  /* text of a locked page -> the real html (plain text passes through) */
  function open(text){
    var p = payloadOf(text);
    if(!p) return Promise.resolve(text);
    return decBytes(b64(p), true).then(function(buf){ return new TextDecoder().decode(buf); });
  }
  function fetchText(url, opt){
    return _fetch(url, opt).then(function(r){ if(!r.ok) throw new Error(r.status); return r.text(); }).then(open);
  }
  var _fetch = window.fetch.bind(window);
  window.__SPZ_EX = { key:keyB64, has:function(){ return !!keyB64(); }, open:open, fetchText:fetchText };

  var enc = document.getElementById('spzEnc');
  if(!enc) return;                                   /* library mode (Terminal, island) */

  /* ---- a locked page: open it, or show who may open it ---- */
  var TX = {
    th:{ t:'ชุดฝึกนี้เปิดได้เฉพาะทีมงาน', d:'ไฟล์นี้ถูกเข้ารหัสไว้ เปิดได้เฉพาะแอดมิน Editor และผู้ประเมิน · เข้าสู่ระบบที่ SPACEZ TERMINAL ก่อน แล้วเปิดจากห้องสอบ',
         go:'ไปที่ SPACEZ TERMINAL', priv:'นโยบายความเป็นส่วนตัว', src:'แหล่งข้อมูลและการอ้างอิง', load:'กำลังเปิดไฟล์…',
         old:'เบราว์เซอร์นี้เก่าเกินไป เปิดไฟล์ที่เข้ารหัสไม่ได้ ลองใช้ Chrome, Edge หรือ Safari รุ่นใหม่', bad:'เปิดไฟล์ไม่สำเร็จ ลองเข้าสู่ระบบที่ SPACEZ TERMINAL ใหม่อีกครั้ง',
         note:'ชุดฝึกที่ SPACEZ ทำขึ้นเอง ไม่ใช่ข้อสอบจริง และไม่เกี่ยวข้องกับ Elliott Wave International, ก.ล.ต. หรือผู้จัดสอบ' },
    en:{ t:'This practice set is for the team only', d:'This file is encrypted. Only the admin, editors and reviewers can open it · sign in on SPACEZ TERMINAL first, then open it from the exam room.',
         go:'Go to SPACEZ TERMINAL', priv:'Privacy notice', src:'Data sources & credits', load:'Opening the file…',
         old:'This browser is too old to open encrypted files. Please use a recent Chrome, Edge or Safari.', bad:'The file could not be opened. Please sign in on SPACEZ TERMINAL again.',
         note:'Practice material made by SPACEZ — not the real exam, not connected to Elliott Wave International, the Thai SEC or any exam organiser.' }
  }[lang()];
  var box = document.getElementById('spzLk');
  function card(msg){
    if(!box) return;
    box.innerHTML = '<div class="c"><div class="i"><svg viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></div>' +
      '<h1>' + TX.t + '</h1><p>' + (msg || TX.d) + '</p><p class="s">' + TX.note + '</p>' +
      '<a class="b" href="SPACEZ_TERMINAL.html#/exams">' + TX.go + '</a>' +
      '<p class="l"><a href="SPACEZ_PRIVACY.html">' + TX.priv + '</a> · <a href="SPACEZ_SOURCES.html">' + TX.src + '</a></p></div>';
    box.className = 'on';
  }
  if(!keyB64()){
    card();
    /* the key may still be on its way (signed in a moment ago in another tab): open as soon as it lands */
    window.addEventListener('storage', function(e){ if(e.key === LS && keyB64()) location.reload(); });
    return;
  }
  if(typeof DecompressionStream === 'undefined'){ card(TX.old); return; }
  if(box){ box.innerHTML = '<div class="c w"><p>' + TX.load + '</p></div>'; box.className = 'on'; }

  /* inside the opened page: other locked pages fetched same-origin are opened too */
  window.fetch = function(input, opt){
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var same = !/^https?:/i.test(url) || url.indexOf(location.origin) === 0;
    if(same && LOCKED.test(url.split('?')[0].replace(location.origin, ''))){
      return _fetch(input, opt).then(function(r){
        if(!r.ok) return r;
        return r.text().then(open).then(function(t){ return new Response(t, { status:200, headers:{ 'Content-Type':'text/html; charset=utf-8' } }); });
      });
    }
    return _fetch(input, opt);
  };
  /* the IC PDFs: assets/docs/IC_Plain_*.pdf live as *.pdf.bin (added after document.open, which drops listeners) */
  function pdfClicks(){ document.addEventListener('click', function(e){
    var a = e.target && e.target.closest && e.target.closest('a[href*="assets/docs/IC_Plain_"]');
    if(!a) return;
    var href = a.getAttribute('href');
    if(!/\.pdf$/i.test(href)) return;
    e.preventDefault();
    var name = a.getAttribute('download') || href.split('/').pop();
    _fetch(href + '.bin', { cache:'no-store' }).then(function(r){ if(!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function(b){ return decBytes(new Uint8Array(b), false); })
      .then(function(pdf){
        var url = URL.createObjectURL(new Blob([pdf], { type:'application/pdf' })), x = document.createElement('a');
        x.href = url; x.download = name; document.body.appendChild(x); x.click(); x.remove();
        setTimeout(function(){ URL.revokeObjectURL(url); }, 60000);
      })
      .catch(function(){ alert(TX.bad); });
  }, true); }

  open('<script id="spzEnc" type="application/octet-stream">' + enc.textContent + '</script>').then(function(html){
    document.open();
    document.write(html);
    document.close();
    pdfClicks();
  }).catch(function(){ card(TX.bad); });
})();
