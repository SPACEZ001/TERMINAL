/* SPACEZ sign-in helpers, shared by SPACEZ TERMINAL (part-46 / part-64) and SPACEZ Chart (chart/gate.js) — 2026-12-31
     window.__SPZ_LOGIN
       .options()                 what the Worker says before anyone is signed in: Google client ID, are sign-ups open, rights per rank
       .google(box, o)            draws Google's own button into box; o = { lang, site:'terminal'|'chart', ok(answer), bad(code) }
       .ranks(lang)               the table "what each rank may do" as a pop-up
       .inApp()                   true inside the LINE / Facebook / Instagram browser (Google refuses to sign in there)
   The Google client ID is public by design. Nothing secret is in this file. */
(function () {
  'use strict';
  if (window.__SPZ_LOGIN) return;
  var W = 'https://spacez-line-link.spacezblack.workers.dev';
  var opt = null, got = null;
  function options() {
    if (opt) return opt;
    opt = fetch(W + '/api/acc/options', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
      .then(function (j) { got = j && j.ok ? j : { google: '', open: false, old: true }; if (!j) setTimeout(function () { opt = null; }, 20000); return got; });
    return opt;
  }
  function inApp() { return /\bLine\/|FBAN|FBAV|Instagram|MicroMessenger|; wv\)/i.test(navigator.userAgent || ''); }

  /* ---------- Google ---------- */
  var gsi = null, cur = null, began = '';
  function load() {
    if (gsi) return gsi;
    gsi = new Promise(function (ok, no) {
      if (window.google && google.accounts && google.accounts.id) { ok(); return; }
      var s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = function () { ok(); }; s.onerror = function () { gsi = null; no(new Error('gsi')); };
      document.head.appendChild(s);
    });
    return gsi;
  }
  function google_(box, o) {
    cur = o;
    return options().then(function (v) {
      if (!v.google) return 'off';
      if (inApp()) return 'inapp';
      return load().then(function () {
        if (!box.isConnected) return 'gone';
        if (began !== v.google) {
          began = v.google;
          google.accounts.id.initialize({ client_id: v.google, ux_mode: 'popup', auto_select: false, cancel_on_tap_outside: true, itp_support: true, callback: function (r) {
            var c = cur; if (!c || !r || !r.credential) return;
            if (c.wait) c.wait(true);
            fetch(W + '/api/acc/google', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ credential: r.credential, site: c.site || 'terminal' }), cache: 'no-store' })
              .then(function (x) { return x.json().catch(function () { return {}; }); })
              .then(function (j) { if (c.wait) c.wait(false); if (j && j.ok && j.token) c.ok(j); else c.bad((j && j.error) || 'bad_login'); }, function () { if (c.wait) c.wait(false); c.bad('net'); });
          } });
        }
        box.innerHTML = '';
        google.accounts.id.renderButton(box, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'left', locale: o.lang === 'en' ? 'en' : 'th', width: Math.max(220, Math.min(400, Math.floor(o.width || box.clientWidth || 320))) });
        return 'on';
      }, function () { return 'net'; });
    });
  }

  /* ---------- what each rank may do ---------- */
  var T = {
    th: { h: 'แต่ละยศทำอะไรได้บ้าง', s: 'สมัครเองเริ่มที่ {r} · แอดมินเป็นคนปรับยศให้ · ยศเดียวใช้ได้ทั้งสองเว็บ', x: 'ปิด', reviewer: 'ผู้ประเมิน', editor: 'Editor', admin: 'แอดมิน', start: 'เริ่มที่นี่', team: 'ทีมงาน', guest: 'อาจารย์ · ผู้ตรวจ',
      gC: 'SPACEZ Chart', gT: 'SPACEZ TERMINAL', draw: 'กราฟ เครื่องมือวาด และคลื่น 1-2-3-4-5', alt: 'ป้าย ALT', tips: 'บอกเป้าหมาย แนวรับ และช่องแชนแนล', rules: 'เตือนเมื่อนับผิดกฎ', wave: 'ผู้ช่วยคลื่น', waN: 'วันละ {n} ครั้ง', waU: 'แบบย่อ', waA: 'เต็มรูปแบบ', tech: 'เทคนิค SMC · ICT · Wyckoff ฯลฯ', voice: 'เสียงพูดและข่าว', replay: 'ทดสอบย้อนหลัง', lay: 'จำนวนกราฟต่อจอ', sync: 'เส้นที่วาดตามไปทุกเครื่อง', cot: 'รายใหญ่ถืออะไร (CFTC)',
      site: 'หน้าตลาด ข่าว และห้องเรียนหุ้น', elliott: 'ห้องเรียน Elliott Wave', autowave: 'นับคลื่นอัตโนมัติบนเว็บ', exams: 'ห้องสอบ CEWA · IC', brain: 'สมองตลาด (Market Brain)', users: 'ปรับยศและดูผู้ใช้', rd: 'รายวันขึ้นไป', ra: 'ทุกไทม์เฟรม', part: 'บางส่วน' },
    en: { h: 'What each rank may do', s: 'Sign-ups start at {r} · the admin changes ranks · one rank for both sites', x: 'Close', reviewer: 'Reviewer', editor: 'Editor', admin: 'Admin', start: 'Start here', team: 'Team', guest: 'Lecturers',
      gC: 'SPACEZ Chart', gT: 'SPACEZ TERMINAL', draw: 'Charts, drawing tools and waves 1-2-3-4-5', alt: 'ALT labels', tips: 'Targets, support and channels', rules: 'Warns when a count breaks a rule', wave: 'Wave assistant', waN: '{n} a day', waU: 'Light', waA: 'Full', tech: 'Techniques: SMC · ICT · Wyckoff …', voice: 'Spoken notes and news', replay: 'Replay', lay: 'Charts per screen', sync: 'Drawings follow to every device', cot: 'Who holds what (CFTC)',
      site: 'Market pages, news and stock classroom', elliott: 'Elliott Wave classroom', autowave: 'Auto wave count on the site', exams: 'CEWA · IC exam room', brain: 'Market Brain', users: 'Manage users and ranks', rd: 'Daily and up', ra: 'All timeframes', part: 'Partly' }
  };
  var RK = [['free', 'Free', '#9aa7ba'], ['pro', 'Pro', '#5fd3f3'], ['ultra', 'Ultra', '#8fa2ff'], ['elite', 'Elite', '#d79bff'], ['hole', 'Singularity', '#ffb45c'], ['reviewer', '', '#f5c56a'], ['editor', '', '#c084fc'], ['admin', '', '#f8e3a3']];
  // used when the Worker is an older one: the same defaults
  var DEF = (function () {
    var b = { alt: 1, voice: 1 }, t = { t_smc: 1 }, a = function () { var o = {}; for (var i = 0; i < arguments.length; i++) for (var k in arguments[i]) o[k] = arguments[i][k]; return o; }, up = a(b, t, { sync: 1, tips: 1, rules: 1, replay: 'a' });
    return { chart: { free: a(b, { replay: 'd', lay: 1, wa: '3' }), pro: a(b, t, { sync: 1, replay: 'a', lay: 4, wa: '10' }), ultra: a(up, { lay: 6, wa: 'a' }), elite: a(up, { lay: 10, wa: 'a' }), hole: a(up, { lay: 10, wa: 'a' }), reviewer: { alt: 1, sync: 1, replay: 'x', lay: 2, wa: 'x' }, editor: a(up, { wave: 1, cot: 1, lay: 10, wa: 'a' }) },
      term: { free: {}, pro: { elliott: 1, autowave: 1 }, ultra: { elliott: 1, autowave: 1 }, elite: { elliott: 1, autowave: 1 }, hole: { elliott: 1, autowave: 1 }, reviewer: { elliott: 1, autowave: 1, exams: 1 }, editor: { elliott: 1, autowave: 1, exams: 1 } } };
  })();
  function rows(d, L) {
    var c = function (r) { return (d.chart || DEF.chart)[r] || DEF.chart[r] || {}; }, m = function (r) { return (d.term || DEF.term)[r] || DEF.term[r] || {}; };
    var f = function (k) { return function (r) { return r === 'admin' ? true : !!c(r)[k]; }; }, staff = function (r) { return r === 'admin' || r === 'editor'; };
    return [[L.gC], [L.draw, function () { return true; }], [L.alt, f('alt')], [L.tips, f('tips')], [L.rules, f('rules')], [L.wave, function (r) { var v = r === 'admin' ? 'a' : c(r).wa || (c(r).wave ? 'a' : (DEF.chart[r] || {}).wa); return v === 'a' ? L.waA : v === 'u' ? L.waU : +v ? L.waN.replace('{n}', v) : false; }],
      [L.tech, function (r) { return r === 'admin' || ['t_smc', 't_ict', 't_ob', 't_sd', 't_wy', 't_cd'].some(function (k) { return !!c(r)[k]; }); }], [L.voice, f('voice')],
      [L.replay, function (r) { var v = r === 'admin' ? 'a' : c(r).replay; return v === 'a' ? L.ra : v === 'd' ? L.rd : false; }], [L.lay, function (r) { return String(r === 'admin' ? 10 : c(r).lay || 1); }], [L.sync, f('sync')], [L.cot, f('cot')],
      [L.gT], [L.site, function () { return true; }], [L.elliott, function (r) { return r === 'admin' || !!m(r).elliott; }], [L.autowave, function (r) { return r === 'admin' || !!m(r).autowave; }],
      [L.exams, function (r) { return staff(r) || r === 'reviewer'; }], [L.brain, function (r) { return r === 'admin' ? true : r === 'reviewer' ? L.part : false; }], [L.users, function (r) { return r === 'admin'; }]];
  }
  var OK = '<svg viewBox="0 0 20 20" aria-label="yes"><path d="M4.5 10.5l3.7 3.7 7.3-8"/></svg>', NO = '<i aria-label="no"></i>';
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function css() {
    if (document.getElementById('spzRanksCss')) return;
    var s = document.createElement('style'); s.id = 'spzRanksCss';
    s.textContent = '#spzRanks{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:18px;background:rgba(2,4,9,.74);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);font:500 14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans Thai",sans-serif;color:#e8eef8}' +
      '#spzRanks *{box-sizing:border-box}#spzRanks .rk-w{width:min(1080px,100%);max-height:100%;display:flex;flex-direction:column;background:#0b0f18;border:1px solid rgba(255,255,255,.1);border-radius:22px;overflow:hidden}' +
      '#spzRanks header{display:flex;align-items:flex-start;gap:12px;padding:20px 22px 14px}#spzRanks h2{margin:0;font-size:20px;line-height:1.3;font-weight:800;color:#fff}#spzRanks header p{margin:4px 0 0;font-size:13px;color:#a4afc0}' +
      '#spzRanks .rk-x{margin-left:auto;flex:none;height:38px;padding:0 16px;border-radius:99px;border:1px solid rgba(255,255,255,.16);background:none;color:#fff;font:700 13px/1 inherit;font-family:inherit;cursor:pointer}#spzRanks .rk-x:hover{background:rgba(255,255,255,.08)}' +
      '#spzRanks .rk-s{overflow:auto;-webkit-overflow-scrolling:touch;padding:0 0 10px}#spzRanks table{width:100%;border-collapse:separate;border-spacing:0;font-size:13px}#spzRanks th,#spzRanks td{padding:9px 8px;text-align:center;border-top:1px solid rgba(255,255,255,.06);white-space:nowrap}' +
      '#spzRanks thead th{position:sticky;top:0;z-index:2;background:#0b0f18;border-top:0;font-weight:800;color:var(--c,#fff);padding-bottom:10px}#spzRanks thead small{display:block;font-weight:600;font-size:10.5px;color:#8b97a9}#spzRanks thead th.st{box-shadow:inset 0 -2px var(--c)}' +
      '#spzRanks tbody th{position:sticky;left:0;z-index:1;background:#0b0f18;text-align:left;font-weight:600;color:#d5dde9;white-space:normal;min-width:220px;padding-left:22px}#spzRanks .g th{padding-top:18px;color:#fff;font-weight:800;font-size:13.5px;border-top:0}' +
      '#spzRanks td svg{width:19px;height:19px;fill:none;stroke:#5fe0a4;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;display:block;margin:0 auto}#spzRanks td i{display:block;width:10px;height:2px;border-radius:2px;margin:0 auto;background:#3b4557}#spzRanks td b{font-size:12px;font-weight:700;color:#cfe3ff}' +
      '#spzRanks .rk-c{display:none;gap:7px;overflow-x:auto;padding:2px 18px 12px}#spzRanks .rk-c button{flex:none;height:38px;padding:0 15px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.03);color:#d5dde9;font:700 13px/1 inherit;font-family:inherit;cursor:pointer}#spzRanks .rk-c button.on{border-color:var(--c);color:var(--c);background:rgba(255,255,255,.06)}' +
      '@media (max-width:760px){#spzRanks{padding:0;place-items:end stretch}#spzRanks .rk-w{border-radius:22px 22px 0 0;max-height:92%}#spzRanks header{padding:18px 18px 12px}#spzRanks .rk-c{display:flex}#spzRanks thead{display:none}#spzRanks td{display:none;width:1%}#spzRanks td.on{display:table-cell;padding-right:18px}#spzRanks tbody th{padding-left:18px;min-width:0;font-size:14px}#spzRanks th,#spzRanks td{padding-top:11px;padding-bottom:11px}}';
    document.head.appendChild(s);
  }
  function ranks(lang, pick) {
    css();
    options().then(function (d) {
      var L = T[lang === 'en' ? 'en' : 'th'], st = d.rank || 'free', on = pick || st, nm = function (r) { return r[1] || L[r[0]]; }, old = document.getElementById('spzRanks'); if (old) old.remove();
      var el = document.createElement('div'); el.id = 'spzRanks'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', L.h);
      var head = RK.map(function (r) { return '<th scope="col" class="' + (r[0] === st ? 'st' : '') + '" style="--c:' + r[2] + '">' + esc(nm(r)) + '<small>' + esc(r[0] === st ? L.start : r[0] === 'reviewer' ? L.guest : r[0] === 'editor' ? L.team : '\u00a0') + '</small></th>'; }).join('');
      var body = rows(d, L).map(function (w) { return w.length === 1 ? '<tr class="g"><th colspan="9">' + esc(w[0]) + '</th></tr>' : '<tr><th scope="row">' + esc(w[0]) + '</th>' + RK.map(function (r) { var v = w[1](r[0]); return '<td data-r="' + r[0] + '">' + (v === true ? OK : v ? '<b>' + esc(v) + '</b>' : NO) + '</td>'; }).join('') + '</tr>'; }).join('');
      el.innerHTML = '<div class="rk-w"><header><div><h2>' + esc(L.h) + '</h2><p>' + esc(L.s.replace('{r}', nm(RK.filter(function (r) { return r[0] === st; })[0] || RK[0]))) + '</p></div><button type="button" class="rk-x">' + esc(L.x) + '</button></header>' +
        '<div class="rk-c">' + RK.map(function (r) { return '<button type="button" data-r="' + r[0] + '" style="--c:' + r[2] + '">' + esc(nm(r)) + '</button>'; }).join('') + '</div><div class="rk-s"><table><thead><tr><th></th>' + head + '</tr></thead><tbody>' + body + '</tbody></table></div></div>';
      var show = function (r) { on = r; el.querySelectorAll('[data-r]').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-r') === on); }); };
      var close = function () { el.remove(); document.removeEventListener('keydown', key, true); }, key = function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
      el.addEventListener('click', function (e) { if (e.target === el || e.target.closest('.rk-x')) { close(); return; } var b = e.target.closest('.rk-c [data-r]'); if (b) show(b.getAttribute('data-r')); });
      document.addEventListener('keydown', key, true); document.body.appendChild(el); show(on); el.querySelector('.rk-x').focus();
    });
  }
  window.__SPZ_LOGIN = { options: options, google: google_, ranks: ranks, inApp: inApp, get data() { return got; } };
})();
