/* the new look is on unless this browser asked for the old one (Settings > ใช้หน้าตาเดิม). Runs before the first paint. */
(function () {
  var d = document.documentElement, q = /[?&]look=(old|new)\b/.exec(location.search);
  try { if (q) localStorage.setItem('spz.look', q[1]); if (localStorage.getItem('spz.look') === 'old') { door(); return; } } catch (e) { /* private window: new look */ }
  if (!window.ShadowRoot || !Element.prototype.attachShadow || !(window.CSS && CSS.supports && CSS.supports('color', 'color-mix(in srgb,red,blue)'))) return;   // a browser from before 2023 keeps the old look
  d.classList.add('nl', 'nl-own'); d.dataset.theme = 'void'; window.SPZ_NLV = '1.2.0';
  /* the way back: a small button on the old look */
  function door() {
    addEventListener('DOMContentLoaded', function () {
      var b = document.createElement('button'), th = function () { b.textContent = d.lang === 'en' ? 'Use the new look' : 'ใช้หน้าตาใหม่'; };
      b.id = 'spzNewLook'; b.type = 'button'; b.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:1200;height:42px;padding:0 18px;border:0;border-radius:21px;font:600 14px/1 system-ui,"Noto Sans Thai",sans-serif;color:#1c140a;background:linear-gradient(180deg,#fff4e0,#f3d3a0);box-shadow:0 12px 30px -8px #000;cursor:pointer'; th();
      b.onclick = function () { try { localStorage.setItem('spz.look', 'new'); } catch (e) { /* ignore */ } location.replace(location.pathname + location.hash); };
      var st = document.createElement('style'); st.textContent = '@media print{#spzNewLook{display:none!important}}'; document.head.appendChild(st);
      document.body.appendChild(b); new MutationObserver(th).observe(d, { attributes: true, attributeFilter: ['lang'] });
    });
  }
})();
