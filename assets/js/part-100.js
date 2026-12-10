/* ===== SPACEZ VOICE GREETING (2026-12-03, owner's request) =====
   The owner's own recorded voice (female, Thai + English) greets visitors:
     - first tap / click of a tab session: terminal-welcome (first visit on this device) or terminal-welcome-back,
       or the role greeting when the visitor is already signed in;
     - signing in: terminal-hello-admin / -editor / -reviewer / -member (LINE, Telegram, member accounts);
     - signing out: terminal-goodbye;
     - opening the Market Brain (unlocked) the first time in a tab session: terminal-brain.
   Files: assets/voice/hello/<code>-th.mp3 / -en.mp3 (language = <html lang>).
   While a clip plays, a small glass pill at the top shows a moving sound wave + a mute button.
   Muted: localStorage spz.voice.off = '1' (the pill then shows briefly with a "turn on" button instead).
   Browsers only play sound after the visitor has touched the page, so nothing plays before the first tap.
   A sign-in that happens with no tap in the last 20 s (the session being restored on load) does not greet. */
(function(){
  'use strict';
  var BASE = 'assets/voice/hello/terminal-';
  var LS_OFF = 'spz.voice.off', LS_SEEN = 'spz.voice.seen', SS_DONE = 'spz.voice.greeted', SS_BRAIN = 'spz.voice.brain';
  var T = {
    admin:{ en:'Admin', th:'แอดมิน' }, editor:{ en:'Editor', th:'Editor' }, reviewer:{ en:'Reviewer', th:'ผู้ประเมิน' },
    member:{ en:'Member', th:'สมาชิก' }, guest:{ en:'Welcome', th:'ยินดีต้อนรับ' }, bye:{ en:'Signed out', th:'ออกจากระบบแล้ว' },
    brain:{ en:'Market Brain', th:'Market Brain' },
    mute:{ en:'Turn the site voice off (greetings + status)', th:'ปิดเสียงพูดของเว็บ (ทักทาย + สถานะ)' }, unmute:{ en:'Site voice is off · turn on', th:'เสียงพูดปิดอยู่ · เปิด' },
    on:{ en:'Site voice on', th:'เปิดเสียงพูดแล้ว' },
    revg:{ en:'Where to start', th:'เริ่มประเมินจากตรงไหน' }, exams:{ en:'Exam room', th:'ห้องสอบ' }, classroom:{ en:'Classroom', th:'ห้องเรียน' }
  };
  function lang(){ return (document.documentElement.lang || 'th').toLowerCase().indexOf('en') === 0 ? 'en' : 'th'; }
  function tt(o){ return o[lang()] || o.th; }
  function lsG(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
  function lsS(k, v){ try { if(v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch(e){} }
  function ssG(k){ try { return sessionStorage.getItem(k); } catch(e){ return null; } }
  function ssS(k, v){ try { sessionStorage.setItem(k, v); } catch(e){} }
  function muted(){ return lsG(LS_OFF) === '1'; }

  /* 2026-12-05: voice categories (switches in the speaker menu of part-102, localStorage spz.voice.cat = {hello, sys, cal, admin}; missing = on) */
  var LS_CAT = 'spz.voice.cat';
  function catOf(code){
    code = String(code || '');
    if(/cal\//.test(code) || code.indexOf('cal-') === 0) return 'cal';
    if(code.indexOf('adm-') === 0) return 'admin';
    if(/^status-|^signin-fail|^copied/.test(code)) return 'sys';
    return 'hello';
  }
  function cats(){ try { return JSON.parse(lsG(LS_CAT) || '{}') || {}; } catch(e){ return {}; } }
  function catOn(c){ return cats()[c] !== false; }

  /* who is here now */
  function linked(o){ try { return !!(o && o.state && o.state().status === 'linked'); } catch(e){ return false; } }
  function roleNow(){
    var tier = '';
    try { tier = window.__SPZ_TIER ? window.__SPZ_TIER() : ''; } catch(e){}
    if(tier === 'full') return 'admin';
    if(ssG('spz.role') === 'reviewer') return 'reviewer';
    if(tier === 'editor') return 'editor';
    if(linked(window.__SPZ_ACC) || linked(window.__SPZ_LINE) || linked(window.__SPZ_TG) || linked(window.__SPZ_FB) || linked(window.__SPZ_GOOGLE)) return 'member';
    return '';
  }

  /* the pill */
  var pill = null, audio = null, hideT = 0;
  function icon(on){
    return on
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M22 9l-6 6"/><path d="M16 9l6 6"/></svg>';
  }
  function ensurePill(){
    if(pill) return pill;
    pill = document.createElement('div');
    pill.className = 'spzv';
    pill.setAttribute('role', 'status');
    pill.innerHTML = '<span class="spzv-logo">S</span><span class="spzv-t"></span><span class="spzv-w" aria-hidden="true">' +
      new Array(13).join('<i></i>') + '<i></i></span><button type="button" class="spzv-b"></button>';
    pill.querySelector('.spzv-b').addEventListener('click', function(e){
      e.stopPropagation();
      if(muted()){ lsS(LS_OFF, null); show(tt(T.on), false, 1800); }
      else { lsS(LS_OFF, '1'); stop(); hide(); }
    });
    document.body.appendChild(pill);
    return pill;
  }
  function show(label, playing, ms){
    var p = ensurePill(), b = p.querySelector('.spzv-b');
    p.querySelector('.spzv-t').textContent = label;
    p.classList.toggle('play', !!playing);
    p.classList.toggle('off', muted());
    b.innerHTML = icon(!muted()) + (muted() ? '<span>' + tt(T.unmute) + '</span>' : '');
    b.title = muted() ? tt(T.unmute) : tt(T.mute); b.setAttribute('aria-label', b.title);
    clearTimeout(hideT);
    requestAnimationFrame(function(){ p.classList.add('in'); });
    if(ms) hideT = setTimeout(hide, ms);
  }
  function hide(){ if(pill){ pill.classList.remove('in', 'play'); } }
  function stop(){ if(audio){ try { audio.pause(); } catch(e){} audio = null; } }

  function play(code, label){
    if(!catOn(catOf(code))) return null;
    if(muted()){ show(tt(T.unmute), false, 3500); return; }
    stop();
    /* '@path/name' = a clip outside the greeting folder (e.g. '@chart/voice/cal/nfp' -> chart/voice/cal/nfp-th.mp3) */
    var src = code.charAt(0) === '@' ? code.slice(1) + '-' + lang() + '.mp3' : BASE + code + '-' + lang() + '.mp3';
    var a = new Audio(src), my;
    a.preload = 'auto'; a.volume = 0.9; a.__code = code;
    audio = my = a;
    var cap = setTimeout(function(){ if(audio === my){ stop(); hide(); } }, 16000);
    a.addEventListener('playing', function(){ if(audio === my) show(label, true, 0); });
    a.addEventListener('ended', function(){ clearTimeout(cap); if(audio === my){ audio = null; if(pill) pill.classList.remove('play'); hideT = setTimeout(hide, 700); afterClip(my); } });
    a.addEventListener('error', function(){ clearTimeout(cap); if(audio === my){ audio = null; hide(); afterClip(my); } });
    var pr = a.play();
    if(pr && pr.catch) pr.catch(function(){ clearTimeout(cap); if(audio === my){ audio = null; hide(); afterClip(my); } });
    return a;
  }
  /* 2026-12-10 (owner: "สวัสดีค่ะ แอดมิน" sounded broken / cut): the same greeting could start twice a moment apart — once from
     the first tap and again when the sign-in check finished (or the role flickered while the admin key was being checked) —
     and each start stopped the clip that was playing. Now a greeting never restarts itself: the same one is skipped while it
     plays and for 30 s after, and no greeting cuts another greeting. */
  var lastGreet = { code:'', at:0 };
  function greetRole(r){
    var code = 'hello-' + r;
    if(audio && /^hello-|^welcome/.test(audio.__code || '') && audio.__code === code) return;
    if(lastGreet.code === code && Date.now() - lastGreet.at < 30000) return;
    lastGreet = { code:code, at:Date.now() };
    var a = play(code, tt(T[r]));
    /* 2026-12-05: a reviewer also hears where to start, once per tab session */
    if(r === 'reviewer' && a && !ssG('spz.voice.revg')){ ssS('spz.voice.revg', '1'); a.__then = function(){ play('rev-guide', tt(T.revg)); }; }
  }

  /* first tap of the tab session */
  var lastAct = 0;
  function onAct(){
    lastAct = Date.now();
    if(ssG(SS_DONE)){ drainSoon(); return; }
    ssS(SS_DONE, '1');
    var r = roleNow();
    setTimeout(function(){
      var r2 = roleNow() || r;
      if(r2) greetRole(r2);
      else { play(lsG(LS_SEEN) ? 'welcome-back' : 'welcome', tt(T.guest)); }
      lsS(LS_SEEN, String(Date.now()));
    }, 250);
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function(ev){ document.addEventListener(ev, onAct, { capture:true, passive:true }); });

  /* sign in / sign out */
  var role = '', boot = true, chk = 0;
  setTimeout(function(){ role = roleNow(); boot = false; }, 1500);
  function recheck(){
    clearTimeout(chk);
    chk = setTimeout(function(){
      var r = roleNow();
      if(boot || r === role) { if(!boot) role = r; return; }
      var prev = role; role = r;
      if(Date.now() - lastAct > 20000) return;      // restored on load, not a sign-in by hand
      ssS(SS_DONE, '1');
      if(r) greetRole(r);
      else if(prev){ if(audio && /^hello-/.test(audio.__code || '')) return; lastGreet = { code:'', at:0 }; play('goodbye', tt(T.bye)); }
    }, 900);   // 2026-12-10: wait for the role to settle (it can flicker while the admin key is checked)
  }
  ['spz:tier', 'spz:acc', 'spz:line', 'spz:tg', 'spz:fb', 'spz:google'].forEach(function(ev){ document.addEventListener(ev, recheck); });

  /* Market Brain, first open in this tab session
     2026-12-05: also the exam room (exams / arena) and the classrooms (stockclass / elliott), each once per tab session,
     only when the page really opened (no "locked" card on screen) */
  var RCLIP = { brain:['brain', 'brain'], exams:['exams', 'exams'], arena:['exams', 'exams'], stockclass:['classroom', ''], elliott:['classroom', 'elliott'] };
  setInterval(function(){
    if(!lastAct || audio) return;
    var at = '';
    try { at = window.__spzNav && window.__spzNav.at ? window.__spzNav.at() : ''; } catch(e){}
    var rc = RCLIP[at];
    if(!rc) return;
    var key = rc[0] === 'brain' ? SS_BRAIN : 'spz.voice.r.' + rc[0];
    if(ssG(key)) return;
    var ok = true;
    try { if(rc[1]) ok = window.__SPZ_CAN ? !!window.__SPZ_CAN(rc[1]) : roleNow() === 'admin'; } catch(e){ ok = false; }
    var tc = document.querySelector('.cag-toast');
    if(!ok || (tc && tc.classList.contains('show'))) return;
    ssS(key, '1');
    setTimeout(function(){ play(rc[0], tt(T[rc[0]])); }, 600);
  }, 700);

  /* ===== 2026-12-04 (owner's request): system-status voice — terminal-status-<code>-th|en.mp3 in the same folder =====
     When each one plays (only after the visitor has touched the page, never while the tab is hidden, never when muted):
       offline / online  — the connection drops / comes back
       slow / down       — a sign-in call to the Worker takes over 8 s / fails (5xx or no answer while online)
       expired           — the saved account session is refused (/api/acc/me 401) or a login says "expired"
       locked            — the "this page is locked" card opens
       data-new          — a newer market snapshot arrives while the page is open (at most once an hour)
       data-late         — the market snapshot is more than 30 hours old (once per tab session)
       error             — the market data file cannot be loaded while online (once per tab session)
       maint             — an announcement that talks about maintenance is shown (once per announcement text)
       update            — a new service-worker version takes over; the page reloads once the visitor is idle
       report            — a document finished (event spz:docready, e.g. the letter set PDF)
       check → ok / …    — the "Check the system" button on the executive board (#/board)
     A clip that comes up while another is playing waits for it (at most 3 waiting). A missing file is simply silent. */
  var ST_LBL = {
    ok:{ en:'All systems normal', th:'ระบบปกติ' }, check:{ en:'Checking the system', th:'กำลังตรวจสอบระบบ' },
    'data-new':{ en:'Fresh market data', th:'ข้อมูลตลาดรอบใหม่' }, 'data-late':{ en:'Market data is late', th:'ข้อมูลตลาดมาช้า' },
    offline:{ en:'Offline', th:'อินเทอร์เน็ตหลุด' }, online:{ en:'Back online', th:'กลับมาออนไลน์แล้ว' },
    slow:{ en:'Server is slow', th:'เซิร์ฟเวอร์ตอบช้า' }, down:{ en:'Sign-in is down', th:'ระบบเข้าสู่ระบบขัดข้อง' },
    maint:{ en:'Maintenance', th:'กำลังปรับปรุงระบบ' }, update:{ en:'New version', th:'มีเวอร์ชันใหม่' },
    expired:{ en:'Sign-in expired', th:'หมดเวลาเข้าสู่ระบบ' }, locked:{ en:'Page locked', th:'หน้านี้ยังไม่เปิดให้บัญชีนี้' },
    error:{ en:'Something went wrong', th:'เกิดข้อผิดพลาด' }, report:{ en:'Document ready', th:'เอกสารพร้อมแล้ว' }
  };
  var GAP = { 'data-new':3600e3, offline:60e3, online:60e3, slow:600e3, down:600e3, expired:300e3, locked:15e3, report:8e3 };
  var ONCE = { 'data-late':1, error:1 };
  var lastSay = {}, waiting = [], drainT = 0, thenFn = null;
  function stillTrue(code){
    if(code === 'offline') return navigator.onLine === false;
    if(code === 'online') return navigator.onLine !== false;
    return true;
  }
  function say(code, force, then){
    if(!ST_LBL[code]) return;
    if(muted()){ if(then) then(); return; }
    if(!force){
      if(document.hidden) return;
      var now = Date.now();
      if(lastSay[code] && now - lastSay[code] < (GAP[code] || 0)) return;
      if(ONCE[code] && ssG('spz.voice.st.' + code)) return;
      lastSay[code] = now;
      if(ONCE[code]) ssS('spz.voice.st.' + code, '1');
    }
    if(!lastAct || audio){   /* no tap yet (the browser would block it) or another clip is playing */
      if(waiting.indexOf(code) < 0) waiting.push(code);
      if(waiting.length > 3) waiting.shift();
      if(then) thenFn = then;
      return;
    }
    var a = play(FILE[code] || ('status-' + code), tt(ST_LBL[code]));
    if(!a){ if(then) setTimeout(then, 400); drainSoon(); return; }
    if(then) a.__then = then;
  }
  /* 2026-12-05: other modules (part-102) add their own clips to this queue: define(code, {en, th}, file, gapMs) */
  var FILE = {};
  function define(code, lbl, file, gap){ ST_LBL[code] = lbl; FILE[code] = file; if(gap != null) GAP[code] = gap; }
  function afterClip(a){ if(a && a.__then){ var f = a.__then; a.__then = null; setTimeout(f, 400); } drainSoon(); }
  function drainSoon(){
    clearTimeout(drainT);
    drainT = setTimeout(function(){
      if(audio || !lastAct || document.hidden) return;
      while(waiting.length){
        var c = waiting.shift();
        if(!stillTrue(c)) continue;
        var f = (!waiting.length && thenFn) ? thenFn : null; if(f) thenFn = null;
        say(c, true, f);
        return;
      }
    }, 450);
  }
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) drainSoon(); });

  /* connection */
  var wasOff = navigator.onLine === false;
  window.addEventListener('offline', function(){ wasOff = true; say('offline'); });
  window.addEventListener('online', function(){ if(wasOff){ wasOff = false; say('online'); } });

  /* Worker sign-in calls + the market data file (wraps fetch; the earlier wrappers keep working underneath) */
  var WK = /spacez-line-link\.spacezblack\.workers\.dev/;
  var SIGN = /\/api\/(acc\/|line|tg|telegram|fb|google|auth|cexam\/(acc)?login)/;
  var DATAF = /(^|\/)data\/market(_lite)?\.json/;
  var rawFetch = window.fetch;
  if(rawFetch && !rawFetch.__spzVoice){
    var vf = function(input, init){
      var url = '';
      try { url = typeof input === 'string' ? input : (input && input.url) || String(input || ''); } catch(e){}
      var meth = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      var wk = WK.test(url), sign = wk && SIGN.test(url), dat = !wk && meth === 'GET' && DATAF.test(url);
      var accChk = wk && /\/api\/acc\/(me|login)(\?|$)/.test(url);
      var p = rawFetch.apply(this, arguments);
      if(!sign && !dat) return p;
      var slowT = sign ? setTimeout(function(){ say('slow'); }, 8000) : 0;
      p.then(function(r){
        clearTimeout(slowT);
        if(sign && r.status >= 500) say('down');
        if(dat && !r.ok && r.status !== 304 && navigator.onLine !== false) say('error');
        if(accChk && (r.status === 401 || r.status === 403)){
          try { r.clone().json().then(function(j){
            if(j && j.error === 'expired') say('expired');
            else if(/\/api\/acc\/me/.test(url) && r.status === 401) say('expired');
          }).catch(function(){}); } catch(e){}
        }
      }, function(){
        clearTimeout(slowT);
        if(navigator.onLine === false) return;
        if(sign) say('down'); else if(dat) say('error');
      });
      return p;
    };
    vf.__spzVoice = true;
    window.fetch = vf;
  }

  /* market snapshot: new data / late data */
  var snapAt = 0;
  document.addEventListener('spz:snapshot', function(e){
    var d = e && e.detail, t = d && Date.parse(d.generated_at);
    if(!t) return;
    if(!snapAt){ snapAt = t; if(Date.now() - t > 30 * 3600e3) say('data-late'); return; }
    if(t > snapAt){ snapAt = t; say('data-new'); }
  });

  /* the locked-page card + maintenance announcements (both are built by other screens: look at them every 0.6 s) */
  var toastOn = false;
  function maintHash(s){ var h = 0; for(var i = 0; i < s.length; i++){ h = (h * 31 + s.charCodeAt(i)) | 0; } return String(h); }
  var MAINT = /ปรับปรุงระบบ|ปิดปรับปรุง|บำรุงรักษา|ซ่อมบำรุง|maintenance/i;
  setInterval(function(){
    var t = document.querySelector('.cag-toast'), on = !!(t && t.classList.contains('show'));
    if(on && !toastOn) say('locked');
    toastOn = on;
    var a = document.querySelector('.spz-ann-modal') || document.getElementById('spzAnnounceBar');
    if(a && a.offsetParent !== null){
      var txt = (a.textContent || '').replace(/\s+/g, ' ').trim();
      if(txt && MAINT.test(txt)){
        var k = maintHash(txt);
        if(ssG('spz.voice.maint') !== k){ ssS('spz.voice.maint', k); say('maint', true); }
      }
    }
  }, 600);

  /* a document is ready */
  document.addEventListener('spz:docready', function(){ say('report'); });

  /* a new service-worker version took over: say so, then reload once the visitor is idle (not typing) */
  try {
    if(navigator.serviceWorker){
      var hadCtl = !!navigator.serviceWorker.controller, updOnce = false;
      navigator.serviceWorker.addEventListener('controllerchange', function(){
        if(!hadCtl){ hadCtl = true; return; }
        if(updOnce) return; updOnce = true;
        var n = 0;
        (function go(){
          var el = document.activeElement, typing = el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
          if(document.hidden){ location.reload(); return; }
          if(!typing && Date.now() - lastAct > 30000){ say('update', true, function(){ location.reload(); }); if(muted()) location.reload(); return; }
          if(++n < 600) setTimeout(go, 2000);
        })();
      });
    }
  } catch(e){}

  /* "Check the system" (executive board button): check → ok / offline / down / error / data-late / slow */
  var WBASE = 'https://spacez-line-link.spacezblack.workers.dev';
  function syscheck(){
    say('check', true);
    var t0 = Date.now(), f = rawFetch || window.fetch;
    var pd = f('data/market_lite.json?h=' + Date.now(), { method:'HEAD', cache:'no-store' }).then(function(r){
      var lm = r.headers.get('last-modified'); return { ok:r.ok, age: lm ? Date.now() - new Date(lm).getTime() : 0 };
    }, function(){ return { ok:false, age:0 }; });
    var pw = f(WBASE + '/api/cexam/acclogin', { method:'POST', headers:{ 'Content-Type':'application/json' }, body:'{"token":""}' }).then(function(r){
      return { up:r.status < 500, ms:Date.now() - t0 };
    }, function(){ return { up:false, ms:Date.now() - t0 }; });
    return Promise.all([pd, pw]).then(function(x){
      var d = x[0], w = x[1], code = 'ok';
      if(navigator.onLine === false) code = 'offline';
      else if(!w.up) code = 'down';
      else if(!d.ok) code = 'error';
      else if(d.age > 30 * 3600e3) code = 'data-late';
      else if(w.ms > 6000) code = 'slow';
      say(code, true);
      return { code:code, dataAgeH: d.age ? Math.round(d.age / 360000) / 10 : null, workerMs: w.ms };
    });
  }

  window.__SPZ_VOICE = { play:play, muted:muted, setMuted:function(v){ lsS(LS_OFF, v ? '1' : null); }, role:roleNow, status:say, syscheck:syscheck,
    define:define, cats:cats, catOn:catOn, setCat:function(c, v){ var o = cats(); if(v) delete o[c]; else o[c] = false; lsS(LS_CAT, JSON.stringify(o)); },
    tapped:function(){ return !!lastAct; }, busy:function(){ return !!audio; }, stop:function(){ stop(); hide(); } };
})();
