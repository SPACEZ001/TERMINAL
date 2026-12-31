/* SPACEZ TERMINAL, the new look: the shows on the Dynamic Island (announcements, festivals). The same engine as SPACEZ Chart 4.16 / 4.17: made by a script from the
   chart's pieces, do not edit here. SPZ_SHOW(root, A) → { show, stop, on, looks, pal, amb }. */
window.SPZ_SHOW = (R, A) => {
  const FONT = '"Inter","SPZAnuphan","Anuphan","Noto Sans Thai",system-ui,sans-serif', MONO = 'ui-monospace,Menlo,monospace', SPZ_LOGO_D = 'M30.8 0L3.6 64.9L30.8 92.6V74.5L18.3 61.7L30.8 33.2Z M33.2 0L60.4 64.9L33.2 92.6V74.5L45.7 61.7L33.2 33.2Z M6.4 49.6L0 56V64.5Z M57.6 49.6L64 56V64.5Z M0 65.8V70.9L3.8 74.9L4.2 72.1L32 100L59.8 72.1L60.2 74.9L64 70.9V65.8L32 97.7Z';
  const I18N = { th: {}, en: {} }, lang = () => A.lang(), t = k => I18N[lang()][k] || k, esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const Island = { get el() { return A.el; }, get mode() { return A.mode(); }, close() { A.close(); }, compact() { A.fit(); }, fit() { A.fit(); }, open() {}, flash() {}, wel: false, timer: 0 }, BX7 = { busy: false, t: [] }, lz3Reset = () => {}, IslandFx = { di: false }, ST = { symbol: 'x' }, SYM = { x: { get ring() { return A.ring(); } } }, ISL = { get pal() { return A.pal(); } }, RV = { get on() { return !A.muted(); } }, LS_KEY = 'spz.nl';
  const ISL_PAL = {
    titan: { w: 'ieTitan', c: ['#e9eef6', '#8e9bb0', '#ffffff'], },
    gold: { w: 'ieGold', c: ['#f5c76a', '#0a84ff', '#64d2ff'], },
    champ: { w: 'ieChamp', c: ['#f3dfb6', '#b8925a', '#fff3da'], },
    mid: { w: 'ieMid', c: ['#64d2ff', '#0a84ff', '#bf5af2'], },
    aur: { w: 'ieAur', c: ['#5eead4', '#a78bfa', '#f472b6'], },
    rose: { w: 'ieRose', c: ['#f6c9c0', '#d99a8e', '#fff0ec'], },
    mkt: { w: 'ieMkt', c: null, g: '' }
  };
  Object.assign(ISL_PAL, {
    obs: { w: 'ieObs', c: ['#e6ebf3', '#3a404c', '#ffffff'], m: 'comet' },
    plat: { w: 'iePlat', c: ['#f4f6fa', '#aeb8c7', '#ffffff'], m: 'breath' },
    emer: { w: 'ieEmer', c: ['#34d399', '#f5c76a', '#a7f3d0'], m: 'twin', ring: ['#064e3b', '#34d399', '#f7dc8c'] },
    sapph: { w: 'ieSapph', c: ['#60a5fa', '#c7d2fe', '#eef2ff'], m: 'twin', ring: ['#172e72', '#60a5fa', '#eef2ff'] },
    ruby: { w: 'ieRuby', c: ['#fb7185', '#fecdd3', '#fff1f2'], m: 'twin', ring: ['#6b0f2a', '#fb7185', '#fff1f2'] },
    royal: { w: 'ieRoyal', c: ['#e5c372', '#93c5fd', '#fff4cf'], m: 'twin', ring: ['#14214d', '#e5c372', '#fff4cf'] },
    prism: { w: 'iePrism', c: ['#a78bfa', '#22d3ee', '#f472b6'], m: 'prism' },
    swap: { w: 'ieSwap', c: ['#f5c76a', '#e9eef6', '#b8925a'], m: 'swap' }
  });
  ISL_PAL.hole = { w: 'ieHole', c: ['#ff8a2a', '#fff0d4', '#c0260c'], m: 'twin', ring: ['#2a0a04', '#ff8a2a', '#fff3dc'] };
  const FVM = (() => {
    const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    const nt = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return m ? 12 * (+m[3] + 1) + N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) : null; };
    const hz = m => 440 * Math.pow(2, (m - 69) / 12);
    // "C4 1.5" = note and beats, "." = rest; chords "F:F3 A3 C4 4" = bass note, notes, beats
    const mel = s => s.trim().split(/\s*[,|]\s*/).filter(Boolean).map(x => { const a = x.trim().split(/\s+/); return [a[0] === '.' ? null : nt(a[0]), +a[1]]; });
    const CH = { C: 'C3 E3 G3', Cm: 'C3 Eb3 G3', C7: 'C3 E3 Bb3', D: 'D3 F#3 A3', D7: 'D3 F#3 C4', Dm: 'D3 F3 A3', E: 'E3 G#3 B3', E7: 'E3 G#3 D4', Em: 'E3 G3 B3', F: 'F3 A3 C4', 'F#m': 'F#3 A3 C#4', F7: 'F3 A3 Eb4', G: 'G3 B3 D4', G7: 'G3 B3 F4', A: 'A3 C#4 E4', Am: 'A3 C4 E4', Bb: 'Bb3 D4 F4', Bm: 'B3 D4 F#4', B7: 'B3 D#4 A4', Gm: 'G3 Bb3 D4' };
    const cho = s => s.trim().split(/\s*[,|]\s*/).filter(Boolean).map(x => { const a = x.trim().split(/\s+/); return [CH[a[0]].split(' ').map(nt), +a[1]]; });
    const TUNES = {
      auld: { bpm: 84, pick: 1, bell: 1, pad: 1, tk: 0,
        m: 'C4 1 | F4 1.5, F4 .5, F4 1, A4 1 | G4 1.5, F4 .5, G4 1, A4 1 | F4 1.5, F4 .5, A4 1, C5 1 | D5 3, D5 1 | C5 1.5, A4 .5, A4 1, F4 1 | G4 1.5, F4 .5, G4 1, A4 1 | F4 1.5, D4 .5, D4 1, C4 1 | F4 3, D5 1 |' +
          'C5 1.5, A4 .5, A4 1, F4 1 | G4 1.5, F4 .5, G4 1, D5 1 | C5 1.5, A4 .5, A4 1, C5 1 | D5 3, F5 1 | C5 1.5, A4 .5, A4 1, F4 1 | G4 1.5, F4 .5, G4 1, A4 1 | F4 1.5, D4 .5, D4 1, C4 1 | F4 3, . 1',
        c: 'F 4 | C7 4 | F 4 | Bb 4 | F 4 | C7 4 | Bb 2, C7 2 | F 4 | F 4 | C7 4 | F 2, F7 2 | Bb 4 | F 4 | C7 4 | Bb 2, C7 2 | F 4' },
      jingle: { bpm: 176, pick: 0, bell: 1, pad: 1, tk: 1,
        m: 'G4 1, E5 1, D5 1, C5 1 | G4 3, G4 .5, G4 .5 | G4 1, E5 1, D5 1, C5 1 | A4 4 | A4 1, F5 1, E5 1, D5 1 | B4 4 | G5 1, G5 1, F5 1, D5 1 | E5 4 | G4 1, E5 1, D5 1, C5 1 | G4 4 | G4 1, E5 1, D5 1, C5 1 | A4 3, A4 1 | A4 1, F5 1, E5 1, D5 1 | G5 1, G5 1, G5 1, G5 1 | A5 1, G5 1, F5 1, D5 1 | C5 2, G5 2 |' +
          'E5 1, E5 1, E5 2 | E5 1, E5 1, E5 2 | E5 1, G5 1, C5 1.5, D5 .5 | E5 4 | F5 1, F5 1, F5 1.5, F5 .5 | F5 1, E5 1, E5 1, E5 .5, E5 .5 | E5 1, D5 1, D5 1, E5 1 | D5 2, G5 2 | E5 1, E5 1, E5 2 | E5 1, E5 1, E5 2 | E5 1, G5 1, C5 1.5, D5 .5 | E5 4 | F5 1, F5 1, F5 1.5, F5 .5 | F5 1, E5 1, E5 1, E5 .5, E5 .5 | G5 1, G5 1, F5 1, D5 1 | C5 4',
        c: 'C 4 | C 4 | C 4 | F 4 | F 4 | G 4 | G7 4 | C 4 | C 4 | C 4 | C 4 | F 4 | F 4 | G 4 | G7 4 | C 2, G 2 | C 4 | C 4 | C 4 | C 4 | F 4 | C 4 | D7 4 | G 4 | C 4 | C 4 | C 4 | C 4 | F 4 | C 4 | G7 4 | C 4' },
      canon: { bpm: 72, pick: 0, bell: 1, pad: 1, tk: 0,
        m: 'F#5 2, E5 2 | D5 2, C#5 2 | B4 2, A4 2 | B4 2, C#5 2 | D5 2, C#5 2 | B4 2, A4 2 | G4 2, F#4 2 | G4 2, E4 2 | D4 1, F#4 1, A4 1, G4 1 | F#4 1, D4 1, F#4 1, E4 1 | D4 1, B3 1, D4 1, A4 1 | G4 1, B4 1, A4 1, G4 1 | F#5 1, D5 .5, E5 .5, F#5 1, E5 .5, D5 .5 | B4 1, D5 1, A4 1, C#5 1 | B4 .5, D5 .5, G5 1, F#5 1, A5 1 | B5 1, G5 1, E5 1, A5 1',
        c: 'D 2, A 2 | Bm 2, F#m 2 | G 2, D 2 | G 2, A 2 | D 2, A 2 | Bm 2, F#m 2 | G 2, D 2 | G 2, A 2 | D 2, A 2 | Bm 2, F#m 2 | G 2, D 2 | G 2, A 2 | D 2, A 2 | Bm 2, F#m 2 | G 2, D 2 | G 2, A 2' },
      // written for SPACEZ
      spook: { bpm: 104, pick: 0, bell: 2, pad: 2, tk: 0,
        m: 'A4 .5, E5 .5, C5 .5, E5 .5, A4 .5, E5 .5, C5 .5, E5 .5 | G#4 .5, E5 .5, B4 .5, E5 .5, G#4 .5, E5 .5, D5 .5, B4 .5 | A4 .5, F5 .5, C5 .5, F5 .5, A4 .5, F5 .5, D5 .5, F5 .5 | D#5 1, E5 2, . 1 | C5 .5, A5 .5, E5 .5, A5 .5, C5 .5, A5 .5, E5 .5, C5 .5 | B4 .5, G#5 .5, E5 .5, G#5 .5, D5 .5, B4 .5, G#4 .5, B4 .5 | A4 1, C5 .5, B4 .5, A4 1, G#4 1 | A4 3, . 1',
        c: 'Am 4 | E7 4 | F 4 | E 4 | Am 4 | E7 4 | Dm 2, E7 2 | Am 4' },
      gold: { bpm: 126, pick: 0, bell: 1, pad: 1, tk: 2,
        m: 'G5 .5, A5 .5, G5 .5, E5 .5, D5 1, E5 1 | G5 .5, E5 .5, D5 .5, C5 .5, D5 2 | E5 .5, G5 .5, A5 .5, C6 .5, A5 1, G5 1 | E5 .5, D5 .5, E5 .5, G5 .5, D5 2 | C5 .5, D5 .5, E5 .5, G5 .5, A5 1, G5 .5, A5 .5 | C6 1, A5 .5, G5 .5, E5 1, G5 1 | A5 .5, G5 .5, E5 .5, D5 .5, E5 .5, D5 .5, C5 .5, A4 .5 | C5 3, . 1',
        c: 'C 4 | G 4 | Am 4 | G 4 | F 4 | Am 4 | G 4 | C 4' },
      water: { bpm: 112, pick: 0, bell: 3, pad: 1, tk: 2,
        m: 'D5 .5, D5 .5, F#5 .5, A5 .5, B5 .5, A5 .5, F#5 1 | E5 .5, F#5 .5, A5 .5, F#5 .5, E5 1, D5 1 | B4 .5, D5 .5, E5 .5, F#5 .5, A5 .5, F#5 .5, E5 .5, D5 .5 | E5 2, . 1, A4 1 | D5 .5, E5 .5, F#5 .5, A5 .5, B5 1, D6 1 | B5 .5, A5 .5, F#5 .5, E5 .5, F#5 1, A5 1 | E5 .5, F#5 .5, E5 .5, D5 .5, B4 .5, D5 .5, E5 .5, F#5 .5 | D5 3, . 1',
        c: 'D 4 | A 4 | G 4 | A 4 | D 4 | Bm 4 | G 2, A 2 | D 4' },
      moon: { bpm: 76, pick: 0, bell: 3, pad: 1, tk: 0,
        m: 'E5 1.5, D5 .5, B4 1, A4 1 | G4 1, A4 1, B4 2 | D5 1.5, E5 .5, G5 1, E5 1 | D5 3, . 1 | E5 1, G5 1, A5 1, G5 1 | E5 1, D5 1, B4 2 | A4 1, B4 1, D5 1, B4 1 | G4 3, . 1',
        c: 'G 4 | Em 4 | C 4 | D 4 | C 4 | G 4 | Am 2, D 2 | G 4' }
    };
    let ac = null, out = null, wet = null, timer = 0, now = null, vol = 0.5, duckT = 1;
    function graph(c) {
      const o = c.createGain(), cp = c.createDynamicsCompressor(), cv = c.createConvolver(), w = c.createGain();
      cp.threshold.value = -16; cp.ratio.value = 4; cp.attack.value = 0.004; cp.release.value = 0.2;
      const n = Math.floor(c.sampleRate * 2.6), ir = c.createBuffer(2, n, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((Math.random() * 2 - 1) - lp) * (0.62 - 0.5 * t); d[i] = lp * Math.pow(1 - t, 3.1) * (i < 400 ? i / 400 : 1); } }
      cv.buffer = ir; w.gain.value = 0.34;
      w.connect(cv); cv.connect(o); o.connect(cp); cp.connect(c.destination);
      return { o, w };
    }
    function env(g, t, a, d, v) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
    function osc(c, ty, f, t, a, d, v, to) { const x = c.createOscillator(), g = c.createGain(); x.type = ty; x.frequency.value = f; env(g, t, a, d, v); x.connect(g); to.forEach(z => g.connect(z)); x.start(t); x.stop(t + a + d + 0.05); return x; }
    // music box (1), colder and a little out of tune (2), wooden bar (3)
    function bell(c, G, kind, m, t, v) {
      const f = hz(m), to = [G.o, G.w];
      if (kind === 3) { osc(c, 'sine', f, t, 0.003, 0.5, v * 0.5, to); osc(c, 'sine', f * 3.93, t, 0.002, 0.1, v * 0.16, to); osc(c, 'triangle', f * 2, t, 0.002, 0.16, v * 0.07, to); return; }
      const de = kind === 2 ? 1.004 : 1;
      osc(c, 'sine', f, t, 0.003, 1.5, v * 0.42, to); osc(c, 'sine', f * 2.0 * de, t, 0.002, 0.7, v * 0.13, to); osc(c, 'sine', f * 3.01, t, 0.002, 0.34, v * 0.1, to); osc(c, 'sine', f * 5.4, t, 0.001, 0.12, v * 0.05, to);
      if (kind === 2) osc(c, 'sine', f * 0.5 * 1.006, t, 0.02, 1.3, v * 0.1, to);
    }
    function pad(c, G, ns, t, d, cold) {
      const lp = c.createBiquadFilter(), g = c.createGain();
      lp.type = 'lowpass'; lp.frequency.value = cold ? 620 : 900; lp.Q.value = 0.4;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + Math.min(0.5, d * 0.4)); g.gain.setValueAtTime(0.05, t + d * 0.75); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.35);
      lp.connect(g); g.connect(G.o); g.connect(G.w);
      ns.forEach(n => [-5, 5].forEach(ct => { const x = c.createOscillator(); x.type = cold ? 'sawtooth' : 'triangle'; x.frequency.value = hz(n); x.detune.value = ct; const a = c.createGain(); a.gain.value = cold ? 0.42 : 0.9; x.connect(a); a.connect(lp); x.start(t); x.stop(t + d + 0.4); }));
      osc(c, 'sine', hz(ns[0] - 12), t, 0.02, Math.min(1.5, d), 0.14, [G.o]);
    }
    let nz = null;
    function hit(c, G, t, f, q, d, v) {
      if (!nz || nz.sampleRate !== c.sampleRate) { nz = c.createBuffer(1, c.sampleRate * 0.4, c.sampleRate); const x = nz.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
      const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
      s.buffer = nz; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; env(g, t, 0.002, d, v); s.connect(b); b.connect(g); g.connect(G.o); g.connect(G.w); s.start(t); s.stop(t + d + 0.05);
    }
    // the whole tune once, from time t; returns how long it lasts
    function put(c, G, k, t) {
      const T = TUNES[k], b = 60 / T.bpm, M = mel(T.m), H = cho(T.c);
      let x = t; M.forEach((n, i) => { if (n[0] != null) { bell(c, G, T.bell, n[0], x, 0.62 + (i % 4 === 0 ? 0.12 : 0)); if (T.bell === 1 && n[1] >= 2) bell(c, G, 1, n[0] + 12, x + b * 0.5, 0.16); } x += n[1] * b; });
      let y = t + T.pick * b; const y0 = y; H.forEach(h => { const d = h[1] * b; pad(c, G, h[0], y, d, T.pad === 2); if (T.bell !== 2) for (let j = 0; j < h[1]; j++) bell(c, G, T.bell, h[0][j % 3] + 12, y + (j + 0.5) * b, 0.1); y += d; });
      const beats = Math.round((y - y0) / b);
      if (T.tk === 1) for (let j = 0; j < beats * 2; j++) { const w = y0 + j * b / 2; hit(c, G, w, 8200, 5, 0.11, j % 4 === 0 ? 0.1 : 0.045); hit(c, G, w + 0.012, 5900, 7, 0.08, j % 4 === 0 ? 0.05 : 0.02); }
      if (T.tk === 2) for (let j = 0; j < beats; j++) { const w = y0 + j * b; if (j % 4 === 0) osc(c, 'sine', 96, w, 0.003, 0.22, 0.2, [G.o]); if (j % 2 === 1) hit(c, G, w, 2300, 2, 0.07, 0.07); hit(c, G, w + b / 2, 7600, 4, 0.04, 0.03); }
      return Math.max(x, y) - t;
    }
    const lev = () => Math.max(0.0001, vol * duckT * 0.9);
    let mk = () => { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = graph(ac); } } catch (e) { ac = null; } return ac; };
    // called from a real tap: the browser lets sound through from now on (4.14.0 — before, the tune was planned while the sound was still asleep, so nothing was heard)
    function unlock() { if (!mk() || ac.state === 'running') return; try { const b = ac.createBufferSource(); b.buffer = ac.createBuffer(1, 1, 22050); b.connect(ac.destination); b.start(0); const p = ac.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* the next tap */ } }
    // 4.19.0: the file player. One <audio> for all tunes; the first tap wakes it (iPhone), so a tune may start by itself later
    let au = null, awake = false, seq = 0, file = false, fade = 0;
    const SIL = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
    const auEl = () => { if (!au) { au = new Audio(); au.__vw427 = 1; au.preload = 'auto'; au.setAttribute('playsinline', ''); } return au; };
    const fVol = () => Math.max(0, Math.min(1, vol * duckT * 1.3));
    function wake() { if (awake || now) return; try { const a = auEl(); a.muted = true; a.src = SIL; const p = a.play(); if (p && p.then) p.then(() => { awake = true; if (!now) { a.pause(); a.muted = false; } }, () => { if (!now) a.muted = false; }); } catch (e) { /* the next tap */ } }
    function play(k, max) {
      if (!TUNES[k]) return false;
      stop(true); clearInterval(fade);
      const a = auEl(), me = ++seq; let n = 0, over = false; now = k; file = true;
      const old = () => { if (seq !== me || over) return; over = true; file = false; now = null; synth(k, max); };
      a.onended = () => { if (seq !== me) return; if (max && ++n >= max) { stop(true); return; } try { a.currentTime = 0; a.play().catch(() => {}); } catch (e) { /* ignore */ } };
      a.onerror = () => { if (seq === me) old(); };
      try {
        a.muted = false; a.volume = fVol(); a.src = 'music/' + k + '.mp3?v=1'; const p = a.play();
        if (p && p.then) p.then(() => { awake = true; }, e => { if (seq !== me) return; if (e && e.name === 'NotAllowedError') { now = null; file = false; try { document.dispatchEvent(new CustomEvent('spz:fvm', { detail: 'blocked' })); } catch (x) { /* ignore */ } } else if (!(e && e.name === 'AbortError')) old(); });
      } catch (e) { old(); }
      tell(); return true;
    }
    function synth(k, max) {
      if (!TUNES[k] || !mk()) return false;
      stop(true);
      const me = out = graph(ac); now = k; let n = 0, begun = false;
      const go = () => {
        if (begun || now !== k || out !== me) return; begun = true;
        me.o.gain.setValueAtTime(0.0001, ac.currentTime); me.o.gain.linearRampToValueAtTime(lev(), ac.currentTime + 0.6);
        let at = ac.currentTime + 0.12;
        const next = () => { if (now !== k || out !== me) return; if (max && n >= max) { timer = setTimeout(() => { if (now === k && out === me) stop(); }, Math.max(100, (at - ac.currentTime + 1.4) * 1000)); return; } const d = put(ac, me, k, at); at += d + (++n % 2 ? 0 : 60 / TUNES[k].bpm * 4); timer = setTimeout(next, Math.max(300, (at - ac.currentTime - 1.2) * 1000)); };
        next(); tell();
      };
      if (ac.state === 'running') go();
      else { unlock(); try { const p = ac.resume(); if (p && p.then) p.then(go, () => {}); } catch (e) { /* see below */ } ac.addEventListener('statechange', () => { if (ac.state === 'running') go(); }); setTimeout(() => { if (!begun && now === k && out === me) { now = null; try { document.dispatchEvent(new CustomEvent('spz:fvm', { detail: 'blocked' })); } catch (e) { /* ignore */ } } }, 1800); }
      return true;
    }
    function stop(quick) {
      clearTimeout(timer);
      if (file && au) {
        const a = au, was = now; now = null; file = false; seq++; clearInterval(fade); a.onended = a.onerror = null;
        if (quick || a.paused) { try { a.pause(); } catch (e) { /* ignore */ } }
        else { const v0 = a.volume, t0 = Date.now(); fade = setInterval(() => { const q = 1 - (Date.now() - t0) / 700; if (q <= 0) { clearInterval(fade); try { a.pause(); } catch (e) { /* ignore */ } } else a.volume = Math.max(0, v0 * q); }, 40); }
        if (was) tell(); return;
      }
      const G = out, was = now; now = null;
      if (ac && G && was) { try { const t = ac.currentTime; G.o.gain.cancelScheduledValues(t); G.o.gain.setValueAtTime(G.o.gain.value, t); G.o.gain.linearRampToValueAtTime(0.0001, t + (quick ? 0.08 : 0.7)); setTimeout(() => { try { G.o.disconnect(); } catch (e) { /* ignore */ } }, quick ? 160 : 900); } catch (e) { /* ignore */ } }
      if (was) tell();
    }
    // 4.15.0: the short sound that goes with an announcement on the island (made here too, no recordings)
    const SFX = {
      chime: (c, G, t) => [76, 83, 88, 95].forEach((m, i) => bell(c, G, 1, m, t + i * 0.085, 0.42)),
      bell: (c, G, t) => { bell(c, G, 1, 79, t, 0.8); bell(c, G, 1, 86, t + 0.02, 0.4); bell(c, G, 1, 79, t + 0.75, 0.5); },
      fan: (c, G, t) => { [[60, 0], [64, 0.13], [67, 0.26], [72, 0.4]].forEach(x => { [0, 7, 12].forEach(k => osc(c, 'sawtooth', hz(x[0] + k), t + x[1], 0.012, x[1] > 0.3 ? 0.9 : 0.14, 0.035, [G.o, G.w])); }); hit(c, G, t + 0.4, 6200, 1.2, 0.9, 0.1); },
      deep: (c, G, t) => { const o = osc(c, 'sine', 52, t, 0.35, 1.7, 0.5, [G.o, G.w]); o.frequency.setValueAtTime(38, t); o.frequency.exponentialRampToValueAtTime(74, t + 0.9); hit(c, G, t + 0.55, 900, 0.7, 0.9, 0.12); [64, 71, 76].forEach((m, i) => bell(c, G, 1, m, t + 0.85 + i * 0.05, 0.3)); },
      boom: (c, G, t) => { [0, 0.42, 0.75].forEach((d, i) => { const o = osc(c, 'sine', 120, t + d, 0.004, 0.5, 0.5 - i * 0.1, [G.o, G.w]); o.frequency.setValueAtTime(150, t + d); o.frequency.exponentialRampToValueAtTime(40, t + d + 0.35); hit(c, G, t + d, 1500, 0.6, 0.35, 0.3); for (let j = 0; j < 9; j++) hit(c, G, t + d + 0.25 + Math.random() * 0.6, 5200 + Math.random() * 3000, 6, 0.03, 0.07); }); },
      zap: (c, G, t) => { for (let j = 0; j < 7; j++) { const d = j * 0.045 + Math.random() * 0.03, o = osc(c, 'sawtooth', 300 + Math.random() * 1400, t + d, 0.002, 0.05, 0.06, [G.o, G.w]); o.frequency.exponentialRampToValueAtTime(90, t + d + 0.05); } hit(c, G, t, 3400, 0.8, 0.35, 0.22); osc(c, 'sine', hz(45), t + 0.3, 0.02, 0.9, 0.2, [G.o]); },
      drop: (c, G, t) => [0, 0.16, 0.36].forEach((d, i) => { const f = [620, 830, 540][i], o = osc(c, 'sine', f, t + d, 0.004, 0.22, 0.32, [G.o, G.w]); o.frequency.setValueAtTime(f * 0.6, t + d); o.frequency.exponentialRampToValueAtTime(f * 1.7, t + d + 0.09); }),
      tick: (c, G, t) => { for (let j = 0; j < 9; j++) { osc(c, 'square', [1200, 1500, 980][j % 3], t + j * 0.055, 0.001, 0.02, 0.045, [G.o]); } bell(c, G, 3, 84, t + 0.55, 0.6); },
      ping: (c, G, t) => [0, 0.7].forEach(d => { osc(c, 'sine', 1046, t + d, 0.003, 0.9, 0.24 - d * 0.12, [G.o, G.w]); osc(c, 'sine', 2093, t + d, 0.003, 0.3, 0.05, [G.w]); }),
      alert: (c, G, t) => { for (let j = 0; j < 3; j++) { osc(c, 'square', 880, t + j * 0.36, 0.006, 0.13, 0.085, [G.o, G.w]); osc(c, 'square', 660, t + 0.17 + j * 0.36, 0.006, 0.13, 0.085, [G.o, G.w]); } },
      dark: (c, G, t) => { [33, 34, 40].forEach((m, i) => { const o = osc(c, 'sawtooth', hz(m), t, 0.4, 1.9, 0.09, [G.o, G.w]); o.detune.value = i * 9; }); hit(c, G, t + 0.1, 420, 0.5, 1.2, 0.2); [69, 68].forEach((m, i) => bell(c, G, 2, m, t + 0.7 + i * 0.5, 0.45)); }
    };
    let sg = null;
    function sfx(k, v) { if (!SFX[k] || !ac || ac.state !== 'running') return false; try { if (!sg) sg = graph(ac); sg.o.gain.setValueAtTime(Math.max(0.05, Math.min(1, v == null ? vol : v)) * 0.95, ac.currentTime); SFX[k](ac, sg, ac.currentTime + 0.03); } catch (e) { return false; } return true; }
    const tell = () => { try { document.dispatchEvent(new CustomEvent('spz:fvm', { detail: now })); } catch (e) { /* ignore */ } };
    const setV = () => { if (file && au && now) { try { au.volume = fVol(); } catch (e) { /* ignore */ } return; } if (ac && out && now) { try { out.o.gain.setTargetAtTime(lev(), ac.currentTime, 0.12); } catch (e) { /* ignore */ } } };
    // a spoken line comes first: the music steps back
    setInterval(() => { if (!now) return; let sp = false; try { sp = !!(Island.el && Island.el.classList.contains('vspk')); } catch (e) { sp = false; } const d = sp ? 0.22 : 1; if (d !== duckT) { duckT = d; setV(); } }, 250);
    document.addEventListener('visibilitychange', () => { if (file && au && now) { try { if (document.hidden) au.pause(); else au.play().catch(() => {}); } catch (e) { /* ignore */ } return; } if (!ac || !now) return; try { if (document.hidden) ac.suspend(); else ac.resume(); } catch (e) { /* ignore */ } });
    async function render(k) {   // for tests: the tune as numbers
      const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, len = 60 / TUNES[k].bpm * (mel(TUNES[k].m).reduce((a, n) => a + n[1], 0) + 3), c = new O(2, Math.ceil(len * 44100), 44100), G = graph(c);
      G.o.gain.value = 0.9; const d = put(c, G, k, 0.1); const b = await c.startRendering(); return { d, b };
    }
    return { play, stop, unlock: () => { unlock(); wake(); }, render, sfx, sounds: Object.keys(SFX), tunes: Object.keys(TUNES), get now() { return now; }, get vol() { return vol; }, set vol(v) { vol = Math.min(1, Math.max(0, v)); setV(); }, blocked: () => !ac || ac.state !== 'running' || !awake, get el() { return au; }, get file() { return file; }, get level() { return out && ac ? out.o.gain.value : 0; }, get state() { return ac ? ac.state : 'none'; } };
  })();

  const ILX = (() => {
    const LIB = `#version 300 es
precision highp float;precision highp int;uniform vec2 R;uniform float Q,K,T,M,OP,CV,HD,EW,GL,SW,SP,ME,HR,DK;uniform int N;uniform vec4 B[4];uniform float RR[4];uniform vec4 CD;uniform vec3 LT,C1,C2,C3;uniform vec2 SH;uniform vec3 XT;uniform vec4 WV;uniform vec2 PU;uniform float LE;uniform sampler2D P;out vec4 O;
vec3 OUT=vec3(0);
float h1(float n){return fract(sin(n*12.9898+4.1414)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int k=0;k<5;k++){s+=a*vn(p);p=mat2(1.62,1.18,-1.18,1.62)*p+3.7;a*=.5;}return s;}
float sq(float x){return x*x;}
float bx(vec2 p,vec4 b,float r){vec2 q=abs(p-b.xy)-b.zw+r;return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
float sm(float a,float b,float k){if(k<.01)return min(a,b);float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*h*k/6.;}
float sd(vec2 p){if(WV.x>.01)p.y+=WV.x*exp(-sq((p.x-B[0].x)/WV.z))*sin((p.x-B[0].x)*WV.w+WV.y);float d=bx(p,B[0],RR[0]);for(int i=1;i<N;i++)d=sm(d,bx(p,B[i],RR[i]),K);return d;}
// how far down the edge, from the middle of the top (0) to the middle of the bottom (1), both sides alike; .y = half the length of the edge
vec2 way(vec2 p,vec4 b,float r){vec2 q=vec2(abs(p.x-b.x),p.y-b.y);float a=max(b.z-r,0.),v=max(b.w-r,0.),H=2.*a+3.14159*r+2.*v,s;if(q.x<a)s=q.y<0.?q.x:H-q.x;else if(q.y<-v)s=a+r*atan(q.x-a,-q.y-v);else if(q.y>v)s=a+r*1.5708+2.*v+r*atan(q.y-v,q.x-a);else s=a+r*1.5708+q.y+v;return vec2(s/H,H);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 ring(vec2 p){float a=atan(p.x,-p.y)/6.28318-SP;vec3 c=vec3(0);for(int i=-2;i<3;i++){vec4 q=texture(P,vec2(a+float(i)*.022,.75));c+=q.rgb*q.rgb*(.35+.65*q.a);}return c/5.;}
float inw(vec2 p,vec2 h,float W){vec2 q=max(h-abs(p),0.),a=exp(-q/W);return 1.-(1.-a.x)*(1.-a.y);}
float band(vec2 p,vec2 h){float w=max(h.x*.34,70.);return exp(-sq((p.x+p.y*.55-SH.x*h.x*1.5)/w))*SH.y;}
`;
    const END = `
void main(){vec2 p=vec2(gl_FragCoord.x,R.y*Q-gl_FragCoord.y)/Q;float d=sd(p);vec2 g=vec2(sd(p+vec2(.6,0))-sd(p-vec2(.6,0)),sd(p+vec2(0,.6))-sd(p-vec2(0,.6)));g/=max(length(g),1e-4);
vec2 pc=p-CD.xy;float body=smoothstep(.6,-.6,d*min(Q,1.6));
// black body: polished, a little light from above
vec3 c=vec3(.0006,.0007,.001)+OP*vec3(.0042,.0044,.0056)*sq(smoothstep(CD.w*.9,-CD.w*1.05,pc.y));
if(M>.002){vec3 mc=mat(pc,CD.zw,d,T,M)*M;vec2 xq=abs(pc)/max(XT.xy,vec2(1));mc*=1.-XT.z*(1.-smoothstep(.10,1.55,length(pow(xq,vec2(1.3)))));if(N==2)mc*=step(bx(p,B[0],RR[0]),bx(p,B[1],RR[1]));c+=mc;}
// the edge: this person's colours, turned into the new ones behind the two lights that run down the sides
float an=fract(atan(p.x-B[0].x,-(p.y-B[0].y))/6.28318-SP);vec4 ea=texture(P,vec2(an,.25)),eb=texture(P,vec2(an,.75));vec2 wy=way(p,B[0],RR[0]);float past=smoothstep(CV+.012,CV-.012,wy.x);vec4 ec=mix(ea,eb,past);
vec3 n3=normalize(vec3(g*.92,.42)),l=normalize(vec3(LT.xy-pc,150.)),hv=normalize(l+vec3(0,0,1));float lit=.26+2.1*pow(max(dot(n3,hv),0.),7.)*LT.z+.62*pow(max(dot(n3,normalize(vec3(-LT.x*.4,170.,70.))),0.),4.)+.9*band(pc,CD.zw);
float met=mix(1.,lit,ME);float e=smoothstep(-EW-.55,-EW+.45,d);vec3 edge=ec.rgb*ec.rgb*met*ec.a;
float hd=exp(-sq((wy.x-HD)*wy.y/30.))*step(-.2,HD)*step(HD,1.2),tail=exp(-max(HD-wy.x,0.)*wy.y/90.)*step(wy.x,HD+.004)*step(-.2,HD)*step(HD,1.25)*smoothstep(1.25,.98,HD);
vec3 hc=mix(eb.rgb*eb.rgb,vec3(1),.45);edge+=hc*(hd*2.6+tail*1.1);
float ls=LE<0.?-1.:1.,le=abs(LE)*exp(-sq(((p.y-B[0].y)*ls-B[0].w)/7.))*smoothstep(1.05,.55,abs(p.x-B[0].x)/max(B[0].z,1.));edge+=hc*le*1.7;
c=mix(c,edge,e);
float hr=HR*(N==2?step(bx(p,B[0],RR[0]),bx(p,B[1],RR[1])):1.)*smoothstep(1.,.15,abs(d+7.5))*(.35+.9*band(pc,CD.zw)+.45*lit);c+=eb.rgb*eb.rgb*hr*.42*OP;
c+=(ec.rgb*ec.rgb*.030*OP*exp(d*.13)+hc*(hd*.5+tail*.12)*exp(d*.34)+mix(eb.rgb*eb.rgb,hc,.35)*abs(LE)*.34*exp(-max(B[0].w-(p.y-B[0].y)*ls,0.)*.085)*smoothstep(1.05,.3,abs(p.x-B[0].x)/max(B[0].z,1.)))*(1.-e);
float D=d-0.;vec3 o=ec.rgb*ec.rgb*GL*(exp(-max(D,0.)*.5)*.30+exp(-max(D,0.)*.075)*.040)*mix(1.,.5+.5*lit,ME)+hc*(hd*1.05+tail*.3)*(exp(-max(D,0.)*.28)+.22*exp(-max(D,0.)*.055))+mix(eb.rgb*eb.rgb,hc,.5)*le*(exp(-max(D,0.)*.2)*.8+.2*exp(-max(D,0.)*.05));o+=eb.rgb*eb.rgb*PU.y*(exp(-sq((D-PU.x)/1.5))*.9+exp(-sq((D-PU.x)/8.))*.16)*step(0.,D);o+=OUT;
o=aces(o*1.1);c=aces(c*1.18);c=pow(c,vec3(1./2.2));o=pow(o,vec3(1./1.9));
float ds=0.;if(SW>.001){vec2 ps=p-vec2(0,16);ds=SW*.62*exp(-max(sd(ps),0.)/34.);}
float nz=(h2(gl_FragCoord.xy+fract(T)*61.)-.5)/200.;vec2 ga=min(p,R-p);float fade=smoothstep(0.,30.,min(ga.x,ga.y+(ga.y==p.y?26.:0.)));o*=fade;ds*=fade;
float a=clamp(max(ds,max(o.r,max(o.g,o.b))),0.,1.);O=vec4(mix(min(o,vec3(a)),c+nz,body),mix(a,1.,body))*DK;}`;
    const F = {
      /* 1 plain black: the island itself, only bigger */
      onyx: `vec3 mat(vec2 p,vec2 h,float d,float t,float m){return vec3(.0006,.0007,.001)+vec3(.0035,.0038,.0046)*sq(smoothstep(h.y*.2,-h.y,p.y))*exp(-sq(p.x/(h.x*.8)))+vec3(1)*band(p,h)*.012;}`,
      /* 2 the colours of the island's own edge glow inwards */
      rim: `vec3 mat(vec2 p,vec2 h,float d,float t,float m){vec3 k=ring(p);float b=.62+.38*sin(p.x/h.x*2.4+t*.5)*sin(p.y/h.y*1.3-p.x/h.x*1.1+t*.33+1.);float z=min(1.5,h.y/70.);return k*(inw(p,h,mix(6.,13.,b)*z)*.34*(.45+.55*b)+inw(p,h,21.*z)*.085*b+exp(d/2.6)*.26)*smoothstep(0.,.55,length(p/h))+vec3(1)*band(p,h)*.016;}`,
      /* 3 coloured light inside glass, moving slowly */
      glass: `vec3 mat(vec2 p,vec2 h,float d,float t,float m){vec2 q=p/h.x;float w1=.5+.5*sin(q.x*2.1+q.y*1.6+t*.33),w2=.5+.5*sin(-q.x*2.7+q.y*2.2-t*.27+2.),w3=.5+.5*sin(q.x*1.4-q.y*3.+t*.21+4.);w1*=w1;w2*=w2;w3*=w3;vec3 k=(C1*C1*w1+C2*C2*w2+C3*C3*w3)/(w1+w2+w3+.12);float n=.5+.5*sin(p.x/h.x*2.6-p.y/h.y*1.2+t*.42+.8*sin(p.x/h.x*1.7-t*.23));float z=min(1.5,h.y/70.);
vec3 c=k*(inw(p,h,mix(9.,25.,n)*z)*.50*(.30+.70*n)+exp(d/3.)*.34);c+=mix(k,vec3(1),.6)*smoothstep(1.3,0.,abs(d+4.4))*(.04+.36*n*n*n);return c+vec3(1)*band(p,h)*.03;}`,
      /* 4 a soft gradient, like a wallpaper out of focus */
      mist: `vec3 mat(vec2 p,vec2 h,float d,float t,float m){vec2 q=p/h;q.x*=1.3;vec2 a=vec2(-.95+.28*sin(t*.23),1.25+.12*sin(t*.19)),b=vec2(1.15+.2*sin(t*.17+2.),1.05),c0=vec2(.15+.35*sin(t*.13+4.),1.55);float ga=exp(-dot(q-a,q-a)*.95),gb=exp(-dot(q-b,q-b)*.9),gc=exp(-dot(q-c0,q-c0)*1.5);vec3 c=C2*C2*ga*.44+C1*C1*gb*.42+C3*C3*gc*.34;c+=C1*C1*exp(-dot(q-vec2(-1.3,-1.4),q-vec2(-1.3,-1.4))*1.2)*.05;return c*mix(.8,1.,m)+vec3(.0010,.0010,.0016)+vec3(1)*band(p,h)*.03;}`,
      /* 5 aurora: three soft veils of light along the lower half */
      aura: `vec3 mat(vec2 p,vec2 h,float d,float t,float m){vec3 c=vec3(.0008,.001,.0016);float x=p.x/h.x;for(int i=0;i<3;i++){float f=float(i);float y0=h.y*(.92-.30*f)+h.y*(.20+.05*f)*sin(x*(1.9+.55*f)+t*(.34+.09*f)+f*2.1)+h.y*.08*sin(x*4.6-t*.5+f);float up=y0-p.y;float g=up>0.?exp(-up/(h.y*.50)):exp(up/(h.y*.16));float v=.62+.38*sin(x*(3.1-f*.6)-t*(.27+.08*f)+f*1.7);vec3 k=i==0?C2*C2:i==1?C1*C1:C3*C3;c+=k*g*v*(.34-.07*f);}return c*(.75+.25*m)+vec3(1)*band(p,h)*.02;}`,
      /* 6 fine lines of light, woven into one ribbon */
      wave: `vec3 mat(vec2 p,vec2 h,float d,float t,float m){vec3 c=C2*C2*.05*sq(smoothstep(-h.y*.2,h.y*1.1,p.y));float x=p.x/h.x,en=pow(max(1.-x*x*.86,0.),1.4);for(int i=0;i<15;i++){float f=float(i)/14.;float y=h.y*.72+h.y*.25*en*sin(x*3.0+t*.42+f*1.35)*(1.-1.55*f)+h.y*.07*sin(x*5.2-t*.31+f*2.4)*en;float dx=(h.y*.25*en*3.0*cos(x*3.0+t*.42+f*1.35)*(1.-1.55*f)+h.y*.47*cos(x*5.2-t*.31+f*2.4)*en)/h.x;float q=abs(p.y-y)/sqrt(1.+dx*dx);float on=smoothstep(f*.5,f*.5+.5,m);vec3 k=mix(C1*C1,C3*C3,f*f);
c+=k*(exp(-q*q*1.7)*.46+exp(-q*.42)*.035)*(.35+.65*en)*(1.-.55*abs(f-.35))*on;}return c+vec3(1)*band(p,h)*.02;}`,
      /* 7 one light from above */
      beam: `vec3 mat(vec2 p,vec2 h,float d,float t,float m){float y=p.y+h.y,sp=h.x*.30+y*.62;float g=exp(-sq(p.x/sp))*exp(-y/(h.y*1.15));float s=exp(-sq(p.x/(h.x*.46)));vec3 k=mix(C1*C1,vec3(1),.25);vec3 c=k*g*.115*(.94+.06*sin(t*.5));c+=k*s*(exp(-y*.10)*.22+exp(-y*.45)*.55);return c*(.4+.6*m)+vec3(.0007,.0008,.0012)+vec3(1)*band(p,h)*.02;}`,
      /* 8 a line of light on the horizon */
      hori: `vec3 mat(vec2 p,vec2 h,float d,float t,float m){float Rp=h.x*2.6;vec2 q=p-vec2(0.,mix(1.35,.70,1.-pow(1.-m,2.2))*h.y+Rp);float r=length(q)-Rp,x=p.x/h.x;float g=exp(-sq(x*1.35)),g2=exp(-sq(x*2.6));float up=max(r,0.);vec3 a=C1*C1,b=C2*C2,w=mix(C3*C3,vec3(1),.5);vec3 c=vec3(.0006,.0007,.0012);if(r>0.)c+=a*(exp(-up*.11)*.42+exp(-up*.034)*.13)*g+b*exp(-up*.022)*.12*exp(-sq(x*1.1));else c+=a*exp(r*.22)*.10*g;c+=w*exp(-abs(r)*1.05)*(g*.85+g2*1.5)*(.95+.05*sin(t*.8));return c+vec3(1)*band(p,h)*.02;}`,
      /* 9 graphite: matt grey, no pattern at all */
      gray: `vec3 mat(vec2 p,vec2 h,float d,float t,float m){float y=p.y/h.y*.5+.5;vec3 b=mix(vec3(.0270,.0282,.0315),vec3(.0088,.0092,.0108),smoothstep(0.,1.,y));float s=exp(-sq((p.x+p.y*.9-LT.x*.8)/(h.x*.62)));b+=vec3(.018,.019,.022)*s*(1.-.6*y);b+=C1*C1*.010*smoothstep(1.,-.6,y);return b+vec3(1)*band(p,h)*.05;}`,
      /* 10 satin */
      silk: `float hf(vec2 u,float t){u=u*mat2(.80,.60,-.60,.80);u.x+=.42*sin(u.y*.9+t*.22)+.30*(vn(u*.8+t*.06)-.5);float a=u.x*2.7+.55*sin(u.y*1.25+t*.17+u.x*.6),b=u.x*4.9-u.y*.75+1.2*vn(u*1.1+4.)+t*.09;float s=sin(a)*.62+(1.-sqrt(sq(sin(b*.5))+.012))*.46;s+=.13*sin(u.x*10.3+u.y*1.7+2.2*vn(u*1.7)+t*.11);return s;}
vec3 mat(vec2 p,vec2 h,float d,float t,float m){vec2 u=p/104.;float e=.010,a=hf(u,t),ax=(hf(u+vec2(e,0),t)-a)/e,ay=(hf(u+vec2(0,e),t)-a)/e;vec3 n=normalize(vec3(-ax,-ay,1.9));vec3 l=normalize(vec3(LT.x/h.x*.7-.25,-.75,.62)),hv=normalize(l+vec3(0,0,1));float nh=max(dot(n,hv),0.),df=max(dot(n,l),0.);float oc=smoothstep(-1.,.55,a);
float gr=.94+.06*h2(floor(p*1.6));vec3 b=C2*C2;vec3 c=b*(.015+.40*pow(df,1.6))*oc+mix(C2*C2,C1*C1,.75)*pow(nh,9.)*.30*oc+C1*C1*pow(nh,34.)*.50+C3*C3*pow(nh,150.)*.22;c+=C1*C1*band(p,h)*(.02+.55*pow(nh,8.));return c*gr*(.62+.38*smoothstep(.1,1.,length(p/h*vec2(.8,.9))));}`,
      /* 11 the starlight ceiling of a grand car */
      star: `vec3 mat(vec2 p,vec2 h,float d,float t,float m){vec3 c=C2*C2*.035*(.35+.65*smoothstep(h.y,-h.y,p.y));c+=C2*C2*.16*exp(-dot(p-vec2(h.x*.55,-h.y*1.1),(p-vec2(h.x*.55,-h.y*1.1))*vec2(.000022,.00010)));c*=.82+.36*vn(p*.9);
for(int k=0;k<3;k++){float z=float(k),s=7.5+z*8.;vec2 g=p/s+z*17.3,i=floor(g),f=g-i;vec2 o=.2+.6*vec2(h2(i+z),h2(i+31.7));float r=h2(i+z*9.+5.),on=step(.46+.07*z,r);float b=pow(h2(i+77.),k==0?5.:3.2)*(k==0?.42:k==1?.75:1.5)+(k==0?.055:.03);float tw=.55+.45*sin(t*(.4+1.5*h2(i+3.))+r*50.);float dl=smoothstep(h2(i+55.)*.8,h2(i+55.)*.8+.2,m);
vec2 e=(f-o)*s;float q=dot(e,e);float rr=.36+.26*b;vec3 k2=mix(vec3(1.),mix(C1*C1,C3*C3,h2(i+8.)),.55);c+=k2*on*dl*tw*b*(exp(-q/(rr*rr))*2.4+exp(-sqrt(q)*1.05)*.15*b);}
float tt=t/7.3+.62,n=floor(tt),f=fract(tt)*7.3;vec2 a=vec2((h1(n)-.65)*h.x*1.5,-h.y*(.2+.7*h1(n+4.))),dr=normalize(vec2(1.,.24+.2*h1(n+7.)));vec2 e=p-a-dr*f*330.;float al=dot(e,dr),ac=abs(e.x*dr.y-e.y*dr.x);c+=C3*C3*smoothstep(-95.,0.,al)*smoothstep(2.,0.,al)*exp(-ac*ac*2.6)*smoothstep(0.,.12,f)*smoothstep(1.05,.55,f)*.85;return c+vec3(.05,.055,.07)*band(p,h)*.6;}`,
      /* 12 sunrise over a planet, seen from orbit */
      orbit: `vec3 mat(vec2 p,vec2 h,float d,float t,float m){float Rp=h.x*2.05;vec2 ce=vec2(h.x*.10,h.y*.66+Rp);vec2 q=p-ce;float r=length(q)-Rp;float a=atan(q.x,-q.y);float sa=mix(-.33,.235,1.-pow(1.-m,2.4))+.006*sin(t*.2);float ds=(a-sa)*Rp;vec3 c=vec3(.0006,.0008,.0016);
vec2 g=p/13.,i=floor(g),f=g-i;float st=pow(h2(i+3.),16.);vec2 e=(f-.5-.3*(vec2(h2(i),h2(i+9.))-.5))*13.;c+=st*exp(-dot(e,e)*2.4)*.9*smoothstep(6.,40.,r)*(.7+.3*sin(t+h2(i)*40.));
float lit=exp(-sq(ds/(h.x*.62))),nr=exp(-abs(ds)/(h.x*.17));vec3 sky=C1*C1,hot=mix(C3*C3,vec3(1),.35);float up=max(r,0.);
if(r>0.){c+=sky*(exp(-up*.42)*1.25+exp(-up*.085)*.30+exp(-up*.022)*.085)*(lit*1.0+.05);c+=C2*C2*exp(-up*.05)*lit*.16;}else{float cd=vn(vec2(a*Rp*.02,r*.12)+t*.02)*.6+vn(vec2(a*Rp*.06,r*.3))*.4;c=vec3(.001)+sky*exp(r*.16)*(.34*lit+.02)*(.35+cd)+C2*C2*exp(r*.045)*lit*.05*cd;}
vec2 s=p-(ce+vec2(sin(sa),-cos(sa))*(Rp+1.));float sr=length(s*vec2(1.,1.12));float vis=smoothstep(.12,.7,m);c+=hot*vis*(exp(-sr*.34)*4.2+exp(-sr*.085)*.75+exp(-sr*.026)*.075)*(r>-2.?1.:exp((r+2.)*.5));vec2 fl=vec2(s.x*cos(sa)+s.y*sin(sa),-s.x*sin(sa)+s.y*cos(sa));c+=mix(hot,sky,.5)*vis*exp(-abs(fl.y)*1.1)*exp(-abs(fl.x)*.013)*.55;c+=hot*nr*exp(-abs(r)*.75)*1.1*vis;return c;}`,
      /* 13 one-colour fireworks, the way a camera sees them with the shutter open (New Year) */
      willow: `vec3 mat(vec2 p,vec2 h,float d,float t,float m){vec3 c=C2*C2*.022*sq(smoothstep(-h.y*.4,h.y*1.2,p.y)),k0=vec3(0);float un=h.y;for(int b=0;b<5;b++){float z=float(b),cy=3.7+.7*h1(z*3.1),tt=(t+z*.83+h1(z)*.4)/cy;float n=floor(tt),s=fract(tt)*cy;float id=z*7.3+n*3.1;vec2 ce=vec2((fract(z*.382+h1(id)*.18+.12)-.5)*h.x*1.72,-un*(.62-.62*h1(id+2.)));float big=un*(.72+.55*h1(id+5.));
float rs=smoothstep(0.,.62,s);vec2 up=vec2(ce.x,mix(un*1.25,ce.y,1.-pow(1.-rs,2.)));if(s<.62){vec2 e=p-up;k0+=C1*C1*exp(-e.x*e.x*1.6)*smoothstep(46.,0.,e.y)*step(0.,e.y)*.5*(1.-rs*.5);continue;}
float q=s-.62,gr=1.-exp(-q*2.1),fa=sq(smoothstep(2.9,.7,q))*smoothstep(0.,.06,q);vec2 e=p-ce,e2=e;float l=length(e),G=un*.30*smoothstep(.15,2.6,q);for(int w=0;w<4;w++){float sg=min(l/big,1.25);e2=e-vec2(0.,G*sg*sg);l=length(e2);}float a=atan(e2.y,e2.x)/6.28318;for(int j=0;j<2;j++){float fj=float(j),nr=46.-14.*fj,x=a*nr+fj*.5,i=floor(x),g=h1(i*1.31+id+fj*40.);float rm=big*(.74+.34*g)*(1.-.34*fj);float hd=rm*gr,tl=rm*max(0.,1.-exp(-max(q-.8-.6*g,0.)*.75));float ac=(x-i-.5-(g-.5)*.4)/nr*6.28318*l;float on=smoothstep(tl-3.,tl+big*.22,l)*smoothstep(hd+1.,hd-1.,l);float wd=.30+.55*l/big;float gt=.42+.75*vn(vec2(l*.55-t*5.,i*7.+g*30.));float ln=exp(-ac*ac/(wd*wd))*on;
k0+=mix(C2*C2,C1*C1,smoothstep(.1,.75,l/max(hd,1.)))*ln*fa*gt*(.62+.5*l/big);vec2 hp=vec2(ac,l-hd);k0+=mix(C1*C1,C3*C3,.7)*exp(-dot(hp,hp)*.9)*fa*1.25*smoothstep(1.9,.2,q);}k0+=C3*C3*exp(-l*l*.05)*smoothstep(.22,0.,q)*.9+C1*C1*exp(-l/(big*.42))*fa*.10*smoothstep(1.6,0.,q);}OUT+=k0*exp(-max(d,0.)*.035)*step(0.,d)*.55*M;return c+k0;}`
    };
    // the colours a material wears when the admin does not choose any: light · body · highlight
    const COL = { onyx: ['#cfd8e8', '#7f8aa0', '#ffffff'], rim: ['#8fb4ff', '#8b5cf6', '#ffd3ea'], glass: ['#4f8dff', '#a05bff', '#ff7fb4'], mist: ['#5b7cff', '#7a35d8', '#ff8fb2'], aura: ['#27c8a8', '#2f62ff', '#a56bff'], wave: ['#7fb2ff', '#3a49c8', '#e3a6ff'], beam: ['#cfe0ff', '#5a6f9c', '#ffffff'],
      hori: ['#5a9bff', '#5a37d6', '#ffe6f2'], gray: ['#c9d0dc', '#4a4f5a', '#ffffff'], silk: ['#d8a9a0', '#6d2436', '#ffe9e2'], star: ['#cfe0ff', '#1c2b5c', '#ffffff'], orbit: ['#5fa8ff', '#2b56d8', '#fff0d8'], willow: ['#f0c069', '#a4591c', '#fff4d8'] };
    const KEYS = Object.keys(F), prog = {}; let gl, cv, bad = false, tex, buf;
    const rgb = h => { const v = parseInt(h.slice(1), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; };
    function boot() {
      if (gl || bad) return !!gl;
      try { cv = document.createElement('canvas'); gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
      if (!gl) { bad = true; return false; }
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; tex = null; KEYS.forEach(k => { delete prog[k]; }); });
      buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return true;
    }
    function get(k) {
      if (prog[k]) return prog[k];
      const mk = (ty, s) => { const o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); return o; };
      const v = mk(gl.VERTEX_SHADER, '#version 300 es\nlayout(location=0) in vec2 a;void main(){gl_Position=vec4(a,0,1);}'), f = mk(gl.FRAGMENT_SHADER, LIB + F[k] + END), p = gl.createProgram();
      gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (window.SPZ_IFX_DBG) console.log(k, gl.getShaderInfoLog(f)); prog[k] = { bad: true }; return prog[k]; }
      const u = {}; 'R Q K T M OP CV HD EW GL SW SP ME HR DK N B RR CD LT C1 C2 C3 SH XT WV PU LE P'.split(' ').forEach(n => { u[n] = gl.getUniformLocation(p, n); });
      return (prog[k] = { p, u });
    }
    // an edge as 256 colours round the clock; stops = [[0..1, '#rrggbb', alpha?], …]
    const strips = {};
    function strip(key, stops) {
      if (strips[key]) return strips[key];
      const a = new Uint8Array(1024), L = stops.map(s => [s[0], rgb(s[1]), s[2] === undefined ? 1 : s[2]]);
      for (let i = 0; i < 256; i++) { const x = i / 256; let j = 0; while (j < L.length - 2 && x > L[j + 1][0]) j++; const p = L[j], q = L[j + 1], f = Math.max(0, Math.min(1, (x - p[0]) / Math.max(1e-4, q[0] - p[0]))); for (let c = 0; c < 3; c++) a[i * 4 + c] = Math.round(255 * (p[1][c] + (q[1][c] - p[1][c]) * f)); a[i * 4 + 3] = Math.round(255 * (p[2] + (q[2] - p[2]) * f)); }
      return (strips[key] = a);
    }
    const both = new Uint8Array(2048);
    function draw(ctx, o) {
      if (!boot()) return false; const k = F[o.k] ? o.k : 'onyx', P = get(k); if (!P || P.bad) return false;
      const W = Math.max(2, Math.round(o.w * o.q)), H = Math.max(2, Math.round(o.h * o.q)); if (cv.width < W || cv.height < H) { cv.width = Math.max(cv.width, W); cv.height = Math.max(cv.height, H); }
      gl.viewport(0, 0, W, H); gl.useProgram(P.p); const u = P.u, B = o.boxes, bv = new Float32Array(16), rv = new Float32Array(4);
      B.slice(0, 4).forEach((b, i) => { bv.set([b[0], b[1], Math.max(.5, b[2]), Math.max(.5, b[3])], i * 4); rv[i] = Math.min(b[4], b[2], b[3]); });
      both.set(o.ea, 0); both.set(o.eb || o.ea, 1024); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, both);
      const f = (n, v) => gl.uniform1f(u[n], v), d = (v, z) => v === undefined ? z : v;
      gl.uniform2f(u.R, W / o.q, H / o.q); f('Q', o.q); f('K', d(o.K, 0)); f('T', o.T % 4096); f('M', d(o.m, 0)); f('OP', d(o.op, 0)); f('CV', d(o.cv, -1)); f('HD', d(o.hd, -1)); f('EW', d(o.ew, 1.5)); f('GL', d(o.gl, .3)); f('SW', d(o.sw, 0)); f('SP', d(o.sp, 0)); f('ME', d(o.me, 0)); f('HR', d(o.hr, 0)); f('DK', d(o.dk, 1));
      gl.uniform1i(u.N, Math.min(4, B.length)); gl.uniform4fv(u.B, bv); gl.uniform1fv(u.RR, rv); gl.uniform4f(u.CD, o.card[0], o.card[1], o.card[2], o.card[3]); const L = o.lt || [0, -120, 1]; gl.uniform3f(u.LT, L[0], L[1], L[2]); const S = o.sh || [-2, 0]; gl.uniform2f(u.SH, S[0], S[1]); const X = o.xt || [1, 1, 0]; gl.uniform3f(u.XT, X[0], X[1], X[2]);
      const V4 = o.wv || [0, 0, 1, 0], V2 = o.pu || [0, 0]; gl.uniform4f(u.WV, V4[0], V4[1], V4[2], V4[3]); gl.uniform2f(u.PU, V2[0], V2[1]); f('LE', d(o.le, 0));
      cols(k, o.c).forEach((c, i) => { const z = rgb(c); gl.uniform3f(u['C' + (i + 1)], z[0], z[1], z[2]); }); gl.uniform1i(u.P, 0);
      gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, 3);
      ctx.drawImage(cv, 0, cv.height - H, W, H, o.dx || 0, o.dy || 0, W, H); return true;
    }
    // own colours: one is turned into three
    const mixc = (a, b, f) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(255 * (v + (y[i] - v) * f)).toString(16).padStart(2, '0')).join(''); };
    function cols(k, c) { const a = String(c || '').split(',').filter(x => /^#[0-9a-f]{6}$/i.test(x)); if (!a.length) return COL[k] || COL.onyx; return a.length > 2 ? a.slice(0, 3) : a.length === 2 ? [a[0], a[1], mixc(a[0], '#ffffff', .72)] : [a[0], mixc(a[0], '#05060a', .55), mixc(a[0], '#ffffff', .72)]; }
    return { KEYS, COL, draw, cols, strip, mixc, has: k => !!F[k], ok: () => boot(), warm: k => { if (boot()) get(k); } };
  })();


  const ILP = (() => {
    const cl = (x, a, b) => Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, x)), mix = (a, b, f) => a + (b - a) * f, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
    const io = x => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }, out = x => 1 - Math.pow(1 - cl(x), 4), oexp = x => { x = cl(x); return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); };
    // a spring that starts at 0 and settles at 1: f = how quick (per second), z = how calm (1 = no swing)
    const spr = (t, f, z) => { if (t <= 0) return 0; const w = 6.28318 * f; if (z >= 1) return 1 - Math.exp(-w * t) * (1 + w * t); const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + z * w / d * Math.sin(d * t)); };
    const MO = ['dn', 'cu', 'ln', 'wv', 'sl', 'dr', 'dd', 'dl', 'be', 'pu', 'sq', 'ir'], KEEP = ['dr', 'sl', 'dd'], keeps = mo => KEEP.includes(mo);
    const LIGHT = cc => cc ? 1.05 : .66;
    // when the card starts to open (seconds from the start)
    const OPEN = { sq: .34, ln: .78, ir: .50, dl: .62, dr: .52, dn: .10, cu: .34, sl: .58, dd: .68, be: 1.30, wv: 1.18, pu: .62 }, SEE = { dn: .33, cu: .62, ln: .70, wv: .74, sl: .52, dr: .40, dd: .40, dl: .56, be: .80, pu: .19, sq: .46, ir: .60 };
    const begin = (cc, mo) => LIGHT(cc) * (keeps(mo) ? 1.02 : .74), opensAt = (mo, cc) => begin(cc, mo) + OPEN[mo];
    function pose(mo, t, G, cc) {
      const A = LIGHT(cc), R = G.rest, C = G.card, u = t - begin(cc, mo), rr = Math.min(R[2], R[3]); let B, K = 0, keep = false, wv, pu, le = 0, ew = 0;
      const hd = t < A * 1.12 && !(keeps(mo) && u > 0) ? io(t / A) * 1.12 : -1, one = (x, y, w, h, r) => [x, y, Math.max(1, w), Math.max(1, h), r === undefined ? Math.min(w, h) : r];
      if (u <= 0) B = [one(R[0], R[1], R[2], R[3], rr)];
      else if (mo === 'ln') {
        const a = io(u / .34), w = oexp((u - .26) / .60), s = spr(u - .78, 1.55, .90), hw = mix(mix(R[2], R[2] * .72, a), C[2], w), hh = mix(mix(R[3], 1.3, a), C[3], s), cy = mix(mix(R[1], G.dir > 0 ? R[1] : R[1], a), C[1], s);
        B = [one(R[0] + (C[0] - R[0]) * w, cy, hw, hh, Math.min(hh, C[4]))];
      } else if (mo === 'ir') {
        const a = io(u / .36), g = u - .50, sh = spr(g, 1.45, .90), sw = spr(g - .035, 1.22, .92), p = 5 + 1.6 * Math.sin(cl((u - .3) / .2) * Math.PI), hw = g > 0 ? mix(5, C[2], sw) : mix(R[2], p, a), hh = g > 0 ? mix(5, C[3], sh) : mix(R[3], p, a);
        B = [one(mix(R[0], C[0], cl(sw)), mix(R[1], C[1], sh), hw, hh, g > 0 ? Math.min(hh, hw, mix(5 + 90 * cl(sh * 2), C[4], cl(sh))) : Math.min(hh, hw))];
      } else if (mo === 'dl') {
        const a = io(u / .22), w = io((u - .10) / .56), s = spr(u - .62, 1.5, .90), r0 = mix(rr, 13, a), x = mix(Math.max(0, R[2] - rr), C[2] - r0, w), cx = mix(R[0], C[0], w), hh = mix(r0, C[3], s), cy = mix(R[1], C[1], s), bar = mix(mix(rr, 1.1, io(u / .30)), C[3], s);
        B = [one(cx, cy, mix(R[2], C[2], w) - (s > .5 ? 0 : 6 * (1 - s)), bar, Math.min(bar, C[4]))];
        if (s < .97) B.push(one(cx - x - (s > 0 ? 0 : 0), cy, mix(r0, Math.min(C[2], hh), cl(s)), hh, Math.min(hh, C[4])), one(cx + x, cy, mix(r0, Math.min(C[2], hh), cl(s)), hh, Math.min(hh, C[4])));
        B.forEach((b, i) => { if (i) { b[0] = cx + (i === 1 ? -1 : 1) * (mix(R[2], C[2], w) - b[2]); } }); K = 16 * (1 - cl(s * 1.5));
      } else if (mo === 'dr') {
        const f = io(u / .52), g = u - .52, sh = spr(g, 1.45, .88), sw = spr(g, 1.3, .88), q = 11 + 3 * Math.sin(cl(u / .5) * Math.PI), y0 = R[1] + G.dir * (R[3] - 10), y1 = C[1] - G.dir * (C[3] - 15), y = mix(y0, y1, f);
        const st = 1 + .34 * Math.sin(cl(u / .52) * Math.PI), hw = g > 0 ? mix(q, C[2], sw) : q / Math.sqrt(st), hh = g > 0 ? mix(q, C[3], sh) : q * st;
        B = [one(mix(R[0], C[0], cl(sw)), g > 0 ? mix(y1, C[1], sh) : y, hw, hh, Math.min(hh, hw, mix(60, C[4], cl(sh)))), one(R[0], R[1], R[2], R[3], rr)]; K = 34 * (1 - ss(.30, .62, u)); keep = true;
      } else if (mo === 'dn') {
        const w = io(u / .46), h = out((u - .30) / .86); B = [one(mix(R[0], C[0], w), mix(R[1], C[1], h), mix(R[2], C[2], w), mix(R[3], C[3], h), Math.min(mix(R[3], C[3], h), mix(rr, C[4], h)))];
      } else if (mo === 'cu') {      // it widens to a bar, the lower edge travels down with a light on it
        const w = io(u / .44), h = ss(0, 1, cl((u - .34) / .92)), hh = mix(R[3], C[3], h); B = [one(mix(R[0], C[0], w), mix(R[1], C[1], h), mix(R[2], C[2], w), hh, Math.min(hh, mix(rr, C[4], cl(h * 2.2))))]; le = G.dir * ss(.16, .44, u) * (1 - ss(1.12, 1.55, u));
      } else if (mo === 'sl') {      // the card comes out from behind the island, then grows
        const f = io(u / .50), g = u - .46, sw = spr(g, 1.25, .94), sh = spr(g - .07, 1.3, .92), h0 = R[3] - 1.5, w0 = R[2] - 9, y1 = C[1] - G.dir * (C[3] - h0); keep = true;
        B = [one(mix(R[0], C[0], cl(sw)), g > 0 ? mix(y1, C[1], sh) : mix(R[1], y1, f), mix(w0, C[2], sw), mix(h0, C[3], sh), Math.min(mix(h0, C[3], sh), mix(h0, C[4], cl(sh)))), one(R[0], R[1], R[2], R[3], rr)]; K = 13 * (1 - ss(.24, .44, u));
      } else if (mo === 'dd') {      // two drops leave the ends of the island and meet below its middle
        const f = cl(u / .70), g = u - .66, q = 10.5 + 1.5 * f, y0 = R[1] + G.dir * (R[3] - 10), y1 = C[1] - G.dir * (C[3] - 15), e = io(f), dx = (R[2] - 24) * (1 - Math.pow(e, 1.35)), y = mix(y0, y1, 1 - Math.pow(1 - e, 1.5)); keep = true;
        if (g <= 0) { B = [one(R[0] - dx, y, q, q), one(R[0], R[1], R[2], R[3], rr), one(R[0] + dx, y, q, q)]; K = mix(30, 12, ss(.2, .6, u)); }
        else { const sh = spr(g, 1.4, .88), sw = spr(g, 1.25, .90), hw = mix(q * 1.18, C[2], sw), hh = mix(q * 1.06, C[3], sh); B = [one(mix(R[0], C[0], cl(sw)), mix(y1, C[1], sh), hw, hh, Math.min(hh, hw, mix(60, C[4], cl(sh)))), one(R[0], R[1], R[2], R[3], rr)]; }
      } else if (mo === 'be') {      // three dots, like somebody typing
        const a = io(u / .36), j = io((u - 1.10) / .22), g = u - 1.30, r0 = 7.5, sp = 25 * (1 - j), bob = i => -5.5 * G.dir * Math.pow(Math.max(0, Math.sin(cl((u - .36 - i * .13) / .44) * Math.PI)), 1.2), y = R[1];
        if (g <= 0) { const w3 = R[2] / 3, hw = mix(w3 + 4, r0, a), hh = mix(R[3], r0, a), dx = mix(w3 * 2 - 4, sp, a); B = [0, -1, 1].map(i => one(R[0] + i * dx, y + bob(i + 1), hw, hh, Math.min(hw, hh, mix(rr, r0, a)))); K = 14 * (1 - ss(.10, .30, u)) + 12 * j; if (a < .14) K = 0; ew = 7 * ss(.22, .44, u); }
        else { const sh = spr(g, 1.45, .90), sw = spr(g - .03, 1.25, .92), hw = mix(r0 * 1.1, C[2], sw), hh = mix(r0 * 1.1, C[3], sh); B = [one(mix(R[0], C[0], cl(sw)), mix(y, C[1], sh), hw, hh, Math.min(hh, hw, mix(80, C[4], cl(sh))))]; ew = 7 * (1 - ss(0, .16, g)); }
      } else if (mo === 'wv') {      // a line of light with a wave running through it
        const a = io(u / .34), w = oexp((u - .22) / .62), s = spr(u - 1.18, 1.5, .92), hw = mix(mix(R[2], R[2] * .72, a), C[2], w), hh = mix(mix(R[3], 1.3, a), C[3], s), e = ss(.30, .56, u) * (1 - ss(.80, 1.16, u));
        B = [one(mix(R[0], C[0], w), mix(R[1], C[1], s), hw, hh, Math.min(hh, C[4]))]; if (e > .002) wv = [13 * e, -u * 11.5, C[2] * .52, 6.28318 / Math.max(110, C[2] * .52)];
      } else if (mo === 'pu') {      // two rings of light leave it, then it opens
        const sw = spr(u - .56, 1.35, .92), sh = spr(u - .62, 1.35, .92), sl2 = 1 + .035 * Math.sin(cl(u / .30) * Math.PI) + .055 * Math.sin(cl((u - .30) / .30) * Math.PI), v = u < .34 ? u / .62 : (u - .34) / .72;
        B = [one(mix(R[0], C[0], cl(sw)), mix(R[1], C[1], sh), mix(R[2] * sl2, C[2], sw), mix(R[3] * sl2, C[3], sh), Math.min(mix(R[3] * sl2, C[3], sh), mix(rr * sl2, C[4], cl(sh))))]; if (v < 1) pu = [out(v) * 38, .80 * (1 - v) * ss(0, .08, v)];
      } else {
        const a = io(u / .30), g = u - .34, sw = spr(g, 1.55, .86), sh = spr(g - .06, 1.45, .90), w0 = mix(R[2], R[2] * .60, a), h0 = mix(R[3], R[3] * .84, a), hw = mix(w0, C[2], sw), hh = mix(h0, C[3], sh);
        B = [one(mix(R[0], C[0], cl(sw)), mix(R[1], C[1], sh), hw, hh, Math.min(hh, mix(rr, C[4], cl(sh))))];
      }
      const o = t - opensAt(mo, cc), op = ss(0, .45, o);
      // a line is thin: it shines more
      const ln = B.length === 1 ? cl((9 - B[0][3]) / 7) : 0;
      return { B, K, keep, wv, pu, le, ln, ew, hd, cv: cc ? (t < A ? hd : 2) : -1, op, m: ss(.05, .95, o), me: ss(0, .3, u), sw: ss(0, .5, o), sh: sheen(o), lt: lamp(o, C), words: opensAt(mo, cc) + (mo === 'dn' ? .52 : mo === 'cu' ? .64 : .40) };
    }
    // the band of light that passes over the card: once as it opens, later now and then
    function sheen(o) { if (o < .12) return [-3, 0]; const x = (o - .12) / 1.35; if (x < 1) return [mix(-1.7, 1.9, 1 - Math.pow(1 - x, 1.7)), Math.sin(Math.PI * x) * 1.0]; const y = ((o - 1.5) % 6.5) / 2.1; return y < 1 && o > 6 ? [mix(-1.7, 1.9, y), Math.sin(Math.PI * y) * .5] : [-3, 0]; }
    function lamp(o, C) { const k = out(cl(o / 2.4)); return [C[2] * mix(-1.25, -.30 + .42 * Math.sin(o * .32), k), -C[3] * .62, 1]; }
    // the way home: s = seconds since it was told to close; F = the pose it was in
    const HOME = cc => cc ? 1.15 : .62;
    function back(mo, s, G, F, cc) {
      const R = G.rest, C = F.B[0], rr = Math.min(R[2], R[3]), v = s - .13, h = 1 - Math.pow(1 - cl(v / .44), 3), w = io((v - .03) / .46); let B, K = 0;
      if (keeps(mo)) {
        const g = io(v / .30), f = io((v - .20) / .34), q = 12, y1 = C[1] - G.dir * (C[3] - 15), y0 = R[1] + G.dir * (R[3] - 12);
        B = [[mix(C[0], R[0], g), mix(mix(C[1], y1, g), y0, f), mix(C[2], q, g), mix(C[3], q, g), Math.min(mix(C[4], q, g), mix(C[3], q, g))], [R[0], R[1], R[2], R[3], rr]]; K = 30 * ss(.18, .40, v); if (f >= 1) { B = [B[1]]; K = 0; }
      } else { const hh = mix(C[3], R[3], h); B = [[mix(C[0], R[0], w), mix(C[1], R[1], h), mix(C[2], R[2], w), hh, Math.min(hh, mix(C[4], rr, h))]]; }
      const z = 1 - ss(0, .34, v), c = cc ? io((s - .50) / .62) * 1.12 : -1;
      return { B, K, keep: keeps(mo), hd: cc && s > .5 && s < 1.14 ? c : -1, cv: cc ? (s < .5 ? 2 : c) : -1, flip: cc && s >= .5, op: F.op * z, m: F.m * (1 - ss(0, .24, v)), me: F.me * (1 - ss(.1, .5, v)), sw: F.sw * z, sh: [-3, 0], lt: F.lt };
    }
    return { MO, SEE, keeps, begin, pose, back, HOME, opensAt, spr, io, out, ss, cl, mix };
  })();


  const LXS = {      // background: name th, en, words, trick, letters, sound, how dark it gets behind the words, inner hairline (4.17.0: clean ones, see part a)
    onyx: ['ดำเรียบ', 'Plain black', 'bl', 'sq', 'm', 'deep', 0, 0], rim: ['แสงขอบไอแลนด์', 'Edge glow', 'bl', 'dn', 'm', 'deep', .20, 0], glass: ['แก้วเรืองแสง', 'Lit glass', 'bl', 'dr', 'm', 'ping', .35, 0],
    mist: ['ไล่สีนุ่ม', 'Soft gradient', 'bl', 'cu', 'm', 'chime', .46, 0], aura: ['ออโรรา', 'Aurora', 'bl', 'dn', 'm', 'chime', .50, 0], wave: ['เส้นแสง', 'Lines of light', 'sw', 'wv', 'm', 'chime', .72, 0],
    beam: ['สปอตไลต์', 'Spotlight', 'bl', 'cu', 'm', 'deep', .10, 0], hori: ['เส้นขอบฟ้า', 'Horizon', 'sw', 'ln', 'm', 'deep', .20, 0], gray: ['กราไฟต์', 'Graphite', 'mk', 'sl', 'm', 'deep', 0, 0],
    silk: ['ผ้าซาติน', 'Satin', 'bl', 'dn', 's', 'deep', .90, 0], star: ['ท้องฟ้าดาว', 'Starlight', 'tr', 'dd', 'm', 'chime', .55, 0], orbit: ['ขอบอวกาศ', 'Orbit', 'sw', 'ln', 'm', 'deep', .30, 0], willow: ['พลุทอง', 'Golden fireworks', 'tr', 'pu', 'm', 'boom', .92, 0]
  };
  const LXT = ['bl', 'tr', 'sw', 'mk', 'wd', 'pn'], LXF = ['m', 's'], fxName = k => (LXS[k] || LXS.onyx)[lang() === 'th' ? 0 : 1];
  // the metals an edge can turn into: light, body, highlight
  const LXC = { spz: '#5aa8ff,#7a4dff,#ff9ad8', sun: '#ff9a5c,#ff3f7f,#ffd9a8', gold: '#f1cd80,#8f6426,#fff3cf', champ: '#ecdcc0,#a08560,#ffffff', rose: '#f0b5a5,#9c5b4e,#ffe9e2', plat: '#e6ebf3,#76839a,#ffffff', emer: '#3fdc9c,#0b5a41,#dffff0', sapph: '#5b9bff,#173a94,#e6efff', ruby: '#ff5268,#7c1026,#ffe0e2', amet: '#b58bff,#46228f,#f1e6ff', ice: '#67dff0,#0d5c77,#e6fcff', copper: '#ff9a5c,#8d3514,#ffe9d6' };
  // what was saved with 4.15.0 / 4.16.0 finds its place among the new ones
  const LX_OLD = { eclipse: 'hori', fire: 'willow', gold: 'mist', liquid: 'gray', blood: 'silk', flame: 'silk', aurora: 'aura', bolt: 'wave', holo: 'glass', warp: 'star', hole: 'orbit', neon: 'rim', snow: 'star', petal: 'silk', heart: 'silk', conf: 'mist', lant: 'mist', code: 'gray', chart: 'wave', radar: 'rim', siren: 'rim', ink: 'silk', gem: 'glass', comet: 'onyx',
    plate: 'gray', marble: 'onyx', dial: 'beam', dust: 'mist', water: 'aura', carbon: 'gray' };
  const lxTx = o => { const d = LXS[o.fx] || LXS.onyx, m = /^([a-z]{2})([a-z]{2})([a-z])$/.exec(o.tx || ''), g = (L, v, z) => L.includes(v) ? v : z; return m ? { te: g(LXT, m[1], d[2]), mo: g(ILP.MO, m[2], d[3]), ft: g(LXF, m[3], d[4]) } : { te: d[2], mo: d[3], ft: d[4] }; };
  Object.assign(I18N.th, { ishOk: 'รับทราบ', ishClose: 'ปิด' });
  Object.assign(I18N.en, { ishOk: 'Got it', ishClose: 'Close' });

  // words → letters, without tearing Thai vowels and tone marks off their consonant
  const ISEG = (() => { try { return { g: new Intl.Segmenter('th', { granularity: 'grapheme' }), w: new Intl.Segmenter('th', { granularity: 'word' }) }; } catch (e) { return null; } })();
  const isGr = s => ISEG ? Array.from(ISEG.g.segment(s), x => x.segment) : (s.match(/[\s\S][\u0E31\u0E33-\u0E3A\u0E47-\u0E4E\u0300-\u036F\u200D\uFE0F]*/gu) || []);
  const isWd = s => ISEG ? Array.from(ISEG.w.segment(s), x => x.segment) : s.split(/(\s+)/);
  const ixLetters = txt => { const n = Math.max(1, isGr(txt).length - 1); let i = 0; return isWd(txt).map(w => /^\s+$/.test(w) ? (i += w.length, ' ') : '<span class="w">' + isGr(w).map(g => '<span class="l" style="--p:' + (i++ / n - .5).toFixed(3) + '">' + esc(g) + '</span>').join('') + '</span>').join(''); };
  const ixWords = txt => { let i = 0; return isWd(txt).map(w => /^\s+$/.test(w) ? ' ' : '<span class="w" style="--i:' + (i++) + '">' + esc(w) + '</span>').join(''); };
  function ixHTML(o) {
    const sz = ['s', 'm', 'l'].includes(o.sz) ? o.sz : 'm', L = lxTx(o), c = ILX.cols(o.fx, o.c), T = o.title || '';
    const bt = (o.btns || []).map(b => b.url ? '<a class="' + (b.p ? 'p' : '') + '" href="' + esc(b.url) + '" target="_blank" rel="noopener noreferrer" data-ish="link">' + esc(b.w) + '</a>' : '<button type="button" class="' + (b.p ? 'p' : '') + '" data-ish="' + esc(b.k) + '">' + (b.ic || '') + '<span>' + esc(b.w) + '</span></button>').join('');
    const x = o.x === false || o.ack ? '' : '<button type="button" class="ix-x" data-ish="x" aria-label="' + esc(t('ishClose')) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button>';
    if (o.big) return '<div class="ix-c sz-m big" style="--c1:' + c[0] + ';--c3:' + c[2] + '"><strong>' + esc(o.big) + '</strong></div>';
    return '<div class="ix-c sz-' + sz + ' te-' + L.te + ' ft-' + L.ft + (o.sub ? '' : ' nosub') + '" style="--c1:' + c[0] + ';--c2:' + c[1] + ';--c3:' + c[2] + '"><span class="ix-k"><svg viewBox="-3 -3 70 106" aria-hidden="true"><path d="' + SPZ_LOGO_D + '"/></svg></span>' +
      '<span class="ix-m"><b class="ix-t" data-t="' + esc(T) + '" aria-label="' + esc(T) + '"><span class="xin">' + (L.te === 'tr' ? ixLetters(T) : L.te === 'wd' ? ixWords(T) : esc(T)) + '</span></b>' + (o.sub ? '<i class="ix-l"></i><em class="ix-s">' + esc(o.sub) + '</em>' : '') + (o.cd ? '<small class="ix-d ish-cd">' + esc(o.cd) + '</small>' : '') + '</span>' + (bt ? '<span class="ix-b">' + bt + '</span>' : '') + x + '</div>';
  }
  // the outline of the title, drawn by a pen of light: one <text> for every line the browser made
  function ixPen(b) {
    const s = b.querySelector('.xin'), n = s && s.firstChild; if (!n || n.nodeType !== 3) return; const cs = getComputedStyle(b), R = document.createRange(), G = isGr(n.data), z = b.offsetWidth / Math.max(1, b.getBoundingClientRect().width), o = b.getBoundingClientRect(); let at = 0, L = [];
    G.forEach(g => { R.setStart(n, at); R.setEnd(n, at + g.length); at += g.length; const r = R.getClientRects()[0]; if (!r) return; const l = L[L.length - 1]; if (l && Math.abs(l.y - r.top) < r.height * .5) l.s += g; else L.push({ s: g, y: r.top, x: r.left, h: r.height }); });
    const fs = parseFloat(cs.fontSize);
    b.insertAdjacentHTML('beforeend', '<svg class="pn" width="' + b.offsetWidth + '" height="' + b.offsetHeight + '" aria-hidden="true">' + L.map((l, i) => '<text x="' + ((l.x - o.left) * z).toFixed(1) + '" y="' + ((l.y - o.top + l.h / 2) * z + fs * .34).toFixed(1) + '" style="--i:' + i + ';font:' + cs.fontWeight + ' ' + fs + 'px ' + cs.fontFamily.replace(/"/g, "'") + '">' + esc(l.s.replace(/\s+$/, '')) + '</text>').join('') + '</svg>');
  }
  const ixFonts = () => { try { ['300', '500'].forEach(w => document.fonts.load(w + ' 30px SPZTaviraj', 'กA')); } catch (e) { /* the system letters do */ } };
  const ixW = (sz, vw) => Math.min(sz === 'l' ? 580 : sz === 's' ? 520 : 440, vw - (vw < 500 ? 20 : 40)), ixR = (sz, h) => sz === 's' ? h / 2 : sz === 'l' ? 40 : 34;
  // measures the words and says how big the card is
  function ixSize(c, sz, vw, vh) { let w = ixW(sz, vw); c.style.width = sz === 's' ? 'max-content' : w + 'px'; c.style.maxWidth = w + 'px'; c.style.height = 'auto'; if (sz === 's') w = Math.min(w, Math.ceil(c.offsetWidth) + 1); const h = Math.ceil(Math.min(Math.max(c.offsetHeight, sz === 's' ? 54 : 96), vh * .74)); c.style.width = w + 'px'; c.style.height = h + 'px'; return [w, h]; }
  const ixText = (c, k) => { const m = c.querySelector('.ix-m'); return m ? [m.offsetWidth / 2 + 34, m.offsetHeight / 2 + 30, (LXS[k] || LXS.onyx)[6]] : [1, 1, 0]; };

  /* ---------- this person's edge, as the picture needs it ---------- */
  const ixMix = (c, a) => [c, a];
  function edgeStrip() {
    const P = ISL_PAL[ISL.pal] || ISL_PAL.titan, S = SYM[ST.symbol] || {}, q = P.c || S.ring || [S.col || '#9aa4b5', '#2f7bff', '#8b5cf6'], c = q.map(x => /^#[0-9a-f]{6}$/i.test(x) ? x : '#9aa4b5'), e = L => ILX.strip(ISL.pal + c.join(''), L);
    if (P.m === 'twin' && P.ring) { const r = P.ring; return e([[0, r[0]], [.14, r[0]], [.27, r[1]], [.33, r[2]], [.43, r[0]], [.64, r[0]], [.77, r[1]], [.83, r[2]], [.93, r[0]], [1, r[0]]]); }
    if (P.m === 'comet') return e([[0, '#788296', .34], [.644, '#788296', .34], [.811, '#cdd6e4', .6], [.928, '#ffffff'], [.956, '#ffffff', .42], [.989, '#788296', .34], [1, '#788296', .34]]);
    if (P.m === 'prism') return e(['#ff6b8b', '#f5b942', '#facc15', '#4ade80', '#22d3ee', '#818cf8', '#e879f9', '#ff6b8b'].map((x, i) => [i / 7, x]));
    if (P.m === 'swap') return e([[0, '#f5c76a'], [.25, '#fff1c4'], [.5, '#8a6a2f'], [.75, '#fff1c4'], [1, '#f5c76a']]);
    return e([[0, c[0]], [.167, c[2]], [.333, c[1]], [.5, c[0], .4], [.667, c[1]], [.833, c[2]], [1, c[0]]]);
  }
  const newStrip = c => { const a = ILX.cols('onyx', c); return ILX.strip('n' + a.join(''), [[0, a[0]], [.14, a[1]], [.30, a[0]], [.40, a[2]], [.50, a[0]], [.66, a[1]], [.82, a[0]], [.90, a[2]], [1, a[0]]]); };
  const ixFrame = (ctx, o, G, P, E) => ILX.draw(ctx, { k: o.fx, w: E.w, h: E.h, q: E.q, dx: E.dx, dy: E.dy, boxes: P.B, K: P.K, card: G.card, T: E.T, m: P.m, op: P.op, me: P.me, wv: P.wv, pu: P.pu, le: P.le, gl: .5 - .24 * P.op + 1.5 * (P.ln || 0), sw: P.sw, ea: E.ea, eb: E.eb, cv: P.cv, hd: P.hd, sh: P.sh, lt: P.lt, c: o.c, ew: 1.5 - .25 * P.op + (P.ew || 0), sp: E.sp, xt: E.xt, hr: (LXS[o.fx] || LXS.onyx)[7] && o.sz !== 's' ? P.op : 0 });

  const ISH = (() => {
    const MX = 70, MT = 60, MB = 92, V = { on: false, end: 0, o: null, S0: 0, raf: 0, cv: null, ctx: null, q: 0, slow: 0, last: 0, tm: [], G: null, am: null, an: 0, a0: 0, tk: 0 };
    const now = () => performance.now(), at = (ms, fn) => V.tm.push(setTimeout(fn, ms)), clr = () => { V.tm.forEach(clearTimeout); V.tm = []; };
    const reduced = () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { return false; } };
    const muted = () => { try { return typeof RV !== 'undefined' && RV.on === false; } catch (e) { return false; } };
    const box = () => { let x = R.getElementById('ishx'); if (!x) { x = document.createElement('div'); x.id = 'ishx'; Island.el.after(x); x.addEventListener('pointerdown', e => e.stopPropagation()); } return x; };
    function canvas() { if (V.cv && V.cv.isConnected) return V.cv; const c = document.createElement('canvas'); c.id = 'islfx'; c.setAttribute('aria-hidden', 'true'); Island.el.before(c); V.cv = c; V.ctx = c.getContext('2d'); return c; }
    const rest = () => { const r = Island.el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2, r.height / 2]; };
    function place(el, x, y) { el.style.transform = 'none'; const b = el.getBoundingClientRect(); el.style.transform = 'translate(' + (x - b.left) + 'px,' + (y - b.top) + 'px)'; }
    function spin() { const r = Island.el.querySelector('.island-ring'), c = r && getComputedStyle(r), a = c ? parseFloat(c.getPropertyValue('--spin')) || 0 : 0, d = c ? parseFloat(c.animationDuration) || 6 : 6; return [a / 360, 1 / Math.max(1, d)]; }
    // room for the picture: the island and the card with some air around them
    function room(G, tight) {
      const R = G.rest, C = tight ? R : G.card, k = tight ? 34 : MX, x0 = Math.min(R[0] - R[2], C[0] - C[2]) - k, x1 = Math.max(R[0] + R[2], C[0] + C[2]) + k, y0 = Math.min(R[1] - R[3], C[1] - C[3]) - (tight ? 34 : MT), y1 = Math.max(R[1] + R[3], C[1] + C[3]) + (tight ? 34 : MB);
      if (!V.q) V.q = Math.min(2, window.devicePixelRatio || 1);
      const a = [Math.floor(x0), Math.floor(y0), Math.ceil(x1 - x0), Math.ceil(y1 - y0)], c = canvas(); c.width = Math.round(a[2] * V.q); c.height = Math.round(a[3] * V.q); c.style.width = a[2] + 'px'; c.style.height = a[3] + 'px'; c.style.display = 'block'; place(c, a[0], a[1]); V.at = a;
    }
    const kick = () => { if (!V.raf && !document.hidden) V.raf = requestAnimationFrame(frame); };
    const mv = (G, dx, dy) => { const f = a => a.map((v, i) => i === 0 ? v - dx : i === 1 ? v - dy : v); return { rest: f(G.rest), card: f(G.card), dir: G.dir }; };
    function frame(n) {
      V.raf = 0; if (document.hidden || !Island.el) return;
      const dt = n - V.last; V.last = n; const a = V.at, sp = V.sp[0] + (n - V.a0) / 1000 * V.sp[1];
      if (!V.on) {      // only the light on the closed island
        const s = (n - V.an) / 1000, A = 1.5; if (!V.run || s > A) { V.run = false; off(); return; }
        const G = mv({ rest: rest(), card: rest(), dir: 1 }, a[0], a[1]), h = ILP.io(s / 1.25) * 1.14, c = V.am && V.am.c ? newStrip(V.am.c) : V.ea;
        ILX.draw(clear(), { k: 'onyx', w: a[2], h: a[3], q: V.q, boxes: [G.rest.concat(G.rest[3])], card: G.rest, T: n / 1000, ea: V.ea, eb: c, cv: -1, hd: h, sp, gl: .5, ew: 1.5 });
        V.raf = requestAnimationFrame(frame); return;
      }
      const o = V.o, t = (n - V.S0) / 1000; if (V.keep || V.end) V.G.rest = rest();
      const G = mv(V.G, a[0], a[1]); let P = ILP.pose(V.mo, t, G, V.cc), ea = V.ea, eb = V.eb;
      if (V.end) { const s = (n - V.end) / 1000; if (!V.F) V.F = P; P = ILP.back(V.mo, s, G, V.F, V.cc); if (P.flip) { ea = V.eb; eb = V.ea; } if (s >= ILP.HOME(V.cc)) { fin(); return; } }
      else if (V.tk) { const s = (n - V.tk) / 1000; if (s < .95) { P.hd = ILP.io(s / .9) * 1.12; } }
      const T0 = now(), ok = ixFrame(clear(), o, G, P, { w: a[2], h: a[3], q: V.q, T: n / 1000, ea, eb, sp, xt: V.xt }); if (!ok) { off(); return; }
      V.slow = dt > 40 || now() - T0 > 22 ? V.slow + 1 : Math.max(0, V.slow - .5);      // a slow machine gets fewer dots rather than a jerky picture
      if (V.slow > 26 && V.q > 1.1 && !V.hold) { V.q = Math.max(1, V.q - .5); V.slow = 0; room(V.G); return frame(n); }      // (drawn again at once: a new size empties the picture, 4.19.0)
      V.raf = requestAnimationFrame(frame);
    }
    const clear = () => { V.ctx.globalCompositeOperation = 'copy'; return V.ctx; };
    function off() { if (V.cv) V.cv.style.display = 'none'; if (Island.el) Island.el.classList.remove('ixh', 'ixk', 'ixa'); }
    function free() { if (BX7.busy) { BX7.t.forEach(clearTimeout); BX7.t = []; lz3Reset(Island.el); Island.el.classList.remove('bback', 'lz36w', 'lz36n', 'lz37'); BX7.busy = false; } }      // the logo moment gives way
    function show(o) {
      const I = Island, el = I.el; if (!el) return false;
      if (V.on) fin(true);
      if (I.mode !== 'compact') { if (I.mode === 'full') I.close(); else I.compact(); }
      clearTimeout(I.timer); A.lineOff(); free(); clr(); V.run = false;
      o = Object.assign({ fx: 'onyx', sz: 'm', c: '' }, o); if (!ILX.has(o.fx)) o.fx = LX_OLD[o.fx] || 'onyx';
      V.o = o; V.on = true; V.S0 = now(); I.wel = true; I.fit(); const X = box(), L = lxTx(o), vw = window.innerWidth, vh = window.innerHeight, di = IslandFx.di === true || o.di === true;
      if (di && o.sz === 's') L.mo = 'dr';      // on an iPhone the camera sits in the middle of that pill: the line drops out below it
      X.innerHTML = ixHTML(o); X.className = di && !ILP.keeps(L.mo) ? 'di' : ''; X.style.cssText = 'display:block;visibility:hidden'; const kp = ILP.keeps(L.mo), c = X.firstElementChild, [w, h0] = ixSize(c, o.sz, vw, vh), h = h0;
      // the island may still be on its way to its closed size: the end of that way counts
      const tr = el.style.transition; el.style.transition = 'none'; const r = rest(); void el.offsetWidth; el.style.transition = tr; r[3] = Math.min(r[3], di ? 19 : 20);
      const down = r[1] < vh / 2, mo = L.mo, gap = kp ? r[3] * 2 + 11 : 0, cx = Math.max(w / 2 + 10, Math.min(vw - w / 2 - 10, r[0])), cy = down ? r[1] - r[3] + gap + h / 2 : r[1] + r[3] - gap - h / 2;
      V.G = { rest: r, card: [cx, cy, w / 2, h / 2, Math.min(ixR(o.sz, h), h / 2)], dir: down ? 1 : -1 }; V.mo = mo; V.o = o; V.cc = !!o.c; V.keep = kp; V.xt = ixText(c, o.fx); V.F = null; V.end = 0; V.tk = 0; V.slow = 0; V.q = 0;
      const plain = !ILX.ok(); V.on = true; el.classList.remove('msg', 'tap', 'wel', 'fvx', 'full'); X.classList.toggle('plain', plain);
      V.sp = spin(); V.a0 = now(); V.ea = edgeStrip(); V.eb = V.cc ? newStrip(o.c) : V.ea;
      place(X, cx - w / 2, cy - h / 2); X.style.visibility = ''; const fast = reduced() || o.fast || plain;
      const T = ILP.opensAt(mo, V.cc), tw = ILP.pose(mo, 0, V.G, V.cc).words; V.S0 = now() - (fast ? T * 1000 : 0); V.last = now(); const s = fast ? T : 0;
      if (!plain) { room(V.G); el.classList.add(V.keep ? 'ixk' : 'ixh'); kick(); }
      if (o.sn && o.sn !== 'none' && !muted()) at((T - s) * 1000 + 40, () => FVM.sfx(o.sn, Math.max(.35, FVM.vol)));
      at((tw - s) * 1000, () => { if (L.te === 'pn') { const b = c.querySelector('.ix-t'); if (b) ixPen(b); } X.classList.add('go'); });
      if (!o.ack) at((tw - s) * 1000 + (o.ms || 9000), () => stop());
      return true;
    }
    function stop(quick, ok) { if (!V.on) return; if (quick) { V.ok = ok; fin(); return; } if (V.end) return; V.ok = ok; clr(); const X = box(); X.classList.add('bye'); if (!ILX.ok()) { at(260, () => fin()); return; } V.end = now(); at(ILP.HOME(V.cc) * 1000 + 600, () => fin()); kick(); }
    function fin(silent) {
      if (!V.on) return; const o = V.o, ok = V.ok; clr(); V.on = false; V.end = 0; V.o = null; V.F = null; V.ok = false; V.tk = 0; const X = box(); X.innerHTML = ''; X.className = ''; X.style.cssText = 'display:none'; Island.wel = false; off(); Island.compact(); V.an = now();
      try { if (o.onEnd) o.onEnd(!!ok); } catch (e) { /* ignore */ }
    }
    // the closed island gets its light: this person's own colours, or the colour of what is waiting
    const quiet = () => { const el = Island.el; return el && !V.on && !V.run && Island.mode === 'compact' && !Island.wel && IslandFx.di !== true && !BX7.busy && !document.hidden && !['alert', 'rpx', 'rpb', 'nwx', 'hitc', 'lz30', 'stx', 'stb', 'vspk'].some(c => el.classList.contains(c)); };
    function glint() { if (!quiet() || reduced() || !ILX.ok()) return; V.run = true; V.an = now(); V.sp = spin(); V.a0 = V.an; V.ea = edgeStrip(); const r = rest(); room({ rest: r, card: r, dir: 1 }, true); Island.el.classList.add('ixa'); kick(); }
    setInterval(() => { if (V.am && now() - V.an > V.am.every) glint(); }, 700);
    // while a show runs the island keeps its closed size underneath
    const _fit = Island.fit.bind(Island); Island.fit = function () { if (!V.on) return _fit(); const w = this.wel; this.wel = false; const r = _fit(); this.wel = w; return r; };
    const _close = Island.close.bind(Island); Island.close = function () { if (V.on) { if (V.end || V.o.ack || now() - V.S0 < 1800) return; stop(); return; } return _close(); };
    const _open = Island.open.bind(Island); Island.open = function () { if (V.on) return; A.lineOff(); return _open(); };
    const _flash = Island.flash; Island.flash = function (a, b, c) { if (V.on) { if (c && c.sticky) stop(true); else return; } return _flash.apply(this, arguments); };
    document.addEventListener('pointerdown', e => { if (V.on && !V.o.ack && !V.end && now() - V.S0 > 1800 && !e.composedPath().some(x => x.id === 'ishx')) stop(); }, true);
    let RWH = innerWidth + 'x' + innerHeight; window.addEventListener('resize', () => { const n = innerWidth + 'x' + innerHeight; if (n === RWH) return; RWH = n; V.q = 0; if (V.on && !V.o.ack) stop(true); else if (V.on) { const o = V.o; V.o = Object.assign({}, o, { onEnd: null }); show(Object.assign({}, o, { fast: true, sn: '' })); } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { V.last = now(); V.slow = 0; if (V.on || V.run) kick(); } });
    return { V, show, stop, amb(a) { V.am = a ? { c: a.c || '', every: a.every || 14000 } : null; }, glint, tick() { V.tk = now(); }, pulse() { /* 4.15.0 */ }, get on() { return V.on; }, get cur() { return V.o; }, text(sel, s) { const x = R.querySelector('#ishx ' + sel); if (x && x.textContent !== s) x.textContent = s; } };
  })();
  R.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#ishx [data-ish]'); if (!b || !ISH.on) return; const k = b.dataset.ish, o = ISH.cur; if (k === 'link') { setTimeout(() => ISH.stop(false, true), 200); return; }
    e.stopPropagation(); e.preventDefault(); if (k === 'x') ISH.stop(); else if (k === 'ok') ISH.stop(false, true); else if (o && o.act) o.act(k);
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && ISH.on && !ISH.cur.ack && !document.documentElement.classList.contains('fp-open')) { e.stopPropagation(); ISH.stop(); } }, true);

  /* ---------- look ---------- */
  (() => {
    const st = document.createElement('style'); st.id = 'sty4160'; const V0 = 'chart/vendor/fonts/', FS = "SPZTaviraj," + FONT, uT = 'U+0E00-0E7F,U+200C-200D,U+25CC', uL = 'U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC,U+2122';
    const G = s => s.split(',').map(x => '#ishx' + x + ',.ix-st' + x).join(',');
    st.textContent = [
      ['300', '500'].map(w => [['thai', uT], ['latin', uL]].map(x => '@font-face{font-family:SPZTaviraj;font-weight:' + w + ';font-display:swap;src:url(' + V0 + 'taviraj-' + x[0] + '-' + w + '.woff2) format("woff2");unicode-range:' + x[1] + '}').join('')).join(''),
      '#islfx{position:fixed;left:0;top:0;z-index:79;pointer-events:none!important;display:none}#ishx{position:fixed;left:0;top:0;z-index:93;display:none}html.fp-open .topbar>#islfx#islfx,html.fp-open .topbar>#ishx#ishx,html.fp-open .topbar>#ishx#ishx *{visibility:visible!important}#app.di #islfx{z-index:59}#app.di #ishx{z-index:62}',
      '.island.ixh,.island.ixk,.island.ixa{background:none!important;box-shadow:none!important}.island.ixh .island-ring,.island.ixk .island-ring,.island.ixa .island-ring{opacity:0!important}.island.ixh{pointer-events:none}.island.ixh>*:not(.island-ring){opacity:0!important;transition:opacity .22s!important}',
      '#ishx.plain .ix-c{background:radial-gradient(120% 160% at 50% 0,color-mix(in srgb,var(--c2) 30%,#05060a),#030407 70%);border:1.5px solid var(--c1);border-radius:32px}',
      /* the card: mark, title, hairline, words, buttons */
      '.ix-c{position:relative;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:26px 40px 26px;text-align:center;color:#fff;--ink:#fff;--sub:rgba(236,240,247,.80);--hl:var(--c1);-webkit-font-smoothing:antialiased;-webkit-user-select:none;user-select:none}.ix-st .ix-c{position:absolute}#ishx.di .ix-c{padding-top:58px}',
      '.ix-k{display:block;height:20px;line-height:0}.ix-k svg{height:20px;width:auto;overflow:visible}.ix-k path{fill:var(--hl)}.ix-m{display:flex;flex-direction:column;align-items:center;max-width:100%;min-width:0}.ix-t{position:relative;display:block;max-width:100%;font:650 24px/1.42 ' + FONT + ';color:var(--ink);text-wrap:balance}.ix-t .xin{display:inline-block;max-width:100%}.ix-t .w{display:inline-block;white-space:nowrap}.ix-t .l{display:inline-block;white-space:pre}',
      '.ix-l{display:block;width:44px;height:1px;margin:11px 0 10px;background:linear-gradient(90deg,transparent,var(--hl),transparent)}.ix-s{display:block;font:400 14.5px/1.6 ' + FONT + ';font-style:normal;color:var(--sub);text-wrap:pretty}.ix-d{display:block;margin-top:9px;font:600 13px/1.5 ' + FONT + ';font-variant-numeric:tabular-nums;color:var(--c1)}',
      '.ft-s .ix-t{font-family:' + FS + ';font-weight:500;font-size:28px;line-height:1.45}.sz-l{padding:36px 52px 34px;gap:20px}.sz-l .ix-k,.sz-l .ix-k svg{height:25px}.sz-l .ix-t{font-size:34px;line-height:1.38}.sz-l.ft-s .ix-t{font-weight:300;font-size:43px;line-height:1.4}.sz-l .ix-l{width:64px;margin:15px 0 14px}.sz-l .ix-s{font-size:16px}',
      '.sz-s{flex-direction:row;gap:13px;padding:7px 8px 7px 18px;min-height:54px;text-align:left}.sz-s .ix-m{align-items:flex-start;padding-right:6px}.sz-s .ix-k,.sz-s .ix-k svg{height:22px}.sz-s .ix-t{font-size:15.5px;line-height:1.45}.sz-s.ft-s .ix-t{font-size:18px;line-height:1.4}.sz-s .ix-l{display:none}.sz-s .ix-s{font-size:12.5px;line-height:1.45}.sz-s .ix-d{margin:0}#ishx.di .sz-s{padding-top:7px}',
      '@media (max-width:520px){#ishx .ix-c:not(.sz-s){padding-left:26px;padding-right:26px}#ishx .ix-t{font-size:22px}#ishx .ft-s .ix-t{font-size:26px}#ishx .sz-l .ix-t{font-size:27px}#ishx .sz-l.ft-s .ix-t{font-size:33px}#ishx .sz-l{padding-top:30px;padding-bottom:28px}#ishx .sz-s .ix-t{font-size:15px}#ishx .sz-s.ft-s .ix-t{font-size:17px}}',
      '.ix-b{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap}.ix-b button,.ix-b a{height:38px;padding:0 20px;border-radius:99px;border:1px solid rgba(255,255,255,.26);background:rgba(4,5,9,.42);color:#fff;font:600 13px/1 ' + FONT + ';display:inline-flex;align-items:center;gap:7px;cursor:pointer;white-space:nowrap;text-decoration:none;box-sizing:border-box;transition:background .2s,border-color .2s}.ix-b button:hover,.ix-b a:hover{background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.5)}.ix-b .p{background:#fff;border-color:#fff;color:#000}.ix-b .p:hover{background:#e6e6eb;border-color:#e6e6eb}.ix-b svg{width:15px;height:15px}.ix-b :focus-visible,.ix-x:focus-visible{outline:2px solid #fff;outline-offset:2px}.sz-s .ix-b button,.sz-s .ix-b a{height:36px;padding:0 15px}',
      '.ix-x{position:absolute;right:13px;top:13px;width:32px;height:32px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.07);color:rgba(255,255,255,.78);display:grid;place-items:center;cursor:pointer;transition:background .2s,color .2s}.ix-x svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}.ix-x:hover{background:rgba(255,255,255,.18);color:#fff}.sz-s .ix-x{position:static;flex:none;width:36px;height:36px}#ishx.di .ix-c:not(.sz-s) .ix-x{top:46px}',
      /* waiting · coming in */
      G(' .ix-k, .ix-t, .ix-l, .ix-s, .ix-d, .ix-b, .ix-x') + '{opacity:0}',
      G('.go .ix-k') + '{animation:ixUp .9s cubic-bezier(.2,.7,.2,1) both}' + G('.go .ix-l') + '{animation:ixLn 1.1s cubic-bezier(.2,.8,.2,1) .34s both}' + G('.go .ix-s') + '{animation:ixUp .95s cubic-bezier(.2,.7,.2,1) .50s both}' + G('.go .ix-d') + '{animation:ixUp .95s cubic-bezier(.2,.7,.2,1) .70s both}' + G('.go .ix-b') + '{animation:ixUp .95s cubic-bezier(.2,.7,.2,1) .84s both}' + G('.go .ix-x') + '{animation:ixFd .8s 1s both}',
      '@keyframes ixUp{from{opacity:0;transform:translateY(7px);filter:blur(5px)}to{opacity:1;transform:none;filter:none}}@keyframes ixFd{from{opacity:0}to{opacity:1}}@keyframes ixLn{from{opacity:0;transform:scaleX(0)}to{opacity:1;transform:none}}',
      G('.go .te-bl .ix-t') + '{animation:ixBl 1.15s cubic-bezier(.16,.8,.24,1) .08s both}@keyframes ixBl{from{opacity:0;filter:blur(16px);transform:scale(1.07)}to{opacity:1;filter:none;transform:none}}',
      G('.go .te-tr .ix-t') + '{opacity:1}' + G('.te-tr .l') + '{opacity:0}' + G('.go .te-tr .l') + '{animation:ixTr 1.5s cubic-bezier(.16,.84,.26,1) calc(.06s + max(var(--p),0 - var(--p))*.36s) both}@keyframes ixTr{from{opacity:0;transform:translateX(calc(var(--p)*-4.6em));filter:blur(4px)}55%{opacity:1}to{opacity:1;transform:none;filter:none}}',
      G('.go .te-sw .ix-t') + '{opacity:1}' + G('.te-sw .xin') + '{background:linear-gradient(102deg,var(--ink) 0 36%,var(--c1) 43%,#fff 48%,transparent 53%) 100% 0/320% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;padding:.18em 0;margin:-.18em 0}' + G('.go .te-sw .xin') + '{animation:ixSw 1.7s cubic-bezier(.35,.1,.2,1) .06s both}@keyframes ixSw{from{background-position:100% 0}to{background-position:0 0}}',
      G('.go .te-mk .ix-t') + '{opacity:1}' + G('.te-mk .ix-t') + '{clip-path:inset(-4% -4% 0 -4%)}' + G('.te-mk .xin') + '{transform:translateY(112%)}' + G('.go .te-mk .xin') + '{animation:ixMk 1.05s cubic-bezier(.16,1,.3,1) .06s both}@keyframes ixMk{from{transform:translateY(112%)}to{transform:none}}',
      G('.go .te-wd .ix-t') + '{opacity:1}' + G('.te-wd .w') + '{opacity:0}' + G('.go .te-wd .w') + '{animation:ixWd .95s cubic-bezier(.2,.7,.2,1) calc(.05s + var(--i)*95ms) both}@keyframes ixWd{from{opacity:0;filter:blur(8px);transform:translateY(5px)}to{opacity:1;filter:none;transform:none}}',
      G('.go .te-pn .ix-t') + '{opacity:1}' + G('.te-pn .xin') + '{opacity:0}' + G('.go .te-pn .xin') + '{animation:ixFd .9s 1.25s both}.ix-t .pn{position:absolute;left:0;top:0;overflow:visible;pointer-events:none}.ix-t .pn text{fill:none;stroke:var(--c3);stroke-width:.8;stroke-dasharray:140;stroke-dashoffset:140;animation:ixPn 1.7s cubic-bezier(.4,.1,.3,1) calc(var(--i)*.22s) both,ixPf .7s calc(1.55s + var(--i)*.1s) both}@keyframes ixPn{to{stroke-dashoffset:0}}@keyframes ixPf{to{stroke-opacity:0}}',
      '.ix-st.still .ix-c,.ix-st.still .ix-c *{animation-duration:.01s!important;animation-delay:0s!important}',
      '#ishx.bye .ix-c{transition:opacity .16s,filter .18s,transform .3s;opacity:0;filter:blur(6px);transform:scale(.97)}#ishx.bye{pointer-events:none}',
      '.ix-c.big{padding:20px;height:auto}.ix-c.big strong{display:block;min-width:190px;font:200 122px/1.08 ' + FONT + ';letter-spacing:-.045em;font-variant-numeric:tabular-nums;color:#fff}.ix-c.big strong.k{animation:ixK .98s cubic-bezier(.2,.7,.2,1) both}@keyframes ixK{0%{opacity:0;filter:blur(18px);transform:scale(1.22)}26%{opacity:1;filter:none;transform:none}74%{opacity:1;filter:none}100%{opacity:0;filter:blur(10px);transform:scale(.92)}}',
      /* the preview */
      '.ix-st{position:relative;overflow:hidden}.ix-st>canvas.ix-cv{position:absolute;inset:0;width:100%;height:100%}.ix-z{position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none}.ix-p{position:absolute;width:292px;height:40px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:8px;font:700 12.5px/1 ' + FONT + ';color:#fff;opacity:0;transition:opacity .25s;white-space:nowrap}.ix-p svg{height:19px;width:auto;fill:#e9edf5}.ix-p b{font:600 13px/1 ' + MONO + ';letter-spacing:.04em}.ix-p i{width:1px;height:15px;background:rgba(255,255,255,.22)}.ix-p u{text-decoration:none;font-weight:800;font-variant-numeric:tabular-nums}.ix-st.rest .ix-p,.ix-p.keep{opacity:1}',
      /* the line on the closed island */
      '.isl-fvx{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:0;filter:blur(5px);transition:opacity .45s,filter .45s;pointer-events:none;white-space:nowrap}.isl-fvx b{font:700 13px/1.5 ' + FONT + ';font-variant-numeric:tabular-nums;color:color-mix(in srgb,var(--f1,#fff) 34%,#fff)}.island.fvx:not(.full):not(.msg) .isl-fvx{opacity:1;filter:none}.island.fvx:not(.full):not(.msg) .island-compact{opacity:0;filter:blur(5px);transition:opacity .35s,filter .35s}',
      '@media (prefers-reduced-motion:reduce){.ix-c,.ix-c *{animation-duration:.01s!important;animation-delay:0s!important}}'
    ].join('\n');
    R.appendChild(st); const f = document.createElement('style'); f.textContent = st.textContent.slice(0, st.textContent.indexOf('#islfx')); document.head.appendChild(f);
  })();

  return { show: ISH.show, stop: ISH.stop, get on() { return ISH.on; }, get cur() { return ISH.cur; }, amb: ISH.amb, text: ISH.text, glint: ISH.glint, looks: LXS, old: LX_OLD, PAL: ISL_PAL, sound: FVM };
};
