/* SPACEZ legal pages: theme + language (same settings as the site), section list that follows the scroll */
(function(){
  'use strict';
  var h = document.documentElement, K = 'ma.lang', v = 'th';
  function get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
  var s = get(K); if(s === 'en' || s === 'th') v = s;
  if(/[?&]lang=en/.test(location.search)) v = 'en';
  if(get('ma.theme') === 'light') h.setAttribute('data-theme', 'light');
  function set(l){
    h.setAttribute('lang', l);
    [].forEach.call(document.querySelectorAll('[data-set]'), function(b){ var on = b.getAttribute('data-set') === l; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    document.title = h.getAttribute(l === 'th' ? 'data-tth' : 'data-ten') + ' · SPACEZ';
  }
  set(v);
  document.addEventListener('click', function(e){ var b = e.target.closest('[data-set]'); if(!b) return; var l = b.getAttribute('data-set'); set(l); try { localStorage.setItem(K, l); } catch(x){} });
  var toc = document.querySelector('.toc'), links = [].slice.call(toc.querySelectorAll('a')), secs = links.map(function(a){ return document.getElementById(a.getAttribute('href').slice(1)); }), cur = -1, raf = 0;
  function mark(){
    raf = 0; var y = window.innerHeight * 0.32, k = 0;
    secs.forEach(function(x, i){ if(x && x.getBoundingClientRect().top <= y) k = i; });
    if(window.innerHeight + window.pageYOffset >= document.body.scrollHeight - 4) k = secs.length - 1;
    if(k === cur) return; cur = k;
    links.forEach(function(a, i){ a.classList.toggle('on', i === k); if(i === k) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    if(toc.scrollWidth > toc.clientWidth) toc.scrollTo({ left:links[k].offsetLeft - toc.clientWidth / 2 + links[k].offsetWidth / 2, behavior:'smooth' });
  }
  window.addEventListener('scroll', function(){ if(!raf) raf = requestAnimationFrame(mark); }, { passive:true });
  mark();
})();
