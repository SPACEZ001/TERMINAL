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
    mute:{ en:'Turn greeting voice off', th:'ปิดเสียงทักทาย' }, unmute:{ en:'Greeting voice is off · turn on', th:'เสียงทักทายปิดอยู่ · เปิด' },
    on:{ en:'Greeting voice on', th:'เปิดเสียงทักทายแล้ว' }
  };
  function lang(){ return (document.documentElement.lang || 'th').toLowerCase().indexOf('en') === 0 ? 'en' : 'th'; }
  function tt(o){ return o[lang()] || o.th; }
  function lsG(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
  function lsS(k, v){ try { if(v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch(e){} }
  function ssG(k){ try { return sessionStorage.getItem(k); } catch(e){ return null; } }
  function ssS(k, v){ try { sessionStorage.setItem(k, v); } catch(e){} }
  function muted(){ return lsG(LS_OFF) === '1'; }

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
    if(muted()){ show(tt(T.unmute), false, 3500); return; }
    stop();
    var a = new Audio(BASE + code + '-' + lang() + '.mp3'), my;
    a.preload = 'auto'; a.volume = 0.9;
    audio = my = a;
    var cap = setTimeout(function(){ if(audio === my){ stop(); hide(); } }, 16000);
    a.addEventListener('playing', function(){ if(audio === my) show(label, true, 0); });
    a.addEventListener('ended', function(){ clearTimeout(cap); if(audio === my){ audio = null; if(pill) pill.classList.remove('play'); hideT = setTimeout(hide, 700); } });
    a.addEventListener('error', function(){ clearTimeout(cap); if(audio === my){ audio = null; hide(); } });
    var pr = a.play();
    if(pr && pr.catch) pr.catch(function(){ clearTimeout(cap); if(audio === my){ audio = null; hide(); } });
  }
  function greetRole(r){ play('hello-' + r, tt(T[r])); }

  /* first tap of the tab session */
  var lastAct = 0;
  function onAct(){
    lastAct = Date.now();
    if(ssG(SS_DONE)) return;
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
      else if(prev) play('goodbye', tt(T.bye));
    }, 350);
  }
  ['spz:tier', 'spz:acc', 'spz:line', 'spz:tg', 'spz:fb', 'spz:google'].forEach(function(ev){ document.addEventListener(ev, recheck); });

  /* Market Brain, first open in this tab session */
  setInterval(function(){
    if(ssG(SS_BRAIN) || !lastAct) return;
    var at = '';
    try { at = window.__spzNav && window.__spzNav.at ? window.__spzNav.at() : ''; } catch(e){}
    if(at !== 'brain') return;
    var ok = false;
    try { ok = window.__SPZ_CAN ? !!window.__SPZ_CAN('brain') : roleNow() === 'admin'; } catch(e){}
    if(!ok) return;
    ssS(SS_BRAIN, '1');
    setTimeout(function(){ play('brain', tt(T.brain)); }, 600);
  }, 700);

  window.__SPZ_VOICE = { play:play, muted:muted, setMuted:function(v){ lsS(LS_OFF, v ? '1' : null); }, role:roleNow };
})();
