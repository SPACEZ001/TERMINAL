/* ===========================================================================
   SPACEZ STOCK CLASSROOM v3 + ROOM CHOOSER (2026-12-25, owner's request: "two rooms to choose from — stocks (menus 01-07, free) or
   Elliott Wave (needs access) — and make the stock lessons easier to read").
   * Room chooser: window.__SPZ_ROOMS('stk'|'ew') = two cards on top of both classrooms' home pages.
   * Stock Classroom: one shell for its three tracks, the same one the Elliott room uses (part-103 make()):
       step 1  beginner course, 7 chapters  ids c-<route>   content: part-89 CH; each chapter still lives on its own menu page
       step 2  step-by-step, 6 levels       ids l-<lesson>  content: part-84
       step 3  lesson library by topic      ids sk-...      content: the public Worker lessons through part-65
     Every lesson is cut into numbered topics, read one at a time. Extra blocks that used to sit under a chapter (style test, the four
     kinds of stock, glossary, 13 signals, four markets, site tour) are moved into the chapter as topics; the same DOM nodes are reused,
     so the modules that own them keep working.
   * Ticks stay where they were: spz.course.v1 (chapters), spz.sks2 (levels); library ticks, last lesson, text size: spz.stkc.v1.
   =========================================================================== */
(function(){
  'use strict';
  var E = window.__SPZ_EW3; if(!E || !E.make || window.__SPZ_SK3) return;
  var K = E.kit, T = K.T, esc = K.esc, ic = K.ic, fill = K.fill;
  var CO = window.__SPZ_COURSE, SK = window.__SPZ_SK2; if(!CO || !CO.ch || !SK) return;
  function B(en, th){ return { en:en, th:th }; }
  function LIB(){ return window.__SPZ_STKLIB; }

  /* ---------------------------------------------------------------- room chooser */
  var RI = {
    stk:'<path d="M4 18.5h16"/><path d="M7 18.5v-6M12 18.5V8M17 18.5V4.5"/>',
    ew:'<path d="M2.5 18l4-7 3 4 4.5-10 3 6 4.5-6.5"/>',
    lock:'<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.4"/><path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5"/>',
    tour:'<circle cx="12" cy="12" r="8.6"/><path d="M15.4 8.6l-2 4.8-4.8 2 2-4.8z"/>'
  };
  function ri(k){ return '<svg class="ew3-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + RI[k] + '</svg>'; }
  var R = {
    h:B('What do you want to learn?', 'อยากเรียนอะไร'),
    stkT:B('Stock Classroom', 'ห้องเรียนหุ้น'), stkD:B('From zero: money, stocks, choosing, valuing, reading a chart', 'เริ่มจากศูนย์ เงิน หุ้น วิธีเลือก วิธีตีราคา และอ่านกราฟ'),
    ewT:B('Elliott Wave Classroom', 'ห้องเรียน Elliott Wave'), ewD:B('Count price waves, from the basics to real charts', 'นับคลื่นราคา ตั้งแต่พื้นฐานจนถึงอ่านกราฟจริง'),
    free:B('Free', 'เรียนฟรี'), need:B('Needs access', 'ต้องมีสิทธิ์'), ok:B('You have access', 'คุณมีสิทธิ์เรียน'), here:B('You are here', 'อยู่ห้องนี้')
  };
  function canEw(){ try { return !!(window.__SPZ_CAN && window.__SPZ_CAN('elliott')); } catch(e){ return false; } }
  function rooms(cur){
    var ok = canEw();
    function card(k, c, t, d, chip){ return '<a class="rm-c' + (k === cur ? ' on' : '') + '" href="#/' + (k === 'stk' ? 'stockclass' : 'elliott') + '" data-rm="' + k + '" style="--uc:' + c + '"' + (k === cur ? ' aria-current="page"' : '') + '><i>' + ri(k) + '</i><span><b>' + esc(T(t)) + '</b><small>' + esc(T(d)) + '</small></span>' + chip + '</a>'; }
    return '<div class="rm" role="navigation" aria-label="' + esc(T(R.h)) + '"><h3>' + esc(T(R.h)) + '</h3><div>' +
      card('stk', '#34d399', R.stkT, R.stkD, '<em class="free">' + ic('check') + esc(T(R.free)) + '</em>') +
      card('ew', '#22d3ee', R.ewT, R.ewD, ok ? '<em class="free">' + ic('check') + esc(T(R.ok)) + '</em>' : '<em class="need">' + ri('lock') + esc(T(R.need)) + '</em>') + '</div></div>';
  }
  window.__SPZ_ROOMS = rooms;

  /* ---------------------------------------------------------------- units */
  var A = K.ART;
  A.ladder = '<path class="g" d="M4 54H100"/><g class="k"><rect x="8" y="42" width="12" height="12" rx="2.5"/><rect x="26" y="34" width="12" height="20" rx="2.5"/><rect x="44" y="25" width="12" height="29" rx="2.5"/><rect class="o" x="62" y="16" width="12" height="38" rx="2.5"/><rect class="o" x="80" y="6" width="12" height="48" rx="2.5"/></g>';
  A.pay = '<circle cx="34" cy="32" r="22"/><path d="M34 32V10M34 32L52 45"/><path class="b" d="M66 40C76 40 74 22 88 22M82 15l7 7-7 7"/>';
  A.plan = '<path d="M8 50C26 50 24 28 44 28S62 46 80 40 92 14 92 14" stroke-dasharray="5 6"/><circle cx="8" cy="50" r="3.6"/><path class="b" d="M92 14V2h-14l4 4-4 4h14"/>';
  A.fair = '<path class="g" d="M4 34H102" stroke-dasharray="5 5"/><path d="M4 18C22 12 30 52 50 52S78 26 102 10"/><circle class="o" cx="50" cy="52" r="4"/>';
  A.nums = '<rect x="4" y="8" width="28" height="44" rx="7"/><rect class="b" x="38" y="8" width="28" height="44" rx="7"/><rect x="72" y="8" width="28" height="44" rx="7"/><path d="M12 22h12M12 32h12M12 41h7M80 22h12M80 32h7"/><path class="b" d="M46 22h12M46 32h12M46 41h5"/>';
  A.fork = '<path d="M6 30H34"/><path d="M34 30C52 30 48 9 70 9M34 30C52 30 52 23 70 23M34 30C52 30 52 38 70 38M34 30C52 30 48 52 70 52"/><circle cx="78" cy="9" r="5"/><circle class="b" cx="78" cy="23" r="5"/><circle cx="78" cy="38" r="5"/><circle class="b" cx="78" cy="52" r="5"/>';
  A.own = '<path d="M14 54V20L38 8V54M38 54V24H62V54M8 54H100"/><path class="b" d="M72 34h20v12H72z"/><path d="M21 28h9M21 38h9M46 34h8M46 44h8"/>';
  A.read = '<rect x="6" y="6" width="58" height="48" rx="8"/><path d="M14 42l12-12 9 7 20-20"/><circle class="b" cx="78" cy="32" r="13"/><path class="b" d="M88 42l11 11"/>';
  A.buy = '<rect x="8" y="4" width="34" height="52" rx="8"/><path d="M16 22h18M16 31h12"/><rect class="b" x="15" y="40" width="20" height="8" rx="4"/><path class="b" d="M58 30l10 10 24-26"/>';
  A.care = '<rect x="8" y="12" width="46" height="42" rx="8"/><path d="M8 25h46M20 6v11M42 6v11"/><path class="b" d="M22 38l7 7 13-14"/><path d="M68 52V34M80 52V24M92 52V14"/>';
  A.deep = '<path d="M4 44C16 44 18 16 32 16S48 44 62 44 78 16 100 12"/><path class="b" d="M4 30C20 30 24 38 40 38S66 22 100 34" stroke-dasharray="4 5"/>';
  A.pro = '<path class="g" d="M6 54H100M6 54V6"/><path d="M10 48C28 46 30 14 52 14S80 46 98 48"/><path class="b" d="M52 14V54" stroke-dasharray="4 4"/>';
  A.doc = '<path d="M22 4h36l14 14v38H22z"/><path d="M58 4v14h14M32 30h28M32 39h28M32 48h16"/>';
  A.scale = '<path d="M52 8V52M34 52H70M18 18H86"/><path d="M18 18L6 38H30zM86 18L74 38H98z"/><path class="b" d="M6 38a12 8 0 0024 0M74 38a12 8 0 0024 0"/>';
  A.globe = '<circle cx="52" cy="30" r="25"/><path class="b" d="M27 30H77M52 5c9 7 12 15 12 25s-3 18-12 25c-9-7-12-15-12-25S43 12 52 5z"/>';
  A.pie = '<circle cx="52" cy="30" r="25"/><path d="M52 30V5M52 30L74 42"/><path class="b" d="M52 30L33 46"/>';
  A.cases = '<rect x="4" y="16" width="42" height="36" rx="7"/><rect class="b" x="56" y="16" width="42" height="36" rx="7"/><path d="M12 42l9-9 7 5 10-13"/><path class="b" d="M64 26l9 9 7-5 10 13"/>';
  A.list = '<path d="M10 14l5 5 9-10M10 34l5 5 9-10"/><path class="b" d="M10 54l5 0"/><path d="M36 14H96M36 34H84M36 54H92"/>';

  var P1 = { c:'#34d399', part:1, t:B('Beginner course · 7 chapters', 'คอร์สมือใหม่ 7 บท'), n:'★', ids:CO.steps.map(function(s){ return 'c-' + s.r; }) };
  /* the seven chapters, one card each */
  var CARD = {
    stockclass:{ c:'#34d399', a:'ladder', d:B('Why money should work, and every kind of investment from calm to wild.', 'ทำไมต้องให้เงินทำงาน และการลงทุนทุกแบบ ตั้งแต่นิ่งไปจนถึงผันผวน') },
    basics:{ c:'#22d3ee', a:'pay', d:B('How the Thai market works, price gains and dividends, and opening an account.', 'ตลาดหุ้นไทยทำงานยังไง กำไรส่วนต่างกับปันผล และเปิดบัญชีทีละขั้น') },
    start:{ c:'#60a5fa', a:'plan', d:B('Safety net, goal, time and risk, then a short test to find your style.', 'เงินสำรอง เป้าหมาย เวลา ความเสี่ยง แล้วทำแบบทดสอบหาแนวลงทุน') },
    types:{ c:'#fbbf24', a:'fair', d:B('What a good business looks like, a price check with 3 numbers, and the 4 kinds of stock.', 'ดูธุรกิจดี เช็กราคาด้วยเลข 3 ตัว และหุ้น 4 ประเภท') },
    glossary:{ c:'#fb923c', a:'nums', d:B('P/E, ROE, D/E and friends, plus every term with an example.', 'P/E, ROE, D/E และเพื่อน ๆ พร้อมคำศัพท์ทุกตัวมีตัวอย่าง') },
    signals:{ c:'#f472b6', a:'candles', d:B('Candles, trend, support and resistance, averages, and 13 signals.', 'แท่งเทียน แนวโน้ม แนวรับแนวต้าน เส้นค่าเฉลี่ย และ 13 สัญญาณ') },
    guided:{ c:'#a78bfa', a:'fork', d:B('Stocks, forex, options and crypto side by side, and how to use this site.', 'หุ้น ฟอเร็กซ์ ออปชั่น คริปโตเทียบกัน และวิธีใช้เว็บนี้') }
  };
  var LA = { L1:'own', L2:'read', L3:'buy', L4:'care', L5:'deep', L6:'pro' };
  var LEVELS = SK.LV.map(function(lv, i){ return { c:lv.c, part:2, n:i + 1, art:LA[lv.id] || 'doc', lvId:lv.id, t:lv.t, d:lv.s, ids:lv.L.map(function(l){ return 'l-' + l.id; }) }; });
  var LIBU = [
    { c:'#38bdf8', art:'book', t:B('Before you start', 'ก่อนเริ่มลงทุน'), d:B('What to check first, how the market works, accounts and fees.', 'ต้องดูอะไรก่อน ตลาดทำงานยังไง บัญชีและค่าธรรมเนียม'), ids:['sk-overview', 'sk-start', 'sk-account'] },
    { c:'#34d399', art:'doc', t:B('Reading the business', 'อ่านพื้นฐานบริษัท'), d:B('How it makes money, the three statements, ratios and red flags.', 'บริษัททำเงินยังไง งบ 3 งบ อัตราส่วน และสัญญาณอันตราย'), ids:['sk-fund', 'sk-biz', 'sk-fs', 'sk-is', 'sk-bs', 'sk-cf', 'sk-ratio', 'sk-quality', 'sk-mgmt'] },
    { c:'#fbbf24', art:'scale', t:B('Cheap or expensive', 'ถูกหรือแพง'), d:B('P/E, P/BV, dividends, DCF and a margin of safety.', 'P/E, P/BV, ปันผล, DCF และส่วนเผื่อความปลอดภัย'), ids:['sk-val', 'sk-pe', 'sk-pbv', 'sk-div', 'sk-ev', 'sk-dcf', 'sk-peer', 'sk-mos'] },
    { c:'#60a5fa', art:'globe', t:B('The economy', 'เศรษฐกิจ'), d:B('Rates, inflation, growth, the cycle, currencies and Thailand.', 'ดอกเบี้ย เงินเฟ้อ การเติบโต วัฏจักร ค่าเงิน และเศรษฐกิจไทย'), ids:['sk-macro', 'sk-rates', 'sk-infl', 'sk-gdp', 'sk-cycle', 'sk-fx', 'sk-thai', 'sk-cal'] },
    { c:'#f472b6', art:'candles', t:B('Reading the market', 'อ่านตลาด'), d:B('Trend, support, candles, volume, indicators and money flow.', 'แนวโน้ม แนวรับ แท่งเทียน วอลุ่ม อินดิเคเตอร์ และกระแสเงิน'), ids:['sk-mkt', 'sk-trend', 'sk-sr', 'sk-candle', 'sk-vol', 'sk-ind', 'sk-breadth', 'sk-sent', 'sk-flow'] },
    { c:'#a78bfa', art:'pie', t:B('Portfolio and risk', 'พอร์ตและความเสี่ยง'), d:B('Spreading money, position size, DCA, psychology and a journal.', 'กระจายเงิน ขนาดการซื้อ DCA จิตวิทยา และบันทึกการลงทุน'), ids:['sk-port', 'sk-alloc', 'sk-size', 'sk-dca', 'sk-psych', 'sk-journal', 'sk-routine'] },
    { c:'#fb923c', art:'cases', t:B('Case studies', 'กรณีศึกษา'), d:B('Six made-up companies to think through.', 'บริษัทสมมติ 6 แบบ ให้ลองคิดตาม'), ids:['sk-case', 'sk-case-trap', 'sk-case-growth', 'sk-case-bank', 'sk-case-div', 'sk-case-cyc', 'sk-case-turn'] },
    { c:'#94a3b8', art:'list', t:B('Check, practise, look up', 'เช็กลิสต์ แบบฝึก และศัพท์'), d:B('A list before you buy or sell, practice questions and the stock glossary.', 'รายการเช็กก่อนซื้อขาย แบบฝึกหัด และศัพท์หุ้น'), ids:['sk-check', 'sk-practice', 'sk-glossary'] }
  ];
  LIBU.forEach(function(u, i){ u.part = 3; u.n = i + 1; });
  var UNITS = [P1].concat(LEVELS, LIBU);

  var X = {
    lede:B('Seven short chapters from zero, one topic at a time. Then practise level by level, or look up just the topic you need. For education only, not investment advice.', 'เริ่มจากศูนย์ด้วย 7 บทสั้น ๆ เรียนทีละหัวข้อ จบแล้วฝึกต่อทีละระดับ หรือค้นเฉพาะเรื่องที่อยากรู้ก็ได้ เพื่อการศึกษา ไม่ใช่คำแนะนำการลงทุน'),
    p1:B('Beginner course', 'คอร์สมือใหม่'), p1s:B('7 chapters. Start here if you know nothing yet', '7 บท เริ่มตรงนี้ถ้ายังไม่รู้อะไรเลย'),
    p2:B('Step by step', 'เรียนละเอียดทีละระดับ'), p2s:B('6 levels, short lessons with a picture, a calculator and a question', '6 ระดับ บทสั้น ๆ มีภาพ เครื่องคิดเลข และคำถามเช็กความเข้าใจ'),
    p3:B('Lesson library', 'คลังบทเรียน'), p3s:B('Look up one topic when you need it', 'ค้นเฉพาะเรื่องที่อยากรู้'),
    step:B('Step {n}', 'ขั้นที่ {n}'), ch:B('Chapter {n}', 'บทที่ {n}'), topicsN:B('{n} topics', '{n} หัวข้อ'), check:B('Quick check', 'เช็กความเข้าใจ'),
    site:B('Then try these pages on the site', 'เรียนจบแล้วลองเปิดหน้าเหล่านี้ในเว็บ'), tour:B('Tour the site for beginners', 'พาทัวร์เว็บสำหรับมือใหม่'), tourD:B('See where everything is before you start', 'ดูว่าอะไรอยู่ตรงไหนก่อนเริ่มใช้จริง')
  };
  /* topics made from the blocks that used to sit under a chapter: k, title, selectors of the page's own elements */
  var EXTRA = {
    basics:[{ k:'open', t:B('Open an account, step by step', 'เปิดบัญชีหุ้นทีละขั้น'), s:['.spzb-more'] }],
    start:[{ k:'test', t:B('Test: find your style', 'แบบทดสอบ หาแนวลงทุนของคุณ'), s:['.v8-panel', '.v8-result'] }],
    types:[{ k:'four', t:B('The 4 kinds of stock', 'หุ้น 4 ประเภท'), s:['.archetype-grid'] }, { k:'mix', t:B('When a stock is two kinds at once', 'หุ้นที่เป็นได้หลายประเภท'), s:['.overlap-intro', '.glossary-list'] }],
    glossary:[{ k:'terms', t:B('Every term, one at a time', 'คำศัพท์ทุกตัว กดดูทีละคำ'), s:['#spzNoteGloss', '.spzc-libh', '.ctl-rail', '.gl-shell'] }],
    signals:[{ k:'sig', t:B('The 13 signals', '13 สัญญาณบนกราฟ'), s:['.ctl-rail', '.gl-shell'] }],
    guided:[{ k:'mk', t:B('Meet the 4 markets', 'รู้จัก 4 ตลาด'), s:['#markets101'] }, { k:'tour', t:B('Site tour, 10 steps', 'พาใช้เว็บทีละขั้น 10 ขั้น'), s:['.spzg-tour', '.v8-note'] }]
  };
  var INTRO = { start:B('Four things to set first', '4 เรื่องที่ต้องตั้งก่อน'), signals:B('The four basics of a chart', '4 พื้นฐานของกราฟ'), guided:B('After you own your first stocks', 'หลังมีหุ้นตัวแรกแล้ว') };

  /* ---------------------------------------------------------------- lesson facts */
  function kind(id){ return id.slice(0, 2); }
  function stepOf(r){ return CO.steps.filter(function(s){ return s.r === r; })[0]; }
  function title(id){
    var k = kind(id), x;
    if(k === 'c-') return (x = stepOf(id.slice(2))) ? T(x.t) : '';
    if(k === 'l-') return (x = SK.get(id.slice(2))) ? T(x.t) : '';
    return LIB() ? LIB().title(id) : '';
  }
  function len(id){
    var k = kind(id);
    if(k === 'l-') return 1500;
    if(k === 'sk') return LIB() ? LIB().len(id) : 0;
    return 0;   /* chapters hold tests and explorers: they show their number of topics, not minutes */
  }
  function topicsOf(r){ var c = CO.ch[r], n = 0; try { n = (c.body().match(/<h3 class="spzc-h3"/g) || []).length; } catch(e){} return n + (INTRO[r] ? 1 : 0) + (EXTRA[r] || []).length + 1; }
  function isDone(id){ var k = kind(id), r = id.slice(2); return k === 'c-' ? CO.isDone(r) : k === 'l-' ? SK.isDone(r) : !!ROOM.state.done[id]; }
  function setDone(id, v){ var k = kind(id), r = id.slice(2); if(k === 'c-') CO.setDone(r, v); else if(k === 'l-') SK.setDone(r, v); else if(v) ROOM.state.done[id] = 1; else delete ROOM.state.done[id]; }
  var TREE = []; UNITS.forEach(function(u){ u.ids.forEach(function(id){ TREE.push({ id:id }); }); });
  function has(id){ return kind(id) !== 'sk' || !LIB() || LIB().has(id); }
  function base(id){ return { id:id, tree:TREE, has:has, title:title, len:len, badge:function(){ return ''; }, examToggle:'', ready:true }; }
  function unitName(x){ return fill(X.step, { n:x.u.part }) + ' · ' + T(x.u.part === 1 ? X.p1 : x.u.t); }

  var ROOM = E.make({
    key:'spz.stkc.v1', units:UNITS, isDone:isDone, setDone:setDone, unitName:unitName,
    others:function(P, x){ return P.U.filter(function(y){ return x.u.part === 3 ? y.u.part === 3 || y.u.part === 1 : y.u.part !== 3; }); },
    openHome:function(x){ ROOM.openUnit(x && x.u.part > 1 ? x.i : -1); openHome(x); },
    reset:function(){ CO.reset(); SK.reset(); },
    words:{ home:B('All lessons', 'ทุกบทเรียน'), other:B('Keep going in this room', 'เรียนต่อในห้องนี้') }
  });
  ROOM.view('lesson');

  /* ---------------------------------------------------------------- where things are */
  var view = 'home', lv = null, want = '', homeEl = null, last = null;
  function route(){ try { if(window.__spzNav && window.__spzNav.at) return window.__spzNav.at() || ''; } catch(e){} return (location.hash || '').replace(/^#\/?/, '').split(/[?&]/)[0]; }
  function sec(){ return document.getElementById('stockclass'); }
  function wrap(){ var s = sec(); return s && s.querySelector('.ewv-wrap'); }
  function box(r){ var s = document.getElementById(r); return s && s.querySelector('.spzc[data-ch="' + r + '"]'); }
  function fresh(root){ if(root && root.__ew3) root.__ew3.id = ''; }
  function isCh(r){ return !!CO.ch[r]; }

  function setView(v){ view = v; sync(); }
  /* show one of: home map, chapter 1, a level lesson, a library lesson */
  function sync(){
    var w = wrap(); if(!w) return;
    [].forEach.call(w.children, function(c){
      if(c.classList.contains('section-head')) return;
      var k = c === homeEl ? 'home' : c.classList.contains('spzc') ? 'ch' : c.id === 'skStart' ? 'lv' : c.classList.contains('spzc-hub') || c.classList.contains('spzc-nb') ? 'x' : 'lib';
      c.classList.remove('spzc-off'); c.classList.toggle('sk3-off', k !== view);
    });
    sec().classList.toggle('ew3-inles', view !== 'home');
  }
  function openHome(x){
    setView('home'); paintHome();
    if(route() !== 'stockclass'){ want = 'home'; location.hash = '#/stockclass'; }
    setTimeout(function(){
      var u = x && x.u.part > 1 && homeEl && homeEl.querySelector('[data-ew3-u="' + x.i + '"]');
      window.scrollTo(0, u ? Math.max(0, u.getBoundingClientRect().top + window.pageYOffset - 110) : 0);
    }, route() === 'stockclass' ? 0 : 120);
  }
  function go(id){
    if(!id) return;
    var k = kind(id), r = id.slice(2), to = 'stockclass';
    if(k === 'c-'){ fresh(box(r)); to = r; if(r === 'stockclass'){ setView('ch'); paintChapter(box(r)); } }
    else if(k === 'l-'){ lv = r; fresh(SK.root()); setView('lv'); paintLevel(SK.root()); }
    else { setView('lib'); var bd = sec() && sec().querySelector('[data-ewv="body"]'); fresh(bd); if(LIB()) LIB().open(id); }
    if(route() !== to){ want = to; location.hash = '#/' + to; setTimeout(function(){ onRoute(); window.scrollTo(0, 0); }, 60); }
    else window.scrollTo(0, 0);
  }

  /* ---------------------------------------------------------------- home map */
  function plan(){ return ROOM.plan(base('')); }
  function homeHTML(){
    var P = plan(), n = P.flat.length, d = ROOM.doneN(P.flat), p = n ? d / n : 0, S = ROOM.state;
    var nx = P.flat.filter(function(id){ return !isDone(id); })[0] || P.flat[0];
    if(S.last && P.flat.indexOf(S.last) >= 0 && !isDone(S.last)) nx = S.last;
    var isNew = !d && !S.last, nu = P.of(nx), c1 = kind(nx) === 'c-' ? CARD[nx.slice(2)].c : nu.u.c, W = ROOM.words;
    function head(k, t, s, ids){ var q = ROOM.doneN(ids); return '<div class="ew3-hh sk3-hh"><h3><em>' + esc(fill(X.step, { n:k })) + '</em>' + esc(T(t)) + '</h3><span>' + esc(T(s)) + '</span>' + (q ? '<b>' + q + ' / ' + ids.length + '</b>' : '') + '</div>'; }
    function ids(part){ var o = []; P.U.forEach(function(x){ if(x.u.part === part) o = o.concat(x.ids); }); return o; }
    function unit(x){
      var u = x.u, dn = ROOM.doneN(x.ids), full = x.ids.length && dn === x.ids.length, on = ROOM.openUnit() === x.i, m = ROOM.mins(base(''), x.ids);
      var road = u.lvId && (SK.road[u.lvId] || []);
      return '<div class="ew3-u' + (on ? ' on' : '') + '" style="--uc:' + u.c + '"><button type="button" class="ew3-ub" data-ew3-u="' + x.i + '" aria-expanded="' + on + '">' + K.art(u.art) +
        '<span class="ew3-un"><i>' + (full ? ic('check') : u.n) + '</i></span><b>' + esc(T(u.t)) + '</b><p>' + esc(T(u.d)) + '</p>' +
        '<span class="ew3-um"><span>' + esc(fill(W.lessons, { n:x.ids.length })) + (m ? ' · ' + esc(fill(W.min, { n:m })) : '') + '</span><span class="ew3-uo">' + (dn ? dn + '/' + x.ids.length : '') + ic('dn') + '</span></span>' +
        '<span class="ew3-bar"><u style="width:' + (x.ids.length ? Math.round(dn / x.ids.length * 100) : 0) + '%"></u></span></button>' +
        (on ? '<div class="ew3-ul">' + x.ids.map(function(id, j){ return ROOM.lessonBtn(base(''), id, j, false); }).join('') + '</div>' +
          (road && road.length ? '<div class="sk3-road"><span>' + esc(T(X.site)) + '</span>' + road.map(function(r){ return '<a href="#/' + r + '">' + esc(T(SK.go[r])) + '</a>'; }).join('') + '</div>' : '') : '') + '</div>';
    }
    return '<div class="ew3 ew3-home sk3-home">' + rooms('stk') +
      '<div class="ew3-hero" style="--uc:' + c1 + '"><div class="ew3-prog">' + K.ring(p) + '<b>' + Math.round(p * 100) + '%</b></div>' +
        '<div class="ew3-hm"><span>' + esc(unitName(nu)) + (nu.u.part === 1 ? ' · ' + esc(fill(X.ch, { n:nu.ids.indexOf(nx) + 1 })) : '') + '</span><b>' + esc(title(nx)) + '</b><small>' + esc(fill(W.prog, { a:d, b:n })) + '</small></div>' +
        '<button type="button" class="ew3-go" data-node="' + esc(nx) + '">' + ic('play') + '<span>' + esc(T(isNew ? W.start : W.cont)) + '</span></button></div>' +
      head(1, X.p1, X.p1s, ids(1)) + '<div class="ew3-units sk3-ch">' + P.U[0].ids.map(function(id, j){
        var r = id.slice(2), c = CARD[r], ok = isDone(id);
        return '<button type="button" class="ew3-u ew3-ub sk3-c' + (j ? '' : ' first') + '" data-node="' + id + '" style="--uc:' + c.c + '">' + K.art(c.a) + '<span class="ew3-un"><i>' + (ok ? ic('check') : j + 1) + '</i></span><b>' + esc(title(id)) + '</b><p>' + esc(T(c.d)) + '</p>' +
          '<span class="ew3-um"><span>' + esc(fill(X.topicsN, { n:topicsOf(r) })) + '</span><span class="ew3-uo">' + ic('r') + '</span></span></button>';
      }).join('') + '</div>' +
      head(2, X.p2, X.p2s, ids(2)) + '<div class="ew3-units">' + P.U.filter(function(x){ return x.u.part === 2; }).map(unit).join('') + '</div>' +
      head(3, X.p3, X.p3s, ids(3)) + '<div class="ew3-units sk3-lib">' + P.U.filter(function(x){ return x.u.part === 3; }).map(unit).join('') + '</div>' +
      '<button type="button" class="sk3-tour" data-sk3-tour><i>' + ri('tour') + '</i><span><b>' + esc(T(X.tour)) + '</b><small>' + esc(T(X.tourD)) + '</small></span>' + ic('r') + '</button>' +
      (d ? '<button type="button" class="ew3-reset" data-ew3="reset">' + esc(T(ROOM.resetArmed() ? W.resetQ : W.reset)) + '</button>' : '') + '</div>';
  }
  function paintHome(){ if(homeEl) homeEl.innerHTML = homeHTML(); }

  /* ---------------------------------------------------------------- chapter pages */
  function keepOf(s){ var k = s.querySelector(':scope > .sk3-keep'); if(!k){ k = document.createElement('div'); k.className = 'sk3-keep'; k.hidden = true; s.appendChild(k); } return k; }
  function match(s, sel, bx){ return [].filter.call(s.children, function(c){ return c !== bx && c.matches(sel); }).concat([].filter.call(keepOf(s).children, function(c){ return c.matches(sel); })); }
  function paintChapter(bx){
    if(!bx) return;
    var id = bx.getAttribute('data-ch'), s = document.getElementById(id), C = CO.ch[id]; if(!s || !C) return;
    wire(bx); s.classList.add('sk3-sec'); bx.classList.add('sk3');
    if(id !== 'stockclass') s.classList.add('ew3-inles');
    var kp = keepOf(s);
    [].forEach.call(bx.querySelectorAll('.sk3-ex'), function(w){ while(w.firstChild) kp.appendChild(w.firstChild); });
    if(id === 'stockclass' ? view !== 'ch' : route() !== id){ bx.innerHTML = ''; bx.__on = false; return; }   /* drawn when it is opened */
    bx.__on = true;
    var c = base('c-' + id); c.color = CARD[id].c;
    c.full = T(C.h).replace(/^(บทที่|Chapter)\s*\d+\s*[—–-]\s*/, ''); c.lede = T(C.lede); c.introT = INTRO[id] ? T(INTRO[id]) : '';
    c.body = function(){ return C.body() + '<h3 class="ew3-q">' + esc(T(X.check)) + '</h3>' + CO.quiz(C.q); };
    c.pre = function(body){
      var q = body.querySelector('.ew3-q');
      (EXTRA[id] || []).forEach(function(x){
        var els = []; x.s.forEach(function(sel){ els = els.concat(match(s, sel, bx)); });
        if(!els.length) return;
        var h = document.createElement('h3'), w = document.createElement('div');
        h.className = 'ew3-x'; h.textContent = T(x.t); w.className = 'sk3-ex sk3-ex-' + x.k + ' ew3-keep'; w.setAttribute('data-ew3-k', x.k);
        els.forEach(function(e){ w.appendChild(e); });
        body.insertBefore(h, q); body.insertBefore(w, q);
      });
    };
    bx.innerHTML = ROOM.html(c);
    ROOM.after(bx, c);
    [].forEach.call(bx.querySelectorAll('.spzc-svg'), function(sv){ if(sv.closest('.sk3-ex')) return; var w = document.createElement('div'); w.className = 'spzc-sw'; sv.parentNode.insertBefore(w, sv); w.appendChild(sv); });
    [].forEach.call(bx.querySelectorAll('.spzc-calc'), CO.calc);
  }
  /* blocks that another module adds a moment later (four markets, site tour) join the open chapter */
  function adopt(r){
    var bx = box(r), s = document.getElementById(r); if(!bx || !s || !bx.__on || !EXTRA[r]) return;
    var late = EXTRA[r].some(function(x){ return x.s.some(function(sel){ return [].some.call(s.children, function(c){ return c !== bx && c.matches(sel); }); }); });
    if(late) paintChapter(bx);
  }

  /* ---------------------------------------------------------------- level lessons + library */
  function paintLevel(root){
    if(!root) return; wire(root);
    if(view !== 'lv'){ root.innerHTML = ''; return; }
    if(!lv || !SK.get(lv)) lv = (SK.all.filter(function(l){ return !SK.isDone(l.id); })[0] || SK.all[0]).id;
    var c = base('l-' + lv); c.body = function(){ return SK.body(lv); };
    root.innerHTML = ROOM.html(c); ROOM.after(root, c);
  }
  function paintLib(bodyEl, x){
    var c = base(x.id); c.ready = x.ready; c.body = x.body;
    bodyEl.innerHTML = ROOM.html(c); ROOM.after(bodyEl, c);
  }
  var libN = -1;
  function libChanged(){ var n = LIB() && LIB().len('sk-overview'); if(n !== libN){ libN = n; if(view === 'home') paintHome(); } }

  /* ---------------------------------------------------------------- clicks */
  function api(root){ return { go:go, paint:function(){ if(root === homeEl) paintHome(); else if(root.id === 'skStart') paintLevel(root); else if(root.classList.contains('spzc')) paintChapter(root); else if(LIB()) LIB().repaint(); } }; }
  function clicked(ev, root){
    if(ROOM.click(ev, root, api(root))) return true;
    var t = ev.target.closest('[data-sk3-tour]'); if(t && root.contains(t)){ ev.stopPropagation(); SK.tour('main'); return true; }
    var n = ev.target.closest('[data-node]');
    if(n && root.contains(n) && (kind(n.getAttribute('data-node')) === 'c-' || kind(n.getAttribute('data-node')) === 'l-' || root === homeEl || n.closest('.ew3-side'))){ go(n.getAttribute('data-node')); return true; }
    return false;
  }
  function wire(root){ if(root.__sk3) return; root.__sk3 = 1; root.addEventListener('click', function(ev){ clicked(ev, root); }); }

  /* ---------------------------------------------------------------- route + start */
  function onRoute(){
    var r = route();
    if(r !== last){
      if(last && isCh(last) && last !== 'stockclass' && box(last)) paintChapter(box(last));   /* put its blocks away */
      if(last === 'stockclass' && r !== 'stockclass' && want !== 'stockclass'){ setView('home'); }
      last = r;
      if(r === 'stockclass'){ if(view === 'home') paintHome(); }
      else if(isCh(r) && box(r)){ fresh(box(r)); if(r === 'guided' && tourWanted()){ ROOM.want('tour'); } paintChapter(box(r)); }
      want = '';
    }
    else if(isCh(r) && r !== 'stockclass'){ var b = box(r); if(b && !b.__on) paintChapter(b); else adopt(r); }
  }
  /* the "guided mode" button and strip open the tour itself, not chapter 7 from the start */
  var tourAt = 0;
  document.addEventListener('click', function(e){ var a = e.target.closest && e.target.closest('[data-route-to="guided"],a[href="#/guided"]'); if(a && !a.closest('.np-item,.ew3,.spzq')) tourAt = Date.now(); }, true);
  function tourWanted(){ return Date.now() - tourAt < 2500; }

  function mount(){
    var w = wrap(); if(!w) return false;
    if(!homeEl){
      homeEl = document.createElement('div'); homeEl.className = 'sk3-h';
      var hd = w.querySelector('.section-head'); w.insertBefore(homeEl, hd ? hd.nextSibling : w.firstChild);
      wire(homeEl); sec().classList.add('sk3-sec');
      [].forEach.call(w.querySelectorAll('.spzc-hub,.spzc-nb'), function(x){ x.remove(); });
      new MutationObserver(sync).observe(w, { childList:true });
      paintHome(); sync();
      if(LIB()) LIB().repaint();
    }
    return !!SK.root();
  }
  window.__SPZ_SK3 = { view:function(){ return view; }, lede:X.lede, paintChapter:paintChapter, paintLevel:paintLevel, lib:paintLib, libChanged:libChanged, libClick:clicked, go:go, home:function(){ openHome(null); }, room:ROOM,
    pane:function(k){ if(k === 'levels') go('l-' + (SK.all.filter(function(l){ return !SK.isDone(l.id); })[0] || SK.all[0]).id); else if(k === 'topics'){ openHome(null); setTimeout(function(){ var e = homeEl && homeEl.querySelector('.sk3-lib'); if(e) window.scrollTo({ top:e.getBoundingClientRect().top + window.pageYOffset - 170, behavior:'smooth' }); }, 260); } else openHome(null); } };
  CO.repaint();
  var tries = 0, iv = setInterval(function(){ if(mount() || ++tries > 200){ clearInterval(iv); if(SK.root()) paintLevel(SK.root()); } }, 200);
  setInterval(function(){ if(homeEl) onRoute(); }, 260);
  window.addEventListener('hashchange', function(){ setTimeout(onRoute, 0); });
  new MutationObserver(function(){ paintHome(); }).observe(document.documentElement, { attributes:true, attributeFilter:['lang'] });
  ['spz:tier', 'spz:acc', 'spz:line'].forEach(function(n){ document.addEventListener(n, function(){ setTimeout(paintHome, 80); }); });
})();
