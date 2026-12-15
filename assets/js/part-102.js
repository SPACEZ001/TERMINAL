/* ===== SPACEZ VOICE v2 (2026-12-05, owner's request) =====
   More spoken notices on the site, all through part-100's voice (same pill, same mute switch, same queue):
     - a speaker button bottom-right (above the system-status button) opens "Site voice": master on/off + four groups
         hello  (greetings, classrooms, exam room, Market Brain, the reviewer's "where to start")
         sys    (connection, market data, sign-in, wrong code, copied)
         cal    (US economic news: 15 minutes before + when it is out — Nonfarm, CPI, FOMC …)
         admin  (account made / password reset / account deleted / saved — admin only)
       state: localStorage spz.voice.off (master, part-100) + spz.voice.cat (groups, part-100 checks it before every clip);
     - US economic calendar: data/econ.json (official schedules, scripts/fetch_econ.py); the clips are shared with the
       SPACEZ Chart: chart/voice/cal/<soon|now|nfp|cpi|ppi|retail|pce|gdp|claims|jolts|ip|housing|fomc>-th|en.mp3 and the
       Thai-only clock times cal/t1930 … t0200 (said only to Thai visitors whose clock is Thai time);
     - admin actions: Worker /api/admin/* POST answers (accounts create / reset / delete, other saves);
     - a wrong password / code in the sign-in card (#cagErr…); "copied" after a copy the visitor made.
   Files: assets/voice/hello/terminal-<code>-th|en.mp3 (rev-guide, exams, classroom, adm-*, signin-fail, copied).
   Every clip was made with ElevenLabs while the paid plan was active (proof folder on the owner's Mac). */
(function(){
  'use strict';
  function V(){ return window.__SPZ_VOICE; }
  function lang(){ return (document.documentElement.lang || 'th').toLowerCase().indexOf('en') === 0 ? 'en' : 'th'; }
  function B(en, th){ return { en:en, th:th }; }
  function T(o){ return o[lang()] || o.th; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function tier(){ try { return window.__SPZ_TIER ? window.__SPZ_TIER() : 'basic'; } catch(e){ return 'basic'; } }
  function isAdmin(){ return tier() === 'full'; }
  var act = 0;
  ['pointerdown', 'keydown'].forEach(function(ev){ document.addEventListener(ev, function(){ act = Date.now(); }, { capture:true, passive:true }); });
  function recent(ms){ return Date.now() - act < (ms || 20000); }

  /* ---------- the clips this module adds to part-100's queue ---------- */
  var defined = false;
  function defineAll(){
    var v = V(); if(!v || !v.define) return false;
    if(defined) return true; defined = true;
    v.define('adm-acc-new', B('Account created', 'สร้างบัญชีแล้ว'), 'adm-acc-new', 1500);
    v.define('adm-acc-reset', B('Password reset', 'รีเซ็ตรหัสผ่านแล้ว'), 'adm-acc-reset', 1500);
    v.define('adm-acc-del', B('Account deleted', 'ลบบัญชีแล้ว'), 'adm-acc-del', 1500);
    v.define('adm-saved', B('Saved', 'บันทึกแล้ว'), 'adm-saved', 4000);
    // 2026-12-15: more admin notes (Brielle, ElevenLabs paid plan)
    v.define('adm-acc-plan', B('Plan changed', 'เปลี่ยนแพ็กเกจแล้ว'), 'adm-acc-plan', 1500);
    v.define('adm-acc-perm', B('Permissions updated', 'อัปเดตสิทธิ์แล้ว'), 'adm-acc-perm', 1500);
    v.define('adm-acc-exp', B('End date set', 'ตั้งวันหมดอายุแล้ว'), 'adm-acc-exp', 1500);
    v.define('adm-acc-role', B('Account type changed', 'เปลี่ยนประเภทบัญชีแล้ว'), 'adm-acc-role', 1500);
    v.define('adm-acc-off', B('Account paused', 'ระงับบัญชีแล้ว'), 'adm-acc-off', 1500);
    v.define('adm-acc-on', B('Account active again', 'เปิดใช้บัญชีแล้ว'), 'adm-acc-on', 1500);
    v.define('adm-broadcast', B('Announcement sent', 'ส่งประกาศแล้ว'), 'adm-broadcast', 3000);
    v.define('adm-exam-new', B('Exam set created', 'สร้างชุดข้อสอบแล้ว'), 'adm-exam-new', 2000);
    v.define('adm-key', B('Admin key changed', 'เปลี่ยนกุญแจแอดมินแล้ว'), 'adm-key', 4000);
    v.define('adm-ebook', B('E-book uploaded', 'อัปโหลดอีบุ๊กแล้ว'), 'adm-ebook', 2000);
    v.define('signin-fail', B('Wrong code', 'รหัสไม่ถูกต้อง'), 'signin-fail', 2500);
    v.define('copied', B('Copied', 'คัดลอกแล้ว'), 'copied', 2500);
    return true;
  }
  function say(code){ if(defineAll()) V().status(code); }

  /* ---------- US economic calendar ---------- */
  var CAL_MAP = [[/Federal Funds Rate|FOMC/i, 'fomc'], [/Non-?Farm/i, 'nfp'], [/CPI/i, 'cpi'], [/PCE|Personal Spending/i, 'pce'], [/GDP/i, 'gdp'],
    [/PPI/i, 'ppi'], [/Retail Sales/i, 'retail'], [/JOLTS/i, 'jolts'], [/Unemployment Claims|Jobless/i, 'claims'], [/Industrial Production/i, 'ip'],
    [/Housing Starts/i, 'housing']];
  var CAL_PRI = ['fomc', 'nfp', 'cpi', 'pce', 'gdp', 'ppi', 'retail', 'jolts', 'claims', 'ip', 'housing'];
  var CAL_NAME = {
    fomc:B('FOMC rate decision', 'ผลประชุมดอกเบี้ยเฟด'), nfp:B('Nonfarm Payrolls', 'จ้างงานนอกภาคเกษตร'), cpi:B('CPI inflation', 'เงินเฟ้อ CPI'),
    pce:B('PCE inflation', 'เงินเฟ้อ PCE'), gdp:B('GDP', 'GDP'), ppi:B('PPI', 'ดัชนีราคาผู้ผลิต PPI'), retail:B('Retail sales', 'ยอดค้าปลีก'),
    jolts:B('JOLTS job openings', 'ตำแหน่งงานว่าง JOLTS'), claims:B('Jobless claims', 'ผู้ขอสวัสดิการว่างงาน'), ip:B('Industrial production', 'การผลิตภาคอุตสาหกรรม'),
    housing:B('Housing starts', 'บ้านเริ่มสร้าง')
  };
  var CAL_T = { '19:30':'t1930', '20:00':'t2000', '20:15':'t2015', '20:30':'t2030', '21:00':'t2100', '21:15':'t2115', '22:00':'t2200', '01:00':'t0100', '02:00':'t0200' };
  var CAL = { ev:[], at:0 };
  function calLoad(){
    fetch('data/econ.json?h=' + Math.floor(Date.now() / 3600e3), { cache:'no-cache' }).then(function(r){ return r.ok ? r.json() : null; }).then(function(d){
      if(!d) return;
      var slots = {};
      (d.economicCalendar || []).forEach(function(e){
        if(e.country !== 'US') return;
        var m = null; CAL_MAP.some(function(x){ if(x[0].test(e.event || '')){ m = x; return true; } return false; });
        if(!m) return;
        var ts = Date.parse(String(e.time || '').replace(' ', 'T') + 'Z');
        if(!isFinite(ts)) return;
        var s = slots[ts];
        if(!s || CAL_PRI.indexOf(m[1]) < CAL_PRI.indexOf(s.k)) slots[ts] = { k:m[1] };
      });
      CAL.ev = Object.keys(slots).map(function(ts){ return { ts:+ts, k:slots[ts].k }; }).sort(function(a, b){ return a.ts - b.ts; });
      CAL.at = Date.now();
      paintPanel();
    }).catch(function(){});
  }
  function thaiClock(){ return new Date().getTimezoneOffset() === -420; }
  function bkk(ts){ var d = new Date(ts + 7 * 3600e3); return ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2); }
  function localHM(ts){ var d = new Date(ts); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function calDone(k){
    try {
      var o = JSON.parse(localStorage.getItem('spz.voice.cal') || '{}') || {};
      if(o[k]) return true; o[k] = Date.now();
      Object.keys(o).forEach(function(x){ if(Date.now() - o[x] > 3 * 864e5) delete o[x]; });
      localStorage.setItem('spz.voice.cal', JSON.stringify(o));
    } catch(e){ return true; }
    return false;
  }
  function calTick(){
    var v = V();
    if(!v || !defineAll() || !CAL.ev.length || document.hidden || v.muted() || !v.catOn('cal') || !v.tapped()) return;
    var now = Date.now();
    CAL.ev.forEach(function(e){
      var left = e.ts - now, nm = CAL_NAME[e.k] || B(e.k, e.k);
      if(left > 60e3 && left <= 15 * 60e3 && !calDone('s' + e.ts)){
        var n = Math.max(1, Math.round(left / 60e3)), when = lang() === 'th' && thaiClock() ? bkk(e.ts) : localHM(e.ts);
        /* the "soon" clip says "in fifteen minutes", so it is used only while that is still true */
        if(n >= 12){ v.define('cal-soon', B('In ' + n + ' min · US news', 'อีก ' + n + ' นาที · ข่าวสหรัฐฯ'), '@chart/voice/cal/soon', 0); v.status('cal-soon'); }
        v.define('cal-' + e.k, B(nm.en + ' · ' + when, nm.th + ' · ' + when), '@chart/voice/cal/' + e.k, 0); v.status('cal-' + e.k);
        var tc = CAL_T[bkk(e.ts)];
        if(tc && lang() === 'th' && thaiClock()){ v.define('cal-' + tc, B(when, 'เวลา ' + when + ' น.'), '@chart/voice/cal/' + tc, 0); v.status('cal-' + tc); }
      } else if(left <= 0 && left > -120e3 && !calDone('n' + e.ts)){
        v.define('cal-' + e.k, B(nm.en, nm.th), '@chart/voice/cal/' + e.k, 0); v.status('cal-' + e.k);
        v.define('cal-now', B('Out now · watch the swings', 'ข่าวออกแล้ว · ระวังราคาผันผวน'), '@chart/voice/cal/now', 0); v.status('cal-now');
      }
    });
  }
  setTimeout(calLoad, 5000);
  setInterval(calLoad, 3 * 3600e3);
  setInterval(calTick, 20000);
  function nextEvent(){
    var now = Date.now(), e = null;
    CAL.ev.some(function(x){ if(x.ts > now - 60e3){ e = x; return true; } return false; });
    return e;
  }

  /* ---------- admin actions (Worker answers) + wrong sign-in code ---------- */
  var WKA = /spacez-line-link\.spacezblack\.workers\.dev\/api\/admin\/([A-Za-z0-9\/_-]+)/;
  var SAVE = /(^|\/)(update|save|set|create|delete|revoke|issue|upload|broadcast)$|(site|journal)-settings$/;
  var raw = window.fetch;
  if(raw && !raw.__spzVoice2){
    var wf = function(input, init){
      var p = raw.apply(this, arguments);
      try {
        var url = typeof input === 'string' ? input : (input && input.url) || '';
        var meth = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        var m = meth === 'POST' && WKA.exec(url);
        if(m && isAdmin() && recent(60000)){
          var path = m[1].replace(/\/+$/, ''), body = {};
          try { body = JSON.parse((init && init.body) || '{}') || {}; } catch(e){}
          if(!/reveal|list|get|status|verify/.test(path)){
            p.then(function(r){
              if(!r.ok) return;
              r.clone().json().then(function(j){
                if(j && j.ok === false) return;
                if(path === 'accounts/create') say('adm-acc-new');
                else if(path === 'accounts/update') say(body.delete ? 'adm-acc-del' : body.resetPassword ? 'adm-acc-reset' :
                  'role' in body ? 'adm-acc-role' : 'plan' in body ? 'adm-acc-plan' : 'perms' in body ? 'adm-acc-perm' :
                  'expiresAt' in body ? 'adm-acc-exp' : 'disabled' in body ? (body.disabled ? 'adm-acc-off' : 'adm-acc-on') : 'adm-saved');
                else if(/(^|\/)broadcast$/.test(path)) say('adm-broadcast');
                else if(/^cexam\/(sets\/)?create$/.test(path)) say('adm-exam-new');
                else if(path === 'key/rotate') say('adm-key');
                else if(path === 'ebook/upload') say('adm-ebook');
                else if(SAVE.test(path)) say('adm-saved');
              }).catch(function(){});
            }, function(){});
          }
        }
      } catch(e){}
      return p;
    };
    wf.__spzVoice = raw.__spzVoice; wf.__spzVoice2 = true;
    window.fetch = wf;
  }
  var BAD = /ไม่ถูกต้อง|incorrect|wrong/i, seenErr = [];
  function watchErr(){
    var els = document.querySelectorAll('[id^="cagErr"]');
    for(var i = 0; i < els.length; i++){
      var el = els[i];
      if(seenErr.indexOf(el) >= 0) continue;
      seenErr.push(el);
      new MutationObserver(function(muts){
        var t = muts[0].target; t = t.nodeType === 1 ? t : t.parentNode;
        while(t && !/^cagErr/.test(t.id || '')) t = t.parentNode;
        if(!t || t.classList.contains('hidden') || t.classList.contains('cag-ok') || !recent(15000)) return;
        if(BAD.test(t.textContent || '')) say('signin-fail');
      }).observe(el, { childList:true, characterData:true, subtree:true, attributes:true, attributeFilter:['class'] });
    }
  }
  setInterval(watchErr, 1500);

  /* ---------- "copied" after a copy the visitor made ---------- */
  try {
    var cb = navigator.clipboard;
    if(cb && cb.writeText && !cb.__spzVoice){
      var wt = cb.writeText.bind(cb);
      cb.writeText = function(){ var pr = wt.apply(null, arguments); if(recent(5000)) pr.then(function(){ say('copied'); }, function(){}); return pr; };
      cb.__spzVoice = true;
    }
    var ex = document.execCommand;
    if(ex && !ex.__spzVoice){
      var ex2 = function(cmd){ var r = ex.apply(document, arguments); if(r && String(cmd).toLowerCase() === 'copy' && recent(5000)) say('copied'); return r; };
      ex2.__spzVoice = true;
      document.execCommand = ex2;
    }
  } catch(e){}

  /* ---------- speaker button + "Site voice" panel ---------- */
  var TX = {
    btn:B('Site voice', 'เสียงพูดของเว็บ'),
    h:B('Site voice', 'เสียงพูดของเว็บ'),
    sub:B('A calm AI voice for greetings and alerts · follows the site language (TH / EN)', 'เสียงพากย์ AI ทักทายและแจ้งเตือน · พูดตามภาษาของเว็บ (ไทย / อังกฤษ)'),
    all:B('All voice', 'เปิดเสียงพูดทั้งหมด'),
    hello:B('Greetings', 'ทักทายและต้อนรับ'), helloD:B('Arriving · signing in / out · classrooms · exam room · Market Brain', 'เข้าเว็บ · เข้า/ออกจากระบบ · ห้องเรียน · ห้องสอบ · Market Brain'),
    sys:B('System alerts', 'แจ้งเตือนระบบ'), sysD:B('Connection · market data · sign-in · wrong code · copied', 'เน็ตหลุด/กลับมา · ข้อมูลตลาด · การเข้าสู่ระบบ · รหัสผิด · คัดลอกแล้ว'),
    cal:B('US economic news', 'ข่าวเศรษฐกิจสหรัฐฯ'), calD:B('15 minutes before and when it is out · Nonfarm · CPI · FOMC …', 'เตือนก่อนข่าวออก 15 นาที และตอนข่าวออก · Nonfarm · CPI · FOMC …'),
    admin:B('Admin work', 'งานแอดมิน'), adminD:B('Account made · password reset · account deleted · saved', 'สร้างบัญชี · รีเซ็ตรหัสผ่าน · ลบบัญชี · บันทึกการตั้งค่า'),
    next:B('Next', 'ข่าวถัดไป'), none:B('No US news in the coming days', 'ยังไม่มีข่าวสหรัฐฯ ในช่วงนี้'),
    test:B('Play a sample', 'ทดลองฟัง'), note:B('Sound starts only after you tap the page (browser rule).', 'เบราว์เซอร์จะให้เล่นเสียงหลังจากแตะหน้าเว็บครั้งแรกเท่านั้น'),
    close:B('Close', 'ปิด')
  };
  var ICO_ON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
  var ICO_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M22 9l-6 6"/><path d="M16 9l6 6"/></svg>';
  var CATS = ['hello', 'sys', 'cal', 'admin'];
  var btn = null, pan = null;
  function dayName(ts){
    var d = new Date(ts), now = new Date(), one = 864e5;
    var a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), b = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    if(a === b) return T(B('Today', 'วันนี้'));
    if(a - b === one) return T(B('Tomorrow', 'พรุ่งนี้'));
    try { return d.toLocaleDateString(lang() === 'th' ? 'th-TH' : 'en-GB', { weekday:'short', day:'numeric', month:'short' }); } catch(e){ return ''; }
  }
  function sw(on, attr){ return '<button type="button" class="spzvp-sw' + (on ? ' on' : '') + '" ' + attr + ' role="switch" aria-checked="' + (on ? 'true' : 'false') + '"><i></i></button>'; }
  function panelHTML(){
    var v = V(), off = !v || v.muted();
    var rows = CATS.filter(function(c){ return c !== 'admin' || isAdmin(); }).map(function(c){
      var on = !v || v.catOn(c), extra = '';
      if(c === 'cal'){
        var e = nextEvent();
        extra = '<div class="spzvp-nx">' + (e ? '<b>' + esc(T(TX.next)) + '</b> ' + esc(T(CAL_NAME[e.k] || B(e.k, e.k))) + ' · ' + esc(dayName(e.ts)) + ' ' +
          esc(lang() === 'th' && thaiClock() ? bkk(e.ts) + ' น.' : localHM(e.ts)) : esc(T(TX.none))) + '</div>';
      }
      return '<div class="spzvp-r' + (on ? '' : ' off') + '"><div class="spzvp-rt"><b>' + esc(T(TX[c])) + '</b><span>' + esc(T(TX[c + 'D'])) + '</span>' + extra + '</div>' +
        sw(on, 'data-vcat="' + c + '"' + (off ? ' disabled' : '')) + '</div>';
    }).join('');
    return '<div class="spzvp-h"><span class="spzvp-ic">' + (off ? ICO_OFF : ICO_ON) + '</span><div><b>' + esc(T(TX.h)) + '</b><span>' + esc(T(TX.sub)) + '</span></div>' +
      '<button type="button" class="spzvp-x" data-vx aria-label="' + esc(T(TX.close)) + '">×</button></div>' +
      '<div class="spzvp-m"><b>' + esc(T(TX.all)) + '</b>' + sw(!off, 'data-vall') + '</div>' +
      '<div class="spzvp-rs' + (off ? ' dim' : '') + '">' + rows + '</div>' +
      '<div class="spzvp-f"><button type="button" class="spzvp-t" data-vtest' + (off ? ' disabled' : '') + '>' + ICO_ON + esc(T(TX.test)) + '</button><span>' + esc(T(TX.note)) + '</span></div>';
  }
  function paintBtn(){
    if(!btn) return;
    var v = V(), off = !v || v.muted();
    btn.innerHTML = off ? ICO_OFF : ICO_ON;
    btn.classList.toggle('off', off);
    btn.title = T(TX.btn); btn.setAttribute('aria-label', T(TX.btn));
  }
  function paintPanel(){ if(pan && !pan.hidden) pan.innerHTML = panelHTML(); paintBtn(); }
  function openPanel(){
    if(!pan){
      pan = document.createElement('div'); pan.className = 'spzvp'; pan.hidden = true; pan.setAttribute('role', 'dialog'); pan.setAttribute('aria-label', T(TX.h));
      document.body.appendChild(pan);
      pan.addEventListener('click', function(e){
        var v = V(); if(!v) return;
        var t = e.target.closest('button'); if(!t) return;
        e.stopPropagation();
        if(t.hasAttribute('data-vx')){ closePanel(); return; }
        if(t.hasAttribute('data-vall')){ var off = v.muted(); v.setMuted(!off); if(!off) v.stop(); paintPanel(); return; }
        if(t.hasAttribute('data-vcat')){ var c = t.getAttribute('data-vcat'); v.setCat(c, !v.catOn(c)); paintPanel(); return; }
        if(t.hasAttribute('data-vtest')){
          var r = v.role ? v.role() : '';
          if(v.catOn('hello')) v.play(r ? 'hello-' + r : 'welcome-back', T(TX.h));
          else if(v.catOn('sys')) { v.define('vtest', TX.h, 'status-ok', 0); v.status('vtest', true); }
          else if(v.catOn('cal')) v.play('@chart/voice/cal/soon', T(TX.cal));
          else if(isAdmin() && v.catOn('admin')) v.play('adm-saved', T(TX.admin));
        }
      });
    }
    pan.innerHTML = panelHTML(); pan.hidden = false;
    requestAnimationFrame(function(){ pan.classList.add('in'); });
    btn && btn.classList.add('open');
  }
  function closePanel(){ if(!pan) return; pan.classList.remove('in'); pan.hidden = true; btn && btn.classList.remove('open'); }
  function buildBtn(){
    if(btn) return true;
    if(!document.body || !V()) return false;
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'spzvb';
    document.body.appendChild(btn);
    btn.addEventListener('click', function(e){ e.stopPropagation(); if(pan && !pan.hidden) closePanel(); else openPanel(); });
    paintBtn();
    document.addEventListener('click', function(e){ if(pan && !pan.hidden && !pan.contains(e.target) && e.target !== btn) closePanel(); });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape') closePanel(); });
    new MutationObserver(function(){ paintPanel(); }).observe(document.documentElement, { attributes:true, attributeFilter:['lang'] });
    window.addEventListener('storage', function(e){ if(e.key === 'spz.voice.off' || e.key === 'spz.voice.cat') paintPanel(); });
    setInterval(paintBtn, 2000);   /* the pill's own mute button can change the state too */
    return true;
  }
  var tb = 0, ivb = setInterval(function(){ if(buildBtn() || ++tb > 80) clearInterval(ivb); }, 250);

  window.__SPZ_VOICE2 = { cal:function(){ return CAL; }, calTick:calTick, calLoad:calLoad, open:openPanel, close:closePanel };
})();
