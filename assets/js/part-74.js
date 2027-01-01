/* ============================================================================
   SPACEZ TERMINAL -- Round AM: site accounts (username + password)
   ----------------------------------------------------------------------------
   1) window.__SPZ_ACC -- the visitor side. Sign-in form lives in the login
      gate's Member pane (part-46.js). The Worker returns a token kept in
      localStorage; on every page load it is re-checked with /api/acc/me.
      A new account must set its display name before going on (modal below).
      Role "member" / "student" = member pages (same as a LINE login);
      role "editor" also unlocks the Editor tools (read-only content), by
      sending "acc.<token>" as its key -- the Worker checks it.
   2) Admin panel injected at the top of Connected Users (#/connectedusers):
      left = create accounts + list, right = the selected account (role,
      reset password, turn off/on, delete). Passwords are shown ONCE.
   ========================================================================== */
(function(){
  'use strict';
  if(window.__SPZ_ACC) return;

  var WORKER_BASE = 'https://spacez-line-link.spacezblack.workers.dev';
  var TOK_KEY = 'spz.acc.token';
  var ADMIN_KEY_STORAGE = 'spz_admin_users_key';

  function L(){ return document.documentElement.getAttribute('lang') === 'th' ? 'th' : 'en'; }
  function T(o){ return o ? (o[L()] || o.en) : ''; }
  function esc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function lsGet(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
  function lsSet(k, v){ try { if(v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch(e){} }
  function post(path, body, key){
    var h = { 'Content-Type':'application/json' }; if(key) h['X-Admin-Key'] = key;
    return fetch(WORKER_BASE + path, { method:'POST', headers:h, body:JSON.stringify(body || {}) })
      .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ j = j || {}; j.__status = r.status; return j; }); })
      .catch(function(){ return { error:'net' }; });
  }

  var U = {
    nameT:{ en:'Welcome! Set your display name', th:'ยินดีต้อนรับค่ะ ตั้งชื่อที่จะใช้แสดงก่อนนะคะ' },
    nameS:{ en:'This name is shown on your profile, certificates and reports. You can ask the admin to change it later.', th:'ชื่อนี้จะแสดงในโปรไฟล์ เกียรติบัตร และรายงาน ภายหลังขอให้แอดมินเปลี่ยนให้ได้' },
    namePh:{ en:'Your name', th:'ชื่อของคุณ' }, nameGo:{ en:'Save and continue', th:'บันทึกและเริ่มใช้งาน' },
    nameBad:{ en:'Please type at least 2 characters.', th:'พิมพ์อย่างน้อย 2 ตัวอักษร' },
    out:{ en:'Sign out', th:'ออกจากระบบ' }
  };

  /* ------------------------------------------------------------ visitor side */
  var st = { status:'idle', username:'', displayName:'', role:'', needName:false };
  function emit(){ try { document.dispatchEvent(new CustomEvent('spz:acc', { detail:st })); } catch(e){} }
  function apply(acc, token){
    st = { status:'linked', username:acc.username, displayName:acc.displayName || '', role:acc.role, needName:!!acc.needName, perms:permOf(acc), plan:acc.plan || '', rank:acc.rank || '', via:acc.via || '', expiresAt:acc.expiresAt || 0, lastLoginAt:acc.lastLoginAt || 0 };
    if((acc.role === 'editor' || acc.role === 'reviewer') && token){
      try { sessionStorage.setItem('spz_editor_code', 'acc.' + token); } catch(e){}
      try { if(acc.role === 'reviewer') sessionStorage.setItem('spz.role', 'reviewer'); } catch(e){}
      if(window.__spzAccEditor) window.__spzAccEditor();
    }
    emit();
    if(st.needName) askName();
  }
  function clear(){
    st = { status:'idle', username:'', displayName:'', role:'', needName:false };
    emit();
  }
  function login(u, p){
    return post('/api/acc/login', { username:u, password:p }).then(function(j){
      if(j && j.ok && j.token){ lsSet(TOK_KEY, j.token); apply(j.account, j.token); return { ok:true }; }
      return { ok:false, error:(j && j.error) || 'bad_login' };
    });
  }
  /* 2026-12-31: a Google sign-in (assets/js/spz-login.js) hands over the same kind of token */
  function accept(j){ lsSet(TOK_KEY, j.token); apply(j.account, j.token); }
  /* 2026-12-31: signed in on SPACEZ Chart already (part-46 passIn asked the Worker). A member's sign-in is kept as usual; the team's one only for this tab. */
  var PT_KEY = 'spz.passtok';
  function ssPass(v){ try { if(v === undefined) return sessionStorage.getItem(PT_KEY) || ''; if(v) sessionStorage.setItem(PT_KEY, v); else sessionStorage.removeItem(PT_KEY); } catch(e){} return ''; }
  function pass(j){
    if(!j || !j.account || !j.token || st.status === 'linked') return;
    if(j.account.role === 'editor' || j.account.role === 'reviewer'){ ssPass(j.token); apply(j.account, j.token); } else accept(j);
  }
  /* LINE / Telegram: once linked, the person gets the same kind of account (own ID, rank Free to start). The admin's and the Editor's own links are left alone. */
  var appBusy = false;
  function fromApp(way){
    var X = way === 'line' ? window.__SPZ_LINE : window.__SPZ_TG, on = X && X.state && X.state().status === 'linked', code = on && X.code ? X.code() : '';
    if(!on){ if(st.status === 'linked' && st.via === way && was[way]) logout(); was[way] = false; return; }
    was[way] = true;
    if(appBusy || !code || st.status === 'linked' || lsGet(TOK_KEY)) return;
    var tier = ''; try { tier = window.__SPZ_TIER ? window.__SPZ_TIER() : ''; } catch(e){}
    if(tier === 'full' || tier === 'editor') return;
    appBusy = true;
    fetch(WORKER_BASE + '/api/acc/app', { method:'POST', headers:{ 'Content-Type':'text/plain' }, body:JSON.stringify({ sess:code, site:'terminal' }) }).then(function(r){ return r.json(); }).catch(function(){ return {}; }).then(function(j){
      appBusy = false;
      if(j && j.ok && j.token && st.status !== 'linked') accept(j);
      else if(j && (j.error === 'disabled' || j.error === 'expired') && X.logout) X.logout();
    });
  }
  var was = { line:false, tg:false };
  document.addEventListener('spz:line', function(){ fromApp('line'); });
  document.addEventListener('spz:tg', function(){ fromApp('tg'); });
  function logout(){
    var t = lsGet(TOK_KEY) || ssPass(), way = st.status === 'linked' ? st.via : '';
    ssPass('');
    if(way === 'line' || way === 'tg'){ was[way] = false; var X = way === 'line' ? window.__SPZ_LINE : window.__SPZ_TG; if(X && X.logout) setTimeout(function(){ X.logout(); }, 0); }
    lsSet(TOK_KEY, null);
    if(t) post('/api/acc/logout', { token:t });
    /* one account for both sites: a member who signs out here is signed out of SPACEZ Chart too (the team keeps its own sign-in there) */
    try { var g = JSON.parse(lsGet('spz.chart.gate') || 'null'); if(t && g && g.token && g.role === 'basic'){ lsSet('spz.chart.gate', null); fetch(WORKER_BASE + '/api/chart/logout', { method:'POST', headers:{ 'Content-Type':'text/plain' }, body:JSON.stringify({ token:g.token }) }).catch(function(){}); } } catch(e){}
    if(st.status === 'linked') clear();
  }
  function check(){
    var t = lsGet(TOK_KEY) || ssPass();
    if(!t){ if(window.__SPZ_PASSIN) window.__SPZ_PASSIN(); return; }
    post('/api/acc/me', { token:t }).then(function(j){
      if(j && j.ok && j.account) apply(j.account, t);
      else if(j && j.__status === 401){ lsSet(TOK_KEY, null); ssPass(''); clear(); }
    });
  }

  /* forced display name */
  var modal = null;
  function askName(){
    if(modal) return;
    modal = document.createElement('div');
    modal.className = 'acc-modal';
    modal.innerHTML = '<div class="acc-card"><div class="acc-badge">SPACEZ</div><h3></h3><p></p>' +
      '<input type="text" maxlength="60" class="acc-in"><div class="acc-err"></div><button type="button" class="acc-go"></button></div>';
    modal.querySelector('h3').textContent = T(U.nameT);
    modal.querySelector('p').textContent = T(U.nameS);
    var inp = modal.querySelector('input'), err = modal.querySelector('.acc-err'), go = modal.querySelector('.acc-go');
    inp.placeholder = T(U.namePh); go.textContent = T(U.nameGo);
    function save(){
      var n = inp.value.trim();
      if(n.length < 2){ err.textContent = T(U.nameBad); return; }
      go.disabled = true;
      post('/api/acc/setname', { token:lsGet(TOK_KEY), name:n }).then(function(j){
        go.disabled = false;
        if(j && j.ok){ st.displayName = j.account.displayName; st.needName = false; modal.remove(); modal = null; emit(); }
        else err.textContent = T(U.nameBad);
      });
    }
    go.addEventListener('click', save);
    inp.addEventListener('keydown', function(ev){ if(ev.key === 'Enter') save(); });
    document.body.appendChild(modal);
    setTimeout(function(){ inp.focus(); }, 50);
  }

  window.__SPZ_ACC = { state:function(){ return st; }, login:login, accept:accept, pass:pass, logout:logout, check:check, token:function(){ return st.status === 'linked' ? (lsGet(TOK_KEY) || ssPass()) : ''; } };

  /* ------------------------------------------------------------- admin side */
  var A = {
    h:{ en:'Site accounts (username + password)', th:'บัญชีผู้ใช้ (ชื่อผู้ใช้ + รหัสผ่าน)' },
    lede:{ en:'Create accounts here and hand out the username and password. Members, reviewers and Editors each sign in at their own tab; on first sign-in the person sets a display name. Press the eye button to look a password up again. Everything that changes an account asks you to confirm first.', th:'สร้างบัญชีที่นี่แล้วส่งชื่อผู้ใช้กับรหัสผ่านให้ผู้ใช้ สมาชิก ผู้ประเมิน และ Editor เข้าที่แท็บของตัวเอง เข้าครั้งแรกจะให้ตั้งชื่อ กดปุ่มรูปตาเพื่อเปิดดูรหัสผ่านได้อีกครั้ง ทุกการแก้ไขบัญชีจะถามยืนยันก่อนเสมอ' },
    create:{ en:'Create accounts', th:'สร้างบัญชี' }, count:{ en:'How many', th:'จำนวน' }, note:{ en:'My note (who it is for / what for) · they never see it', th:'โน้ตของฉัน (ให้ใคร / ใช้ทำอะไร) · ผู้ใช้ไม่เห็น' },
    role:{ en:'Role', th:'สิทธิ์' }, go:{ en:'+ Create', th:'+ สร้าง' },
    roles:{ member:{en:'Member · Student',th:'สมาชิก · นักเรียน'}, student:{en:'Member · Student',th:'สมาชิก · นักเรียน'}, reviewer:{en:'Reviewer',th:'ผู้ประเมิน'}, editor:{en:'Editor',th:'Editor'} },
    roleD:{ member:{en:'Member pages; the switches below add more',th:'เข้าหน้าสมาชิก · เปิดสิทธิ์เพิ่มได้ด้านล่าง'}, student:{en:'Member pages; the switches below add more',th:'เข้าหน้าสมาชิก · เปิดสิทธิ์เพิ่มได้ด้านล่าง'}, reviewer:{en:'Signs in at the Reviewer tab · reads like an Editor',th:'เข้าที่แท็บผู้ประเมิน · อ่านได้แบบ Editor'}, editor:{en:'Member pages + Editor tools (read-only content)',th:'หน้าสมาชิก + เครื่องมือ Editor (อ่านเนื้อหาได้ แก้ไม่ได้)'} },
    newT:{ en:'New accounts — copy now, the password is shown only once', th:'บัญชีใหม่ — คัดลอกเก็บไว้ตอนนี้ รหัสผ่านจะแสดงครั้งเดียว' },
    copy:{ en:'Copy all', th:'คัดลอกทั้งหมด' }, copied:{ en:'Copied', th:'คัดลอกแล้ว' },
    list:{ en:'Accounts', th:'รายชื่อบัญชี' }, search:{ en:'Search…', th:'ค้นหา…' }, none:{ en:'No accounts yet.', th:'ยังไม่มีบัญชี' },
    pick:{ en:'Pick an account on the left.', th:'เลือกบัญชีทางซ้ายเพื่อดูรายละเอียด' },
    noName:{ en:'(name not set yet)', th:'(ยังไม่ได้ตั้งชื่อ)' }, off:{ en:'off', th:'ปิดอยู่' },
    created:{ en:'Created', th:'สร้างเมื่อ' }, last:{ en:'Last sign-in', th:'เข้าใช้ล่าสุด' }, never:{ en:'never', th:'ยังไม่เคย' },
    dname:{ en:'Display name', th:'ชื่อที่แสดง' }, save:{ en:'Save', th:'บันทึก' }, clearName:{ en:'Make them set a new name', th:'ให้ตั้งชื่อใหม่ตอนเข้าครั้งหน้า' },
    reset:{ en:'Reset password', th:'รีเซ็ตรหัสผ่าน' }, newPw:{ en:'New password (shown once):', th:'รหัสผ่านใหม่ (แสดงครั้งเดียว):' },
    disable:{ en:'Turn off account', th:'ปิดบัญชีชั่วคราว' }, enable:{ en:'Turn account back on', th:'เปิดบัญชีกลับมา' },
    del:{ en:'Delete account', th:'ลบบัญชี' }, delSure:{ en:'Tap again to delete for good', th:'แตะอีกครั้งเพื่อยืนยันการลบ' },
    needKey:{ en:'Unlock this page with the admin key below first.', th:'ปลดล็อกหน้านี้ด้วยรหัสแอดมินด้านล่างก่อนค่ะ' },
    oldWorker:{ en:'The Worker has no account system yet — paste the new line-qr-worker.js into Cloudflare and Deploy.', th:'Worker ยังไม่มีระบบบัญชี — นำไฟล์ line-qr-worker.js ใหม่ไปวางใน Cloudflare แล้วกด Deploy' },
    links:{ en:'Sign-in apps linked', th:'แอปที่ผูกไว้' }, linksSoon:{ en:'Linking LINE / Telegram to an account comes in the next round.', th:'การผูก LINE / Telegram เข้ากับบัญชีจะเพิ่มในรอบถัดไป' },
    /* 2026-12-01: end date (auto delete) + which sites */
    nameNew:{ en:'Display name (only when making 1 account)', th:'ชื่อที่แสดง (ใส่ได้เมื่อสร้างทีละ 1 บัญชี)' }, namePh:{ en:'e.g. Somchai, class 3/1', th:'เช่น สมชาย, ห้อง ม.3/1' },
    sites:{ en:'Can sign in to', th:'ใช้ได้กับเว็บ' }, siteT:{ en:'SPACEZ TERMINAL', th:'SPACEZ TERMINAL' }, siteC:{ en:'SPACEZ Chart', th:'SPACEZ Chart' },
    siteTD:{ en:'Member pages of the main site', th:'หน้าสมาชิกของเว็บหลัก' }, siteCD:{ en:'The chart app', th:'แอปกราฟ' },
    exp:{ en:'Usable until (then deleted automatically)', th:'ใช้ได้ถึงวันที่ (เลยแล้วลบบัญชีอัตโนมัติ)' },
    expNone:{ en:'No end', th:'ไม่กำหนด' }, d7:{ en:'7 days', th:'7 วัน' }, d15:{ en:'15 days', th:'15 วัน' }, d30:{ en:'30 days', th:'30 วัน' }, d90:{ en:'90 days', th:'90 วัน' },
    expHint:{ en:'No end date: both sites stay open. After the end date the account cannot sign in to either site and is deleted.', th:'ไม่กำหนด = ใช้ได้ตลอดทั้งสองเว็บ · ถ้าตั้งวันไว้ พอเลยวันนั้นจะเข้าไม่ได้และบัญชีถูกลบ' },
    until:{ en:'Usable until', th:'ใช้ได้ถึง' }, left:{ en:'{n} days left · then deleted', th:'เหลือ {n} วัน · เลยแล้วลบอัตโนมัติ' }, today:{ en:'ends today', th:'หมดวันนี้' },
    noEnd:{ en:'no end date', th:'ไม่มีวันหมดอายุ' }, setExp:{ en:'Save date', th:'บันทึกวัน' },
    how:{ en:'Hand the person the username + password. They sign in at the Member tab (SPACEZ TERMINAL or SPACEZ Chart).', th:'ส่งชื่อผู้ใช้ + รหัสผ่านให้ผู้ใช้ แล้วให้เข้าที่แท็บ "สมาชิก" ของ SPACEZ TERMINAL หรือ SPACEZ Chart' },
    copyHead:{ en:'Sign in at the Member tab', th:'เข้าที่แท็บ "สมาชิก"' }, user:{ en:'Username', th:'ชื่อผู้ใช้' }, pass:{ en:'Password', th:'รหัสผ่าน' },
    /* 2026-12-02: reviewer accounts, per-account switches, groups */
    copyHeadRev:{ en:'Sign in at the Reviewer tab', th:'เข้าที่แท็บ "ผู้ประเมิน"' },
    perms:{ en:'What this account may open', th:'สิทธิ์ที่เปิดให้บัญชีนี้' },
    pBrain:{ en:'Market Brain', th:'สมองตลาด' }, pBrainD:{ en:'#/brain · the quant board', th:'Market Brain · กระดานวิเคราะห์' },
    pExams:{ en:'Exam room', th:'ห้องสอบ' }, pExamsD:{ en:'CEWA-style + IC Plain practice exams', th:'แนวข้อสอบสไตล์ CEWA + IC Plain' },
    pEw:{ en:'Elliott Wave classroom', th:'ห้องเรียนคลื่นเอลเลียต' }, pEwD:{ en:'Advanced · the Elliott lessons', th:'ขั้นสูง · บทเรียน Elliott Wave' },
    pAw:{ en:'Auto wave count', th:'นับคลื่นอัตโนมัติ' }, pAwD:{ en:'Advanced · counts real charts', th:'ขั้นสูง · นับคลื่นบนกราฟจริง' },
    pPrint:{ en:'Look at the documents menu', th:'ดูเมนูพิมพ์เอกสาร' }, pPrintD:{ en:'Look only · the admin alone can print', th:'ดูได้อย่างเดียว · พิมพ์ได้เฉพาะแอดมิน' },
    permHint:{ en:'Switched off = the button is still shown, with a lock.', th:'ปิดไว้ = ยังเห็นปุ่ม แต่มีกุญแจล็อก เข้าไม่ได้' },
    gAll:{ en:'All', th:'ทั้งหมด' }, gNone:{ en:'No accounts in this group yet.', th:'ยังไม่มีบัญชีในกลุ่มนี้' },
    myNote:{ en:'My note', th:'โน้ตของฉัน' },
    cred:{ en:'Sign-in details', th:'ชื่อผู้ใช้ · รหัสผ่าน' }, show:{ en:'Show', th:'แสดง' }, hide:{ en:'Hide', th:'ซ่อน' }, copy1:{ en:'Copy', th:'คัดลอก' },
    pwNone:{ en:'This account was made before passwords were kept. Reset it once — after that you can always look it up here.', th:'บัญชีนี้สร้างก่อนระบบเก็บรหัสผ่าน · กดรีเซ็ตรหัสครั้งเดียว หลังจากนั้นจะเปิดดูได้ตลอด' },
    pwErr:{ en:'Could not read the password (paste the new Worker into Cloudflare).', th:'อ่านรหัสผ่านไม่ได้ (ต้องวาง Worker ตัวใหม่ใน Cloudflare ก่อน)' },
    sure:{ en:'Please confirm', th:'ยืนยันอีกครั้งนะคะ' }, yes:{ en:'Yes, do it', th:'ยืนยัน' }, no:{ en:'Cancel', th:'ยกเลิก' },
    cSave:{ en:'Save this change for {u}?', th:'บันทึกการเปลี่ยนแปลงของ {u} ใช่ไหมคะ' },
    cRole:{ en:'Change {u} to "{r}"? Its switches go back to that type\'s defaults.', th:'เปลี่ยน {u} เป็น "{r}" ใช่ไหมคะ สิทธิ์จะกลับเป็นค่าเริ่มต้นของประเภทนั้น' },
    cPerm:{ en:'Change what {u} may open?', th:'เปลี่ยนสิทธิ์ที่ {u} เข้าได้ ใช่ไหมคะ' },
    cSite:{ en:'Change which sites {u} may sign in to?', th:'เปลี่ยนเว็บที่ {u} ใช้ได้ ใช่ไหมคะ' },
    cExp:{ en:'Change the end date of {u}?', th:'เปลี่ยนวันหมดอายุของ {u} ใช่ไหมคะ' },
    cReset:{ en:'Make a new password for {u}? The old one stops working at once.', th:'สร้างรหัสผ่านใหม่ให้ {u} ใช่ไหมคะ รหัสเดิมจะใช้ไม่ได้ทันที' },
    cOff:{ en:'Turn {u} off? They cannot sign in until you turn it back on.', th:'ปิดบัญชี {u} ชั่วคราวใช่ไหมคะ จะเข้าสู่ระบบไม่ได้จนกว่าจะเปิดกลับ' },
    cOn:{ en:'Turn {u} back on?', th:'เปิดบัญชี {u} กลับมาใช้งานใช่ไหมคะ' },
    cDel1:{ en:'Delete {u}?', th:'ลบบัญชี {u} ใช่ไหมคะ' },
    cDel2:{ en:'Last check: {u} will be deleted for good and cannot be brought back.', th:'ยืนยันครั้งสุดท้าย: บัญชี {u} จะถูกลบถาวร กู้คืนไม่ได้' },
    cCreate:{ en:'Create {n} account(s) of type "{r}"?', th:'สร้างบัญชีประเภท "{r}" จำนวน {n} บัญชี ใช่ไหมคะ' },
    tH:{ en:'Account types', th:'ประเภทบัญชี' }, tS:{ en:'Who signs in where, what each can open', th:'ใครเข้าทางไหน เปิดอะไรได้บ้าง' },
    tAdmin:{ en:'Admin', th:'แอดมิน' }, tAdminD:{ en:'You. Everything, including this page and printing documents.', th:'คุณเอง · เข้าได้ทุกหน้า รวมหน้านี้ และพิมพ์เอกสารได้คนเดียว' },
    tMemberD:{ en:'Member pages. A plan (Class student, Elliott Wave, Pro, Ultra, Academy) switches its pages on; single switches can be changed by hand.', th:'หน้าสมาชิก · เลือกแผน (นักเรียนในคลาส · Elliott Wave · Pro · Ultra · Academy) แล้วสิทธิ์จะเปิดให้เอง · กดเปิด/ปิดทีละอันเพิ่มได้' },
    tRevD:{ en:'Reviewer tab. Reads like an Editor; the documents menu only if you open it.', th:'แท็บผู้ประเมิน · อ่านได้แบบ Editor · เมนูเอกสารเห็นเมื่อคุณเปิดให้' },
    tEdD:{ en:'Editor tab (code) or Member tab (account). Read-only tools; may look at the documents, not print.', th:'แท็บ Editor (รหัส) หรือแท็บสมาชิก (บัญชี) · อ่านอย่างเดียว · ดูเอกสารได้แต่พิมพ์ไม่ได้' },
    tLineD:{ en:'Google, LINE and Telegram: the account is made by itself (rank Free to start) and shows up in this list with its ID.', th:'Google · LINE · Telegram: ระบบสร้างบัญชีให้เอง เริ่มที่ยศ Free แล้วขึ้นในรายชื่อนี้พร้อมไอดี' },
    /* 2026-12-03: plans for member accounts */
    plan:{ en:'Plan · opens its pages by itself', th:'แผนสมาชิก · เลือกแล้วเปิดสิทธิ์ให้เอง' },
    planHint:{ en:'Pick a plan and its switches below are set for you. You can still flip any single switch afterwards.', th:'เลือกแผนแล้วสิทธิ์ด้านล่างจะตั้งให้อัตโนมัติ · ยังกดเปิด/ปิดทีละอันเพิ่มเองได้' },
    plans:{
      member:{ en:'Member', th:'สมาชิกทั่วไป' }, student:{ en:'Class student', th:'นักเรียนในคลาส' }, wave:{ en:'Elliott classroom', th:'ห้องเรียน Elliott Wave' }, elliott:{ en:'Elliott Wave member', th:'สมาชิก Elliott Wave' },
      pro:{ en:'Pro', th:'Pro' }, ultra:{ en:'Ultra', th:'Ultra' }, academy:{ en:'Academy', th:'Academy' }
    },
    planD:{
      member:{ en:'Member pages only', th:'หน้าสมาชิกเท่านั้น' },
      student:{ en:'Elliott classroom + classroom exam', th:'ห้องเรียนคลื่นเอลเลียต + ข้อสอบห้องเรียน' },
      wave:{ en:'The Elliott classroom (rank Pro)', th:'ห้องเรียนคลื่นเอลเลียต (ยศ Pro)' },
      elliott:{ en:'Elliott classroom + auto wave count', th:'ห้องเรียนคลื่นเอลเลียต + นับคลื่นอัตโนมัติ' },
      pro:{ en:'Elliott + auto count ', th:'เอลเลียต + นับคลื่น' },
      ultra:{ en:'Every member page (Market Brain is never for members)', th:'ครบทุกหน้าของสมาชิก (ไม่รวม Market Brain)' },
      academy:{ en:'Study track: Elliott + auto count + exam room + classroom exam', th:'สายเรียน: เอลเลียต + นับคลื่น + ห้องสอบ + ข้อสอบห้องเรียน' }
    },
    cPlan:{ en:'Move {u} to the "{p}" plan? Its switches go back to that plan\'s set.', th:'เปลี่ยน {u} เป็นแผน "{p}" ใช่ไหมคะ สิทธิ์จะกลับเป็นชุดของแผนนั้น' },
    pCx:{ en:'Classroom exam', th:'ข้อสอบห้องเรียน' }, pCxD:{ en:'#/classexam · no second login', th:'สอบในคลาส · ไม่ต้องใส่รหัสซ้ำ' },
    tTab:{ en:'Sign-in tab', th:'เข้าที่แท็บ' }, tMore:{ en:'+{n} more', th:'+อีก {n}' }, tRe:{ en:'Chart: signs in again every 3 days', th:'Chart: เข้าใหม่ทุก 3 วัน' }
  };
  function fill(o, v){ var t0 = T(o); Object.keys(v || {}).forEach(function(k){ t0 = t0.split('{' + k + '}').join(v[k]); }); return t0; }
  function uname(a){ return a ? (a.displayName ? a.displayName + ' (' + a.username + ')' : a.username) : ''; }
  /* a small "are you sure?" card — returns a promise of true / false */
  function confirmBox(text, danger){
    return new Promise(function(res){
      var m = document.createElement('div');
      m.className = 'acc-modal acc-cf';
      m.innerHTML = '<div class="acc-card' + (danger ? ' danger' : '') + '"><div class="acc-badge">' + esc(T(A.sure)) + '</div><p class="acc-cft"></p>' +
        '<div class="acc-cfb"><button type="button" class="acc-btn ghost" data-cf="0">' + esc(T(A.no)) + '</button><button type="button" class="acc-btn' + (danger ? ' danger solid' : '') + '" data-cf="1">' + esc(T(A.yes)) + '</button></div></div>';
      m.querySelector('.acc-cft').textContent = text;
      function done(v){ m.remove(); document.removeEventListener('keydown', key, true); res(v); }
      function key(e){ if(e.key === 'Escape'){ e.preventDefault(); done(false); } }
      m.addEventListener('click', function(e){ var b = e.target.closest('[data-cf]'); if(b) done(b.getAttribute('data-cf') === '1'); else if(e.target === m) done(false); });
      document.addEventListener('keydown', key, true);
      document.body.appendChild(m);
      setTimeout(function(){ var y = m.querySelector('[data-cf="0"]'); if(y) y.focus(); }, 30);
    });
  }
  function ask(o, v, danger){ return confirmBox(fill(o, v), danger); }
  var ROLES = ['member', 'reviewer', 'editor'];
  function roleKey(r){ return r === 'student' ? 'member' : (ROLES.indexOf(r) === -1 ? 'member' : r); }
  var PKEYS = ['brain', 'exams', 'elliott', 'autowave', 'docs', 'classexam'];   /* 2027-01-01: docs = may look at the Print Report menu; printing itself = admin only */
  /* 2026-12-03: member plans — the same table as ACC_PLANS in the Worker */
  var PLANS = { member:[], student:['elliott', 'classexam'], wave:['elliott'], elliott:['elliott', 'autowave'], pro:['elliott', 'autowave', 'exams'],
    ultra:['exams', 'elliott', 'autowave', 'classexam'], academy:['elliott', 'autowave', 'exams', 'classexam'] };
  var PLAN_KEYS = ['member', 'student', 'wave', 'elliott', 'pro', 'ultra', 'academy'];
  function planOf(a){ var p = a && a.plan; if(p && PLANS[p]) return p; return a && a.role === 'student' ? 'student' : 'member'; }
  function pdef(r, plan){   /* staff: all on (but the classroom exam) · member: what the plan opens */
    var staff = roleKey(r) !== 'member', on = PLANS[plan] || PLANS.member, d = {};
    PKEYS.forEach(function(k){ d[k] = k === 'docs' ? r === 'editor' : staff ? k !== 'classexam' : on.indexOf(k) !== -1; });
    return d;
  }
  function permOf(a){ var d = pdef(a && a.role, planOf(a)), p = (a && a.perms) || {}; PKEYS.forEach(function(k){ if(typeof p[k] === 'boolean') d[k] = p[k]; }); return d; }
  function planChips(cur, attr){
    return '<div class="acc-roles acc-plans">' + PLAN_KEYS.map(function(k){
      return '<button type="button" class="acc-chip acc-plan pl-' + k + (cur === k ? ' on' : '') + '" ' + attr + '="' + k + '"><b>' + esc(T(A.plans[k])) + '</b><span>' + esc(T(A.planD[k])) + '</span></button>';
    }).join('') + '</div><div class="acc-hint acc-exphint">' + esc(T(A.planHint)) + '</div>';
  }
  function planTag(a){ return roleKey(a && a.role) === 'member' ? '<em class="acc-tag pl pl-' + planOf(a) + '">' + esc(T(A.plans[planOf(a)])) + '</em>' : ''; }
  /* 2026-12-31: ONE rank per account, for both sites (the same table as ACC_RANKS in the Worker). Plans and single switches stay, folded, for special cases. */
  var RANKS = [['free', 'Free'], ['pro', 'Pro'], ['ultra', 'Ultra'], ['elite', 'Elite'], ['hole', 'Singularity'], ['reviewer', ''], ['editor', '']], RPLAN = { free:'member', pro:'wave', ultra:'pro', elite:'pro', hole:'pro' };
  var RT = {
    h:{ en:'Rank · for SPACEZ TERMINAL and SPACEZ Chart', th:'ยศ · ใช้ทั้ง SPACEZ TERMINAL และ SPACEZ Chart' }, more:{ en:'Set things one by one', th:'ตั้งละเอียดทีละอย่าง' },
    tb:{ en:'What each rank may do', th:'ดูว่าแต่ละยศทำอะไรได้บ้าง' }, sure:{ en:'Make {u} "{r}" on both sites?', th:'เปลี่ยน {u} เป็นยศ "{r}" ทั้งสองเว็บ ใช่ไหมคะ' },
    via:{ google:'Google', line:'LINE', tg:'Telegram' }, self:{ en:'Signed up by themselves', th:'สมัครเอง' }
  };
  function rankName(r){ var x = RANKS.filter(function(q){ return q[0] === r; })[0]; return x ? (x[1] || T(A.roles[r])) : r; }
  function rankChips(cur, attr){ return '<div class="acc-ranks">' + RANKS.map(function(r){ return '<button type="button" class="acc-rank k-' + r[0] + (cur === r[0] ? ' on' : '') + '" ' + attr + '="' + r[0] + '">' + esc(rankName(r[0])) + '</button>'; }).join('') + '</div><button type="button" class="acc-link" data-acc-act="ranktable">' + esc(T(RT.tb)) + '</button>'; }
  function viaTag(a){ return a && a.via && RT.via[a.via] ? '<em class="acc-tag via">' + RT.via[a.via] + '</em>' : ''; }
  function newWorker(){ return !!(adm.list && adm.list.some(function(a){ return 'rank' in a; })); }
  function table(){ if(window.__SPZ_LOGIN){ window.__SPZ_LOGIN.ranks(L()); return; } var s = document.createElement('script'); s.src = 'assets/js/spz-login.js'; s.onload = function(){ if(window.__SPZ_LOGIN) window.__SPZ_LOGIN.ranks(L()); }; document.head.appendChild(s); }
  var DAY = 86400000;
  function endOfDay(str){ var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str || ''); if(!m) return 0; return new Date(+m[1], +m[2] - 1, +m[3], 23, 59, 59).getTime(); }
  function ymd(ms){ var d = new Date(ms); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function plusDays(n){ return ymd(Date.now() + n * DAY); }
  function fmtD(ms){ try { return new Date(ms).toLocaleDateString(L() === 'th' ? 'th-TH' : 'en-GB', { year:'numeric', month:'short', day:'numeric' }); } catch(e){ return ''; } }
  function daysLeft(ms){ return Math.ceil((ms - Date.now()) / DAY); }
  function siteOf(a){ var s = (a && a.sites) || {}; return { terminal: s.terminal !== false, chart: s.chart !== false }; }
  var PIC = {
    brain:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4.5a3 3 0 0 0-3 3v.2A3 3 0 0 0 4 10.5a3 3 0 0 0 1 2.2A3 3 0 0 0 6.5 18 3 3 0 0 0 12 19V5.5a2.5 2.5 0 0 0-3-1z"/><path d="M15 4.5a3 3 0 0 1 3 3v.2a3 3 0 0 1 2 2.8 3 3 0 0 1-1 2.2A3 3 0 0 1 17.5 18 3 3 0 0 1 12 19"/></svg>',
    exams:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21h8M12 17v4"/><path d="M7 4h10v5a5 5 0 01-10 0V4z"/><path d="M17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3"/></svg>',
    elliott:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 9.5L12 4.5 2 9.5l10 5 10-5z"/><path d="M6 11.5v5c3.5 2.4 8.5 2.4 12 0v-5"/></svg>',
    autowave:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 19 7 11 11 14 15 6 18 10 22 5"/><circle cx="7" cy="11" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.3" fill="currentColor" stroke="none"/></svg>',
    classexam:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M9 3.5h6v2.5H9z"/><path d="M8.5 11l1.6 1.6 3-3M8.5 16.5h7"/></svg>',
    docs:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 9V3.5h11V9"/><path d="M5.5 17.5h-2a1 1 0 01-1-1v-6a1 1 0 011-1h17a1 1 0 011 1v6a1 1 0 01-1 1h-2"/><path d="M6.5 14h11v6.5h-11z"/></svg>'
  };
  function permChips(cur, attr){
    return '<div class="acc-sites acc-perms">' + [['brain', A.pBrain, A.pBrainD], ['exams', A.pExams, A.pExamsD], ['elliott', A.pEw, A.pEwD], ['autowave', A.pAw, A.pAwD], ['docs', A.pPrint, A.pPrintD], ['classexam', A.pCx, A.pCxD]].map(function(x){
      return '<button type="button" class="acc-site acc-perm' + (cur[x[0]] ? ' on' : '') + '" ' + attr + '="' + x[0] + '"><i>' + PIC[x[0]] + '</i><b>' + esc(T(x[1])) + '</b><span>' + esc(T(x[2])) + '</span><em class="acc-tick"></em></button>';
    }).join('') + '</div><div class="acc-hint acc-exphint">' + esc(T(A.permHint)) + '</div>';
  }
  function permTag(a){ var p = permOf(a), L0 = { brain:A.pBrain, exams:A.pExams, elliott:A.pEw, autowave:A.pAw, docs:A.pPrint, classexam:A.pCx }; return PKEYS.map(function(k){ return p[k] ? '<em class="acc-tag p">' + esc(T(L0[k])) + '</em>' : ''; }).join(''); }
  var IC = {
    t:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M7 9l3 2.5L7 14M12 14h5M9 21h6"/></svg>',
    c:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19h16"/><path d="M7 15V9M7 7V5M12 16v-5M12 9V6M17 13V7M17 5V3"/><rect x="5.5" y="9" width="3" height="6" rx=".6"/><rect x="10.5" y="11" width="3" height="5" rx=".6"/><rect x="15.5" y="7" width="3" height="6" rx=".6"/></svg>',
    cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17M8 14h3"/></svg>',
    usr:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M18 8v6M15 11h6"/></svg>'
  };
  function siteChips(cur, attr){
    return '<div class="acc-sites">' + [['terminal', 't', A.siteT, A.siteTD], ['chart', 'c', A.siteC, A.siteCD]].map(function(x){
      return '<button type="button" class="acc-site' + (cur[x[0]] ? ' on' : '') + '" ' + attr + '="' + x[0] + '"><i>' + IC[x[1]] + '</i><b>' + esc(T(x[2])) + '</b><span>' + esc(T(x[3])) + '</span><em class="acc-tick"></em></button>';
    }).join('') + '</div>';
  }
  function expChips(cur, attr){
    return '<div class="acc-exps">' + [['0', A.expNone], ['7', A.d7], ['15', A.d15], ['30', A.d30], ['90', A.d90]].map(function(x){
      var on = x[0] === '0' ? !cur : cur === plusDays(+x[0]);
      return '<button type="button" class="acc-exp' + (on ? ' on' : '') + '" ' + attr + '="' + x[0] + '">' + esc(T(x[1])) + '</button>';
    }).join('') + '</div>';
  }
  function expTag(a){
    if(!a.expiresAt) return '';
    var n = daysLeft(a.expiresAt);
    return '<em class="acc-tag' + (n <= 3 ? ' warn' : '') + '">' + esc(n <= 0 ? T(A.today) : T(A.until) + ' ' + fmtD(a.expiresAt)) + '</em>';
  }
  function siteTag(a){ var s = siteOf(a); return (s.terminal ? '<em class="acc-tag t">TERMINAL</em>' : '') + (s.chart ? '<em class="acc-tag c">Chart</em>' : ''); }
  var adm = { list:null, busy:false, err:'', sel:'', q:'', made:null, role:'member', count:1, note:'', pw:null, delArm:'', copied:false,
    name:'', exp:'', sites:{ terminal:true, chart:true }, eexp:null, perms:pdef('member', 'member'), plan:'member', rank:'free', fold:false, efold:false, grp:'all', reveal:{} };
  function akey(){ try { return sessionStorage.getItem(ADMIN_KEY_STORAGE) || ''; } catch(e){ return ''; } }
  function fmt(ms){ if(!ms) return T(A.never); try { return new Date(ms).toLocaleString(L() === 'th' ? 'th-TH' : 'en-GB', { year:'numeric', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' }); } catch(e){ return ''; } }

  function admLoad(){
    var k = akey(); if(!k){ admPaint(1); return; }
    adm.busy = true; admPaint(1);
    fetch(WORKER_BASE + '/api/admin/accounts/list', { headers:{ 'X-Admin-Key':k } })
      .then(function(r){ if(r.status === 404) return { __old:true }; return r.json(); })
      .then(function(j){ adm.busy = false; if(j && j.__old){ adm.err = T(A.oldWorker); adm.list = []; } else { adm.err = ''; adm.list = (j && j.accounts) || []; } admPaint(1); })
      .catch(function(){ adm.busy = false; adm.err = T(A.oldWorker); admPaint(1); });
  }
  function admSel(){ var r = null; (adm.list || []).forEach(function(a){ if(a.username === adm.sel) r = a; }); return r; }
  function upd(body){
    adm.busy = true; admPaint(1);
    return post('/api/admin/accounts/update', body, akey()).then(function(j){
      adm.busy = false;
      if(j && j.ok){
        if(j.deleted){ adm.list = adm.list.filter(function(a){ return a.username !== j.deleted; }); adm.sel = ''; }
        else if(j.account){ adm.list = adm.list.map(function(a){ return a.username === j.account.username ? j.account : a; }); }
        if(j.password) adm.pw = { u:body.username, p:j.password };
      } else adm.err = (j && j.__status === 404) ? T(A.oldWorker) : 'Error';
      admPaint(1);
    });
  }
  function leftHTML(){
    var h = '<div class="acc-box"><div class="acc-bh">' + esc(T(A.create)) + '</div>' +
      (newWorker() ? '<div class="acc-bh">' + esc(T(RT.h)) + '</div>' + rankChips(adm.rank, 'data-acc-nrank') + '<details class="acc-more"' + (adm.fold ? ' open' : '') + '><summary>' + esc(T(RT.more)) + '</summary>' : '') +
      '<div class="acc-roles">' + ROLES.map(function(r){ return '<button type="button" class="acc-chip r-' + r + (adm.role === r ? ' on' : '') + '" data-acc-role="' + r + '"><b>' + esc(T(A.roles[r])) + '</b><span>' + esc(T(A.roleD[r])) + '</span></button>'; }).join('') + '</div>' +
      (adm.role === 'member' ? '<div class="acc-bh">' + esc(T(A.plan)) + '</div>' + planChips(adm.plan, 'data-acc-nplan') : '') +
      (newWorker() ? '<div class="acc-bh">' + esc(T(A.perms)) + '</div>' + permChips(adm.perms, 'data-acc-nperm') + '</details>' : '') +
      '<div class="acc-row"><label><span>' + esc(T(A.count)) + '</span><input type="number" min="1" max="30" value="' + adm.count + '" data-acc-in="count"></label>' +
      '<label class="grow"><span>' + esc(T(A.note)) + '</span><input type="text" maxlength="60" value="' + esc(adm.note) + '" data-acc-in="note"></label></div>' +
      '<div class="acc-row"><label class="grow"><span>' + esc(T(A.nameNew)) + '</span><input type="text" maxlength="60" placeholder="' + esc(T(A.namePh)) + '" value="' + esc(adm.name) + '" data-acc-in="name"' + (adm.count > 1 ? ' disabled' : '') + '></label></div>' +
      (newWorker() ? '' : '<div class="acc-bh">' + esc(T(A.perms)) + '</div>' + permChips(adm.perms, 'data-acc-nperm')) +
      '<div class="acc-bh">' + esc(T(A.sites)) + '</div>' + siteChips(adm.sites, 'data-acc-nsite') +
      '<div class="acc-bh">' + esc(T(A.exp)) + '</div>' + expChips(adm.exp, 'data-acc-nexp') +
      '<div class="acc-row acc-daterow"><i class="acc-ci">' + IC.cal + '</i><input type="date" min="' + plusDays(0) + '" value="' + esc(adm.exp) + '" data-acc-in="exp"></div>' +
      '<div class="acc-hint acc-exphint">' + esc(T(A.expHint)) + '</div>' +
      '<button type="button" class="acc-btn" data-acc-act="create"' + (adm.busy ? ' disabled' : '') + '>' + IC.usr + '<span>' + esc(T(A.go)) + '</span></button>';
    if(adm.made && adm.made.length){
      h += '<div class="acc-made"><div class="acc-bh">' + esc(T(A.newT)) + '</div>' + adm.made.map(function(m){ return '<div class="acc-cred"><code>' + esc(m.username) + '</code><code>' + esc(m.password) + '</code><em>' + esc(T(A.roles[m.role] || A.roles.member)) + (m.displayName ? ' · ' + esc(m.displayName) : '') + '</em>' + planTag(m) + siteTag(m) + permTag(m) + expTag(m) + '</div>'; }).join('') +
        '<div class="acc-hint">' + esc(T(A.how)) + '</div>' +
        '<button type="button" class="acc-mini" data-acc-act="copy">' + esc(T(adm.copied ? A.copied : A.copy)) + '</button></div>';
    }
    var all = adm.list || [], cnt = { all:all.length, member:0, reviewer:0, editor:0 };
    all.forEach(function(a){ cnt[roleKey(a.role)]++; });
    h += '</div><div class="acc-box"><div class="acc-bh">' + esc(T(A.list)) + ' <small>' + (adm.list ? adm.list.length : '…') + '</small></div>' +
      '<div class="acc-grps">' + ['all'].concat(ROLES).map(function(g){ return '<button type="button" class="acc-grp g-' + g + (adm.grp === g ? ' on' : '') + '" data-acc-grp="' + g + '">' + esc(T(g === 'all' ? A.gAll : A.roles[g])) + '<b>' + cnt[g] + '</b></button>'; }).join('') + '</div>' +
      '<input type="text" class="acc-search" placeholder="' + esc(T(A.search)) + '" value="' + esc(adm.q) + '" data-acc-in="q"><div class="acc-list">';
    var q = adm.q.trim().toLowerCase();
    var list = all.filter(function(a){ return (adm.grp === 'all' || roleKey(a.role) === adm.grp) && (!q || (a.username + ' ' + a.displayName + ' ' + a.note + ' ' + (a.email || '') + ' ' + a.role + ' ' + planOf(a) + ' ' + T(A.plans[planOf(a)])).toLowerCase().indexOf(q) !== -1); });
    function li(a){
      return '<button type="button" class="acc-li r-' + roleKey(a.role) + (a.username === adm.sel ? ' on' : '') + (a.disabled ? ' off' : '') + '" data-acc-sel="' + esc(a.username) + '"><b>' + esc(a.displayName || T(A.noName)) + '</b>' +
        '<span><code>' + esc(a.username) + '</code> · ' + esc(T(A.roles[a.role] || A.roles.member)) + (a.disabled ? ' · ' + esc(T(A.off)) : '') + '</span>' +
        (a.note ? '<span class="acc-note">' + esc(T(A.myNote)) + ': ' + esc(a.note) + '</span>' : '') +
        (a.email ? '<span class="acc-note">' + esc(a.email) + '</span>' : '') +
        '<span class="acc-tags">' + ('rank' in a && roleKey(a.role) === 'member' ? '<em class="acc-tag rank k-' + a.rank + '">' + esc(rankName(a.rank)) + '</em>' : '') + viaTag(a) + (RPLAN[a.rank] === planOf(a) ? '' : planTag(a)) + siteTag(a) + permTag(a) + expTag(a) + '</span></button>';
    }
    if(!list.length) h += '<div class="acc-empty">' + esc(T(adm.list && adm.list.length ? A.gNone : A.none)) + '</div>';
    else if(adm.grp === 'all' && !q) ROLES.forEach(function(g){
      var part = list.filter(function(a){ return roleKey(a.role) === g; });
      if(part.length) h += '<div class="acc-gh g-' + g + '">' + esc(T(A.roles[g])) + ' <small>' + part.length + '</small></div>' + part.map(li).join('');
    });
    else h += list.map(li).join('');
    return h + '</div></div>';
  }
  var EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.6A10.8 10.8 0 0 1 12 5.5C18.4 5.5 22 12 22 12a17 17 0 0 1-3.2 3.9M6.6 6.6C3.8 8.3 2 12 2 12s3.6 6.5 10 6.5a9.7 9.7 0 0 0 4.4-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  var COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>';
  function credHTML(a){
    var r = adm.reveal[a.username], shown = r && r.pw;
    return '<div class="acc-credc"><div class="acc-bh">' + esc(T(A.cred)) + '</div>' +
      '<div class="acc-crow"><span>' + esc(T(A.user)) + '</span><code>' + esc(a.username) + '</code><button type="button" class="acc-ib" data-acc-copy="' + esc(a.username) + '" title="' + esc(T(A.copy1)) + '">' + COPY + '</button></div>' +
      '<div class="acc-crow"><span>' + esc(T(A.pass)) + '</span><code>' + (shown ? esc(r.pw) : '••••••••••') + '</code>' +
        '<button type="button" class="acc-ib" data-acc-act="reveal" title="' + esc(T(shown ? A.hide : A.show)) + '">' + (shown ? EYE_OFF : EYE) + '</button>' +
        (shown ? '<button type="button" class="acc-ib" data-acc-copy="' + esc(r.pw) + '" title="' + esc(T(A.copy1)) + '">' + COPY + '</button>' : '') + '</div>' +
      (r && r.err ? '<div class="acc-hint acc-exphint">' + esc(T(r.err === 'not_saved' ? A.pwNone : A.pwErr)) + '</div>' : '') + '</div>';
  }
  function typesHTML(){
    var all = adm.list || [];
    function names(role){
      var l = all.filter(function(a){ return roleKey(a.role) === role; });
      return '<div class="acc-tnames">' + l.slice(0, 6).map(function(a){ return '<button type="button" class="acc-tn" data-acc-sel="' + esc(a.username) + '">' + esc(a.displayName || a.username) + (a.note ? '<i>' + esc(a.note) + '</i>' : '') + '</button>'; }).join('') +
        (l.length > 6 ? '<button type="button" class="acc-tn more" data-acc-grp="' + role + '">' + esc(fill(A.tMore, { n:l.length - 6 })) + '</button>' : '') + '</div>';
    }
    function card(cls, ic, title, n, desc, tab, extra){
      return '<div class="acc-tc ' + cls + '"><div class="acc-tch"><i>' + ic + '</i><b>' + esc(title) + '</b>' + (n === null ? '' : '<em>' + n + '</em>') + '</div>' +
        '<p>' + esc(desc) + '</p>' + (tab ? '<div class="acc-tt">' + esc(T(A.tTab)) + ': <b>' + esc(tab) + '</b></div>' : '') + (extra || '') + '</div>';
    }
    var cnt = { member:0, reviewer:0, editor:0 }; all.forEach(function(a){ cnt[roleKey(a.role)]++; });
    return '<div class="acc-box acc-types"><div class="acc-bh">' + esc(T(A.tH)) + '</div><div class="acc-hint" style="margin:-2px 0 10px">' + esc(T(A.tS)) + '</div>' +
      card('t-admin', PIC.docs.replace(/<path[^]*$/, '') + '<path d="M12 2.8l7.5 3v5.6c0 4.7-3.2 8.3-7.5 9.8-4.3-1.5-7.5-5.1-7.5-9.8V5.8l7.5-3z"/><path d="M8.8 12l2.2 2.2 4.4-4.6"/></svg>', T(A.tAdmin), null, T(A.tAdminD), T(A.tAdmin), '') +
      card('t-member', IC.usr, T(A.roles.member), cnt.member, T(A.tMemberD), T({ en:'Member', th:'สมาชิก' }), names('member')) +
      card('t-reviewer', PIC.exams, T(A.roles.reviewer), cnt.reviewer, T(A.tRevD), T({ en:'Reviewer', th:'ผู้ประเมิน' }), '<div class="acc-tt">' + esc(T(A.tRe)) + '</div>' + names('reviewer')) +
      card('t-editor', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.2-4.6L15.6 5a2.1 2.1 0 0 1 3 0l.4.4a2.1 2.1 0 0 1 0 3L8.6 18.8 4 20z"/><path d="M13.5 7l3.5 3.5"/></svg>', T(A.roles.editor), cnt.editor, T(A.tEdD), 'Editor', '<div class="acc-tt">' + esc(T(A.tRe)) + '</div>' + names('editor')) +
      card('t-line', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5c-5 0-9 3.2-9 7.2 0 3.6 3.2 6.6 7.5 7.1l-.4 2.7c-.1.5.4.8.8.6 2.9-1.6 6.5-4.2 8.2-6.6 1.2-1.4 1.9-2.6 1.9-3.8 0-4-4-7.2-9-7.2z"/></svg>', 'LINE · Telegram', null, T(A.tLineD), 'LINE / Telegram', '') +
      '</div>';
  }
  function rightHTML(){
    var a = admSel();
    if(!a) return '<div class="acc-box acc-pick">' + esc(T(A.pick)) + '</div>';
    var h = '<div class="acc-box"><div class="acc-dh"><div class="acc-ava">' + esc((a.displayName || a.username).slice(0, 1).toUpperCase()) + '</div><div><b>' + esc(a.displayName || T(A.noName)) + '</b><code>' + esc(a.username) + '</code></div></div>' +
      '<div class="acc-meta"><span>' + esc(T(A.created)) + ': ' + esc(fmt(a.createdAt)) + '</span><span>' + esc(T(A.last)) + ': ' + esc(fmt(a.lastLoginAt)) + '</span></div>' +
      credHTML(a) +
      '<div class="acc-life' + (a.expiresAt && daysLeft(a.expiresAt) <= 3 ? ' warn' : '') + '"><i>' + IC.cal + '</i><div><b>' + esc(a.expiresAt ? T(A.until) + ' ' + fmtD(a.expiresAt) : T(A.noEnd)) + '</b><span>' +
        esc(a.expiresAt ? (daysLeft(a.expiresAt) <= 0 ? T(A.today) : T(A.left).replace('{n}', daysLeft(a.expiresAt))) : T(A.expHint)) + '</span></div></div>' +
      ('rank' in a ? '<div class="acc-bh">' + esc(T(RT.h)) + '</div>' + rankChips(a.rank, 'data-acc-erank') + '<details class="acc-more"' + (adm.efold || (RPLAN[a.rank] && RPLAN[a.rank] !== planOf(a)) ? ' open' : '') + ' data-acc-fold="e"><summary>' + esc(T(RT.more)) + '</summary>' : '') +
      (roleKey(a.role) === 'member' ? '<div class="acc-bh">' + esc(T(A.plan)) + '</div>' + planChips(planOf(a), 'data-acc-eplan') : '') +
      '<div class="acc-bh">' + esc(T(A.perms)) + '</div>' + permChips(permOf(a), 'data-acc-eperm') + ('rank' in a ? '</details>' : '') +
      '<div class="acc-bh">' + esc(T(A.sites)) + '</div>' + siteChips(siteOf(a), 'data-acc-esite') +
      '<div class="acc-bh">' + esc(T(A.exp)) + '</div>' + expChips(adm.eexp !== null ? adm.eexp : (a.expiresAt ? ymd(a.expiresAt) : ''), 'data-acc-eexp') +
      '<div class="acc-row acc-daterow"><i class="acc-ci">' + IC.cal + '</i><input type="date" min="' + plusDays(0) + '" value="' + esc(adm.eexp !== null ? adm.eexp : (a.expiresAt ? ymd(a.expiresAt) : '')) + '" data-acc-in="eexp"><button type="button" class="acc-mini" data-acc-act="saveexp">' + esc(T(A.setExp)) + '</button></div>' +
      ('rank' in a ? '' : '<div class="acc-bh">' + esc(T(A.role)) + '</div><div class="acc-roles">' + ROLES.map(function(r){ return '<button type="button" class="acc-chip r-' + r + (roleKey(a.role) === r ? ' on' : '') + '" data-acc-setrole="' + r + '"><b>' + esc(T(A.roles[r])) + '</b><span>' + esc(T(A.roleD[r])) + '</span></button>'; }).join('') + '</div>') +
      '<div class="acc-bh">' + esc(T(A.dname)) + '</div><div class="acc-row"><input type="text" class="grow" maxlength="60" value="' + esc(a.displayName) + '" data-acc-dname="1"><button type="button" class="acc-mini" data-acc-act="savename">' + esc(T(A.save)) + '</button></div>' +
      '<button type="button" class="acc-link" data-acc-act="clearname">' + esc(T(A.clearName)) + '</button>' +
      '<div class="acc-bh">' + esc(T(A.note)) + '</div><div class="acc-row"><input type="text" class="grow" maxlength="60" value="' + esc(a.note) + '" data-acc-note="1"><button type="button" class="acc-mini" data-acc-act="savenote">' + esc(T(A.save)) + '</button></div>' +
      (a.via && RT.via[a.via] ? '<div class="acc-bh">' + esc(T(RT.self)) + '</div><div class="acc-hint">' + RT.via[a.via] + (a.email ? ' · ' + esc(a.email) : '') + '</div>' : '') +
      '<div class="acc-actions"><button type="button" class="acc-btn ghost" data-acc-act="reset">' + esc(T(A.reset)) + '</button>' +
      '<button type="button" class="acc-btn ghost" data-acc-act="toggle">' + esc(T(a.disabled ? A.enable : A.disable)) + '</button>' +
      '<button type="button" class="acc-btn danger" data-acc-act="delete">' + esc(T(A.del)) + '</button></div>';
    if(adm.pw && adm.pw.u === a.username) h += '<div class="acc-made"><div class="acc-bh">' + esc(T(A.newPw)) + '</div><div class="acc-cred"><code>' + esc(a.username) + '</code><code>' + esc(adm.pw.p) + '</code></div></div>';
    return h + '</div>';
  }
  var host = null;
  function admPaint(force){
    var cu = document.getElementById('connectedusers');
    if(!cu) return;
    var tier = ''; try { tier = window.__SPZ_TIER ? window.__SPZ_TIER() : ''; } catch(e){}
    if(!host || !cu.contains(host)){
      var body = cu.querySelector('[data-cu="body"]');
      if(!body) return;
      host = document.createElement('div'); host.className = 'acc-wrap';
      body.parentNode.insertBefore(host, body);
      host.addEventListener('click', onClick); host.addEventListener('input', onInput);
    }
    if(tier !== 'full'){ host.innerHTML = ''; return; }
    var a = document.activeElement;
    if(!force && a && host.contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName)) return;
    var keep = a && a.getAttribute && a.getAttribute('data-acc-in') === 'q' ? a.selectionStart : null;
    var inner;
    if(!akey()) inner = '<div class="acc-hint">' + esc(T(A.needKey)) + '</div>';
    else {
      if(adm.list === null && !adm.busy){ setTimeout(admLoad, 0); }
      inner = (adm.err ? '<div class="acc-err2">' + esc(adm.err) + '</div>' : '') + '<div class="acc-grid acc-g3"><div class="acc-left">' + leftHTML() + '</div><div class="acc-right">' + rightHTML() + '</div><div class="acc-side">' + typesHTML() + '</div></div>';
    }
    host.innerHTML = '<div class="acc-head"><h3>' + esc(T(A.h)) + '</h3><p>' + esc(T(A.lede)) + '</p></div>' + inner;
    if(keep !== null){ var qi = host.querySelector('[data-acc-in="q"]'); if(qi){ qi.focus(); try { qi.setSelectionRange(keep, keep); } catch(e){} } }
  }
  function onInput(ev){
    var t = ev.target, k = t.getAttribute('data-acc-in');
    if(k === 'count'){ var oc = adm.count; adm.count = Math.max(1, Math.min(30, parseInt(t.value, 10) || 1)); if((oc > 1) !== (adm.count > 1)){ var nm = host && host.querySelector('[data-acc-in="name"]'); if(nm) nm.disabled = adm.count > 1; } }
    else if(k === 'note') adm.note = t.value;
    else if(k === 'name') adm.name = t.value;
    else if(k === 'exp'){ adm.exp = t.value; admPaint(1); }
    else if(k === 'eexp'){ adm.eexp = t.value; }
    else if(k === 'q'){ adm.q = t.value; admPaint(1); }
  }
  function onClick(ev){
    var t = ev.target;
    var r = t.closest('[data-acc-role]'); if(r){ adm.role = r.getAttribute('data-acc-role'); adm.perms = pdef(adm.role, adm.plan); admPaint(1); return; }
    var nr2 = t.closest('[data-acc-nrank]'); if(nr2){ adm.rank = nr2.getAttribute('data-acc-nrank'); adm.role = RPLAN[adm.rank] ? 'member' : adm.rank; adm.plan = RPLAN[adm.rank] || 'member'; adm.perms = pdef(adm.role, adm.plan); admPaint(1); return; }
    var er2 = t.closest('[data-acc-erank]'); if(er2){ var rk = er2.getAttribute('data-acc-erank'), ac = admSel(); if(!ac || ac.rank === rk) return; ask(RT.sure, { u:uname(ac), r:rankName(rk) }).then(function(ok){ if(ok) upd({ username:adm.sel, rank:rk }); }); return; }
    var sm = t.closest('.acc-more > summary'); if(sm){ var fo = !sm.parentNode.open; if(sm.parentNode.getAttribute('data-acc-fold') === 'e') adm.efold = fo; else adm.fold = fo; return; }
    var npl = t.closest('[data-acc-nplan]'); if(npl){ adm.plan = npl.getAttribute('data-acc-nplan'); adm.perms = pdef('member', adm.plan); admPaint(1); return; }
    var epl = t.closest('[data-acc-eplan]'); if(epl){ var pv = epl.getAttribute('data-acc-eplan');
      ask(A.cPlan, { u:uname(admSel()), p:T(A.plans[pv]) }).then(function(ok){ if(ok) upd({ username:adm.sel, plan:pv }); }); return; }
    var gp = t.closest('[data-acc-grp]'); if(gp){ adm.grp = gp.getAttribute('data-acc-grp'); admPaint(1); return; }
    var np = t.closest('[data-acc-nperm]'); if(np){ var kp = np.getAttribute('data-acc-nperm'); adm.perms[kp] = !adm.perms[kp]; admPaint(1); return; }
    var ep = t.closest('[data-acc-eperm]'); if(ep){ var cp = permOf(admSel()), kq = ep.getAttribute('data-acc-eperm'); cp[kq] = !cp[kq]; ask(A.cPerm, { u:uname(admSel()) }).then(function(ok){ if(ok) upd({ username:adm.sel, perms:cp }); }); return; }
    var cc = t.closest('[data-acc-copy]'); if(cc){ try { navigator.clipboard.writeText(cc.getAttribute('data-acc-copy')); } catch(e){} cc.classList.add('ok'); setTimeout(function(){ cc.classList.remove('ok'); }, 900); return; }
    var s = t.closest('[data-acc-sel]'); if(s){ adm.sel = s.getAttribute('data-acc-sel'); adm.delArm = ''; adm.pw = null; adm.eexp = null; admPaint(1); return; }
    var ns = t.closest('[data-acc-nsite]'); if(ns){ var k1 = ns.getAttribute('data-acc-nsite'); adm.sites[k1] = !adm.sites[k1]; if(!adm.sites.terminal && !adm.sites.chart) adm.sites[k1 === 'terminal' ? 'chart' : 'terminal'] = true; admPaint(1); return; }
    var ne = t.closest('[data-acc-nexp]'); if(ne){ var d1 = +ne.getAttribute('data-acc-nexp'); adm.exp = d1 ? plusDays(d1) : ''; admPaint(1); return; }
    var es = t.closest('[data-acc-esite]'); if(es){ var cur = siteOf(admSel()), k2 = es.getAttribute('data-acc-esite'); cur[k2] = !cur[k2]; if(!cur.terminal && !cur.chart) cur[k2 === 'terminal' ? 'chart' : 'terminal'] = true; ask(A.cSite, { u:uname(admSel()) }).then(function(ok){ if(ok) upd({ username:adm.sel, sites:cur }); }); return; }
    var ee = t.closest('[data-acc-eexp]'); if(ee){ var d2 = +ee.getAttribute('data-acc-eexp'), nx = d2 ? plusDays(d2) : ''; ask(A.cExp, { u:uname(admSel()) }).then(function(ok){ if(!ok) return; adm.eexp = nx; upd({ username:adm.sel, expiresAt: nx ? endOfDay(nx) : 0 }).then(function(){ adm.eexp = null; admPaint(1); }); }); return; }
    var sr = t.closest('[data-acc-setrole]'); if(sr){ var nr = sr.getAttribute('data-acc-setrole'); if(roleKey((admSel() || {}).role) === nr) return; ask(A.cRole, { u:uname(admSel()), r:T(A.roles[nr]) }).then(function(ok){ if(ok) upd(nr === 'member' ? { username:adm.sel, role:nr, plan:planOf(admSel()) } : { username:adm.sel, role:nr, perms:pdef(nr) }); }); return; }
    var b = t.closest('[data-acc-act]'); if(!b) return;
    var act = b.getAttribute('data-acc-act'), a = admSel();
    if(act === 'ranktable'){ table(); return; }
    if(act === 'create' && !b.__ok){
      ask(A.cCreate, { n:adm.count, r:newWorker() ? rankName(adm.rank) + (RPLAN[adm.rank] && RPLAN[adm.rank] !== adm.plan ? ' · ' + T(A.plans[adm.plan]) : '') : T(A.roles[adm.role]) + (adm.role === 'member' ? ' · ' + T(A.plans[adm.plan]) : '') }).then(function(ok){ if(ok){ b.__ok = 1; b.click(); b.__ok = 0; } });
      return;
    }
    if(act === 'create'){
      adm.busy = true; adm.made = null; adm.copied = false; admPaint(1);
      var nb = { count:adm.count, role:adm.role, plan: adm.role === 'member' ? adm.plan : '', note:adm.note, name: adm.count === 1 ? adm.name : '', sites:adm.sites, perms:adm.perms, expiresAt: adm.exp ? endOfDay(adm.exp) : 0 };
      var byRank = newWorker(), spec = byRank && RPLAN[adm.rank] && RPLAN[adm.rank] !== adm.plan ? adm.plan : '', dp = pdef(adm.role, adm.plan), hand = PKEYS.some(function(k){ return !!dp[k] !== !!adm.perms[k]; });
      if(byRank){ nb.rank = adm.rank; delete nb.role; delete nb.plan; if(!hand) delete nb.perms; }
      post('/api/admin/accounts/create', nb, akey()).then(function(j){
        /* a class student: Free on both sites, plus the class plan here */
        if(j && j.ok && spec) return Promise.all((j.created || []).map(function(m){ return post('/api/admin/accounts/update', hand ? { username:m.username, plan:spec, perms:adm.perms } : { username:m.username, plan:spec }, akey()); })).then(function(){ return j; });
        return j;
      }).then(function(j){
        adm.busy = false;
        if(j && j.ok){ adm.made = j.created; adm.list = null; adm.name = ''; admLoad(); }
        else { adm.err = (j && j.__status === 404) ? T(A.oldWorker) : 'Error'; admPaint(1); }
      });
    }
    else if(act === 'copy' && adm.made){
      var txt = adm.made.map(function(m){
        var s0 = siteOf(m), w = [];
        if(s0.terminal) w.push('SPACEZ TERMINAL  https://terminal.spacezblack.workers.dev');
        if(s0.chart) w.push('SPACEZ Chart  https://terminal.spacezblack.workers.dev/chart/');
        return (m.displayName ? m.displayName + '\n' : '') + T(A.user) + ': ' + m.username + '\n' + T(A.pass) + ': ' + m.password + '\n' + T(m.role === 'reviewer' ? A.copyHeadRev : A.copyHead) + '\n' + w.join('\n') +
          (m.expiresAt ? '\n' + T(A.until) + ' ' + fmtD(m.expiresAt) : '');
      }).join('\n\n');
      try { navigator.clipboard.writeText(txt); } catch(e){}
      adm.copied = true; admPaint(1);
    }
    else if(!a) return;
    else if(act === 'reveal'){
      var rv = adm.reveal[a.username];
      if(rv && rv.pw){ delete adm.reveal[a.username]; admPaint(1); return; }
      post('/api/admin/accounts/reveal', { username:a.username }, akey()).then(function(j){
        adm.reveal[a.username] = j && j.ok && j.password ? { pw:j.password } : { err:(j && j.error) || 'net' };
        admPaint(1);
        if(j && j.ok) setTimeout(function(){ if(adm.reveal[a.username] && adm.reveal[a.username].pw){ delete adm.reveal[a.username]; admPaint(0); } }, 60000);
      });
    }
    else if(act === 'savename'){ var dn = host.querySelector('[data-acc-dname]'), dv = dn ? dn.value : ''; ask(A.cSave, { u:uname(a) }).then(function(ok){ if(ok) upd({ username:a.username, displayName:dv }); }); }
    else if(act === 'saveexp'){ var ex = adm.eexp !== null ? adm.eexp : (a.expiresAt ? ymd(a.expiresAt) : ''); ask(A.cExp, { u:uname(a) }).then(function(ok){ if(ok) upd({ username:a.username, expiresAt: ex ? endOfDay(ex) : 0 }).then(function(){ adm.eexp = null; admPaint(1); }); }); }
    else if(act === 'savenote'){ var nt = host.querySelector('[data-acc-note]'), nv = nt ? nt.value : ''; ask(A.cSave, { u:uname(a) }).then(function(ok){ if(ok) upd({ username:a.username, note:nv }); }); }
    else if(act === 'clearname') ask(A.cSave, { u:uname(a) }).then(function(ok){ if(ok) upd({ username:a.username, clearName:true }); });
    else if(act === 'reset') ask(A.cReset, { u:uname(a) }, true).then(function(ok){ if(ok) upd({ username:a.username, resetPassword:true }).then(function(){ delete adm.reveal[a.username]; }); });
    else if(act === 'toggle') ask(a.disabled ? A.cOn : A.cOff, { u:uname(a) }, !a.disabled).then(function(ok){ if(ok) upd({ username:a.username, disabled:!a.disabled }); });
    else if(act === 'delete'){
      ask(A.cDel1, { u:uname(a) }, true).then(function(ok){
        if(!ok) return;
        return ask(A.cDel2, { u:uname(a) }, true).then(function(ok2){ if(ok2) upd({ username:a.username, delete:true }); });
      });
    }
  }

  /* 2026-12-02: the reviewer form and the official letter can pick an existing account or make a new one.
     Admin only (needs the admin key). A password is only ever known right after create / reset. */
  window.__SPZ_ACCADM = {
    ready:function(){ return !!akey() && (window.__SPZ_TIER ? window.__SPZ_TIER() === 'full' : false); },
    list:function(role){
      return fetch(WORKER_BASE + '/api/admin/accounts/list', { headers:{ 'X-Admin-Key':akey() } }).then(function(r){ return r.json(); })
        .then(function(j){ var a = (j && j.accounts) || []; return role ? a.filter(function(x){ return roleKey(x.role) === role; }) : a; })
        .catch(function(){ return []; });
    },
    create:function(o){
      o = o || {}; var role = roleKey(o.role || 'reviewer');
      return post('/api/admin/accounts/create', { count:1, role:role, note:o.note || '', name:o.name || '', perms:pdef(role), sites:{ terminal:true, chart:true } }, akey())
        .then(function(j){ adm.list = null; return j && j.ok && j.created && j.created[0] ? j.created[0] : null; });
    },
    reset:function(u){
      return post('/api/admin/accounts/update', { username:u, resetPassword:true }, akey()).then(function(j){ adm.list = null; return j && j.ok ? (j.password || '') : ''; });
    },
    reveal:function(u){ return post('/api/admin/accounts/reveal', { username:u }, akey()).then(function(j){ return j && j.ok ? (j.password || '') : ''; }); },
    roleLabel:function(r){ return T(A.roles[roleKey(r)]); }
  };

  /* 2026-12-02: account picker used by the reviewer form (part-95) and the official letter (part-98).
     Pick an existing reviewer account (its kept password is filled in) or make a new one. Admin only. */
  var PK = { list:null, busy:false, cb:{} };
  var PKT = {
    h:{ en:'Fill from a reviewer account', th:'ดึงจากบัญชีผู้ประเมิน' },
    pick:{ en:'Choose an account…', th:'เลือกบัญชีผู้ประเมิน…' },
    mk:{ en:'+ Make a new reviewer account', th:'+ สร้างบัญชีผู้ประเมินใหม่' },
    wait:{ en:'Working…', th:'กำลังดึงข้อมูล…' },
    ok:{ en:'Filled in.', th:'ใส่ให้แล้วค่ะ' },
    nopw:{ en:'Username filled in. This account has no kept password yet — reset it once in Connected Users.', th:'ใส่ชื่อผู้ใช้แล้ว · บัญชีนี้ยังไม่มีรหัสที่เก็บไว้ ให้รีเซ็ตรหัสครั้งเดียวในหน้าผู้ใช้ที่เชื่อมต่อ' },
    mkSure:{ en:'Make a new reviewer account now? It shows up in Connected Users.', th:'สร้างบัญชีผู้ประเมินใหม่ตอนนี้ใช่ไหมคะ บัญชีจะไปอยู่ในหน้าผู้ใช้ที่เชื่อมต่อ' },
    fail:{ en:'Could not reach the account system.', th:'ติดต่อระบบบัญชีไม่ได้' }
  };
  function pkOpts(){
    return '<option value="">' + esc(T(PKT.pick)) + '</option>' + (PK.list || []).map(function(a){
      return '<option value="' + esc(a.username) + '">' + esc((a.displayName || '—') + ' · ' + a.username + (a.note ? ' · ' + a.note : '')) + '</option>';
    }).join('');
  }
  function pkFill(){ document.querySelectorAll('[data-accpk-sel]').forEach(function(sel){ var v = sel.value; sel.innerHTML = pkOpts(); sel.value = v; }); }
  function pkLoad(){
    if(PK.busy || !window.__SPZ_ACCADM.ready()) return;
    PK.busy = true;
    window.__SPZ_ACCADM.list('reviewer').then(function(l){ PK.list = l; PK.busy = false; pkFill(); });
  }
  function pkMsg(box, k){ var m = box && box.querySelector('[data-accpk-msg]'); if(m) m.textContent = k ? T(PKT[k]) : ''; }
  window.__SPZ_ACCPICK = {
    html:function(key){
      if(!window.__SPZ_ACCADM.ready()) return '';
      if(!PK.list) setTimeout(pkLoad, 0);
      return '<div class="accpk" data-accpk="' + esc(key) + '"><div class="accpk-h">' + IC.usr + '<span>' + esc(T(PKT.h)) + '</span></div>' +
        '<div class="accpk-row"><select data-accpk-sel>' + pkOpts() + '</select><button type="button" data-accpk-new>' + esc(T(PKT.mk)) + '</button></div>' +
        '<div class="accpk-msg" data-accpk-msg></div></div>';
    },
    on:function(key, fn){ PK.cb[key] = fn; }
  };
  document.addEventListener('change', function(e){
    var sel = e.target && e.target.closest && e.target.closest('[data-accpk-sel]'); if(!sel) return;
    var box = sel.closest('[data-accpk]'), key = box.getAttribute('data-accpk'), u = sel.value, fn = PK.cb[key];
    if(!u || !fn) return;
    pkMsg(box, 'wait');
    window.__SPZ_ACCADM.reveal(u).then(function(pw){ fn(u, pw || ''); pkMsg(document.querySelector('[data-accpk="' + key + '"]'), pw ? 'ok' : 'nopw'); });
  });
  document.addEventListener('click', function(e){
    var b = e.target && e.target.closest && e.target.closest('[data-accpk-new]'); if(!b) return;
    var box = b.closest('[data-accpk]'), key = box.getAttribute('data-accpk'), fn = PK.cb[key];
    confirmBox(T(PKT.mkSure)).then(function(ok){
      if(!ok) return;
      pkMsg(box, 'wait');
      window.__SPZ_ACCADM.create({ role:'reviewer', note:T({ en:'from a ' + key, th:'สร้างจาก' + (key === 'letter' ? 'หนังสือราชการ' : 'แบบประเมิน') }) }).then(function(c){
        if(!c){ pkMsg(box, 'fail'); return; }
        PK.list = null; pkLoad();
        if(fn) fn(c.username, c.password || '');
        pkMsg(document.querySelector('[data-accpk="' + key + '"]'), 'ok');
      });
    });
  });

  /* ---------------------------------------------------------------- styles */
  var css = document.createElement('style');
  css.textContent =
    '.cag-acc{display:flex;flex-direction:column;gap:8px;margin:4px 0 12px;}' +
    '.cag-acc-h{font-size:12px;letter-spacing:.06em;color:var(--grey,#9aa3ad);text-transform:uppercase;}' +
    '.cag-acc{align-items:stretch;width:100%;align-self:stretch;}' +
    '.cag-acc .cag-acc-in{width:100% !important;max-width:none !important;box-sizing:border-box;text-align:left;letter-spacing:.04em;}' +
    '.cag-acc .cag-btn{width:100% !important;max-width:none !important;}' +
    '.cag-acc .cag-acc-in{background:#191a1d !important;color:#eef2f7 !important;border:1px solid #2a2d33 !important;}' +
    '.cag-acc-h{text-align:left;}' +
    '.acc-ranks{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:7px;margin:2px 0 6px}.acc-rank{--c:#9aa7ba;height:42px;padding:0 10px;border-radius:12px;border:1px solid color-mix(in srgb,var(--c) 34%,transparent);background:color-mix(in srgb,var(--c) 6%,transparent);color:inherit;font:700 13px/1.2 inherit;font-family:inherit;cursor:pointer}.acc-rank:hover{background:color-mix(in srgb,var(--c) 13%,transparent)}.acc-rank.on{border-color:var(--c);background:color-mix(in srgb,var(--c) 22%,transparent);box-shadow:inset 0 0 0 1px var(--c)}' +
    '.k-pro{--c:#38bfe3}.k-ultra{--c:#7d92ff}.k-elite{--c:#c57bff}.k-hole{--c:#ff9e3d}.k-reviewer{--c:#eeb54d}.k-editor{--c:#b06bff}.acc-tag.rank{--c:#9aa7ba;font-weight:800}.acc-tag.rank.k-pro{--c:#38bfe3}.acc-tag.rank.k-ultra{--c:#7d92ff}.acc-tag.rank.k-elite{--c:#c57bff}.acc-tag.rank.k-hole{--c:#ff9e3d}.acc-tag.rank{border-color:var(--c) !important}' +
    '.acc-more{margin:4px 0 10px}.acc-more > summary{cursor:pointer;font-weight:700;font-size:13px;padding:7px 0;color:inherit;opacity:.85}' +
    '.cag-acc-or{text-align:center;font-size:11.5px;color:var(--grey-dim,#6b6f66);margin-top:4px;}' +
    '.acc-modal{position:fixed;inset:0;z-index:100000;background:rgba(3,6,14,.78);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;}' +
    '.acc-card{width:min(420px,100%);background:linear-gradient(180deg,#0d1730,#070c19);border:1px solid rgba(25,211,255,.35);border-radius:18px;padding:24px;color:#e9f2ff;box-shadow:0 20px 60px rgba(0,0,0,.5),0 0 40px rgba(25,211,255,.12);}' +
    '.acc-badge{display:inline-block;font:700 11px/1 "IBM Plex Mono",monospace;letter-spacing:.3em;padding:6px 10px;border-radius:6px;color:#071022;background:linear-gradient(90deg,#19d3ff,#a6f000);}' +
    '.acc-card h3{margin:14px 0 6px;font-size:19px;} .acc-card p{margin:0 0 14px;font-size:13px;line-height:1.6;color:#b9c8e2;}' +
    '.acc-in{width:100%;box-sizing:border-box;padding:12px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#fff;font:inherit;font-size:15px;}' +
    '.acc-err{min-height:18px;margin:6px 0;font-size:12px;color:#ff6b75;}' +
    '.acc-go{width:100%;padding:12px;border:0;border-radius:12px;font:inherit;font-weight:700;cursor:pointer;color:#071022;background:linear-gradient(90deg,#19d3ff,#a6f000);}' +
    '.acc-wrap{margin:0 0 26px;}' +
    '.acc-head h3{margin:0 0 4px;font-size:18px;color:var(--white,#fff);} .acc-head p{margin:0 0 14px;font-size:13px;color:var(--grey,#9aa3ad);line-height:1.6;}' +
    '.acc-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:16px;align-items:start;}' +
    '@media(max-width:860px){.acc-grid{grid-template-columns:1fr;}}' +
    '.acc-box{border:1px solid var(--border-dim,rgba(255,255,255,.14));border-radius:14px;padding:14px;margin-bottom:14px;background:rgba(255,255,255,.02);}' +
    '.acc-bh{font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--grey,#9aa3ad);margin:10px 0 8px;} .acc-box > .acc-bh:first-child{margin-top:0;}' +
    '.acc-bh small{color:var(--neon,#ccff00);}' +
    '.acc-roles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;}' +
    '@media(max-width:520px){.acc-roles{grid-template-columns:1fr;}}' +
    '.acc-chip{all:unset;box-sizing:border-box;cursor:pointer;padding:9px 10px;border-radius:10px;border:1px solid var(--border-dim,rgba(255,255,255,.16));}' +
    '.acc-chip b{display:block;font-size:13px;color:var(--white,#fff);} .acc-chip span{display:block;font-size:11px;color:var(--grey,#9aa3ad);margin-top:3px;line-height:1.4;}' +
    '.acc-chip.on{border-color:var(--neon,#ccff00);background:rgba(204,255,0,.07);} .acc-chip.on b{color:var(--neon,#ccff00);}' +
    '.acc-row{display:flex;gap:8px;align-items:flex-end;margin-top:10px;} .acc-row .grow{flex:1;} .acc-row label{display:flex;flex-direction:column;gap:4px;font-size:11.5px;color:var(--grey,#9aa3ad);}' +
    '.acc-row input,.acc-search{box-sizing:border-box;width:100%;padding:10px 12px;border-radius:10px;border:1px solid var(--border-dim,rgba(255,255,255,.16));background:rgba(255,255,255,.05);color:var(--white,#fff);font:inherit;font-size:14px;}' +
    '.acc-row label:first-child input{width:80px;}' +
    '.acc-btn{all:unset;box-sizing:border-box;cursor:pointer;display:block;width:100%;text-align:center;margin-top:12px;padding:11px;border-radius:11px;font-weight:700;font-size:14px;color:#071022;background:var(--neon,#ccff00);}' +
    '.acc-btn[disabled]{opacity:.5;cursor:default;} .acc-btn.ghost{background:transparent;color:var(--white,#fff);border:1px solid var(--border-dim,rgba(255,255,255,.2));} .acc-btn.danger{background:transparent;color:#ff6b75;border:1px solid rgba(255,107,117,.5);}' +
    '.acc-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:6px;} .acc-actions .acc-btn{font-size:12.5px;padding:10px 6px;}' +
    '@media(max-width:520px){.acc-actions{grid-template-columns:1fr;}}' +
    '.acc-mini{all:unset;cursor:pointer;padding:9px 12px;border-radius:10px;border:1px solid var(--border-dim,rgba(255,255,255,.2));font-size:12.5px;color:var(--white,#fff);white-space:nowrap;}' +
    '.acc-link{all:unset;cursor:pointer;margin-top:6px;font-size:12px;color:var(--grey,#9aa3ad);text-decoration:underline;}' +
    '.acc-made{margin-top:12px;padding:12px;border-radius:12px;border:1px dashed var(--neon,#ccff00);background:rgba(204,255,0,.05);}' +
    '.acc-cred{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.06);}' +
    '.acc-cred code{font:600 14px "IBM Plex Mono",monospace;color:var(--white,#fff);background:rgba(255,255,255,.06);padding:4px 8px;border-radius:6px;letter-spacing:.06em;} .acc-cred em{font-style:normal;font-size:11.5px;color:var(--grey,#9aa3ad);}' +
    '.acc-list{display:flex;flex-direction:column;gap:6px;max-height:420px;overflow-y:auto;margin-top:8px;}' +
    '.acc-li{all:unset;box-sizing:border-box;cursor:pointer;padding:10px 12px;border-radius:10px;border:1px solid var(--border-dim,rgba(255,255,255,.12));}' +
    '.acc-li b{display:block;font-size:13.5px;color:var(--white,#fff);} .acc-li span{display:block;font-size:11.5px;color:var(--grey,#9aa3ad);margin-top:3px;} .acc-li code{font-family:"IBM Plex Mono",monospace;}' +
    '.acc-li.on{border-color:var(--neon,#ccff00);background:rgba(204,255,0,.06);} .acc-li.off{opacity:.55;}' +
    '.acc-empty,.acc-pick,.acc-hint{font-size:13px;color:var(--grey,#9aa3ad);} .acc-err2{margin-bottom:10px;padding:10px 12px;border-radius:10px;background:rgba(255,107,117,.1);color:#ff8a92;font-size:13px;}' +
    '.acc-dh{display:flex;gap:12px;align-items:center;} .acc-dh b{display:block;font-size:16px;color:var(--white,#fff);} .acc-dh code{font:600 12.5px "IBM Plex Mono",monospace;color:var(--grey,#9aa3ad);}' +
    '.acc-ava{width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:20px;color:#071022;background:linear-gradient(135deg,#19d3ff,#a6f000);}' +
    '.acc-meta{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:10px;font-size:11.5px;color:var(--grey,#9aa3ad);}' +
    'html[data-theme="light"] .acc-box{background:rgba(0,0,0,.02);}' +
    /* 2026-12-01: end date + sites + a cleaner look */
    '.acc-wrap{position:relative;}' +
    '.acc-head{position:relative;padding:18px 20px;margin-bottom:16px;border-radius:16px;border:1px solid rgba(120,160,255,.18);background:radial-gradient(120% 140% at 0% 0%,rgba(25,211,255,.10),transparent 55%),radial-gradient(120% 140% at 100% 100%,rgba(167,139,250,.10),transparent 55%),rgba(10,16,32,.55);}' +
    '.acc-head h3{background:linear-gradient(90deg,#9fdcff,#c4b5fd 55%,#f5c97a);-webkit-background-clip:text;background-clip:text;color:transparent;}' +
    '.acc-head p{margin:0;}' +
    '.acc-box{border-radius:16px;background:linear-gradient(180deg,rgba(255,255,255,.035),rgba(255,255,255,.012));box-shadow:0 1px 0 rgba(255,255,255,.04) inset;}' +
    '.acc-bh{display:flex;align-items:center;gap:8px;} .acc-bh::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,rgba(255,255,255,.12),transparent);}' +
    '.acc-sites{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}' +
    '.acc-site{all:unset;box-sizing:border-box;cursor:pointer;position:relative;display:grid;grid-template-columns:34px 1fr;column-gap:10px;align-items:center;padding:10px 12px;border-radius:12px;border:1px solid var(--border-dim,rgba(255,255,255,.14));transition:border-color .2s,background .2s;}' +
    '.acc-site i{grid-row:span 2;width:34px;height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.05);color:var(--grey,#9aa3ad);} .acc-site i svg{width:18px;height:18px;}' +
    '.acc-site b{font-size:13px;color:var(--white,#fff);} .acc-site span{font-size:11px;color:var(--grey,#9aa3ad);}' +
    '.acc-site .acc-tick{position:absolute;top:8px;right:8px;width:16px;height:16px;border-radius:50%;border:1.5px solid rgba(255,255,255,.25);}' +
    '.acc-site.on{border-color:rgba(25,211,255,.55);background:rgba(25,211,255,.07);} .acc-site.on i{color:#071022;background:linear-gradient(135deg,#19d3ff,#a78bfa);}' +
    '.acc-site.on .acc-tick{border-color:transparent;background:#19d3ff url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23071022%27 stroke-width=%273.2%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M5 12.5l4.5 4.5L19 7.5%27/%3E%3C/svg%3E") center/11px no-repeat;}' +
    '.acc-exps{display:flex;flex-wrap:wrap;gap:6px;}' +
    '.acc-exp{all:unset;cursor:pointer;padding:7px 12px;border-radius:999px;border:1px solid var(--border-dim,rgba(255,255,255,.16));font-size:12.5px;color:var(--white,#fff);}' +
    '.acc-exp.on{border-color:transparent;color:#071022;font-weight:700;background:linear-gradient(90deg,#9fdcff,#c4b5fd);}' +
    '.acc-daterow{align-items:center;} .acc-ci{display:flex;color:var(--grey,#9aa3ad);} .acc-ci svg{width:18px;height:18px;}' +
    '.acc-daterow input[type=date]{flex:1;max-width:220px;color-scheme:dark;}' +
    'html[data-theme="light"] .acc-daterow input[type=date]{color-scheme:light;}' +
    '.acc-exphint{margin-top:8px;font-size:11.5px;line-height:1.55;}' +
    '.acc-btn{display:flex;align-items:center;justify-content:center;gap:8px;} .acc-btn svg{width:18px;height:18px;}' +
    '.acc-tags{display:flex !important;flex-wrap:wrap;gap:4px;margin-top:6px !important;}' +
    '.acc-tag{font-style:normal;font-size:10.5px;font-weight:600;padding:2px 7px;border-radius:999px;border:1px solid rgba(255,255,255,.16);color:var(--grey,#9aa3ad);}' +
    '.acc-tag.t{color:#9fdcff;border-color:rgba(25,211,255,.35);} .acc-tag.c{color:#c4b5fd;border-color:rgba(167,139,250,.4);} .acc-tag.warn{color:#ffb4a2;border-color:rgba(255,120,90,.5);}' +
    '.acc-life{display:flex;gap:12px;align-items:center;margin-top:12px;padding:12px 14px;border-radius:12px;border:1px solid rgba(25,211,255,.25);background:rgba(25,211,255,.05);}' +
    '.acc-life i{display:flex;color:#9fdcff;} .acc-life i svg{width:22px;height:22px;} .acc-life b{display:block;font-size:14px;color:var(--white,#fff);} .acc-life span{display:block;font-size:11.5px;color:var(--grey,#9aa3ad);margin-top:2px;line-height:1.5;}' +
    '.acc-life.warn{border-color:rgba(255,120,90,.45);background:rgba(255,120,90,.07);} .acc-life.warn i{color:#ffb4a2;}' +
    '.acc-cred .acc-tag{margin-left:2px;}' +
    '.acc-row label.grow:first-child input{width:100%;}' +
    '@media(max-width:520px){.acc-sites{grid-template-columns:1fr;}}' +
    /* 2026-12-02: permission switches, groups, my-note line */
    '.acc-perms{grid-template-columns:1fr !important;} .acc-perm{grid-template-columns:34px 1fr;} .acc-perm.on{border-color:rgba(245,200,107,.55);background:rgba(245,200,107,.07);} .acc-perm.on i{background:linear-gradient(135deg,#fde68a,#f5c86b);}' +
    '.acc-perm.on .acc-tick{background-color:#f5c86b;}' +
    '@media(max-width:720px){.acc-perms{grid-template-columns:1fr;}}' +
    '.acc-roles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;} @media(max-width:520px){.acc-roles{grid-template-columns:1fr;}}' +
    '.acc-chip.r-reviewer.on{border-color:#f5c86b;background:rgba(245,200,107,.08);} .acc-chip.r-reviewer.on b{color:#f5c86b;}' +
    '.acc-chip.r-editor.on{border-color:#c58fff;background:rgba(197,143,255,.08);} .acc-chip.r-editor.on b{color:#c58fff;}' +
    '.acc-grps{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px;}' +
    '.acc-grp{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:7px;padding:6px 11px;border-radius:999px;border:1px solid var(--border-dim,rgba(255,255,255,.16));font-size:12.5px;color:var(--white,#fff);}' +
    '.acc-grp b{font:700 11px "IBM Plex Mono",monospace;padding:1px 7px;border-radius:999px;background:rgba(255,255,255,.08);}' +
    '.acc-grp.on{border-color:transparent;color:#071022;font-weight:700;background:linear-gradient(90deg,#9fdcff,#c4b5fd);} .acc-grp.on b{background:rgba(7,16,34,.15);}' +
    '.acc-grp.g-reviewer.on{background:linear-gradient(90deg,#fde68a,#f5c86b);} .acc-grp.g-editor.on{background:linear-gradient(90deg,#e9d5ff,#c58fff);}' +
    '.acc-gh{margin:8px 2px 2px;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--grey,#9aa3ad);} .acc-gh small{opacity:.7;}' +
    '.acc-gh.g-reviewer{color:#f5c86b;} .acc-gh.g-editor{color:#c58fff;} .acc-gh.g-member{color:#9fdcff;}' +
    '.acc-li{border-left-width:3px !important;} .acc-li.r-reviewer{border-left-color:rgba(245,200,107,.7) !important;} .acc-li.r-editor{border-left-color:rgba(197,143,255,.7) !important;} .acc-li.r-member{border-left-color:rgba(25,211,255,.55) !important;}' +
    '.acc-note{display:block;font-size:11.5px !important;color:#f5d58a !important;margin-top:3px;}' +
    '.acc-tag.p{color:#f5d58a;border-color:rgba(245,200,107,.4);}' +
    /* wider page: the account area uses the whole screen, account types on the right */
    'section#connectedusers{max-width:1720px !important;} #connectedusers .cx-wrap{max-width:1680px !important;}' +
    '.acc-g3{grid-template-columns:minmax(0,1fr) minmax(0,1.1fr) minmax(260px,.75fr);}' +
    '@media(max-width:1280px){.acc-g3{grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);} .acc-g3 .acc-side{grid-column:1 / -1;}}' +
    '@media(max-width:860px){.acc-g3{grid-template-columns:1fr;}}' +
    '.acc-side{position:sticky;top:120px;} @media(max-width:1280px){.acc-side{position:static;}}' +
    '.acc-types .acc-tc{position:relative;padding:12px 12px 10px;border-radius:14px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.02);margin-top:8px;}' +
    '.acc-types .acc-tc::before{content:"";position:absolute;left:0;top:10px;bottom:10px;width:3px;border-radius:3px;background:var(--tc,#9fdcff);}' +
    '.acc-tc.t-admin{--tc:#e2e8f0}.acc-tc.t-member{--tc:#19d3ff}.acc-tc.t-reviewer{--tc:#f5c86b}.acc-tc.t-editor{--tc:#c58fff}.acc-tc.t-line{--tc:#4ade80}' +
    '.acc-tch{display:flex;align-items:center;gap:9px;} .acc-tch i{display:flex;width:30px;height:30px;border-radius:9px;align-items:center;justify-content:center;color:#071022;background:var(--tc);} .acc-tch i svg{width:17px;height:17px;}' +
    '.acc-tch b{font-size:13.5px;color:var(--white,#fff);flex:1;} .acc-tch em{font:700 12px "IBM Plex Mono",monospace;font-style:normal;padding:2px 9px;border-radius:999px;background:rgba(255,255,255,.08);color:var(--white,#fff);}' +
    '.acc-tc p{margin:7px 0 4px;font-size:12px;line-height:1.55;color:var(--grey,#9aa3ad);} .acc-tt{font-size:11.5px;color:var(--grey,#9aa3ad);} .acc-tt b{color:var(--white,#fff);}' +
    '.acc-tnames{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px;}' +
    '.acc-tn{all:unset;cursor:pointer;font-size:11.5px;padding:4px 9px;border-radius:999px;border:1px solid rgba(255,255,255,.12);color:var(--white,#fff);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
    '.acc-tn i{font-style:normal;color:#f5d58a;margin-left:5px;opacity:.85;} .acc-tn:hover{border-color:var(--tc);} .acc-tn.more{color:var(--grey,#9aa3ad);}' +
    '.acc-credc{margin-top:12px;padding:10px 12px 8px;border-radius:12px;border:1px solid rgba(25,211,255,.22);background:rgba(25,211,255,.04);} .acc-credc .acc-bh{margin-top:0;}' +
    '.acc-crow{display:grid;grid-template-columns:84px minmax(0,1fr) auto auto;align-items:center;gap:8px;padding:5px 0;} .acc-crow span{font-size:11.5px;color:var(--grey,#9aa3ad);}' +
    '.acc-crow code{font:600 14px "IBM Plex Mono",monospace;letter-spacing:.06em;color:var(--white,#fff);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
    '.acc-ib{all:unset;cursor:pointer;display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9px;border:1px solid rgba(255,255,255,.14);color:var(--white,#fff);}' +
    '.acc-ib svg{width:16px;height:16px;} .acc-ib:hover{border-color:#19d3ff;color:#9fdcff;} .acc-ib.ok{border-color:#4ade80;color:#4ade80;}' +
    '.acc-cf .acc-badge{letter-spacing:0;font-family:inherit;font-size:12px;} .acc-cf .acc-card{width:min(400px,100%);} .acc-cf .acc-card.danger{border-color:rgba(255,107,117,.55);box-shadow:0 20px 60px rgba(0,0,0,.5),0 0 40px rgba(255,107,117,.15);}' +
    '.acc-cf .acc-card.danger .acc-badge{background:linear-gradient(90deg,#ff8a92,#f5c86b);}' +
    '.acc-cft{font-size:14.5px !important;color:#e9f2ff !important;line-height:1.6 !important;margin:14px 0 18px !important;}' +
    '.acc-cfb{display:grid;grid-template-columns:1fr 1fr;gap:10px;} .acc-cfb .acc-btn{margin-top:0;}' +
    '.acc-btn.danger.solid{background:#ff6b75;color:#1a0306;border-color:transparent;}' +
    '.accpk{margin:2px 0 10px;padding:10px 12px;border-radius:12px;border:1px solid rgba(245,200,107,.4);background:rgba(245,200,107,.06);}' +
    '.accpk-h{display:flex;align-items:center;gap:7px;font-size:12px;font-weight:700;color:#f5d58a;margin-bottom:7px;} .accpk-h svg{width:16px;height:16px;}' +
    '.accpk-row{display:flex;gap:8px;flex-wrap:wrap;} .accpk-row select{flex:1 1 200px;min-width:0;padding:9px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(0,0,0,.25);color:inherit;font:inherit;font-size:13px;}' +
    '.accpk-row button{all:unset;cursor:pointer;padding:9px 12px;border-radius:10px;font-size:12.5px;font-weight:700;color:#1b1406;background:linear-gradient(135deg,#ffe3a1,#f5c86b);}' +
    '.accpk-msg{min-height:14px;margin-top:6px;font-size:11.5px;color:var(--grey,#9aa3ad);}' +
    'html[data-theme="light"] .accpk-row select{background:#fff;color:#0f172a;}' +
    /* 2026-12-03: member plans */
    '.acc-plans{grid-template-columns:repeat(3,minmax(0,1fr)) !important;} @media(max-width:520px){.acc-plans{grid-template-columns:1fr 1fr !important;}}' +
    '.acc-plan{--pl:#19d3ff;} .acc-plan.pl-student{--pl:#34d399} .acc-plan.pl-elliott{--pl:#60a5fa} .acc-plan.pl-pro{--pl:#f5c86b} .acc-plan.pl-ultra{--pl:#f472b6} .acc-plan.pl-academy{--pl:#a78bfa}' +
    '.acc-plan.on{border-color:var(--pl) !important;background:rgba(255,255,255,.04) !important;box-shadow:inset 0 0 0 1px var(--pl);} .acc-plan.on b{color:var(--pl) !important;}' +
    '.acc-tag.pl{color:#9fdcff;border-color:rgba(25,211,255,.35);} .acc-tag.pl-student{color:#6ee7b7;border-color:rgba(52,211,153,.45);} .acc-tag.pl-elliott{color:#93c5fd;border-color:rgba(96,165,250,.45);}' +
    '.acc-tag.pl-pro{color:#f5d58a;border-color:rgba(245,200,107,.5);} .acc-tag.pl-ultra{color:#f9a8d4;border-color:rgba(244,114,182,.5);} .acc-tag.pl-academy{color:#c4b5fd;border-color:rgba(167,139,250,.5);}';
  (document.head || document.documentElement).appendChild(css);

  /* ------------------------------------------------------------------ boot */
  function boot(){
    check();
    var tries = 0;
    var iv = setInterval(function(){ if(document.getElementById('connectedusers')){ admPaint(0); clearInterval(iv); } else if(++tries > 60) clearInterval(iv); }, 500);
    new MutationObserver(function(){ admPaint(0); }).observe(document.documentElement, { attributes:true, attributeFilter:['lang'] });
    document.addEventListener('spz:tier', function(){ admPaint(0); });
    setInterval(function(){ if(location.hash === '#/connectedusers' && adm.list === null && !adm.busy && akey()) admPaint(0); }, 2000);
    window.addEventListener('hashchange', function(){ if(location.hash === '#/connectedusers'){ if(adm.list === null || !host) admPaint(1); else admLoad(); } });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(boot, 900); });
  else setTimeout(boot, 900);
})();
