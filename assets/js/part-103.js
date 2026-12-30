/* ===========================================================================
   SPACEZ ELLIOTT CLASSROOM v3 (2026-12-24, owner's request: "easier to read, learn topic by topic, step by step,
   colours like the Market Brain").
   Only the SHELL of #/elliott changes; the lessons themselves still come from the Worker through part-65.
     home    -> 11 units in learning order, progress, "continue" button
     lesson  -> left list shows one unit at a time; the lesson is cut at its own headings into numbered topics that can be
                read one by one (default) or all at once; "next" walks topic -> topic -> next lesson and ticks it off
   part-65 calls window.__SPZ_EW3.html(ctx) / after(root, ctx) for the 'ew' room; without this file it draws the old layout.
   Saved in this browser only: localStorage spz.ewc.v1 = { done:{id:1}, last:id, mode:'step'|'all', fs:0|1|2 }.
   2026-12-25: the shell is a factory now, make(cfg). The Elliott room is one instance; part-104 makes a second one for the
   Stock Classroom (window.__SPZ_EW3.make / .kit). What belongs to one page (open topic, lesson, sections) lives on its root.
   2026-12-31 (owner's request): the room chooser is gone (the top menu already offers both rooms); the Elliott room has a bar on top:
   level tabs (basics / intermediate / advanced / reference) -> the units of that level -> the lessons of one unit (cfg.tabs). In a lesson the
   topics hang under the open lesson in the left list, "previous topic" sits on top of the page and "next topic" at the bottom.
   =========================================================================== */
(function(){
  'use strict';
  function L(){ return document.documentElement.getAttribute('lang') === 'th' ? 'th' : 'en'; }
  function T(o){ return o ? (o[L()] !== undefined ? o[L()] : o.en) : ''; }
  function esc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function fill(o, v){ return T(o).replace(/\{(\w+)\}/g, function(m, k){ return v[k] === undefined ? m : v[k]; }); }

  var W0 = {
    lede:{ en:'Learn Elliott Wave one topic at a time. Start at unit 1 and press “Next”, or jump straight to the topic you want. For education only: a way of reading a chart, not a prediction.',
           th:'เรียน Elliott Wave ทีละหัวข้อ เริ่มจากหน่วยที่ 1 แล้วกด “ต่อไป” ได้เรื่อย ๆ หรือเลือกเฉพาะเรื่องที่อยากรู้ก็ได้ เพื่อการศึกษาเท่านั้น เป็นวิธีอ่านกราฟแบบหนึ่ง ไม่ใช่การพยากรณ์' },
    start:{ en:'Start with lesson 1', th:'เริ่มเรียนบทแรก' }, cont:{ en:'Continue', th:'เรียนต่อ' },
    prog:{ en:'{a} of {b} lessons done', th:'เรียนแล้ว {a} จาก {b} บท' },
    units:{ en:'Course map', th:'แผนที่บทเรียน' }, unitsS:{ en:'11 units, from the basics to real charts', th:'11 หน่วย เรียงจากพื้นฐานไปจนถึงอ่านกราฟจริง' },
    unit:{ en:'Unit', th:'หน่วยที่' }, lessons:{ en:'{n} lessons', th:'{n} บท' }, min:{ en:'~{n} min', th:'ประมาณ {n} นาที' },
    open:{ en:'Open this unit', th:'เปิดหน่วยนี้' }, done:{ en:'Done', th:'เรียนครบแล้ว' },
    l1:{ en:'Basics', th:'พื้นฐาน' }, l2:{ en:'Intermediate', th:'ระดับกลาง' }, l3:{ en:'Advanced', th:'ขั้นสูง' }, l4:{ en:'Reference', th:'เปิดดูเมื่อต้องใช้' }, l4n:{ en:'Reference', th:'อ้างอิง' },
    home:{ en:'All units', th:'ทุกหน่วย' }, inUnit:{ en:'lesson {a} of {b}', th:'บทที่ {a} จาก {b}' },
    topics:{ en:'Topics in this lesson', th:'หัวข้อในบทนี้' }, intro:{ en:'Start here', th:'เริ่มตรงนี้' },
    step:{ en:'One topic at a time', th:'ทีละหัวข้อ' }, all:{ en:'Whole lesson', th:'ทั้งบท' },
    next:{ en:'Next topic', th:'หัวข้อต่อไป' }, prev:{ en:'Previous topic', th:'หัวข้อก่อนหน้า' },
    nextL:{ en:'Done — next lesson', th:'จบบทนี้ ไปบทต่อไป' }, prevL:{ en:'Previous lesson', th:'บทก่อนหน้า' },
    finish:{ en:'Finish the course', th:'จบหลักสูตร' }, mark:{ en:'Mark as done', th:'ทำเครื่องหมายว่าเรียนแล้ว' }, marked:{ en:'Done', th:'เรียนแล้ว' },
    swipe:{ en:'Swipe the chart sideways to see all of it', th:'เลื่อนกราฟซ้าย–ขวาเพื่อดูให้ครบ' },
    fs:{ en:'Text size', th:'ขนาดตัวอักษร' }, pick:{ en:'Choose a lesson', th:'เลือกบทเรียน' }, other:{ en:'Other units', th:'หน่วยอื่น' },
    now:{ en:'Topic {a} of {b}', th:'หัวข้อที่ {a} จาก {b}' }, whole:{ en:'{n} topics on one page', th:'{n} หัวข้อในหน้าเดียว' }, hm:{ en:'Classroom home', th:'หน้าแรกห้องเรียน' }, uRange:{ en:'Units {a}–{b}', th:'หน่วยที่ {a}–{b}' }, uOne:{ en:'Unit {a}', th:'หน่วยที่ {a}' },
    lv:{ en:'Level', th:'ระดับ' }, first:{ en:'Begin with', th:'เริ่มที่' }, where:{ en:'Next up:', th:'บทต่อไปของคุณ:' }, inThis:{ en:'Lessons in this unit', th:'บทเรียนในหน่วยนี้' }, startU:{ en:'Start this unit', th:'เริ่มเรียนหน่วยนี้' }, contU:{ en:'Continue this unit', th:'เรียนหน่วยนี้ต่อ' }, againU:{ en:'Read it again', th:'ทบทวนหน่วยนี้' }, nextU:{ en:'Next unit', th:'หน่วยถัดไป' }, prevU:{ en:'Previous unit', th:'หน่วยก่อนหน้า' },
    reset:{ en:'Clear my progress', th:'ล้างความคืบหน้า' }, resetQ:{ en:'Press again to clear', th:'กดอีกครั้งเพื่อล้าง' }
  };
  /* learning order. lv: 1 basics, 2 intermediate, 3 advanced, 4 reference. art = tiny drawing on the card */
  var EW_UNITS = [
    { c:'#22d3ee', lv:1, art:'cycle', t:{ en:'Meet Elliott Wave', th:'รู้จัก Elliott Wave' }, d:{ en:'What the theory says, who made it, what “5” and “3” mean and how waves are named.', th:'ทฤษฎีนี้คืออะไร ใครคิด “5” กับ “3” หมายถึงอะไร และเรียกชื่อคลื่นยังไง' }, ids:['overview', 'history', 'basics', 'degree'] },
    { c:'#60a5fa', lv:1, art:'impulse', t:{ en:'Motive waves', th:'คลื่นขับเคลื่อน (Motive)' }, d:{ en:'The five-wave moves that carry the trend: impulse and diagonal, with the three hard rules.', th:'คลื่น 5 ลูกที่พาราคาไปตามเทรนด์: Impulse กับ Diagonal และกฎเหล็ก 3 ข้อ' }, ids:['motive', 'impulse', 'diag-101', 'diag-lead', 'diag-end'] },
    { c:'#fb923c', lv:1, art:'abc', t:{ en:'Corrective waves', th:'คลื่นปรับฐาน (Corrective)' }, d:{ en:'The pauses against the trend: zigzag, flat, triangle and combinations.', th:'ช่วงพักสวนเทรนด์: Zigzag, Flat, Triangle และแบบผสม' }, ids:['corrective', 'zigzag', 'flat', 'flat-regular', 'flat-expanded', 'flat-running', 'triangle', 'tri-contracting', 'tri-expanding', 'tri-running', 'combination', 'combo-vs'] },
    { c:'#a78bfa', lv:1, art:'grid', t:{ en:'Review: every pattern', th:'ทบทวน: รวมทุกรูปแบบและกฎ' }, d:{ en:'All patterns side by side, the character of each wave, the rules on one page and common mistakes.', th:'ดูทุกรูปแบบเทียบกัน บุคลิกของแต่ละคลื่น สรุปกฎหน้าเดียว และข้อผิดพลาดที่พบบ่อย' }, ids:['gallery', 'personality', 'rules-sheet', 'mistakes'] },
    { c:'#34d399', lv:2, art:'channel', t:{ en:'Guidelines', th:'แนวทางที่ช่วยให้นับแม่นขึ้น' }, d:{ en:'Alternation, channels, extension, truncation and how deep a correction usually goes.', th:'Alternation, ช่องราคา, คลื่นยืด, คลื่นขาด และการปรับฐานมักลึกแค่ไหน' }, ids:['guide', 'gd-start', 'gd-alternation', 'gd-channel', 'gd-extension', 'gd-nest', 'gd-truncation', 'gd-depth', 'gd-thrust', 'gd-corrdone', 'alt', 'alt-21', 'alt-22', 'alt-depth', 'alt-cx', 'alt-ext', 'alt-corr'] },
    { c:'#fbbf24', lv:2, art:'fib', t:{ en:'Fibonacci & momentum', th:'ฟีโบนัชชีและโมเมนตัม' }, d:{ en:'Where to click, what to measure against what, and targets for waves 3, 5 and C.', th:'คลิกตรงไหน วัดอะไรเทียบกับอะไร และหาเป้าของ wave 3, 5 และ C' }, ids:['fib', 'fib-intro', 'fib-history', 'fib-retrace', 'fr-w2', 'fr-w4', 'fr-b', 'fr-x', 'fib-proj3', 'fib-proj', 'fib-c', 'fib-cluster', 'fib-ratio', 'fib-time', 'fib-timeseq', 'fib-ao', 'volume', 'fm', 'fm-map', 'fm-retr', 'fm-ext', 'fm-corr', 'fm-err'] },
    { c:'#f472b6', lv:2, art:'count', t:{ en:'Count it yourself', th:'ลงมือนับคลื่น' }, d:{ en:'The step-by-step method, practice, a second count, and what to do when the count changes.', th:'วิธีนับทีละขั้น แบบฝึก การนับสำรอง และทำยังไงเมื่อต้องนับใหม่' }, ids:['howto', 'practice', 'alt-count', 'mtf', 'example', 'recount', 'rc-tri2', 'rc-overlap', 'rc-flat', 'rc-ext'] },
    { c:'#38bdf8', lv:2, art:'candles', t:{ en:'Worked examples', th:'ตัวอย่างอ่านกราฟ 20 ข้อ' }, d:{ en:'Twenty charts to try first and then check the answer.', th:'กราฟ 20 ข้อ ลองคิดเองก่อน แล้วค่อยดูเฉลย' }, ids:['ex', 'ex-01', 'ex-02', 'ex-03', 'ex-04', 'ex-05', 'ex-06', 'ex-07', 'ex-08', 'ex-09', 'ex-10', 'ex-11', 'ex-12', 'ex-13', 'ex-14', 'ex-15', 'ex-16', 'ex-17', 'ex-18', 'ex-19', 'ex-20'] },
    { c:'#e879f9', lv:3, art:'maze', t:{ en:'When the count does not fit', th:'ขั้นสูง: เมื่อการนับไม่ลงตัว' }, d:{ en:'Look-alike situations and how to tell them apart, plus the advanced principles.', th:'สถานการณ์ที่ดูคล้ายกันและวิธีแยก พร้อมหลักการขั้นสูง' }, ids:['scn', 'scn-w4short', 'scn-3-not-done', 'scn-c-is-3', 'scn-w3short', 'scn-1212', 'scn-trunc', 'scn-bhigh', 'scn-tri-diag', 'scn-dzz-imp', 'scn-deep2', 'scn-lead', 'scn-running', 'scn-degree', 'w3c', 'adv', 'adv-orthodox', 'adv-function', 'adv-errors', 'adv-after5', 'adv-scale', 'adv-throw', 'adv-look', 'time-obs', 'adv-practice'] },
    { c:'#a3e635', lv:3, art:'trade', t:{ en:'Trading with the waves', th:'ใช้คลื่นวางแผนเทรด' }, d:{ en:'Entries, stops, targets and managing risk, pattern by pattern.', th:'จุดเข้า จุดตัดขาดทุน เป้าหมาย และการคุมความเสี่ยง แยกตามรูปแบบ' }, ids:['trade', 'tr-basics', 'tr-w3', 'tr-w5', 'tr-c', 'tr-c-exit', 'tr-tri', 'tr-ed', 'tr-top', 'tr-channel', 'tr-manage', 'tr-check'] },
    { c:'#94a3b8', lv:4, art:'book', t:{ en:'Big picture & reference', th:'ภาพใหญ่และคลังอ้างอิง' }, d:{ en:'Which markets it suits, long-term waves, other approaches, the glossary and further reading.', th:'ใช้กับตลาดไหนได้ คลื่นระยะยาว แนวทางอื่น คำศัพท์ และอ่านเพิ่มเติม' }, ids:['markets', 'ctx', 'ctx-long', 'ctx-assets', 'ctx-other', 'glossary', 'further'] }
  ];
  var ART = {
    cycle:'<path d="M4 50L18 30L26 40L46 12L56 24L70 6"/><path class="b" d="M70 6L80 30L88 20L100 44"/>',
    impulse:'<path d="M4 54L22 34L32 44L62 12L74 26L98 6"/><circle cx="22" cy="34" r="2.6"/><circle cx="32" cy="44" r="2.6"/><circle cx="62" cy="12" r="2.6"/><circle cx="74" cy="26" r="2.6"/><circle cx="98" cy="6" r="2.6"/>',
    abc:'<path d="M6 8L36 42L58 22L98 54"/><circle cx="36" cy="42" r="2.6"/><circle cx="58" cy="22" r="2.6"/><circle cx="98" cy="54" r="2.6"/>',
    grid:'<path d="M6 24L14 8L20 18L32 6"/><path class="b" d="M42 6L52 22L60 12L68 26"/><path d="M78 8L84 24L90 12L96 20L100 15"/><path class="b" d="M6 52L16 36L24 46L32 34"/><path d="M42 36L50 52L58 38L68 54"/><path class="b" d="M78 52L84 36L92 48L100 34"/>',
    channel:'<path class="g" d="M2 46L92 4M14 58L102 18"/><path d="M8 52L30 30L38 44L68 14L78 28L96 8"/>',
    fib:'<path class="g" d="M2 8H102M2 22H102M2 32H102M2 41H102M2 54H102"/><path d="M6 54L46 8L66 41L100 12"/>',
    count:'<path d="M4 50L22 28L32 40L58 12L72 26L96 8"/><g class="n"><circle cx="22" cy="20" r="6.5"/><circle cx="58" cy="6" r="5.5"/><circle cx="72" cy="37" r="6.5"/></g>',
    candles:'<g class="k"><path d="M12 20V52M30 12V42M48 22V50M66 6V36M84 10V30"/><rect x="8" y="28" width="8" height="16" rx="1.5"/><rect x="26" y="18" width="8" height="16" rx="1.5"/><rect class="o" x="44" y="28" width="8" height="14" rx="1.5"/><rect x="62" y="12" width="8" height="16" rx="1.5"/><rect class="o" x="80" y="14" width="8" height="10" rx="1.5"/></g>',
    maze:'<path d="M4 48L24 20L36 36L54 16"/><path class="b" d="M54 16L72 40L100 6" stroke-dasharray="4 4"/><path class="b" d="M54 16L70 24L98 54" stroke-dasharray="4 4"/>',
    trade:'<path class="g" d="M36 8H102" /><path class="r" d="M36 52H102"/><path d="M4 22L20 46L34 34L60 40L98 10"/><circle cx="34" cy="34" r="3.4"/>',
    book:'<path d="M52 14C42 7 26 7 12 10V50C26 47 42 47 52 54C62 47 78 47 92 50V10C78 7 62 7 52 14ZM52 14V54"/>'
  };
  var I = {
    play:'<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>', check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>', r:'<path d="M9 5.5l6.5 6.5L9 18.5"/>', l:'<path d="M15 5.5L8.5 12l6.5 6.5"/>',
    map:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    list:'<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>', clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', dn:'<path d="M6 9.5l6 6 6-6"/>', up:'<path d="M6 14.5l6-6 6 6"/>', home:'<path d="M4 11.5L12 5l8 6.5"/><path d="M6.5 10v9h11v-9"/>'
  };
  function ic(k){ return '<svg class="ew3-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[k] + '</svg>'; }
  function art(k){ return '<svg class="ew3-art" viewBox="0 0 104 60" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ART[k] + '</svg>'; }

  function ring(p, cls){ var R = 25, C = 2 * Math.PI * R; return '<svg class="ew3-ring ' + (cls || '') + '" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="' + R + '"/><circle class="v" cx="30" cy="30" r="' + R + '" stroke-dasharray="' + (C * p).toFixed(1) + ' ' + C.toFixed(1) + '"/></svg>'; }
  /* some menu names only make sense under their parent ("Running" exists twice) */
  var EW_LONG = { 'flat-regular':'Regular Flat', 'flat-expanded':'Expanded Flat', 'flat-running':'Running Flat', 'tri-contracting':'Contracting / Barrier Triangle', 'tri-expanding':'Expanding Triangle', 'tri-running':'Running Triangle' };
  /* cfg: key (localStorage), units, words (extra copy), long (clearer titles), isDone / setDone (when another module keeps the ticks),
     home(ctx) (own home page), top() (HTML above the hero), unitName(X), others(P, X) (side list), openHome() */
  function make(cfg){
  var UNITS = cfg.units, LONG = cfg.long || {}, W = {}, wk;
  for(wk in W0) W[wk] = W0[wk];
  for(wk in (cfg.words || {})) W[wk] = cfg.words[wk];
  var KEY = cfg.key, S = { done:{}, last:'', mode:'step', fs:1 };
  try { var s0 = JSON.parse(localStorage.getItem(KEY) || '{}'); if(s0 && typeof s0 === 'object'){ S.done = s0.done || {}; S.last = s0.last || ''; S.mode = s0.mode === 'all' ? 'all' : 'step'; S.fs = [0, 1, 2].indexOf(s0.fs) >= 0 ? s0.fs : 1; } } catch(e){}
  function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} }
  var view = 'home', openU = -1, resetArm = 0, wantTopic = 0;
  function isDone(id){ return cfg.isDone ? cfg.isDone(id) : !!S.done[id]; }
  function setDone(id, v){ if(cfg.setDone) cfg.setDone(id, v); else if(v) S.done[id] = 1; else delete S.done[id]; save(); }
  function unitName(X){ return cfg.unitName ? cfg.unitName(X) : T(W.unit) + ' ' + (X.i + 1) + ' · ' + T(X.u.t); }

  function ttl(ctx, id){ return LONG[id] || ctx.title(id); }

  /* every lesson that exists in the tree is placed; a lesson nobody put in a unit goes to the last one */
  function plan(ctx){
    var known = {}, tree = [];
    ctx.tree.forEach(function(n){ tree.push(n.id); (n.children || []).forEach(function(c){ tree.push(c); }); });
    var U = UNITS.map(function(u, i){ return { i:i, u:u, ids:u.ids.filter(function(id){ known[id] = 1; return tree.indexOf(id) >= 0 && ctx.has(id); }) }; });
    tree.forEach(function(id){ if(!known[id] && ctx.has(id)) U[U.length - 1].ids.push(id); });
    var flat = []; U.forEach(function(x){ x.ids.forEach(function(id){ flat.push(id); }); });
    return { U:U, flat:flat, of:function(id){ for(var i = 0; i < U.length; i++) if(U[i].ids.indexOf(id) >= 0) return U[i]; return U[0]; } };
  }
  function doneN(ids){ return ids.filter(isDone).length; }
  function mins(ctx, ids){ var n = 0; ids.forEach(function(id){ n += ctx.len(id); }); return n ? Math.max(1, Math.round(n / 700)) : 0; }

  /* 2026-12-31: level tabs + the units of that level. peek = a level looked at while a lesson stays open */
  var LVC = { 1:'#22d3ee', 2:'#34d399', 3:'#e879f9', 4:'#94a3b8' }, peek = 0;
  function navHTML(ctx, P, ui, les){
    var lv = peek || P.U[ui].u.lv;
    return '<div class="ew3-nav" data-ew3-nav>' +
      '<div class="ew3-nr">' + (les ? '<button type="button" class="ew3-hb" data-ew3="home" title="' + esc(T(W.hm)) + '" aria-label="' + esc(T(W.hm)) + '">' + ic('home') + '</button>' : '') +
      '<div class="ew3-lv" role="group" aria-label="' + esc(T(W.lv)) + '">' + [1, 2, 3, 4].map(function(l){
        var us = P.U.filter(function(x){ return x.u.lv === l && x.ids.length; }), n = 0, d = 0; if(!us.length) return '';
        us.forEach(function(x){ n += x.ids.length; d += doneN(x.ids); });
        var a = us[0].i + 1, b = us[us.length - 1].i + 1;
        return '<button type="button" data-ew3-lv="' + l + '" class="' + (l === lv ? 'on' : '') + (d === n ? ' full' : '') + '" aria-pressed="' + (l === lv) + '" style="--uc:' + LVC[l] + ';--p:' + (n ? d / n : 0) + '"><b>' + (d === n ? ic('check') : '') + esc(T(W['l' + l + 'n'] || W['l' + l])) + '</b><small>' + esc(a === b ? fill(W.uOne, { a:a }) : fill(W.uRange, { a:a, b:b })) + '</small></button>';
      }).join('') + '</div>' + (les || '') + '</div>' +
      '<div class="ew3-ut" role="group" aria-label="' + esc(T(W.units)) + '">' + P.U.filter(function(x){ return x.u.lv === lv && x.ids.length; }).map(function(x){
        var d = doneN(x.ids), full = d === x.ids.length, on = x.i === ui;
        return '<button type="button" data-ew3-ut="' + x.i + '" class="' + (on ? 'on' : '') + (full ? ' full' : '') + '"' + (on ? ' aria-current="true"' : '') + ' style="--uc:' + x.u.c + '"><i>' + (full ? ic('check') : x.i + 1) + '</i><span><small>' + esc(T(W.unit) + ' ' + (x.i + 1)) + (d && !full ? ' · ' + d + '/' + x.ids.length : '') + '</small><b>' + esc(T(x.u.t)) + '</b></span></button>';
      }).join('') + '</div></div>';
  }
  function tabsHome(ctx){
    var P = plan(ctx), n = P.flat.length, d = doneN(P.flat), p = n ? d / n : 0;
    var nx = P.flat.filter(function(id){ return !isDone(id); })[0] || P.flat[0];
    if(S.last && P.flat.indexOf(S.last) >= 0 && !isDone(S.last)) nx = S.last;
    var fresh = !d && !S.last, nu = P.of(nx), x = P.U[openU >= 0 && P.U[openU] && P.U[openU].ids.length ? openU : nu.i], u = x.u, dn = doneN(x.ids), full = dn === x.ids.length, m = mins(ctx, x.ids);
    var go = x.ids.indexOf(S.last) >= 0 && !isDone(S.last) ? S.last : x.ids.filter(function(id){ return !isDone(id); })[0] || x.ids[0], pu = P.U[x.i - 1], nu2 = P.U[x.i + 1];
    peek = 0;
    return '<div class="ew3 ew3-home ew3-tabbed">' + navHTML(ctx, P, x.i, '') +
      '<div class="ew3-pn" style="--uc:' + u.c + '"><div class="ew3-ph">' + art(u.art) + '<div class="ew3-pt"><span>' + esc(T(W.unit) + ' ' + (x.i + 1) + ' · ' + T(W['l' + u.lv])) + '</span><h3>' + esc(T(u.t)) + '</h3><p>' + esc(T(u.d)) + '</p></div>' +
        '<div class="ew3-pg"><button type="button" class="ew3-go" data-node="' + esc(go) + '">' + ic('play') + '<span>' + esc(T(full ? W.againU : dn || x.ids.indexOf(S.last) >= 0 ? W.contU : W.startU)) + '</span></button><small>' + esc(fill(W.lessons, { n:x.ids.length })) + (m ? ' · ' + esc(fill(W.min, { n:m })) : '') + '</small></div></div>' +
        '<div class="ew3-pl"><h4>' + esc(T(W.inThis)) + '<em>' + dn + ' / ' + x.ids.length + '</em></h4><div class="ew3-ul">' + x.ids.map(function(id, j){ return lessonBtn(ctx, id, j, false); }).join('') + '</div></div>' +
        '<div class="ew3-pf">' + (pu ? '<button type="button" class="ew3-fb" data-ew3-ut="' + pu.i + '">' + ic('l') + '<span><small>' + esc(T(W.prevU)) + '</small><b>' + esc(T(pu.u.t)) + '</b></span></button>' : '<span></span>') +
          (nu2 && nu2.ids.length ? '<button type="button" class="ew3-fb nx" data-ew3-ut="' + nu2.i + '"><span><small>' + esc(T(W.nextU)) + '</small><b>' + esc(T(nu2.u.t)) + '</b></span>' + ic('r') + '</button>' : '<span></span>') + '</div></div>' +
      '<div class="ew3-hero sm" style="--uc:' + nu.u.c + '"><div class="ew3-prog">' + ring(p) + '<b>' + Math.round(p * 100) + '%</b></div>' +
        '<div class="ew3-hm"><span>' + esc(fill(W.prog, { a:d, b:n })) + '</span><b>' + esc(T(fresh ? W.first : W.where) + ' ' + T(W.unit) + ' ' + (nu.i + 1) + ' · ' + ttl(ctx, nx)) + '</b></div>' +
        (nx !== go ? '<button type="button" class="ew3-back" data-node="' + esc(nx) + '">' + ic('play') + '<span>' + esc(T(fresh ? W.start : W.cont)) + '</span></button>' : '') +
        (d ? '<button type="button" class="ew3-reset" data-ew3="reset">' + esc(T(resetArm ? W.resetQ : W.reset)) + '</button>' : '') + '</div></div>';
  }
  function homeHTML(ctx){
    if(cfg.home) return cfg.home(ctx);
    if(cfg.tabs) return tabsHome(ctx);
    var P = plan(ctx), n = P.flat.length, d = doneN(P.flat), p = n ? d / n : 0;
    var nx = P.flat.filter(function(id){ return !isDone(id); })[0] || P.flat[0];
    if(S.last && P.flat.indexOf(S.last) >= 0 && !isDone(S.last)) nx = S.last;
    var fresh = !d && !S.last, nu = P.of(nx);
    return '<div class="ew3 ew3-home">' + (cfg.top ? cfg.top() : '') +
      '<div class="ew3-hero" style="--uc:' + nu.u.c + '"><div class="ew3-prog">' + ring(p) + '<b>' + Math.round(p * 100) + '%</b></div>' +
        '<div class="ew3-hm"><span>' + esc(fresh ? T(W.unit) + ' 1' : T(W.unit) + ' ' + (nu.i + 1) + ' · ' + T(nu.u.t)) + '</span><b>' + esc(ttl(ctx, nx)) + '</b><small>' + esc(fill(W.prog, { a:d, b:n })) + '</small></div>' +
        '<button type="button" class="ew3-go" data-node="' + esc(nx) + '">' + ic('play') + '<span>' + esc(T(fresh ? W.start : W.cont)) + '</span></button></div>' +
      '<div class="ew3-hh"><h3>' + esc(T(W.units)) + '</h3><span>' + esc(T(W.unitsS)) + '</span></div>' +
      '<div class="ew3-units">' + P.U.map(function(x){
        var u = x.u, dn = doneN(x.ids), full = x.ids.length && dn === x.ids.length, on = openU === x.i, m = mins(ctx, x.ids);
        return '<div class="ew3-u' + (on ? ' on' : '') + (full ? ' full' : '') + '" style="--uc:' + u.c + '"><button type="button" class="ew3-ub" data-ew3-u="' + x.i + '" aria-expanded="' + on + '">' + art(u.art) +
          '<span class="ew3-un"><i>' + (full ? ic('check') : x.i + 1) + '</i><em>' + esc(T(W['l' + u.lv])) + '</em></span><b>' + esc(T(u.t)) + '</b><p>' + esc(T(u.d)) + '</p>' +
          '<span class="ew3-um"><span>' + esc(fill(W.lessons, { n:x.ids.length })) + (m ? ' · ' + esc(fill(W.min, { n:m })) : '') + '</span><span class="ew3-uo">' + (dn ? dn + '/' + x.ids.length : '') + ic('dn') + '</span></span>' +
          '<span class="ew3-bar"><u style="width:' + (x.ids.length ? Math.round(dn / x.ids.length * 100) : 0) + '%"></u></span></button>' +
          (on ? '<div class="ew3-ul">' + x.ids.map(function(id, j){ return lessonBtn(ctx, id, j, false); }).join('') + '</div>' : '') + '</div>';
      }).join('') + '</div>' + (d ? '<button type="button" class="ew3-reset" data-ew3="reset">' + esc(T(resetArm ? W.resetQ : W.reset)) + '</button>' : '') + '</div>';
  }
  function lessonBtn(ctx, id, j, act){
    return '<button type="button" class="ew3-lb' + (act ? ' active' : '') + (isDone(id) ? ' done' : '') + '" data-node="' + esc(id) + '"' + (act ? ' aria-current="true"' : '') + '><i>' + (isDone(id) ? ic('check') : j + 1) + '</i><span>' + esc(ttl(ctx, id)) + '</span>' + ctx.badge(id) + '</button>';
  }
  function lessonHTML(ctx){
    var id = ctx.id, P = plan(ctx), X = P.of(id), k = X.ids.indexOf(id), g = P.flat.indexOf(id), pv = P.flat[g - 1], nx = P.flat[g + 1], m = mins(ctx, [id]);
    var tools = '<div class="ew3-tools"><div class="ew3-seg" role="group" aria-label="' + esc(T(W.fs)) + '" title="' + esc(T(W.fs)) + '">' + [0, 1, 2].map(function(z){ return '<button type="button" class="a' + z + (S.fs === z ? ' on' : '') + '" data-ew3-fs="' + z + '" aria-pressed="' + (S.fs === z) + '">ก</button>'; }).join('').replace(/ก/g, L() === 'th' ? 'ก' : 'A') + '</div>' + ctx.examToggle + '</div>';
    if(peek && P.of(id).u.lv === peek) peek = 0;
    return '<div class="ew3 ew3-les fs' + S.fs + (cfg.tabs ? ' ew3-tabbed' : '') + '" style="--uc:' + (ctx.color || X.u.c) + '">' +
      (cfg.tabs ? navHTML(ctx, P, X.i, tools) :
      '<div class="ew3-top"><button type="button" class="ew3-back" data-ew3="home">' + ic('map') + '<span>' + esc(T(W.home)) + '</span></button>' +
        '<div class="ew3-crumb"><span>' + esc(unitName(X)) + '</span><div class="ew3-dots" aria-hidden="true">' + X.ids.map(function(q, j){ return '<i class="' + (j === k ? 'on' : isDone(q) ? 'dn' : '') + '"></i>'; }).join('') + '</div></div>' + tools + '</div>') +
      '<div class="ew3-grid"><div class="ew3-side" role="navigation"><details class="ew3-sd"' + (window.innerWidth > 900 ? ' open' : '') + '><summary>' + ic('list') + '<b>' + esc(T(cfg.tabs ? W.inThis : W.pick)) + '</b><small>' + esc(fill(W.inUnit, { a:k + 1, b:X.ids.length })) + '</small></summary>' +
        '<div class="ew3-sl">' + X.ids.map(function(q, j){ return lessonBtn(ctx, q, j, q === id) + (q === id ? '<div class="ew3-st" data-ew3-st hidden></div>' : ''); }).join('') + '</div>' +
        (cfg.tabs ? '' : '<h6>' + esc(T(W.other)) + '</h6><div class="ew3-so">' + (cfg.others ? cfg.others(P, X) : P.U).map(function(y){ if(y.i === X.i || !y.ids.length) return ''; var f = y.ids.filter(function(q){ return !isDone(q); })[0] || y.ids[0]; return '<button type="button" data-node="' + esc(f) + '" style="--uc:' + y.u.c + '"><i>' + (y.u.n || y.i + 1) + '</i><span>' + esc(T(y.u.t)) + '</span></button>'; }).join('') + '</div>') + '</details></div>' +
      '<div class="gl-detail ew3-main"><div class="ew3-hd" data-ew3-hd hidden></div><div class="ew3-lh"><span>' + esc(fill(W.inUnit, { a:k + 1, b:X.ids.length })) + (m ? ' · ' + ic('clock') + esc(fill(W.min, { n:m })) : '') + '</span><h3>' + esc(ctx.full || ttl(ctx, id)) + '</h3>' + ctx.badge(id) + '</div>' + (ctx.lede ? '<p class="ew3-lede" data-ew3-lede>' + esc(ctx.lede) + '</p>' : '') +
        '<div class="ew3-toc" role="navigation" data-ew3-toc hidden></div>' +
        '<div class="gl-detail-body ew3-body">' + ctx.body() + '</div>' +
        '<div class="ew3-foot" data-ew3-foot data-prev="' + esc(pv || '') + '" data-next="' + esc(nx || '') + '"></div></div></div></div>';
  }
  function html(ctx){ return view === 'home' ? homeHTML(ctx) : lessonHTML(ctx); }

  /* cut the lesson at its own headings -> numbered topic cards */
  function after(root, ctx){
    var R = root.__ew3 || (root.__ew3 = { topic:0, id:'', secs:[], ctx:null }); R.ctx = ctx; R.secs = [];
    var pg = root.closest('section'); if(pg) pg.classList.toggle('ew3-inles', view === 'lesson');
    var ua = root.querySelector('.ew3-ut .on'), ub = ua && ua.parentNode; if(ub && ub.scrollWidth > ub.clientWidth) ub.scrollLeft = ua.offsetLeft - ub.offsetLeft - 16;
    if(view !== 'lesson') return;
    if(R.id !== ctx.id){ R.topic = wantTopic; wantTopic = 0; R.id = ctx.id; }
    if(ctx.ready !== false){ S.last = ctx.id; save(); }
    var body = root.querySelector('.ew3-body'); if(!body) return;
    if(ctx.pre) ctx.pre(body);
    if(window.__SPZ_DG) window.__SPZ_DG.swap(body);
    var kids = [].slice.call(body.childNodes), secs = [], cur = null, plain = !ctx.ready;
    if(!plain){
      kids.forEach(function(n){
        if(n.nodeType === 3 && !n.textContent.trim()) return;
        if(n.nodeType === 1 && n.classList.contains('ewv-xnote')) return;
        var head = n.nodeType === 1 && n.tagName === 'H3';
        if(head || !cur){ cur = document.createElement('div'); cur.className = 'ew3-sec' + (head && n.className.indexOf('ew3-x') >= 0 ? ' ew3-raw' : ''); cur.__t = head ? n.textContent.trim().replace(/^\d+\.\d+\s*/, '') : ctx.introT || ''; secs.push(cur); }
        cur.appendChild(n);
      });
      secs = secs.filter(function(s){ return s.textContent.trim() || s.querySelector('svg,[data-ewv-practice],.ew3-keep'); });
      secs.forEach(function(s, i){
        s.setAttribute('data-ew3-sec', i);
        var h = s.querySelector('h3'), tt = s.__t || T(W.intro);
        if(h && s.__t){ h.className = 'ew3-sh'; h.innerHTML = '<i>' + (i + 1) + '</i><span></span>'; h.lastChild.textContent = tt; }
        else if(secs.length > 1) s.insertAdjacentHTML('afterbegin', '<h3 class="ew3-sh"><i>' + (i + 1) + '</i><span>' + esc(tt) + '</span></h3>');
        [].slice.call(s.querySelectorAll('table')).forEach(function(tb){ if(tb.parentNode.classList.contains('ewv-mtable-w') || tb.parentNode.classList.contains('ew3-tw')) return; var w = document.createElement('div'); w.className = 'ew3-tw'; tb.parentNode.insertBefore(w, tb); w.appendChild(tb); });
        /* phones: a drawing full of small labels keeps a readable width and scrolls sideways */
        [].slice.call(s.children).forEach(function(d){ if(d.classList.contains('ewv-diagram') && !d.classList.contains('ewv-diagram-sm') && d.querySelectorAll('svg text').length > 13){ d.classList.add('ew3-wide'); d.insertAdjacentHTML('afterend', '<p class="ew3-hint">↔ ' + esc(T(W.swipe)) + '</p>'); } });
        body.appendChild(s);
      });
    }
    R.secs = secs;
    var toc = root.querySelector('[data-ew3-toc]');
    if(secs.length > 1){
      toc.hidden = false;
      var items = secs.map(function(s, i){ return '<button type="button" data-ew3-t="' + i + '"><i>' + (i + 1) + '</i><span>' + esc(s.__t || T(W.intro)) + '</span></button>'; }).join('');
      var st = root.querySelector('[data-ew3-st]'); if(st){ st.hidden = false; st.innerHTML = items; }
      toc.innerHTML = '<div class="ew3-th"><b data-ew3-pos></b><div class="ew3-pb" aria-hidden="true">' + secs.map(function(){ return '<u></u>'; }).join('') + '</div><div class="ew3-seg"><button type="button" data-ew3-mode="step">' + esc(T(W.step)) + '</button><button type="button" data-ew3-mode="all">' + esc(T(W.all)) + '</button></div></div>' +
        '<div class="ew3-tl">' + items + '</div>';
    }
    show(root);
  }
  function show(root){
    var R = root.__ew3; if(!R || !R.ctx) return;
    var CTX = R.ctx, secs = R.secs, step = S.mode === 'step' && secs.length > 1;
    if(typeof R.topic === 'string' && R.topic !== 'last'){ var tk = R.topic; R.topic = 0; secs.forEach(function(x, i){ if(x.querySelector('[data-ew3-k="' + tk + '"]')) R.topic = i; }); }
    if(R.topic === 'last') R.topic = secs.length - 1;
    if(R.topic >= secs.length) R.topic = Math.max(0, secs.length - 1);
    var topic = R.topic, ld = root.querySelector('[data-ew3-lede]'); if(ld) ld.hidden = step && topic > 0;
    secs.forEach(function(s, i){ s.hidden = step && i !== topic; });
    [].forEach.call(root.querySelectorAll('[data-ew3-t]'), function(b){ var i = +b.getAttribute('data-ew3-t'), on = step && i === topic; b.className = on ? 'on' : step && i < topic ? 'dn' : ''; if(on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    [].forEach.call(root.querySelectorAll('[data-ew3-mode]'), function(b){ var on = b.getAttribute('data-ew3-mode') === S.mode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    var ps = root.querySelector('[data-ew3-pos]'); if(ps) ps.textContent = step ? fill(W.now, { a:topic + 1, b:secs.length }) : fill(W.whole, { n:secs.length });
    [].forEach.call(root.querySelectorAll('.ew3-pb u'), function(e, i){ e.className = !step || i < topic ? 'dn' : i === topic ? 'on' : ''; });
    var ft = root.querySelector('[data-ew3-foot]'), hd = root.querySelector('[data-ew3-hd]'); if(!ft) return;
    if(!CTX.ready){ ft.innerHTML = ''; ft.hidden = true; if(hd) hd.hidden = true; return; }
    var pv = ft.getAttribute('data-prev'), nx = ft.getAttribute('data-next'), last = !step || topic >= secs.length - 1, first = !step || topic === 0, d = isDone(CTX.id);
    var nt = !last && secs[topic + 1];
    /* previous on top of the page, next at the bottom: the reading order */
    if(hd){ hd.hidden = first && !pv; hd.innerHTML = hd.hidden ? '' : '<button type="button" class="ew3-up" data-ew3="' + (first ? 'lprev' : 'tprev') + '">' + ic('up') + '<small>' + esc(T(first ? W.prevL : W.prev)) + '</small><b>' + esc(first ? ttl(CTX, pv) : secs[topic - 1].__t || T(W.intro)) + '</b></button>'; }
    ft.innerHTML = (last ? '<button type="button" class="ew3-fd' + (d ? ' on' : '') + '" data-ew3="mark" aria-pressed="' + !!d + '">' + ic('check') + esc(T(d ? W.marked : W.mark)) + '</button>' : '') +
      '<button type="button" class="ew3-fb go" data-ew3="' + (last ? 'lnext' : 'tnext') + '"><span><small>' + esc(T(last ? (nx ? W.nextL : W.finish) : W.next)) + '</small><b>' + esc(last ? (nx ? ttl(CTX, nx) : T(W.hm)) : nt.__t || '') + '</b></span>' + ic(last ? 'r' : 'dn') + '</button>';
  }
  function topH(){ return 100; }   /* the top bar shrinks to ~85px once the page is scrolled */
  function toTop(el, always){ if(!el) return; var t = el.getBoundingClientRect().top; if(always ? Math.abs(t - topH()) > 4 : (t < topH() || t > window.innerHeight * 0.6)) window.scrollTo({ top:Math.max(0, window.pageYOffset + t - topH()), behavior:'smooth' }); }
  function tocIn(root){ var on = root.querySelector('.ew3-tl .on'), tl = on && on.parentNode; if(tl && tl.scrollWidth > tl.clientWidth) tl.scrollTo({ left:on.offsetLeft - tl.clientWidth / 2 + on.offsetWidth / 2, behavior:'smooth' }); }
  /* returns true when the click was ours. go(id) opens a lesson through part-65, paint() redraws */
  function click(ev, root, api){
    var q = function(s){ var e = ev.target.closest(s); return e && root.contains(e) ? e : null; }, b, R = root.__ew3 || { ctx:null, secs:[], topic:0 }, CTX = R.ctx;
    if((b = q('[data-ew3-u]'))){ var i = +b.getAttribute('data-ew3-u'); openU = openU === i ? -1 : i; api.paint(); var bx = root.querySelector('[data-ew3-u="' + i + '"]'); if(bx) { try { bx.focus({ preventScroll:true }); } catch(e){} if(openU === i) toTop(bx.parentNode, false); } return true; }
    if((b = q('[data-ew3-lv]'))){
      var lv = +b.getAttribute('data-ew3-lv'), Pl = plan(CTX), us = Pl.U.filter(function(x){ return x.u.lv === lv && x.ids.length; });
      if(view === 'home'){ openU = (us.filter(function(x){ return doneN(x.ids) < x.ids.length; })[0] || us[0]).i; api.paint(); }
      else { var cu0 = Pl.of(CTX.id); peek = lv === cu0.u.lv ? 0 : lv; var nv = root.querySelector('[data-ew3-nav]'), tl = nv.querySelector('.ew3-tools'), tm = document.createElement('div'); tm.innerHTML = navHTML(CTX, Pl, cu0.i, '<div class="ew3-tools"></div>'); tm.querySelector('.ew3-tools').replaceWith(tl); nv.replaceWith(tm.firstChild); }
      var fb = root.querySelector('[data-ew3-lv="' + lv + '"]'); if(fb) try { fb.focus({ preventScroll:true }); } catch(e){}
      return true;
    }
    if((b = q('[data-ew3-ut]'))){
      var ui = +b.getAttribute('data-ew3-ut'), Pu = plan(CTX), xu = Pu.U[ui], low = !!b.closest('.ew3-pf');
      if(view === 'home'){ openU = ui; api.paint(); if(low) toTop(root, true); }
      else { peek = 0; api.go(xu.ids.filter(function(id){ return !isDone(id); })[0] || xu.ids[0]); toTop(root, true); }
      return true;
    }
    if((b = q('[data-ew3-t]'))){ R.topic = +b.getAttribute('data-ew3-t'); if(S.mode === 'step'){ show(root); tocIn(root); if(root.querySelector('.ew3-main').getBoundingClientRect().top < 40) toTop(root.querySelector('.ew3-main'), true); } else toTop(R.secs[R.topic], true); return true; }
    if((b = q('[data-ew3-mode]'))){ S.mode = b.getAttribute('data-ew3-mode'); save(); if(S.mode === 'all') R.topic = 0; show(root); return true; }
    if((b = q('[data-ew3-fs]'))){ S.fs = +b.getAttribute('data-ew3-fs'); save(); var w = root.querySelector('.ew3-les'); if(w){ w.className = w.className.replace(/ fs\d/, ' fs' + S.fs); [].forEach.call(w.querySelectorAll('[data-ew3-fs]'), function(x){ var on = +x.getAttribute('data-ew3-fs') === S.fs; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); } return true; }
    if(!(b = q('[data-ew3]'))) return false;
    var a = b.getAttribute('data-ew3'), ft = root.querySelector('[data-ew3-foot]');
    if(a === 'home' && cfg.openHome){ cfg.openHome(CTX && plan(CTX).of(CTX.id)); }
    else if(a === 'home'){ var cu = CTX && plan(CTX).of(CTX.id); openU = cu ? cu.i : -1; view = 'home'; api.paint(); toTop(root, true); }
    else if(a === 'reset'){ if(!resetArm){ resetArm = 1; b.textContent = T(W.resetQ); setTimeout(function(){ resetArm = 0; if(b.isConnected) b.textContent = T(W.reset); }, 3500); } else { resetArm = 0; S.done = {}; S.last = ''; if(cfg.reset) cfg.reset(); save(); api.paint(); } }
    else if(a === 'mark'){ setDone(CTX.id, !isDone(CTX.id)); api.paint(); }
    else if(a === 'tnext' || a === 'tprev'){ R.topic += a === 'tnext' ? 1 : -1; show(root); tocIn(root); toTop(root.querySelector('.ew3-main'), true); }
    else if(a === 'lprev'){ wantTopic = 'last'; api.go(ft.getAttribute('data-prev')); toTop(root, true); }
    else if(a === 'lnext'){ setDone(CTX.id, true); var nx = ft.getAttribute('data-next'); if(nx) api.go(nx); else if(cfg.openHome){ cfg.openHome(null); return true; } else { view = 'home'; openU = -1; api.paint(); } toTop(root, true); }
    return true;
  }
  return { html:html, after:after, click:click, lede:W.lede, open:function(){ view = 'lesson'; }, view:function(v){ if(v) view = v; return view; }, units:UNITS, state:S,
    want:function(t){ wantTopic = t; }, plan:plan, doneN:doneN, isDone:isDone, mins:mins, lessonBtn:lessonBtn, ttl:ttl, openUnit:function(i){ if(i !== undefined) openU = i; return openU; }, resetArmed:function(){ return resetArm; }, show:show, words:W };
  }
  var EW = make({ key:'spz.ewc.v1', units:EW_UNITS, long:EW_LONG, tabs:true });
  EW.make = make;
  EW.kit = { T:T, esc:esc, fill:fill, ic:ic, art:art, ART:ART, I:I, ring:ring };
  window.__SPZ_EW3 = EW;
})();
