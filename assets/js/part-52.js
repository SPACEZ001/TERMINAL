
(function(){
  'use strict';
  if (window.__SPZ_MEMBERSHIP) return;

  function L(){ return document.documentElement.getAttribute('lang') === 'th' ? 'th' : 'en'; }
  function tx(o){ return o ? (o[L()] !== undefined ? o[L()] : o.en) : ''; }
  function esc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function el(t, c, h){ var e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }

  var ICON_FREE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.2-2.4"/></svg>';
  var ICON_MEMBER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>';
  var ICON_ULTRA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z"/></svg>';
  var ICON_OBSIDIAN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8l4-5h10l4 5-11 13L3 8z"/><path d="M3 8h18"/><path d="M9 3l3 5 3-5"/></svg>';
  var ICON_ACADEMY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 8l10 5 10-5-10-5z"/><path d="M6 10.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-5.5"/><path d="M22 8v6"/></svg>';
  var ICON_CRYPTO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.3c0-1.1.9-1.8 2.5-1.8s2.5.7 2.5 1.7c0 2.3-5 1-5 3.3 0 1 .9 1.7 2.5 1.7s2.5-.6 2.5-1.7"/><path d="M12 6.3v1.2M12 16.5v1.2"/></svg>';
  var ICON_STOCKS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V11"/><path d="M10 20V4"/><path d="M16 20v-8"/><path d="M20 20v-4"/></svg>';

  var DEV_IG_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/></svg>';
  var DEV_FB_ICON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14.5 8.5H17V5h-2.5C11.6 5 10 6.6 10 9.2V11H8v3.5h2V21h3.5v-6.5H16l.6-3.5h-3.1V9.4c0-.6.3-.9 1-.9z"/></svg>';
  var DEV_BIO_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M9.5 14.5l5-5"/><path d="M8.2 16a3.6 3.6 0 0 1 0-5.1l2-2a3.6 3.6 0 0 1 5.1 0"/><path d="M15.8 8a3.6 3.6 0 0 1 0 5.1l-2 2a3.6 3.6 0 0 1-5.1 0"/></svg>';

  var COPY = {
    eyebrow:{en:'Membership',th:'สมัครสมาชิก'},
    demo:{en:'DEMO · Under development — sign-ups are not open yet',th:'เดโม · อยู่ระหว่างพัฒนา — ยังไม่เปิดรับสมัครจริง'},
    demoSub:{en:'Every price, perk and payment step on this page is a sample and may change before launch. The Free tier works in full today.',th:'ราคา สิทธิ์ และขั้นตอนชำระเงินทั้งหมดในหน้านี้ยังเป็นตัวอย่าง อาจเปลี่ยนก่อนเปิดใช้จริง ตอนนี้ใช้แพ็กฟรีได้เต็มที่'},
    h:{en:'One plan for both sites',th:'แพ็กเดียว ใช้ได้ทั้งสองเว็บ'},
    lede:{en:'One account and one rank open SPACEZ TERMINAL and SPACEZ Chart. Paid plans are not open for payment yet.',th:'บัญชีเดียว ยศเดียว เปิดได้ทั้ง SPACEZ TERMINAL และ SPACEZ Chart ตอนนี้ยังไม่เปิดรับชำระเงิน'},
    cmpH:{en:'Every tier, side by side',th:'เทียบทุกแพ็กในตารางเดียว'},
    cmpL:{en:'Courses include the Ultra plan for as long as they run.',th:'คอร์สเรียนแถมแพ็ก Ultra ตลอดช่วงเรียน'},
    foot:{en:'Prices and items may change before sales open. For learning, not investment advice.',th:'ราคาและรายการอาจเปลี่ยนก่อนเปิดขายจริง เนื้อหาเพื่อการศึกษา ไม่ใช่คำแนะนำการลงทุน'},
    testing:{en:'Coming soon — in testing',th:'เร็วๆ นี้ — อยู่ในช่วงทดสอบ'},
    testingNote:{en:'Not open for sign-ups yet. Try the Free tier in the meantime.',th:'ยังไม่เปิดรับสมัครจริง ลองใช้แพ็กฟรีไปพลางๆ ก่อนได้เลย'},
    exploreFree:{en:'Explore for free',th:'สำรวจแบบฟรี'},
    perMo:{en:'/ month',th:'/เดือน'},
    oneTime:{en:'one-time',th:'จ่ายครั้งเดียว'},
    free:{en:'Free',th:'ฟรี'},
    courseDivider:{en:'Courses — one-time',th:'คอร์สเรียน — จ่ายครั้งเดียว'}
  };

  var STATS = [
    { n:2, s:{en:'sites with one plan, one account',th:'เว็บ ใช้แพ็กเดียว บัญชีเดียว'} },
    { n:87, s:{en:'lessons in the Stock Classroom, free',th:'บทเรียนในห้องเรียนหุ้น เรียนฟรี'} },
    { n:11, s:{en:'units in the Elliott Wave Classroom',th:'หน่วยในห้องเรียน Elliott Wave'} }
  ];

  /* 2027-01-01 (owner's order): ONE set of plans for SPACEZ TERMINAL and SPACEZ Chart, at the chart's prices. The old TERMINAL prices (Member, Pass, Ultra) are gone, the courses stay.
     The new look draws its own page from assets/nl/app.js (PLK / PLCD there): change both together. */
  var TIERS = [
    { id:'free', theme:'plain', icon:ICON_FREE,
      name:{en:'Free',th:'Free'}, price:0,
      tag:{en:'To begin with. No card needed.',th:'เริ่มต้นใช้งาน ไม่ต้องใช้บัตร'},
      perks:[
        {en:'SPACEZ Chart: gold and crypto charts, basic drawing tools, wave assistant 3 times a day',th:'SPACEZ Chart: กราฟทองคำและคริปโต เครื่องมือวาดพื้นฐาน ผู้ช่วยคลื่นวันละ 3 ครั้ง'},
        {en:'SPACEZ TERMINAL: markets, stocks, economy, calendar',th:'SPACEZ TERMINAL: ตลาด หุ้น เศรษฐกิจ ปฏิทินข่าว'},
        {en:'SPACEZ TERMINAL: Stock Classroom, 87 lessons',th:'SPACEZ TERMINAL: ห้องเรียนหุ้น 87 บทเรียน'}
      ],
      ctaRoute:'guided'
    },
    { id:'pro', theme:'cyan', icon:ICON_MEMBER,
      name:{en:'Pro',th:'Pro'}, price:299, year:2990,
      tag:{en:'Getting serious, easy price.',th:'เริ่มจริงจัง ราคาเข้าถึงง่าย'},
      perks:[
        {en:'Everything in Free',th:'ทุกอย่างใน Free'},
        {en:'SPACEZ Chart: wave assistant 10 times a day, 12 more techniques, 4 charts a screen',th:'SPACEZ Chart: ผู้ช่วยคลื่นวันละ 10 ครั้ง เทคนิคเพิ่ม 12 แบบ 4 กราฟต่อจอ'},
        {en:'SPACEZ TERMINAL: Elliott Wave Classroom, all 11 units',th:'SPACEZ TERMINAL: ห้องเรียน Elliott Wave ครบ 11 หน่วย'}
      ]
    },
    { id:'ultra', theme:'bronze', icon:ICON_ULTRA,
      name:{en:'Ultra',th:'Ultra'}, price:990, year:9900,
      tag:{en:'The full Elliott Wave set.',th:'ชุด Elliott Wave เต็มรูปแบบ'},
      perks:[
        {en:'Everything in Pro',th:'ทุกอย่างใน Pro'},
        {en:'SPACEZ Chart: wave assistant without a limit, targets and where it is wrong, 6 charts a screen',th:'SPACEZ Chart: ผู้ช่วยคลื่นไม่จำกัดครั้ง บอกเป้าหมายและจุดผิดทาง 6 กราฟต่อจอ'},
        {en:'SPACEZ TERMINAL: automatic wave count on stocks',th:'SPACEZ TERMINAL: นับคลื่นอัตโนมัติบนหุ้น'}
      ]
    },
    { id:'elite', theme:'purple', icon:ICON_OBSIDIAN,
      name:{en:'Elite',th:'Elite'}, price:1990, year:19900,
      tag:{en:'For professional analysts.',th:'สำหรับนักวิเคราะห์มืออาชีพ'},
      perks:[
        {en:'Everything in Ultra',th:'ทุกอย่างใน Ultra'},
        {en:'SPACEZ Chart: 10 charts a screen, any number of alerts',th:'SPACEZ Chart: 10 กราฟต่อจอ แจ้งเตือนไม่จำกัด'},
        {en:'One-to-one help',th:'ช่วยเหลือแบบตัวต่อตัว'}
      ]
    },
    { id:'hole', theme:'black', icon:ICON_OBSIDIAN, top:true,
      name:{en:'Singularity',th:'Singularity'}, price:5990, year:59900,
      tag:{en:'Everything a member can have, on both sites.',th:'ใช้ได้ทุกอย่างของสมาชิก ทั้งสองเว็บ'},
      perks:[
        {en:'Everything in Elite',th:'ทุกอย่างใน Elite'},
        {en:'SPACEZ Chart: a living black hole behind the chart, the Singularity card',th:'SPACEZ Chart: หลุมดำมีชีวิตหลังกราฟ การ์ดยศ Singularity'},
        {en:'SPACEZ TERMINAL: every member page',th:'SPACEZ TERMINAL: เปิดได้ทุกหน้าของสมาชิก'},
        {en:'Answers before every other plan',th:'ตอบคำถามก่อนทุกแพ็ก'}
      ]
    },
    { id:'cryptolab', theme:'gold', icon:ICON_CRYPTO, oneTime:true, days:90,
      name:{en:'Crypto Lab',th:'Crypto Lab'}, price:10990,
      tag:{en:'A focused course on crypto — fundamentals plus how to actually use it safely, with full terminal access while you learn.',
           th:'คอร์สคริปโตแบบเจาะลึก ทั้งพื้นฐานและวิธีใช้งานจริงอย่างปลอดภัย พร้อมใช้เว็บได้เต็มรูปแบบตลอดคอร์ส'},
      perks:[
        {en:'The Ultra plan for both sites — included through the course',th:'แถมแพ็ก Ultra ทั้งสองเว็บ ตลอดคอร์ส'},
        {en:'Crypto fundamentals: blockchain, wallets, exchanges, security',th:'พื้นฐานคริปโต: บล็อกเชน กระเป๋าเงิน เอ็กซ์เชนจ์ ความปลอดภัย'},
        {en:'Hands-on: buying, sending & receiving coins step by step',th:'ลงมือจริง: ซื้อ โอน และรับเหรียญทีละขั้นตอน'},
        {en:'One-time payment — not a monthly subscription',th:'จ่ายครั้งเดียว ไม่ใช่ค่าสมาชิกรายเดือน'}
      ]
    },
    { id:'stocklab', theme:'emerald', icon:ICON_STOCKS, oneTime:true, days:90,
      name:{en:'Stock Lab',th:'Stock Lab'}, price:20000,
      tag:{en:'Learn to read financial statements and analyze stocks using the exact tools on this terminal, with full site access while you learn.',
           th:'เรียนอ่านงบการเงินและวิเคราะห์หุ้น โดยใช้เครื่องมือชุดเดียวกับที่มีอยู่ในเว็บนี้จริง พร้อมใช้เว็บได้เต็มรูปแบบตลอดคอร์ส'},
      perks:[
        {en:'The Ultra plan for both sites — included through the course',th:'แถมแพ็ก Ultra ทั้งสองเว็บ ตลอดคอร์ส'},
        {en:'How to read financial statements & key ratios',th:'วิธีอ่านงบการเงินและอัตราส่วนสำคัญ'},
        {en:'Applying it directly inside this terminal\'s own tools',th:'ลงมือใช้เครื่องมือในเว็บนี้จริงประกอบการวิเคราะห์'},
        {en:'One-time payment — not a monthly subscription',th:'จ่ายครั้งเดียว ไม่ใช่ค่าสมาชิกรายเดือน'}
      ]
    },
    { id:'academy', theme:'red', icon:ICON_ACADEMY, oneTime:true, days:120,
      name:{en:'Wave Academy',th:'Wave Academy'}, price:34999,
      tag:{en:'A 12-week live Elliott Wave course, zero to advanced — plus everything else on the terminal.',
           th:'คอร์สเรียน Elliott Wave สด 12 สัปดาห์ ตั้งแต่ศูนย์ถึงขั้นสูง พร้อมทุกอย่างในเว็บ'},
      perks:[
        {en:'The Ultra plan for both sites',th:'แถมแพ็ก Ultra ทั้งสองเว็บ'},
        {en:'Live course every Saturday for 12 weeks, beginner to advanced',th:'เรียนสดทุกวันเสาร์ 12 สัปดาห์ ตั้งแต่มือใหม่ถึงขั้นสูง'},
        {en:'Full terminal access included through the course, plus a bonus month after',th:'ใช้เว็บได้ฟรีเต็มรูปแบบตลอดคอร์ส แถมอีก 1 เดือนหลังจบ'},
        {en:'One-time payment — not a monthly subscription',th:'จ่ายครั้งเดียว ไม่ใช่ค่าสมาชิกรายเดือน'}
      ]
    }
  ];

  /* The older Connected Users page (part-50, LINE links) offers these as ready-made "rights + days". They are names of rights there, not plans on sale, so no price. */
  window.__SPZ_MEMBERSHIP_TIERS = [
    { id:'member', name:{en:'Member',th:'เมมเบอร์'}, days:30, tag:{en:'Member pages',th:'หน้าของสมาชิก'} },
    { id:'pass', name:{en:'Pass',th:'พาส'}, days:30, tag:{en:'Member pages and the advanced tools',th:'หน้าของสมาชิกและเครื่องมือขั้นสูง'} },
    { id:'ultra', name:{en:'Ultra',th:'อัลตร้า'}, days:30, tag:{en:'Every member page',th:'ทุกหน้าของสมาชิก'} }
  ].concat(TIERS.filter(function(t){ return t.oneTime; }));

  var ROWS = [
    { f:{en:'Chart: wave assistant',th:'Chart: ผู้ช่วยคลื่น'}, v:[['3 ครั้ง/วัน','3 a day'],['10 ครั้ง/วัน','10 a day'],['ไม่จำกัด','no limit'],['ไม่จำกัด','no limit'],['ไม่จำกัด','no limit'],['ไม่จำกัด','no limit'],['ไม่จำกัด','no limit'],['ไม่จำกัด','no limit']] },
    { f:{en:'Chart: targets and where it is wrong',th:'Chart: บอกเป้าหมายและจุดผิดทาง'}, v:[0,0,1,1,1,1,1,1] },
    { f:{en:'Chart: other techniques (SMC, ICT, Wyckoff)',th:'Chart: เทคนิคอื่น เช่น SMC ICT Wyckoff'}, v:[0,1,1,1,1,1,1,1] },
    { f:{en:'Chart: charts on one screen',th:'Chart: จำนวนกราฟต่อจอ'}, v:['1','4','6','10','10','6','6','6'] },
    { f:{en:'Terminal: markets, stocks, economy, Stock Classroom',th:'Terminal: ตลาด หุ้น เศรษฐกิจ ห้องเรียนหุ้น'}, v:[1,1,1,1,1,1,1,1] },
    { f:{en:'Terminal: Elliott Wave Classroom',th:'Terminal: ห้องเรียน Elliott Wave'}, v:[0,1,1,1,1,1,1,1] },
    { f:{en:'Terminal: automatic wave count on stocks',th:'Terminal: นับคลื่นอัตโนมัติบนหุ้น'}, v:[0,0,1,1,1,1,1,1] },
    { f:{en:'Crypto Lab course',th:'คอร์ส Crypto Lab'}, v:[0,0,0,0,0,1,0,0] },
    { f:{en:'Stock Lab course',th:'คอร์ส Stock Lab'}, v:[0,0,0,0,0,0,1,0] },
    { f:{en:'Live 12-week Elliott Wave course',th:'คอร์สเรียน Elliott Wave สด 12 สัปดาห์'}, v:[0,0,0,0,0,0,0,1] }
  ];

  var CONTACT = [
    { cls:'ig', href:'https://www.instagram.com/spczterminal', icon:DEV_IG_ICON, label:'Instagram' },
    { cls:'fb', href:'https://www.facebook.com/share/1GBykHfZ1V/?mibextid=wwXIfr', icon:DEV_FB_ICON, label:'Facebook' },
    { cls:'bio', href:'https://linkbio.co/6120202qnLaXl', icon:DEV_BIO_ICON, labelKey:'bio' }
  ];

  function fmtPrice(n){
    return n.toLocaleString('en-US');
  }

  function priceHTML(tier){
    if (tier.price === 0){
      return '<span class="mem-p-num">' + esc(tx(COPY.free)) + '</span>';
    }
    var per = tier.oneTime ? tx(COPY.oneTime) : tx(COPY.perMo);
    return '<span class="mem-p-num">฿' + fmtPrice(tier.price) + '</span><span class="mem-p-per">' + esc(per) + '</span>' + (tier.year ? '<span class="mem-p-per" style="display:block;margin-top:4px">' + (L() === 'th' ? 'รายปี ฿' + fmtPrice(tier.year) + ' ฟรี 2 เดือน' : '฿' + fmtPrice(tier.year) + ' a year, 2 months free') + '</span>' : '');
  }

  function contactHTML(){
    var th = L() === 'th';
    var out = '';
    for (var i = 0; i < CONTACT.length; i++){
      var c = CONTACT[i];
      var label = c.labelKey === 'bio' ? (th ? 'ลิงก์ทั้งหมด' : 'All Links') : c.label;
      out += '<a class="mem-c-btn ' + c.cls + '" href="' + c.href + '" target="_blank" rel="noopener noreferrer">' +
        c.icon + '<span>' + esc(label) + '</span></a>';
    }
    return out;
  }

  function cardHTML(tier, idx){
    var th = L() === 'th';
    var perksHTML = '';
    for (var i = 0; i < tier.perks.length; i++) perksHTML += '<li>' + esc(tx(tier.perks[i])) + '</li>';

    var ctaHTML;
    if (tier.ctaRoute){
      ctaHTML = '<a class="mem-cta-btn" href="#/' + tier.ctaRoute + '">' + esc(tx(COPY.exploreFree)) + '</a>';
    } else {
      /* paid tiers aren't open for sign-ups yet -- a testing badge and a
         nudge back to the Free tier instead of a "message us" CTA */
      ctaHTML = '<div class="mem-testing">' +
        '<span class="mem-testing-badge"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>' + esc(tx(COPY.testing)) + '</span>' +
        '<p class="mem-testing-note">' + esc(tx(COPY.testingNote)) + '</p>' +
        '<a class="mem-cta-btn mem-cta-ghost" href="#/guided">' + esc(tx(COPY.exploreFree)) + '</a>' +
      '</div>';
    }

    return '<div class="mem-card mem-' + tier.theme + (tier.top ? ' mem-top' : '') + ' reveal" data-tier="' + tier.id + '" style="transition-delay:' + (idx * 70) + 'ms"><span class="mem-spot" aria-hidden="true"></span>' +
      (tier.id === 'ultra' ? '<span class="mem-ribbon">' + esc(th ? 'คุ้มที่สุด' : 'Best value') + '</span>' : '') +
      (tier.theme === 'black' ? '<span class="mem-flagship">' + esc(th ? 'เด่นสุด' : 'Flagship') + '</span><span class="mem-grid"></span><span class="mem-stars"></span><span class="mem-wave"></span><span class="mem-sweep"></span><span class="mem-sweep2"></span>' :
       (tier.theme === 'gold' || tier.theme === 'red' || tier.theme === 'purple' || tier.theme === 'cyan' || tier.theme === 'emerald' || tier.theme === 'silver' || tier.theme === 'bronze') ? '<span class="mem-sweep"></span><span class="mem-sweep2"></span>' : '') +
      '<div class="mem-icon">' + tier.icon + '</div>' +
      '<div class="mem-name">' + esc(tx(tier.name)) + '</div>' +
      '<div class="mem-price">' + priceHTML(tier) + '</div>' +
      '<p class="mem-tag">' + esc(tx(tier.tag)) + '</p>' +
      '<ul class="mem-perks">' + perksHTML + '</ul>' +
      '<div class="mem-cta">' + ctaHTML + '</div>' +
    '</div>';
  }

  function tableHTML(){
    var head = '<tr><th></th>';
    for (var i = 0; i < TIERS.length; i++){
      var t = TIERS[i];
      var thCls = t.theme === 'plain' ? '' : ' class="mem-col-' + t.theme + '"';
      head += '<th' + thCls + '><span class="mem-th-name">' + esc(tx(t.name)) + '</span>' +
        '<span class="mem-th-price">' + (t.price === 0 ? esc(tx(COPY.free)) : ('฿' + fmtPrice(t.price))) + '</span></th>';
    }
    head += '</tr>';

    var body = '';
    for (var r = 0; r < ROWS.length; r++){
      var row = ROWS[r];
      body += '<tr><td>' + esc(tx(row.f)) + '</td>';
      for (var c = 0; c < row.v.length; c++){
        var colTheme = TIERS[c].theme;
        var cls = colTheme === 'plain' ? '' : ' class="mem-col-' + colTheme + '"';
        body += '<td' + cls + '>' + (Array.isArray(row.v[c]) ? esc(row.v[c][L() === 'th' ? 0 : 1]) : typeof row.v[c] === 'string' ? esc(row.v[c]) : row.v[c] ? '<span class="mem-yes">✓</span>' : '<span class="mem-no">—</span>') + '</td>';
      }
      body += '</tr>';
    }
    return '<thead>' + head + '</thead><tbody>' + body + '</tbody>';
  }

  var sec, statsAnimated = false;

  function animateStats(host){
    if (statsAnimated) return;
    statsAnimated = true;
    var nodes = host.querySelectorAll('.mem-stat-n');
    for (var i = 0; i < nodes.length; i++){
      (function(node, target){
        var t0 = null;
        function step(ts){
          if (!t0) t0 = ts;
          var p = Math.min(1, (ts - t0) / 900);
          var eased = 1 - Math.pow(1 - p, 3);
          node.textContent = Math.round(target * eased);
          if (p < 1) requestAnimationFrame(step);
          else node.textContent = target;
        }
        requestAnimationFrame(step);
      })(nodes[i], parseInt(nodes[i].getAttribute('data-target'), 10));
    }
  }

  function paint(){
    if (!sec) return;
    var q = function(k){ return sec.querySelector('[data-mem="' + k + '"]'); };
    if (q('eb')) q('eb').textContent = tx(COPY.eyebrow);
    if (q('demoText')) q('demoText').textContent = tx(COPY.demo);
    if (q('demoSub')) q('demoSub').textContent = tx(COPY.demoSub);
    if (q('h')) q('h').textContent = tx(COPY.h);
    if (q('lede')) q('lede').textContent = tx(COPY.lede);
    if (q('cmpH')) q('cmpH').textContent = tx(COPY.cmpH);
    if (q('cmpL')) q('cmpL').textContent = tx(COPY.cmpL);
    if (q('foot')) q('foot').textContent = tx(COPY.foot);

    var statsHost = q('stats');
    if (statsHost){
      var sHtml = '';
      for (var i = 0; i < STATS.length; i++){
        sHtml += '<div class="mem-stat reveal in-view" style="transition-delay:' + (i * 90) + 'ms">' +
          '<div class="mem-stat-n" data-target="' + STATS[i].n + '">' + (statsAnimated ? STATS[i].n : 0) + '</div>' +
          '<div class="mem-stat-l">' + esc(tx(STATS[i].s)) + '</div></div>';
      }
      statsHost.innerHTML = sHtml;
      setTimeout(function(){ animateStats(statsHost); }, 200);
    }

    var cardsHostA = q('cardsA');
    var cardsHostB = q('cardsB');
    if (cardsHostA && cardsHostB){
      var cHtmlA = '', cHtmlB = '';
      for (var j = 0; j < TIERS.length; j++){
        if (!TIERS[j].oneTime) cHtmlA += cardHTML(TIERS[j], j);
        else cHtmlB += cardHTML(TIERS[j], j);
      }
      cardsHostA.innerHTML = cHtmlA;
      cardsHostB.innerHTML = cHtmlB;
    }
    var courseLabelHost = q('courseLabel');
    if (courseLabelHost) courseLabelHost.textContent = tx(COPY.courseDivider);

    var tableHost = q('table');
    if (tableHost) tableHost.innerHTML = tableHTML();

    var rv = sec.querySelectorAll('.reveal');
    for (var k = 0; k < rv.length; k++) rv[k].classList.add('in-view');
  }

  function build(){
    if (document.getElementById('membership')) return true;
    if (!document.querySelector('.top-fixed') || !window.__spzAddRoute) return false;

    sec = document.createElement('section');
    sec.id = 'membership';
    sec.setAttribute('data-route', 'membership');
    sec.innerHTML =
      '<div class="mem-wrap">' +
        '<div class="mem-demo-banner reveal in-view" role="note"><span class="mem-demo-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/></svg></span><span class="mem-demo-tx"><b data-mem="demoText"></b><span data-mem="demoSub"></span></span><span class="mem-demo-tag"><span class="mem-demo-dot"></span>BETA</span></div>' +
        '<div class="section-head reveal in-view">' +
          '<div class="eyebrow"><span class="cursor"></span><span data-mem="eb"></span></div>' +
          '<h2 data-mem="h"></h2>' +
          '<p class="lede" data-mem="lede"></p>' +
          '<div class="rule"></div>' +
        '</div>' +
        '<div class="mem-stats" data-mem="stats"></div>' +
        '<div class="mem-cards mem-cards-a" data-mem="cardsA"></div>' +
        '<div class="mem-course-divider reveal in-view"><span class="mem-course-line"></span><span class="mem-course-label" data-mem="courseLabel"></span><span class="mem-course-line"></span></div>' +
        '<div class="mem-cards mem-cards-b" data-mem="cardsB"></div>' +
        '<div class="mem-table-head">' +
          '<h3 data-mem="cmpH"></h3>' +
          '<p data-mem="cmpL"></p>' +
        '</div>' +
        '<div class="mem-table-scroll"><table class="mem-table" data-mem="table"></table></div>' +
        '<p class="mem-foot" data-mem="foot"></p>' +
      '</div>';
    var footEl = document.querySelector('body > footer');
    if (footEl) document.body.insertBefore(sec, footEl); else document.body.appendChild(sec);

    window.__spzAddRoute({
      id:'membership', after:'home',
      t:{en:'Plans — for both sites',th:'แพ็กเกจ — ใช้ได้ทั้งสองเว็บ'},
      d:{en:'What Free, Pro, Ultra, Elite, Singularity and the courses open on SPACEZ TERMINAL and SPACEZ Chart.',
         th:'Free Pro Ultra Elite Singularity และคอร์สเรียน เปิดอะไรให้บ้างบน SPACEZ TERMINAL และ SPACEZ Chart'}
    });

    sec.__render = paint;
    paint();
    /* 2026-11-17: a soft light follows the pointer across each plan card */
    sec.addEventListener('pointermove', function(e){
      var c = e.target.closest && e.target.closest('.mem-card'); if(!c) return;
      var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
    return true;
  }

  function boot(){
    var tries = 0;
    var iv = setInterval(function(){
      if (build() || ++tries > 60) clearInterval(iv);
    }, 400);

    new MutationObserver(paint)
      .observe(document.documentElement, { attributes:true, attributeFilter:['lang'] });
  }

  window.__SPZ_MEMBERSHIP = { repaint: paint };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function(){ setTimeout(boot, 900); });
  } else {
    setTimeout(boot, 900);
  }
})();
