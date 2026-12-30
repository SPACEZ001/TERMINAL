/* ===========================================================================
   SPACEZ DIAGONAL DRAWINGS (2026-12-31, owner's request: "Leading and Ending Diagonal look like a Triangle — make them pointed").
   The lessons come from the Worker with ready-made SVG drawings. part-103 calls window.__SPZ_DG.swap(body) right after a lesson is put on
   the page; every drawing that holds a diagonal is re-shaped here (the lesson texts are untouched):
     contracting -> a rising blade: 3 clearly above 1, 5 above 3, both lines climb and meet in a sharp tip just after wave 5
                    (still by the book: 3 < 1, 5 < 3, 4 < 2, wave 4 dips into wave 1, wave 2 is deep)
     expanding   -> same drawing as before, the mouth of the wedge is filled so the two shapes are told apart at a glance
     two small pictures of the "Motive waves" lesson are drawn new: Leading = blade first, then the trend; Ending = blade last, then the fall
   A drawing is recognised by the d="" of its first guide line (table G). Points are remapped leg by leg, so inner waves keep their shape.
   =========================================================================== */
(function(){
  'use strict';
  if(window.__SPZ_DG) return;
  var NS = 'http://www.w3.org/2000/svg', N = 0;
  /* shape in a 0..1 box: 0 = (0,0), 5 = (1,1). line = height of the upper line above 5's place (throw-over when below 1) */
  function shape(over){ var u = [0, .30, .45, .68, .83, 1], v1 = .67, m = ((over ? .94 : 1) - v1) / .7, m2 = (.645 - .25) / .38;
    var v = [0, v1, .25, v1 + m * .38, .645, 1], c1 = v1 - m * .3, c2 = .25 - m2 * .45, x = (c1 - c2) / (m2 - m);
    return { u:u, v:v, tip:[x, c1 + m * x], up:function(t){ return c1 + m * t; }, lo:function(t){ return c2 + m2 * t; } }; }
  var CON = shape(false), OVER = shape(true);
  /* P: old points 0-5 (left out when the drawing has a six-point skeleton) · a, z: new places of 0 and 5 · o: throw-over · k:'x' expanding */
  var G = {
    'M134.7 135.4 L483.8 82.7':{ a:[30, 264], z:[400, 62] }, 'M128.9 135.4 L459.3 82.7':{ a:[30, 264], z:[372, 66], o:1 },
    'M84.9 113.6 L274 71.6':{ a:[28, 216], z:[222, 58] }, 'M107.5 118.8 L369.3 74.3':{ a:[28, 226], z:[300, 62] }, 'M103.1 118.8 L350.9 74.3':{ a:[28, 226], z:[286, 62] },
    'M26 208.3 L401 133.8':{ a:[26, 226], z:[420, 66] }, 'M286.6 153.5 L600.5 67.6':{ o:1, tx:32 },
    'M39.3 61.5 L186 116':{ P:[[39.3, 61.5], [72.7, 98.7], [89.3, 80.1], [122.7, 117.3], [139.3, 106.1], [166, 132.2]] },
    'M159.3 76.4 L292.7 111.1':{ P:[[159.3, 76.4], [192.7, 102.4], [209.3, 89.4], [239.3, 113.6], [256, 104.3], [279.3, 121]], z:[279.3, 138] },
    'M79.3 113.6 L286 55.9':{ P:[[52.7, 158.2], [106, 106.1], [132.7, 128.4], [186, 83.8], [212.7, 98.7], [266, 57.8]], a:[52.7, 184], o:1 },
    'M166 172.2 L326 122.9':{ P:[[126, 231.4], [179.3, 168.1], [206, 199.8], [252.7, 145.5], [276, 168.1], [306, 127.4]], z:[306, 116] },
    'M332.7 90.4 L486 48.8':{ P:[[292.7, 141], [346, 86.8], [372.7, 113.9], [412.7, 68.7], [436, 86.8], [466, 55.1]], z:[466, 50] },
    'M81.6 103.9 L281.6 51.7':{ P:[[26, 170.8], [92.7, 101], [120.4, 137.6], [181.6, 77.8], [209.3, 101], [259.3, 61.2]], a:[26, 188], z:[250, 60] },
    'M245.4 84.5 L324.1 61.7':{ P:[[222.9, 114.8], [251, 82.9], [265.1, 97.1], [287.6, 72.3], [298.8, 82.9], [312.9, 65.2]], z:[322, 40] },
    'M352.3 104.8 L515.5 66.6':{ P:[[311.5, 152.4], [368.6, 100.9], [397.2, 126.7], [442.1, 83.8], [466.5, 103.1], [499.2, 66.6]], o:1 },
    'M63.9 174.8 L283.3 45.8':{ k:'x' }, 'M78.5 183.7 L382.2 46.8':{ k:'x' }, 'M68.7 183.7 L315.8 46.8':{ k:'x' }
  };
  var THUMB = 'M40 69 L200 106';

  function r1(x){ return Math.round(x * 10) / 10; }
  function pts(d){ return (d.match(/-?\d+(?:\.\d+)?/g) || []).reduce(function(a, x, i){ if(i % 2) a[a.length - 1].push(+x); else a.push([+x]); return a; }, []); }
  function path(p){ return 'M' + p.map(function(q){ return r1(q[0]) + ' ' + r1(q[1]); }).join(' L'); }
  function el(n, a){ var e = document.createElementNS(NS, n); for(var k in a) e.setAttribute(k, a[k]); return e; }
  /* a soft blade between the two lines, brighter toward the tip */
  function blade(svg, poly, from, to){
    var id = 'dg' + (++N), g = el('linearGradient', { id:id, gradientUnits:'userSpaceOnUse', x1:r1(from[0]), y1:r1(from[1]), x2:r1(to[0]), y2:r1(to[1]) });
    g.appendChild(el('stop', { offset:'0', 'class':'dg-s0' })); g.appendChild(el('stop', { offset:'1', 'class':'dg-s1' }));
    svg.insertBefore(el('path', { d:path(poly) + ' Z', fill:'url(#' + id + ')', 'class':'dg-fill' }), svg.firstChild); svg.insertBefore(g, svg.firstChild);
  }
  function guides(svg){ return [].filter.call(svg.querySelectorAll('path.ewv-guide-line'), function(e){ return pts(e.getAttribute('d')).length === 2; }); }

  function contracting(svg, S, gl){
    var P = S.P, sk = svg.querySelector('path.ewv-skel'); if(!P && sk) P = pts(sk.getAttribute('d')); if(!P || P.length !== 6) return;
    var F = S.o ? OVER : CON, a = S.a || P[0], z = S.z || P[5];
    function at(u, v){ return [a[0] + u * (z[0] - a[0]), a[1] + v * (z[1] - a[1])]; }
    var Q = F.u.map(function(u, i){ return at(u, F.v[i]); }), dx = z[0] - P[5][0], dy = z[1] - P[5][1];
    function legOf(x, y){ for(var k = 0; k < 5; k++) if(x >= P[k][0] - .06 && x <= P[k + 1][0] + .06) return k; return -1; }
    function same(p, q){ return Math.abs(p[0] - q[0]) < .15 && Math.abs(p[1] - q[1]) < .15; }
    function mx(x, k){ var A = P[k], B = P[k + 1]; return Q[k][0] + (x - A[0]) / (B[0] - A[0]) * (Q[k + 1][0] - Q[k][0]); }
    function mp(p){
      var i, k; for(i = 0; i < 6; i++) if(same(p, P[i])) return Q[i];
      if((k = legOf(p[0])) < 0) return p;
      return [mx(p[0], k), Q[k][1] + (p[1] - P[k][1]) / (P[k + 1][1] - P[k][1]) * (Q[k + 1][1] - Q[k][1])];
    }
    /* which polylines belong to the diagonal: they start at 0 and end at 5 (another line that only touches 0 or 5 just follows that point) */
    var verts = [];
    [].forEach.call(svg.querySelectorAll('path'), function(e){
      if(e.closest('defs') || gl.indexOf(e) >= 0) return;
      var d = e.getAttribute('d') || '', p = pts(d), c = e.getAttribute('class') || ''; if(/ewv-brk|dg-/.test(c) || p.length < 2) return;
      if(same(p[0], P[0]) && same(p[p.length - 1], P[5])){ var m = p.map(mp); m.forEach(function(q, i){ verts.push([p[i], q]); }); e.setAttribute('d', path(m)); }
      else if(/ewv-arrow/.test(c) && p[0][0] > P[4][0]) e.setAttribute('d', path([[p[0][0] + dx, p[0][1] + dy], [p[1][0] + dx * .7, p[1][1]]]));
      else { var ch = 0; [[0, 0], [0, 5], [p.length - 1, 0], [p.length - 1, 5]].forEach(function(j){ if(p[j[0]] && same(p[j[0]], P[j[1]])){ p[j[0]] = Q[j[1]]; ch = 1; } }); if(ch) e.setAttribute('d', path(p)); }
    });
    P.forEach(function(p, i){ verts.push([p, Q[i]]); });
    [].forEach.call(svg.querySelectorAll('circle'), function(e){ var p = [+e.getAttribute('cx'), +e.getAttribute('cy')]; P.forEach(function(q, i){ if(same(p, q)){ e.setAttribute('cx', r1(Q[i][0])); e.setAttribute('cy', r1(Q[i][1])); } }); });
    var oldTip = pts(gl[0].getAttribute('d'))[1], tip = at(F.tip[0], F.tip[1]), down = z[1] > a[1];
    [].forEach.call(svg.querySelectorAll('text'), function(e){
      var c = e.getAttribute('class') || '', x = +e.getAttribute('x'), y = +e.getAttribute('y'), best = null, bd = 40;
      function put(nx, ny){ e.setAttribute('x', r1(nx)); e.setAttribute('y', r1(ny)); }
      if(/ewv-brk/.test(c)) return;
      if(/ewv-(sub)?lab|ewv-ent-t/.test(c)){ verts.forEach(function(q){ var g = Math.abs(q[0][1] - y); if(Math.abs(q[0][0] - x) < .6 && g < bd){ bd = g; best = q; } }); if(best) put(best[1][0], best[1][1] + (y - best[0][1])); return; }
      if(!/ewv-note-t/.test(c)) return;
      if(Math.abs(x - oldTip[0]) < 8 && Math.abs(y - oldTip[1]) < 14) put(tip[0], tip[1] - 9);                                       /* "apex" */
      else if(Math.abs(x - P[4][0]) < 34 && Math.abs(y - P[4][1]) < 9) put(Q[4][0] + 16, (Q[1][1] + Q[4][1]) / 2 + 4);                 /* "overlap" */
      else if(Math.abs(x - P[5][0]) < 14 && Math.abs(y - P[5][1]) < 20){ put(Q[5][0] - (S.tx || 12), Q[5][1] - 10); e.setAttribute('text-anchor', 'end'); e.style.textAnchor = 'end'; }   /* "throw-over" */
    });
    [].forEach.call(svg.querySelectorAll('text.ewv-tag-t'), function(e){ var x = +e.getAttribute('x'), y = +e.getAttribute('y'); if(x > P[0][0] && x < P[5][0] && y < P[5][1]) e.setAttribute('y', r1(Math.min(y, Q[5][1] - 26))); });   /* name of the pattern: clear of label 5 */
    fallText(svg);
    var rc = svg.querySelector('rect.ewv-zone-bad');
    if(rc){ var y0 = Math.min(Q[1][1], Q[4][1]), y1 = Math.max(Q[1][1], Q[4][1]); rc.setAttribute('x', r1(Q[1][0])); rc.setAttribute('width', r1(Q[4][0] + 12 - Q[1][0])); rc.setAttribute('y', r1(y0)); rc.setAttribute('height', r1(Math.max(5, y1 - y0))); }
    /* brackets under the drawing keep their row, only the sides move */
    var br = [].filter.call(svg.querySelectorAll('path'), function(e){ return /ewv-brk/.test(e.getAttribute('class') || ''); }), bt = [].filter.call(svg.querySelectorAll('text'), function(e){ return /ewv-brk/.test(e.getAttribute('class') || ''); });
    if(br.length === 5) br.forEach(function(e, k){ var p = pts(e.getAttribute('d')), l = Q[k][0] + 3, r = Q[k + 1][0] - 3; e.setAttribute('d', path([[l, p[0][1]], [l, p[1][1]], [r, p[2][1]], [r, p[3][1]]])); if(bt[k]) bt[k].setAttribute('x', r1((l + r) / 2)); });
    /* the two lines run into the tip */
    var s1 = at(.18, F.up(.18)), s2 = at(.36, F.lo(.36));
    gl[0].setAttribute('d', path([s1, tip])); if(gl[1]) gl[1].setAttribute('d', path([s2, tip]));
    gl.slice(0, 2).forEach(function(e){ e.setAttribute('class', 'dg-line'); });
    blade(svg, [Q[0], Q[1], tip, Q[2]], Q[0], tip);
    svg.appendChild(el('circle', { cx:r1(tip[0]), cy:r1(tip[1]), r:2.6, 'class':'dg-tip' }));
    /* room for the tip */
    var vb = (svg.getAttribute('viewBox') || '').split(/\s+/).map(Number);
    if(vb.length === 4){ var top = Math.min(tip[1] - 24, vb[1]), right = Math.max(vb[0] + vb[2], tip[0] + 26); svg.setAttribute('viewBox', [vb[0], r1(down ? vb[1] : top), r1(right - vb[0]), r1(vb[3] + (down ? 0 : vb[1] - top))].join(' ')); }
  }
  /* "sharp reversal" goes under the head of its arrow */
  function fallText(svg){
    var ar = svg.querySelector('path.ewv-arrow'), q = ar && pts(ar.getAttribute('d'))[1]; if(!q) return;
    [].forEach.call(svg.querySelectorAll('text.ewv-note-bad'), function(e){ var x = +e.getAttribute('x'), y = +e.getAttribute('y'); if(Math.abs(x - q[0]) < 40 && Math.abs(y - q[1]) < 60){ e.setAttribute('x', r1(q[0])); e.setAttribute('y', r1(q[1] + 18)); e.style.textAnchor = 'middle'; } });
  }
  function expanding(svg, gl){
    var zr = svg.querySelector('rect.ewv-zone-bad'), zx = zr ? +zr.getAttribute('x') + +zr.getAttribute('width') : 0;
    [].forEach.call(svg.querySelectorAll('text.ewv-note-bad'), function(e){ if(zr && Math.abs(+e.getAttribute('x') - zx) < 12) e.setAttribute('y', r1(+e.getAttribute('y') + 17)); });
    fallText(svg);
    var u = pts(gl[0].getAttribute('d')), l = pts(gl[1].getAttribute('d'));
    blade(svg, [u[0], u[1], l[1], l[0]], [u[0][0], (u[0][1] + l[0][1]) / 2], [u[1][0], (u[1][1] + l[1][1]) / 2]);
    gl.slice(0, 2).forEach(function(e){ e.setAttribute('class', 'dg-line'); });
  }
  /* the two small pictures on "Motive waves" */
  function thumb(svg, end){
    var F = end ? OVER : CON, a = end ? [66, 104] : [16, 120], z = end ? [150, 30] : [102, 44];
    function at(u, v){ return [a[0] + u * (z[0] - a[0]), a[1] + v * (z[1] - a[1])]; }
    var Q = F.u.map(function(u, i){ return at(u, F.v[i]); }), tip = at(F.tip[0], F.tip[1]);
    svg.setAttribute('viewBox', '0 0 220 136'); svg.innerHTML = '';
    if(end) svg.appendChild(el('path', { d:'M10 128 L34 96 L44 108 L66 104'.replace('L44 108 L66 104', 'L46 112 L58 92 L66 104'), 'class':'dg-ctx' }));
    svg.appendChild(el('path', { d:path([at(.18, F.up(.18)), tip]), 'class':'dg-line' })); svg.appendChild(el('path', { d:path([at(.36, F.lo(.36)), tip]), 'class':'dg-line' }));
    svg.appendChild(el('path', { d:path(Q), fill:'none', 'class':'ewv-path' }));
    svg.appendChild(el('path', { d:end ? path([Q[5], [168, 74], [178, 60], [206, 122]]) : path([Q[5], [122, 92], [152, 40], [166, 58], [206, 10]]), 'class':'dg-next' }));
    Q.forEach(function(q, i){ if(!i) return; svg.appendChild(el('circle', { cx:r1(q[0]), cy:r1(q[1]), r:2.6, 'class':'ewv-dot' })); var t = el('text', { x:r1(q[0]), y:r1(q[1] + (i % 2 ? -7 : 15)), 'class':'ewv-lab dg-lab' }); t.textContent = i; svg.appendChild(t); });
    blade(svg, [Q[0], Q[1], tip, Q[2]], Q[0], tip);
  }

  function one(svg){
    if(svg.__dg) return; svg.__dg = 1;
    var gl = guides(svg); if(!gl.length) return;
    var key = gl[0].getAttribute('d').trim(), S = G[key];
    if(key === THUMB){ var b = svg.closest('[data-node]'), n = b && b.getAttribute('data-node'); if(n === 'diag-lead' || n === 'diag-end') thumb(svg, n === 'diag-end'); return; }
    if(!S) return;
    svg.classList.add('dg');
    if(S.k === 'x') expanding(svg, gl); else contracting(svg, S, gl);
  }
  window.__SPZ_DG = { swap:function(root){ [].forEach.call(root.querySelectorAll('svg.ewv-svg'), function(s){ try { one(s); } catch(e){ if(window.console) console.warn('diagonal drawing', e); } }); } };
})();
