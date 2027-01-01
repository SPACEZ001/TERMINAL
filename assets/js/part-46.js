/* SPACEZ cascade v6 -- shared block (same code in SPACEZ_TERMINAL part-46.js, index.html, ADMIN_GENERATOR.html) */
(function(){
  'use strict';
  if(window.__SPZ_V6 || !window.crypto || !window.crypto.subtle) return;
  var subtle = window.crypto.subtle, te = new TextEncoder(), td = new TextDecoder();
  function cat(){ var a = Array.prototype.slice.call(arguments), n = 0, i, o, off = 0; for(i = 0; i < a.length; i++) n += a[i].length; o = new Uint8Array(n); for(i = 0; i < a.length; i++){ o.set(a[i], off); off += a[i].length; } return o; }
  function b64(u){ var s = '', i; for(i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); }
  function unb64(s){ var b = atob(s), o = new Uint8Array(b.length), i; for(i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; }
  function rand(n){ return window.crypto.getRandomValues(new Uint8Array(n)); }
  function U8(p){ return p.then(function(x){ return new Uint8Array(x); }); }

  /* ===== CASCADE v6 (Round AO) — permuted operation order =====
     Four different operations work on the running key state:
       A  stretch : PBKDF2 (hash a, 20k–40k rounds)
       B  mix     : HMAC (hash b)
       C  gate    : HKDF(hash c) -> AES-CTR key -> reveals a random 32-byte seed stored
                    encrypted in the vault -> folded into the state with HMAC-SHA512
       D  expand  : HKDF deriveBits (hash d)
     Every vault carries a random 32-byte "sched". For each of 12 rounds it picks
     one of the 24 orders of A-B-C-D (ABCD, ABDC, ACBD, ... DCBA) and which hash
     (SHA-256 / 384 / 512) each operation uses, so no two vaults run the same chain.
       PBKDF2-SHA512 200k  ->  12 permuted rounds  ->  HMAC-SHA384 SEAL over every field
       ->  HKDF-SHA512  ->  AES-CTR  ->  AES-CBC  ->  AES-GCM (three layers, GCM = tamper check) */
  var V6 = { L1:200000, CYC:12, H:['SHA-256', 'SHA-384', 'SHA-512'], BITS:{ 'SHA-256':256, 'SHA-384':384, 'SHA-512':512 } };
  var PERMS = (function(){ var out = []; function go(pre, rest){ if(!rest.length){ out.push(pre); return; } for(var i = 0; i < rest.length; i++) go(pre + rest[i], rest.slice(0, i) + rest.slice(i + 1)); } go('', 'ABCD'); return out; })();
  function plan(schedB64){
    var b = unb64(schedB64), p = [], r;
    if(b.length < 32) throw new Error('sched');
    for(r = 0; r < V6.CYC; r++){
      var x = b[r], y = b[(r + 12) % 32], z = b[(r + 20) % 32];
      p.push({ order:PERMS[(x ^ (y << 1)) % 24], a:V6.H[y % 3], b:V6.H[(y >> 2) % 3], c:V6.H[z % 3], d:V6.H[(z >> 2) % 3], it:20000 + (b[(r + 7) % 32] % 5) * 5000 });
    }
    return p;
  }
  function pbkdf2(keyBytes, salt, it, hash, bits){
    return subtle.importKey('raw', keyBytes, 'PBKDF2', false, ['deriveBits']).then(function(k){ return U8(subtle.deriveBits({ name:'PBKDF2', hash:hash, salt:salt, iterations:it }, k, bits)); });
  }
  function hmac(hash, keyBytes, msg){
    return subtle.importKey('raw', keyBytes, { name:'HMAC', hash:hash }, false, ['sign']).then(function(k){ return U8(subtle.sign('HMAC', k, msg)); });
  }
  function hkdfBits(ikm, salt, info, hash, bits){
    return subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']).then(function(k){ return U8(subtle.deriveBits({ name:'HKDF', hash:hash, salt:salt, info:info }, k, bits)); });
  }
  function hkdfKey(ikm, salt, info, hash, algo, usages){
    return subtle.importKey('raw', ikm, 'HKDF', false, ['deriveKey']).then(function(k){ return subtle.deriveKey({ name:'HKDF', hash:hash, salt:salt, info:info }, k, algo, false, usages); });
  }
  function ctr(mode, key, iv, data){ return U8(subtle[mode]({ name:'AES-CTR', counter:iv, length:64 }, key, data)); }

  function loop(st0, s2, s3, s4, P, gates, gen){
    var state = st0, out = [], r = 0;
    function op(letter, R, rr){
      var tag = '/' + rr + '/' + R.order + '/' + letter;
      if(letter === 'A') return pbkdf2(state, cat(s3, new Uint8Array([rr, R.it >> 8 & 255, R.it & 255])), R.it, R.a, V6.BITS[R.a]);
      if(letter === 'B') return hmac(R.b, state, cat(s4, te.encode('SPACEZ/V6/MIX' + tag)));
      if(letter === 'D') return hkdfBits(state, s2, te.encode('SPACEZ/V6/EXP' + tag), R.d, 512);
      /* C: gate */
      return hkdfKey(state, s2, te.encode('SPACEZ/V6/GATE' + tag), R.c, { name:'AES-CTR', length:256 }, [gen ? 'encrypt' : 'decrypt']).then(function(gk){
        if(gen){
          var seed = rand(32), iv = rand(16);
          return ctr('encrypt', gk, iv, seed).then(function(ct){ out.push({ iv:b64(iv), ct:b64(ct) }); return seed; });
        }
        var g = gates[rr]; if(!g) throw new Error('gate');
        return ctr('decrypt', gk, unb64(g.iv), unb64(g.ct));
      }).then(function(seed){ return hmac('SHA-512', seed, cat(state, te.encode('SPACEZ/V6/FOLD' + tag))); });
    }
    function round(){
      if(r >= V6.CYC) return Promise.resolve({ state:state, gates:out });
      var R = P[r], rr = r, i = 0;
      function next(){
        if(i >= 4){ r++; return round(); }
        var L = R.order.charAt(i++);
        return op(L, R, rr).then(function(ns){ state = ns; return next(); });
      }
      return next();
    }
    return round();
  }
  function sealMsg(v){ return te.encode(['v6', v.s1, v.s2, v.s3, v.s4, v.sched, JSON.stringify(v.gates), v.ctrIv, v.cbcIv, v.iv, v.ct].join('|')); }
  function sealKey(state, s4, usage){ return hkdfKey(state, s4, te.encode('SPACEZ/V6/SEAL'), 'SHA-512', { name:'HMAC', hash:'SHA-384', length:384 }, [usage]); }
  function finalKeys(state, s4, usage){
    return Promise.all([
      hkdfKey(state, s4, te.encode('SPACEZ/V6/FINAL/CTR'), 'SHA-512', { name:'AES-CTR', length:256 }, [usage]),
      hkdfKey(state, s4, te.encode('SPACEZ/V6/FINAL/CBC'), 'SHA-512', { name:'AES-CBC', length:256 }, [usage]),
      hkdfKey(state, s4, te.encode('SPACEZ/V6/FINAL/GCM'), 'SHA-512', { name:'AES-GCM', length:256 }, [usage])
    ]).then(function(k){ return { ctr:k[0], cbc:k[1], gcm:k[2] }; });
  }
  function open6(v, password){
    return Promise.resolve().then(function(){
      if(!v || v.v !== 6 || !v.gates || v.gates.length !== V6.CYC) throw new Error('shape');
      var P = plan(v.sched), s1 = unb64(v.s1), s2 = unb64(v.s2), s3 = unb64(v.s3), s4 = unb64(v.s4), state;
      return pbkdf2(te.encode(password), s1, V6.L1, 'SHA-512', 512).then(function(st0){ return loop(st0, s2, s3, s4, P, v.gates, false); })
        .then(function(res){ state = res.state; return sealKey(state, s4, 'verify'); })
        .then(function(sk){ return subtle.verify('HMAC', sk, unb64(v.seal), sealMsg(v)); })
        .then(function(ok){ if(!ok) throw new Error('seal'); return finalKeys(state, s4, 'decrypt'); })
        .then(function(k){
          return U8(subtle.decrypt({ name:'AES-GCM', iv:unb64(v.iv), tagLength:128 }, k.gcm, unb64(v.ct)))
            .then(function(m1){ return U8(subtle.decrypt({ name:'AES-CBC', iv:unb64(v.cbcIv) }, k.cbc, m1)); })
            .then(function(m2){ return ctr('decrypt', k.ctr, unb64(v.ctrIv), m2); });
        })
        .then(function(plain){ var d = JSON.parse(td.decode(plain)); if(!d || typeof d !== 'object') throw new Error('bad'); return d; });
    }).catch(function(){ throw new Error('Tampering Detected'); });
  }
  function generate6(password, payload){
    var s1 = rand(16), s2 = rand(16), s3 = rand(16), s4 = rand(16), sched = rand(32), P = plan(b64(sched)), state, gates;
    return pbkdf2(te.encode(password), s1, V6.L1, 'SHA-512', 512).then(function(st0){ return loop(st0, s2, s3, s4, P, null, true); })
      .then(function(res){ state = res.state; gates = res.gates; return finalKeys(state, s4, 'encrypt'); })
      .then(function(k){
        var ctrIv = rand(16), cbcIv = rand(16), iv = rand(12);
        return ctr('encrypt', k.ctr, ctrIv, te.encode(JSON.stringify(payload)))
          .then(function(m1){ return U8(subtle.encrypt({ name:'AES-CBC', iv:cbcIv }, k.cbc, m1)); })
          .then(function(m2){ return U8(subtle.encrypt({ name:'AES-GCM', iv:iv, tagLength:128 }, k.gcm, m2)); })
          .then(function(ct){
            var v = { v:6, s1:b64(s1), s2:b64(s2), s3:b64(s3), s4:b64(s4), sched:b64(sched), gates:gates, ctrIv:b64(ctrIv), cbcIv:b64(cbcIv), iv:b64(iv), ct:b64(ct) };
            return sealKey(state, s4, 'sign').then(function(sk){ return U8(subtle.sign('HMAC', sk, sealMsg(v))); }).then(function(sig){ v.seal = b64(sig); return v; });
          });
      });
  }
  window.__SPZ_V6 = { open:open6, generate:generate6, plan:plan, perms:PERMS };
})();
/* SPACEZ cascade v5 -- shared block (same code in SPACEZ_TERMINAL part-46.js, index.html, ADMIN_GENERATOR.html) */
(function(){
  'use strict';
  if(window.__SPZ_V5 || !window.crypto || !window.crypto.subtle) return;
  var subtle = window.crypto.subtle, te = new TextEncoder(), td = new TextDecoder();
  function u8cat(){
    var arrs = Array.prototype.slice.call(arguments);
    var total = 0, i;
    for(i = 0; i < arrs.length; i++) total += arrs[i].length;
    var out = new Uint8Array(total), off = 0;
    for(i = 0; i < arrs.length; i++){ out.set(arrs[i], off); off += arrs[i].length; }
    return out;
  }
  function b64(bytes){
    var bin = '', i;
    for(i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function unb64(str){
    var bin = atob(str), out = new Uint8Array(bin.length), i;
    for(i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function rand(n){ return window.crypto.getRandomValues(new Uint8Array(n)); }

  function pbkdf2Bits(keyBytes, salt, iterations, hash, bitLen){
    return subtle.importKey('raw', keyBytes, 'PBKDF2', false, ['deriveBits']).then(function(base){
      return subtle.deriveBits({ name:'PBKDF2', hash:hash, salt:salt, iterations:iterations }, base, bitLen);
    }).then(function(bits){ return new Uint8Array(bits); });
  }
  function hkdfAesKey(ikmBytes, salt, infoBytes, hash, algo, usages){
    return subtle.importKey('raw', ikmBytes, 'HKDF', false, ['deriveKey']).then(function(base){
      return subtle.deriveKey({ name:'HKDF', hash:hash, salt:salt, info:infoBytes }, base, algo, false, usages);
    });
  }
  function aesCtr(mode, key, counter, data){
    var op = mode === 'encrypt' ? subtle.encrypt.bind(subtle) : subtle.decrypt.bind(subtle);
    return op({ name:'AES-CTR', counter:counter, length:64 }, key, data).then(function(out){ return new Uint8Array(out); });
  }
  function hmacSha512(keyBytes, msgBytes){
    return subtle.importKey('raw', keyBytes, { name:'HMAC', hash:'SHA-512' }, false, ['sign']).then(function(key){
      return subtle.sign('HMAC', key, msgBytes);
    }).then(function(sig){ return new Uint8Array(sig); });
  }

  /* ===== CASCADE v5 (Round AN) — shuffled hash chain =====
     Each vault carries its own random 16-byte "sched". It decides, per round,
     which hash (SHA-256 / SHA-384 / SHA-512) each step uses and how many
     PBKDF2 rounds it runs (40k–80k), so the chain is different for every vault.
       PBKDF2-SHA512 200k
       -> 7 rounds of [HKDF(h1) gate key -> AES-CTR gate seed -> PBKDF2(h2, 40–80k) -> HMAC(h3) mix]
       -> HMAC-SHA384 SEAL over every field of the vault (any edited byte = "Tampering Detected")
       -> HKDF-SHA512 -> AES-CTR inner + AES-GCM outer (second tamper check). */
  var V5 = { L1:200000, CYC:7, H:['SHA-256', 'SHA-384', 'SHA-512'], BITS:{ 'SHA-256':256, 'SHA-384':384, 'SHA-512':512 } };
  function v5plan(schedB64){
    var b = unb64(schedB64), plan = [], c;
    if(b.length < 16) throw new Error('sched');
    for(c = 0; c < V5.CYC; c++){
      plan.push({ g:V5.H[b[c] % 3], p:V5.H[b[(c + 5) % 16] % 3], m:V5.H[b[(c + 9) % 16] % 3], it:40000 + (b[(c + 3) % 16] % 5) * 10000 });
    }
    return plan;
  }
  function v5hmac(hash, keyBytes, msgBytes){
    return subtle.importKey('raw', keyBytes, { name:'HMAC', hash:hash }, false, ['sign']).then(function(k){ return subtle.sign('HMAC', k, msgBytes); }).then(function(s){ return new Uint8Array(s); });
  }
  function v5loop(state0, s2, s3, s4, plan, gates, gen){
    var state = state0, c = 0, out = [];
    function step(){
      if(c >= V5.CYC) return Promise.resolve({ state:state, gates:out });
      var cc = c, P = plan[cc], seed = gen ? window.crypto.getRandomValues(new Uint8Array(32)) : null;
      return hkdfAesKey(state, s2, te.encode('SPACEZ/V5/GATE/' + cc), P.g, { name:'AES-CTR', length:256 }, [gen ? 'encrypt' : 'decrypt']).then(function(gk){
        if(gen){
          var iv = window.crypto.getRandomValues(new Uint8Array(16));
          return aesCtr('encrypt', gk, iv, seed).then(function(ct){ out.push({ iv:b64(iv), ct:b64(ct) }); return seed; });
        }
        return aesCtr('decrypt', gk, unb64(gates[cc].iv), unb64(gates[cc].ct));
      }).then(function(sd){
        return pbkdf2Bits(sd, u8cat(s3, new Uint8Array([cc, P.it >> 16 & 255, P.it >> 8 & 255])), P.it, P.p, V5.BITS[P.p]);
      }).then(function(stretched){
        return v5hmac(P.m, stretched, u8cat(state, s4, te.encode('SPACEZ/V5/MIX/' + cc + '/' + P.g + P.p + P.m)));
      }).then(function(ns){ state = ns; c++; return step(); });
    }
    return step();
  }
  function v5sealMsg(v){
    return te.encode(['v5', v.s1, v.s2, v.s3, v.s4, v.sched, JSON.stringify(v.gates), v.ctrIv, v.iv, v.ct].join('|'));
  }
  function v5sealKey(state, s4, usage){
    return subtle.importKey('raw', state, 'HKDF', false, ['deriveKey']).then(function(base){
      return subtle.deriveKey({ name:'HKDF', hash:'SHA-512', salt:s4, info:te.encode('SPACEZ/V5/SEAL') }, base, { name:'HMAC', hash:'SHA-384', length:384 }, false, [usage]);
    });
  }
  function v5keys(state, s4, usage){
    return Promise.all([
      hkdfAesKey(state, s4, te.encode('SPACEZ/V5/FINAL/CTR'), 'SHA-512', { name:'AES-CTR', length:256 }, [usage]),
      hkdfAesKey(state, s4, te.encode('SPACEZ/V5/FINAL/GCM'), 'SHA-512', { name:'AES-GCM', length:256 }, [usage])
    ]).then(function(r){ return { kCtr:r[0], kGcm:r[1] }; });
  }
  function openVault5(vault, password){
    return Promise.resolve().then(function(){
      if(!vault || vault.v !== 5 || !vault.gates || vault.gates.length !== V5.CYC) throw new Error('shape');
      var plan = v5plan(vault.sched), s1 = unb64(vault.s1), s2 = unb64(vault.s2), s3 = unb64(vault.s3), s4 = unb64(vault.s4), state;
      return pbkdf2Bits(te.encode(password), s1, V5.L1, 'SHA-512', 512).then(function(st0){
        return v5loop(st0, s2, s3, s4, plan, vault.gates, false);
      }).then(function(r){
        state = r.state;
        return v5sealKey(state, s4, 'verify').then(function(sk){ return subtle.verify('HMAC', sk, unb64(vault.seal), v5sealMsg(vault)); });
      }).then(function(sealOk){
        if(!sealOk) throw new Error('seal');
        return v5keys(state, s4, 'decrypt');
      }).then(function(keys){
        return subtle.decrypt({ name:'AES-GCM', iv:unb64(vault.iv), tagLength:128 }, keys.kGcm, unb64(vault.ct)).then(function(mid){
          return aesCtr('decrypt', keys.kCtr, unb64(vault.ctrIv), new Uint8Array(mid));
        });
      }).then(function(plain){
        var data = JSON.parse(td.decode(plain));
        if(!data || typeof data !== 'object') throw new Error('bad shape');
        return data;
      });
    }).catch(function(){ throw new Error('Tampering Detected'); });
  }
  function generateVault5(password, payloadObj){
    var s1 = rand(16), s2 = rand(16), s3 = rand(16), s4 = rand(16), sched = rand(16);
    var plan = v5plan(b64(sched)), state, gates;
    return pbkdf2Bits(te.encode(password), s1, V5.L1, 'SHA-512', 512).then(function(st0){
      return v5loop(st0, s2, s3, s4, plan, null, true);
    }).then(function(r){
      state = r.state; gates = r.gates;
      return v5keys(state, s4, 'encrypt');
    }).then(function(keys){
      var ctrIv = rand(16), outerIv = rand(12);
      return aesCtr('encrypt', keys.kCtr, ctrIv, te.encode(JSON.stringify(payloadObj))).then(function(mid){
        return subtle.encrypt({ name:'AES-GCM', iv:outerIv, tagLength:128 }, keys.kGcm, mid);
      }).then(function(ctTag){
        var v = { v:5, s1:b64(s1), s2:b64(s2), s3:b64(s3), s4:b64(s4), sched:b64(sched), gates:gates, ctrIv:b64(ctrIv), iv:b64(outerIv), ct:b64(new Uint8Array(ctTag)) };
        return v5sealKey(state, s4, 'sign').then(function(sk){ return subtle.sign('HMAC', sk, v5sealMsg(v)); }).then(function(sig){ v.seal = b64(new Uint8Array(sig)); return v; });
      });
    });
  }
  window.__SPZ_V5 = { open:openVault5, generate:generateVault5, plan:v5plan };
})();

(function(){
  'use strict';
  var subtle = window.crypto.subtle;
  var te = new TextEncoder(), td = new TextDecoder();

  /* ---------------- CASCADE v4 primitives ---------------- */
  var L1_ITER = 300000, CYCLES = 5, CYC_ITER = 120000;

  function u8cat(){
    var arrs = Array.prototype.slice.call(arguments);
    var total = 0, i;
    for(i = 0; i < arrs.length; i++) total += arrs[i].length;
    var out = new Uint8Array(total), off = 0;
    for(i = 0; i < arrs.length; i++){ out.set(arrs[i], off); off += arrs[i].length; }
    return out;
  }
  function b64(bytes){
    var bin = '', i;
    for(i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function unb64(str){
    var bin = atob(str), out = new Uint8Array(bin.length), i;
    for(i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function pbkdf2Bits(keyBytes, salt, iterations, hash, bitLen){
    return subtle.importKey('raw', keyBytes, 'PBKDF2', false, ['deriveBits']).then(function(base){
      return subtle.deriveBits({ name:'PBKDF2', hash:hash, salt:salt, iterations:iterations }, base, bitLen);
    }).then(function(bits){ return new Uint8Array(bits); });
  }
  function hkdfAesKey(ikmBytes, salt, infoBytes, hash, algo, usages){
    return subtle.importKey('raw', ikmBytes, 'HKDF', false, ['deriveKey']).then(function(base){
      return subtle.deriveKey({ name:'HKDF', hash:hash, salt:salt, info:infoBytes }, base, algo, false, usages);
    });
  }
  function aesCtr(mode, key, counter, data){
    var op = mode === 'encrypt' ? subtle.encrypt.bind(subtle) : subtle.decrypt.bind(subtle);
    return op({ name:'AES-CTR', counter:counter, length:64 }, key, data).then(function(out){ return new Uint8Array(out); });
  }
  function hmacSha512(keyBytes, msgBytes){
    return subtle.importKey('raw', keyBytes, { name:'HMAC', hash:'SHA-512' }, false, ['sign']).then(function(key){
      return subtle.sign('HMAC', key, msgBytes);
    }).then(function(sig){ return new Uint8Array(sig); });
  }

  /* Layer 3 (the gate, inside the loop) is deliberately unauthenticated
     AES-CTR: it always "succeeds" and hands back a seed — garbage for a
     wrong password — that keeps flowing through the rest of the pipeline.
     There is no early exit anywhere in this loop, by design. */
  function cascadeLoop(state0, s2, s3, s4, gates){
    var state = state0, c = 0;
    function step(){
      if(c >= CYCLES) return Promise.resolve(state);
      var cc = c;
      var info2 = te.encode('SPACEZ/GATE/' + cc);
      return hkdfAesKey(state, s2, info2, 'SHA-384', { name:'AES-CTR', length:256 }, ['decrypt']).then(function(gateKey){
        var iv = unb64(gates[cc].iv);
        var ct = unb64(gates[cc].ct);
        return aesCtr('decrypt', gateKey, iv, ct);
      }).then(function(seed){
        var s3c = u8cat(s3, new Uint8Array([cc]));
        return pbkdf2Bits(seed, s3c, CYC_ITER, 'SHA-256', 512);
      }).then(function(stretched){
        var msg = u8cat(state, s4, te.encode('SPACEZ/MIX/' + cc));
        return hmacSha512(stretched, msg);
      }).then(function(newState){
        state = newState; c++;
        return step();
      });
    }
    return step();
  }

  function deriveFinalKeys(state, s4){
    return Promise.all([
      hkdfAesKey(state, s4, te.encode('SPACEZ/FINAL/CTR'), 'SHA-512', { name:'AES-CTR', length:256 }, ['decrypt']),
      hkdfAesKey(state, s4, te.encode('SPACEZ/FINAL/GCM'), 'SHA-512', { name:'AES-GCM', length:256 }, ['decrypt'])
    ]).then(function(r){ return { kCtr:r[0], kGcm:r[1] }; });
  }

  /* The ONE checkpoint in the whole pipeline is the outer AES-GCM decrypt
     below — a bad password, a flipped byte anywhere (ciphertext, any salt,
     any gate blob, either iv), or a missing gate all surface identically as
     "Tampering Detected". Everything before it always runs to completion,
     so a right and a wrong password cost the same amount of real work. */
  function openVault(vault, password){
    if(vault && vault.v === 6 && window.__SPZ_V6) return window.__SPZ_V6.open(vault, password);   /* Round AO: permuted operation order */
    if(vault && vault.v === 5 && window.__SPZ_V5) return window.__SPZ_V5.open(vault, password);   /* Round AN: shuffled hash chain */
    return Promise.resolve().then(function(){
      if(!vault || !vault.gates || vault.gates.length !== CYCLES) throw new Error('shape');
      var s1 = unb64(vault.s1), s2 = unb64(vault.s2), s3 = unb64(vault.s3), s4 = unb64(vault.s4);
      return pbkdf2Bits(te.encode(password), s1, L1_ITER, 'SHA-512', 512).then(function(state0){
        return cascadeLoop(state0, s2, s3, s4, vault.gates);
      }).then(function(state){
        return deriveFinalKeys(state, s4);
      }).then(function(keys){
        var outerIv = unb64(vault.iv), ctBytes = unb64(vault.ct);
        return subtle.decrypt({ name:'AES-GCM', iv:outerIv, tagLength:128 }, keys.kGcm, ctBytes).then(function(mid){
          var ctrIv = unb64(vault.ctrIv);
          return aesCtr('decrypt', keys.kCtr, ctrIv, new Uint8Array(mid));
        });
      }).then(function(plain){
        var data = JSON.parse(td.decode(plain));
        if(!data || typeof data !== 'object') throw new Error('bad shape');
        return data;
      });
    }).catch(function(){
      throw new Error('Tampering Detected');
    });
  }

  /* ---------------- embedded vault ---------------- */
  /* Only one vault now: entering the site needs no password at all (see
     init(), below), so the only thing a password can still do is unlock
     Workbench. เอาค่า Ciphertext, Salt, IV ของ Full Access (รหัส 50 ช่อง)
     มาใส่ตรงนี้ (สร้างด้วย ADMIN_GENERATOR.html) */
  var VAULT_FULL = {"v":6,"s1":"cseJWXwoXYhyvORR4JeXAw==","s2":"mL9VsCYq+aki3yac0Kuwsg==","s3":"Sanlhhy5bVOoG4C+9+2H9w==","s4":"D94o5hYySd7iqzMIVz5olA==","sched":"ZoUxvAGWFaeXfB7R8cjsBwB0StkhxSQ9UinYtHwEuQU=","gates":[{"iv":"dyzoKH9VNB7N+duuAMreow==","ct":"mq14pwi3lI5+uA8lh+/6UJxMRlVzB9lg02gMyEEX18A="},{"iv":"psrFdJMRQHr2cH6g/eDHjg==","ct":"UOnsoXYNDvXwEzb8WsysYPYZR+JpauNyg9N7PyPAPjg="},{"iv":"yF2fBzH5/HHv9V5KeQImHQ==","ct":"LLC+atdXSyRTwGj2DvOyrxS5+uq/4mr6Lsb0EwyDJEs="},{"iv":"PgYsAPHDgXVV36hRnVNf3g==","ct":"vHhvOaACobcnyhcK8LS0UkshV6cq/+YxlMvGewuqj84="},{"iv":"5f/vfPViiyPmrsoryUfwjQ==","ct":"ycYlZDk8UaYm9P2nihd2ehQrUTVSXbdfx6Ru7YnKi5I="},{"iv":"q5LIrV2QUSNUWJrKZhXpiw==","ct":"mmCKQfynMyJRe9tbVgtYy8jvi1Laskcgap1RA2byxDI="},{"iv":"UZhjc7QbPvq1bR8GPxKECA==","ct":"OgDvMs6WYm/ByPs5kxEucheCfcX9SIJswwfBB79jKMU="},{"iv":"llSa2nZun9o9532sZNz4RA==","ct":"JGZk5rJQ8qo7w5OM/Vn/GITXh/WUR3Y8+3yhHrHNGaI="},{"iv":"KCjQY8slkCnKNRLUYrjNog==","ct":"3p/TmkPO6jJM6I1bOfFe/KdTFsvsN0ZzENb0+jlHayE="},{"iv":"r3yvXtAOMjnHGFTO239BwQ==","ct":"hmXvkh6HysJNPgetPyWeHcMOl5hK4+HZgbheTGBm6mI="},{"iv":"DvirWlEFJRWYNF4m1R3uNg==","ct":"4zGuozK6iPkzB98S0sldE+vfmvJqXb7JtUmXZFsx5X8="},{"iv":"YU0A9Qz1OLjOMSvdSmy1tw==","ct":"hXxSEdygIMrNgcc8D61fXwmfX/rR666k0N+DGQ/PunY="}],"ctrIv":"ieP8cEn5gA4cMIw57v6ApQ==","cbcIv":"qkD/J1S6Qwfngh2zPiY9Wg==","iv":"BQZjoydxJV1dUQIe","ct":"TPfJr/aIrTR+0bZkr5bCgBoWD9RZHFZshq2RlzOrMwN6C6Htsjo3R8rEzG/pIPJ9cGLjGSKySym2pOIL6TjETA==","seal":"0/mrYPhi8tw8w+drFuLh1II0vLOF8vp315rIw+mUPleDN67yCUlU9rQLe2+ERosu"};

  var LOCKED_ROUTES = ['stock','watchlist','bubble','chartlab','directory','pro','proof','regime','globe','desk','scenarios','anomaly','correl','rulelab','daily','controlgrid','printreport','journalNew','connectedusers','announcements','quietValue','adminnotes','gradebook','secmap','autowave','universe','ebookreg','brain','earlysignal','elliott','exams','arena'];   /* 2026-11-07: 'exams' = exam room (part-86), admin + editor only */
  /* 'journal' (the list) and 'journalView' (a single post) are deliberately
     NOT in this list -- anyone can open them. The paywall for those two
     lives inside the module itself instead: the list/titles always render,
     but journalView blurs the actual post content (image + text) for a
     visitor who isn't LINE-linked, with an overlay prompting LINE login --
     a softer "look, but log in to read" gate rather than a route bounce.
     journalNew (posting a new entry) stays a full route-level admin lock. */

  /* ---------------- i18n ---------------- */
  function Lg(){ return document.documentElement.lang === 'th' ? 'th' : 'en'; }
  function Tt(o){ if(o == null) return ''; return typeof o === 'string' ? o : (o[Lg()] || o.en || ''); }

  var TXT = {
    brand:'ACCESS GATE', hiT:{en:'Sign in to',th:'เข้าสู่ระบบ'}, hiS:{en:'One account for both sites',th:'บัญชีเดียว ใช้ได้ทั้งสองเว็บ'}, skip:{en:'Look around first',th:'ดูเว็บก่อน'},
    enter:{en:'Enter',th:'เข้าสู่ระบบ'},
    adminTriggerTitle:{en:'Sign in',th:'เข้าสู่ระบบ'},
    lockMember:{en:'Member access',th:'เฉพาะสมาชิก'},
    lockAdmin:{en:'Admin access',th:'เฉพาะแอดมิน'},
    lockNeed:{en:'Needs access',th:'ต้องมีสิทธิ์'},
    errBad:{en:'Incorrect password',th:'รหัสผ่านไม่ถูกต้อง'},
    errEmpty:{en:'Enter a password first',th:'กรุณากรอกรหัสผ่าน'},
    errLock:{en:'Too many attempts — try again in ',th:'พยายามผิดหลายครั้งเกินไป ลองใหม่ในอีก '},
    tabMember:{en:'Member',th:'สมาชิก'}, tabMemberD:{en:'Everyone',th:'ทุกคนที่อยากใช้'}, tabReviewerD:{en:'Lecturers',th:'อาจารย์ ผู้ตรวจ'}, tabTeam:{en:'Team',th:'ทีมงาน'}, tabTeamD:{en:'Editor, admin',th:'Editor แอดมิน'}, teamAdmin:{en:'Admin',th:'แอดมิน'},
    lead:{en:'First time here? Just press one: your account is made for you and starts as {r}',th:'เข้าใช้ครั้งแรก กดได้เลย ระบบสร้างบัญชีให้เอง เริ่มที่ยศ {r}'},
    leadClosed:{en:'New members are not open right now. Please ask the admin.',th:'ตอนนี้ยังไม่เปิดรับสมาชิกใหม่ ติดต่อแอดมินนะคะ'},
    gFull:{en:'Sign-ups are full for today. Please try again tomorrow.',th:'วันนี้มีคนสมัครเต็มแล้ว ลองใหม่พรุ่งนี้นะคะ'}, gBad:{en:"Google couldn't confirm it is you. Please try again.",th:'Google ยืนยันตัวตนไม่สำเร็จ ลองใหม่อีกครั้งนะคะ'},
    gInapp:{en:'Open this page in Safari or Chrome to sign in with Google',th:'เปิดหน้านี้ใน Safari หรือ Chrome ถึงจะเข้าด้วย Google ได้'}, gNet:{en:"Couldn't load the Google button. Try again, or use LINE",th:'โหลดปุ่ม Google ไม่ได้ ลองใหม่หรือใช้ LINE แทนนะคะ'},
    myId:{en:'Your ID',th:'ไอดีของคุณ'}, myIdCopy:{en:'Copy',th:'คัดลอก'}, myIdDone:{en:'Copied',th:'คัดลอกแล้ว'},
    ranksBtn:{en:'What each rank may do',th:'แต่ละยศทำอะไรได้บ้าง'},
    tabFull:{en:'ADMIN',th:'ADMIN'},
    tabLine:{en:'LINE',th:'LINE'},
    lineRowConnect:{en:'Connect LINE',th:'เชื่อมต่อ LINE'},
    lineRowConnected:{en:'LINE connected',th:'เชื่อมต่อ LINE แล้ว'},
    lineRowLogout:{en:'Log out of LINE',th:'ออกจากระบบ LINE'},
    lineRowNote:{en:'Your own personal watchlist via LINE — separate from this site login.',
                 th:'วอทช์ลิสต์ส่วนตัวของคุณผ่าน LINE — แยกต่างหากจากการล็อกอินเว็บนี้'},
    lineWlBtn:{en:'Go to My Watchlist',th:'ไปหน้าวอทช์ลิสต์ของฉัน'},
    /* Round R: a second, independent QR login next to LINE -- same Member-tier
       access, no watchlist of its own (see part-61.js's own header comment
       for why). Mirrors every lineRow / tabLine string above one-for-one. */
    tabTg:{en:'TELEGRAM',th:'TELEGRAM'},
    tgRowConnect:{en:'Connect Telegram',th:'เชื่อมต่อ Telegram'},
    tgRowConnected:{en:'Telegram connected',th:'เชื่อมต่อ Telegram แล้ว'},
    tgRowLogout:{en:'Log out of Telegram',th:'ออกจากระบบ Telegram'},
    tgRowNote:{en:'Sign in by scanning a QR code with Telegram — separate from this site login.',
               th:'เข้าสู่ระบบด้วยการสแกน QR ผ่าน Telegram — แยกต่างหากจากการล็อกอินเว็บนี้'},
    tgLoggedT:{en:'TELEGRAM',th:'TELEGRAM'},
    tgLoggedS:{en:'Signed in via Telegram — you have the same access as a member.',th:'เข้าสู่ระบบผ่าน Telegram — คุณมีสิทธิ์เข้าถึงเทียบเท่าเมมเบอร์'},
    memberT:{en:'MEMBER ACCESS',th:'สิทธิ์สมาชิก'},
    memberS:{en:'Unlocked through your LINE or Telegram account',th:'ปลดล็อกผ่านบัญชี LINE หรือ Telegram ของคุณ'},
    memberLineNote:{en:'Member access goes through LINE or Telegram sign-in — connect either one to unlock the analysis tools and get your own personal watchlist.',
                    th:'สิทธิ์สมาชิกเข้าผ่านการเชื่อมต่อ LINE หรือ Telegram — เชื่อมต่อช่องทางใดช่องทางหนึ่งเพื่อปลดล็อกเครื่องมือวิเคราะห์ พร้อมวอทช์ลิสต์ส่วนตัวของคุณเอง'},
    memberLineCta:{en:'Sign in with LINE',th:'เข้าสู่ระบบด้วย LINE'},
    memberTgCta:{en:'Sign in with Telegram',th:'เข้าสู่ระบบด้วย Telegram'},
    /* Round U (#205): Facebook + Google, prepared now with placeholder
       credentials -- see part-64.js's own header comment for what she
       needs to drop in before these go live. Same copy shape as the LINE/
       Telegram rows above, one-for-one. */
    memberFbCta:{en:'Sign in with Facebook',th:'เข้าสู่ระบบด้วย Facebook'},
    memberGoogleCta:{en:'Sign in with Google',th:'เข้าสู่ระบบด้วย Google'},
    fbRowConnect:{en:'Connect Facebook',th:'เชื่อมต่อ Facebook'},
    fbRowConnected:{en:'Facebook connected',th:'เชื่อมต่อ Facebook แล้ว'},
    fbRowLogout:{en:'Log out of Facebook',th:'ออกจากระบบ Facebook'},
    fbRowNote:{en:'Sign in with your Facebook account — separate from this site login.',
               th:'เข้าสู่ระบบด้วยบัญชี Facebook — แยกต่างหากจากการล็อกอินเว็บนี้'},
    googleRowConnect:{en:'Connect Google',th:'เชื่อมต่อ Google'},
    googleRowConnected:{en:'Google connected',th:'เชื่อมต่อ Google แล้ว'},
    googleRowLogout:{en:'Log out of Google',th:'ออกจากระบบ Google'},
    googleRowNote:{en:'Sign in with your Google account — separate from this site login.',
                   th:'เข้าสู่ระบบด้วยบัญชี Google — แยกต่างหากจากการล็อกอินเว็บนี้'},
    /* Round Y (#242): the one toggle that now hides the LINE/Telegram/
       Facebook/Google rows until clicked -- see cagConnectToggle above. */
    connectMoreToggle:{en:'Connect more accounts',th:'เชื่อมต่อช่องทางเพิ่มเติม'},
    memberLoggedT:{en:'MEMBER',th:'MEMBER'},
    accLoggedT:{en:'ACCOUNT',th:'บัญชีผู้ใช้'},
    accLoggedS:{en:'Signed in with your SPACEZ account.',th:'เข้าสู่ระบบด้วยบัญชี SPACEZ แล้ว'},
    accH:{en:'Sign in with a username',th:'เข้าสู่ระบบด้วยชื่อผู้ใช้'},
    accUser:{en:'Username',th:'ชื่อผู้ใช้'},
    accPass:{en:'Password',th:'รหัสผ่าน'},
    accGo:{en:'Sign in',th:'เข้าสู่ระบบ'},
    accBad:{en:'Wrong username or password.',th:'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง'},
    accLocked:{en:'Too many tries — wait 15 minutes.',th:'ลองผิดหลายครั้งเกินไป รอ 15 นาที'},
    accOff:{en:'This account is turned off.',th:'บัญชีนี้ถูกปิดใช้งาน'},
    accExp:{en:'This account has reached its end date and was closed.',th:'บัญชีนี้หมดอายุแล้ว และถูกปิดไปแล้ว'},
    accNoSite:{en:'This account is not allowed on SPACEZ TERMINAL.',th:'บัญชีนี้ไม่ได้รับสิทธิ์เข้า SPACEZ TERMINAL'},
    accOr:{en:'or use the username the admin gave you',th:'หรือใช้ชื่อผู้ใช้ที่แอดมินให้มา'},
    memberLoggedS:{en:'You have member access.',th:'คุณเข้าสู่ระบบระดับ MEMBER แล้ว'},
    lineLoggedT:{en:'LINE',th:'LINE'},
    lineLoggedS:{en:'Signed in via LINE — you have the same access as a member.',th:'เข้าสู่ระบบผ่าน LINE — คุณมีสิทธิ์เข้าถึงเทียบเท่าเมมเบอร์'},
    upgradeBtn:{en:'Log in as Admin instead',th:'เข้าสู่ระบบแอดมินแทน'},
    toFullLink:{en:'Have the 50-field admin code instead?',th:'มีรหัสแอดมิน 50 ช่องใช่ไหม?'},
    toMemberLink:{en:'Have a short MEMBER code instead?',th:'มีรหัส MEMBER สั้น ๆ ใช่ไหม?'},
    /* Round U (#220): new Editor/Contributor tier -- its own tab + pane,
       simple single-code entry (not the 50-field vault; see
       EDITOR_ACCESS_CODE near isLockedRoute for the placeholder itself). */
    tabEditor:{en:'EDITOR',th:'EDITOR'},
    editorT:{en:'EDITOR ACCESS',th:'สิทธิ์ผู้ร่วมตรวจทาน'},
    editorS:{en:'Read-only — for a contributor or co-editor',th:'อ่านอย่างเดียว — สำหรับผู้ช่วยหรือคอนทริบิวเตอร์'},
    editorNote:{en:'Enter the access code you were given. This unlocks the same analysis pages as Admin, for reading only — no posting, no Terminal Admin.',
                th:'กรอกรหัสที่ได้รับมา จะปลดล็อกหน้าวิเคราะห์เหมือนแอดมิน แต่สำหรับอ่านอย่างเดียวเท่านั้น — โพสต์ไม่ได้ และเข้า Terminal Admin ไม่ได้'},
    editorPh:{en:'Access code',th:'รหัสการเข้าใช้งาน'},
    editorSubmit:{en:'Enter',th:'เข้าสู่ระบบ'},
    editorLoggedT:{en:'EDITOR',th:'EDITOR'},
    editorLoggedS:{en:'You have read-only Editor access.',th:'คุณมีสิทธิ์ EDITOR แบบอ่านอย่างเดียว'},
    /* 2026-11-16 (user request): Reviewer tier for deans, lecturers, teachers and school directors who evaluate the site.
       Same rights as Editor (internally tier 'editor' + sessionStorage 'spz.role' = 'reviewer'), same access code. */
    tabReviewer:{en:'Reviewer',th:'ผู้ประเมิน'},
    reviewerT:{en:'REVIEWER ACCESS',th:'สิทธิ์ผู้ประเมิน'},
    reviewerS:{en:'For lecturers, deans, teachers and school directors evaluating this work',th:'สำหรับอาจารย์ คณบดี คณะครู และผู้อำนวยการที่มาประเมินผลงาน'},
    /* 2026-12-02 (user request): reviewers sign in with a username + password the admin makes in Connected Users;
       the shared reviewer code (= the Editor code) no longer works in this tab. */
    reviewerNote:{en:'For lecturers and reviewers. Use the username and password the admin gave you.',th:'สำหรับอาจารย์และผู้ประเมิน ใช้ชื่อผู้ใช้และรหัสผ่านที่แอดมินให้มา'},
    revUser:{en:'Username',th:'ชื่อผู้ใช้'},
    revPass:{en:'Password',th:'รหัสผ่าน'},
    revNotRev:{en:'This is not a reviewer account. Use the Member tab for it.',th:'บัญชีนี้ไม่ใช่บัญชีผู้ประเมิน ให้เข้าที่แท็บสมาชิกแทนนะคะ'},
    reviewerLoggedT:{en:'REVIEWER',th:'ผู้ประเมิน'},
    reviewerLoggedS:{en:'Reviewer mode — every analysis page is open to you (read-only).',th:'โหมดผู้ประเมิน — เปิดดูหน้าวิเคราะห์ได้ทุกหน้า (อ่านอย่างเดียว)'},
    reviewerBadge:{en:'Reviewer mode',th:'โหมดผู้ประเมิน'},
    fullT:{en:'Admin codes',th:'รหัสแอดมิน'},
    fullS:{en:'50 fields · import the .txt file or type them in',th:'รหัสผ่าน 50 ช่อง · นำเข้าไฟล์ .txt หรือพิมพ์เอง'},
    loggedT:{en:'ADMIN',th:'ADMIN'},
    loggedS:{en:'You are signed in.',th:'คุณเข้าสู่ระบบแล้ว'},
    logoutBtn:{en:'Log out',th:'ออกจากระบบ'},
    adminAddAnalysis:{en:'Add Analysis',th:'เพิ่มบทวิเคราะห์'},
    adminPrintReport:{en:'Print reports & documents · all kinds',th:'พิมพ์รายงาน · เอกสาร (ทุกแบบ)'},
    adminPrintAll:{en:'Print the whole site · one file',th:'พิมพ์ทั้งเว็บ · รวมเป็นไฟล์เดียว'},
    adminBoard:{en:'Executive board',th:'บอร์ดบริหาร'},
    adminCompareDownload:{en:'Compare Stocks PDF',th:'ดาวน์โหลด PDF เปรียบเทียบหุ้น'},
    adminConnectedUsers:{en:'Connected Users',th:'ผู้ใช้ที่เชื่อมต่อ'},
    adminAnnouncements:{en:'Announcements',th:'ประกาศ'},
    /* Round Q fix: the user's own mental model of "admin terminal" is this
       gate's admin-shortcut grid -- not Cockpit/Command Center, which is
       where these two ended up living (Institutional Pro Desk as a card in
       part-47.js since Round Q phase 1; Institutional Briefing as a report
       trigger in part-47.js since phase 4). Adding shortcuts here too so
       both are reachable from where she actually expects them. */
    adminPro:{en:'Institutional Pro Desk',th:'โปรเดสก์ระดับสถาบัน'},
    adminBriefing:{en:'Institutional Outlook Brief',th:'บรีฟภาพรวมเชิงสถาบัน'},
    /* Round S4: task explicitly asked for the new scanner to be reachable
       from Terminal Admin, same as the other admin-shortcut cards here --
       not just gated at the route level like Anomaly Scan/ESS are. */
    adminQuietValue:{en:'Quiet Value Scanner',th:'สแกนหุ้นถูกที่ยังเงียบ'},
    /* Round U (#217): new admin-only "QR Code เว็บ" shortcut, same grid. */
    adminQrCode:{en:'Website QR Code',th:'QR Code เว็บ'},
    /* Round X (#238): Elliott Wave Classroom moved from a public Learn-group
       page to admin-only -- same shortcut-grid treatment as every other
       admin-only page here. */
    adminElliott:{en:'Elliott Wave Classroom',th:'ห้องเรียน Elliott Wave'},
    adminArena:{en:'Mock exams',th:'ทดลองสอบ'}, adminArenaSub:{en:'CEWA-style practice 70 sets · IC Plain practice 6 sets · random set · Exam Arena',th:'แนวข้อสอบสไตล์ CEWA 70 ชุด · แนวข้อสอบ IC Plain 6 ชุด · สุ่มข้อสอบ · สนามสอบ'}, adminArenaGo:{en:'Open the exam room',th:'เข้าห้องสอบ'},
    /* Secret Notes: admin-only encrypted notebook (part-66.js). */
    adminNotes:{en:'Notes',th:'โน้ต'},
    adminGradebook:{en:'Gradebook',th:'สมุดคะแนน'},
    adminEbook:{en:'Ebook registry',th:'ทะเบียนแจกอีบุ๊ก'},
    adminBrain:{en:'Market Brain',th:'สมองตลาด'},
    adminBrainSub:{en:'Quant engine on live data — every forecast comes with its track record',th:'ระบบวิเคราะห์เชิงปริมาณจากข้อมูลจริง ทุกคาดการณ์มีสถิติความแม่นกำกับ'},
    adminBrainTag:{en:'ADMIN ONLY',th:'เฉพาะแอดมิน'},
    adminBrainGo:{en:'Open Market Brain',th:'เข้าสู่สมองตลาด'},
    adminBrainC1:{en:'Forecasts',th:'พยากรณ์'},
    adminBrainC2:{en:'World economy',th:'เศรษฐกิจโลก'},
    adminBrainC3:{en:'Gold & BTC',th:'ทอง & บิตคอยน์'},
    adminBrainC4:{en:'Stock picks',th:'คัดหุ้น'},
    adminBrainC5:{en:'Portfolio',th:'พอร์ต'},
    adminSecMap:{en:'Security map',th:'แผนผังความปลอดภัย'},
    /* Round U (#218): the admin-shortcut grid grew to 9 flat buttons over
       several rounds with no structure -- grouping them under three small
       section labels (reads top-to-bottom as "what you publish" -> "what
       you read back" -> "specialist tools") makes the panel scan like an
       actual admin console instead of a loose pile of buttons, without
       changing a single route, click-handler, or button style underneath. */
    adminGroupPublish:{en:'Publish',th:'เผยแพร่เนื้อหา'},
    adminGroupReports:{en:'Reports',th:'รายงาน'},
    adminGroupTools:{en:'Tools',th:'เครื่องมือ'},
    bulk:{en:'Paste all 50 at once',th:'วางทีเดียว 50 ชุด'},
    mask:{en:'Show / hide',th:'แสดง/ซ่อน'},
    clear:{en:'Clear all',th:'ล้างทั้งหมด'},
    spread:{en:'↳ Spread into all 50 fields',th:'↳ กระจายลงช่องทั้ง 50'},
    bulkHint:{en:'1 line = 1 field. Leading numbering like "01. " is stripped automatically.',
               th:'1 บรรทัด = 1 ช่อง ระบบตัดเลขนำหน้าเช่น "01. " ให้อัตโนมัติ'},
    bulkPh:{en:'Paste all 50 lines here',th:'วางรหัสทั้ง 50 บรรทัดตรงนี้'},
    importTxt:{en:'Import .txt file',th:'นำเข้าไฟล์ .txt'},
    importDone:{en:'Filled {n} / 50 fields from the file',th:'เติมจากไฟล์แล้ว {n} / 50 ช่อง'},
    importBad:{en:'Could not read that file. Use the SPACEZ_ADMIN_CODES_....txt file from ADMIN_GENERATOR.',th:'อ่านไฟล์นี้ไม่ได้ ใช้ไฟล์ SPACEZ_ADMIN_CODES_....txt จาก ADMIN_GENERATOR'},
    step:[
      {en:'VAULT INTEGRITY',th:'ตรวจสอบตู้เซฟ'},
      {en:'PBKDF2-SHA512',th:'ยืดรหัสผ่าน 300,000 รอบ'},
      {en:'CASCADE LOOP x5',th:'เดินสายพาน 5 รอบ'},
      {en:'HKDF-SHA512',th:'แตกคีย์ปลายทาง'},
      {en:'AES-256-GCM',th:'ตรวจลายเซ็น'},
      {en:'AES-256-CTR',th:'แกะชั้นใน'},
      {en:'MOUNT MANIFEST',th:'เตรียมรายการเมนู'}
    ],
    failTitle:{en:'TAMPERING DETECTED',th:'ตรวจพบการปลอมแปลง'},
    failBody:{en:'Auth tag mismatch · aborting · no data released',th:'ลายเซ็นไม่ตรง · ยกเลิกการทำงาน · ไม่มีข้อมูลถูกปล่อยออกมา'},
    toastMember:{en:'Member access — open it with the short member code, or by connecting LINE.',
                 th:'เฉพาะสมาชิก — เปิดได้ด้วยรหัสสมาชิกแบบสั้น หรือเชื่อมต่อผ่าน LINE'},
    toastAdmin:{en:'Admin access only.',th:'เฉพาะแอดมินเท่านั้น'},
    toastBtn:{en:'Unlock',th:'ปลดล็อก'},
    toastGo:{en:'Unlock & open',th:'ปลดล็อกแล้วเปิดหน้านี้'},
    toastClose:{en:'Not now',th:'ไว้ก่อน'},
    toastPage:{en:'This page',th:'หน้านี้'},
    toastRoom:{en:'This room needs access',th:'ห้องนี้ต้องมีสิทธิ์เข้าเรียน'},
    toastRoomWhy:{en:'Sign in with an account that has access (a member it was switched on for, reviewer, editor or admin). The Stock Classroom is free for everyone.',
                  th:'เข้าสู่ระบบด้วยบัญชีที่ได้รับสิทธิ์ (สมาชิกที่เปิดสิทธิ์ให้ ผู้ประเมิน Editor หรือแอดมิน) ส่วนห้องเรียนหุ้นเรียนฟรีได้ทุกคน'},
    toastAdminWhy:{en:'Sign in with the admin key — you will land on this page right after.',
                   th:'เข้าสู่ระบบด้วยรหัสแอดมิน แล้วระบบจะพาไปหน้านี้ให้ทันที'},
    toastMemberWhy:{en:'Sign in (LINE, Telegram, Google or a site account) — you will land on this page right after.',
                    th:'เข้าสู่ระบบ (LINE, Telegram, Google หรือบัญชีเว็บ) แล้วระบบจะพาไปหน้านี้ให้ทันที'}
  };

  /* ---------------- boot sequence ---------------- */
  var SEQ_SPEED = 1.0; /* 1.0 ~= 5s normal path */
  function runBoot(realPromise){
    var boot = document.getElementById('cagBoot');
    boot.classList.add('show');
    var stepsEl = boot.querySelector('.cag-boot-steps');
    stepsEl.innerHTML = '';
    var rows = [];
    for(var i = 0; i < TXT.step.length; i++){
      var row = document.createElement('div');
      row.className = 'cag-boot-step';
      row.innerHTML = '<i></i><span></span>';
      row.querySelector('span').textContent = (i + 1 < 10 ? '0' : '') + (i + 1) + '  ' + Tt(TXT.step[i]);
      stepsEl.appendChild(row);
      rows.push(row);
    }
    var consoleEl = boot.querySelector('.cag-boot-console');
    consoleEl.textContent = '';
    function log(s){ consoleEl.textContent += s + '\n'; consoleEl.scrollTop = consoleEl.scrollHeight; }

    var perStep = 480 * SEQ_SPEED;
    var i2 = 0;
    var result = null, err = null;
    realPromise.then(function(r){ result = r; }).catch(function(e){ err = e; });

    return new Promise(function(resolve){
      function tick(){
        if(i2 < 4){
          rows[i2].classList.add('on');
          log('> ' + Tt(TXT.step[i2]) + ' ... ok');
          i2++;
          setTimeout(tick, perStep);
          return;
        }
        if(i2 === 4){
          /* stage 05 — this is where the real result actually gets read */
          function settle(){
            if(err){
              rows[4].classList.add('fail');
              log('> ' + Tt(TXT.step[4]) + ' ... FAIL');
              boot.classList.add('failed');
              boot.querySelector('.cag-boot-fail').textContent = Tt(TXT.failTitle) + '\n' + Tt(TXT.failBody);
              setTimeout(function(){ boot.classList.remove('show','failed'); resolve(null); }, 1400 * SEQ_SPEED);
            } else {
              rows[4].classList.add('on');
              log('> ' + Tt(TXT.step[4]) + ' ... ok');
              i2 = 5;
              setTimeout(tick, perStep);
            }
          }
          if(result !== null || err !== null) settle();
          else setTimeout(function poll(){ (result !== null || err !== null) ? settle() : setTimeout(poll, 30); }, 30);
          return;
        }
        if(i2 < TXT.step.length){
          rows[i2].classList.add('on');
          log('> ' + Tt(TXT.step[i2]) + ' ... ok');
          i2++;
          setTimeout(tick, perStep);
          return;
        }
        boot.classList.remove('show');
        resolve(result);
      }
      tick();
    });
  }

  /* ---------------- gate UI ---------------- */
  var gate, paneAdv, errAdv, btnAdv, advFilled, advBar;
  var paneOut, paneMember, paneEditor, tabsEl, memberLineBtn, memberTgBtn, upgradeBtn;
  var errEditor, editorInput, btnEditor;
  var activeTab = 'member', lastTeam = 'full';
  try { if(localStorage.getItem('spz.gate.team') === 'editor') lastTeam = 'editor'; } catch(e){}
  var advInputs = [];
  var attempts = 0, lockUntil = 0;
  var adminTrigger = null;

  function buildGate(){
    if(document.getElementById('spzAuthGate')) return;
    gate = document.createElement('div');
    gate.id = 'spzAuthGate';
    gate.hidden = true;
    gate.innerHTML =
      '<div class="cag-wrap">' +
        '<div class="cag-card">' +
          '<button class="cag-close" type="button" id="cagClose" aria-label="close"><span class="cag-skip" data-x="skip"></span>✕</button>' +
          '<div class="cag-logo"><div class="cag-badge">' + (window.__spzMark ? window.__spzMark('cag-mark', { stroke:true, w:3 }) : 'S') + '</div>' +
            '<div class="cag-logo-t"><b>SPACEZ TERMINAL</b><span data-x="brand"></span></div></div>' +
          /* 2027-01-01 (owner: both sites should look the same when signing in): signed out, this is a full page over the sky, the same one as chart/gate.js. The styles are in assets/nl/skin.css (.out) */
          '<div class="cag-hi"><h1><b data-x="hiT"></b><span>SPACEZ TERMINAL</span></h1><p data-x="hiS"></p></div>' +
          '<div class="cag-div"></div>' +
          '<div class="cag-status"><i></i><span data-x="status"></span></div>' +

          '<div class="cag-tiers" id="cagTabs">' +
            '<button class="cag-tier m" type="button" data-tab="member">' +
              '<svg class="cag-tier-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6"/></svg>' +
              '<b data-x="tabMember"></b><small data-x="tabMemberD"></small></button>' +
            '<button class="cag-tier r" type="button" data-tab="reviewer">' +
              '<svg class="cag-tier-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>' +
              '<b data-x="tabReviewer"></b><small data-x="tabReviewerD"></small></button>' +
            /* 2026-12-31 (owner: six tabs plus ranks were confusing): Member · Reviewer · Team, the same three doors as SPACEZ Chart */
            '<button class="cag-tier t" type="button" data-tab="team">' +
              '<svg class="cag-tier-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.6-3.4 3-5.2 6-5.2s5.4 1.8 6 5.2"/><path d="M15.5 5.7a3 3 0 0 1 0 5.7M17.5 14.7c2 .7 3.2 2.3 3.5 4.8"/></svg>' +
              '<b data-x="tabTeam"></b><small data-x="tabTeamD"></small></button>' +
          '</div>' +

          '<div class="cag-team" id="cagTeam" hidden><button type="button" data-team="editor">Editor</button><button type="button" data-team="full" data-x="teamAdmin"></button></div>' +

          '<div class="cag-pane" id="cagPaneOut">' +
            '<div class="cag-head"><div><b data-x="loggedT"></b><span data-x="loggedS"></span></div></div>' +
            '<button class="cag-myid" type="button" id="cagMyId" hidden></button>' +
            '<div class="cag-admin-bio hidden" id="cagAdminBio"></div>' +
            '<div class="cag-admin-links hidden" id="cagAdminLinks">' +
            '<button class="cag-admin-link cag-brain-hero" type="button" id="cagBtnBrain">' +
              '<span class="cbh-net" aria-hidden="true"><svg viewBox="0 0 300 120" preserveAspectRatio="none"><g stroke="currentColor" stroke-width=".6" fill="none"><path d="M20 90L70 40 130 70 190 25 250 60 290 30"/><path d="M10 30L60 75 120 30 180 85 240 40 295 95"/><path d="M70 40L60 75M130 70L120 30M190 25L180 85M250 60L240 40"/></g><g fill="currentColor"><circle cx="70" cy="40" r="2"/><circle cx="130" cy="70" r="2"/><circle cx="190" cy="25" r="2"/><circle cx="250" cy="60" r="2"/><circle cx="60" cy="75" r="2"/><circle cx="120" cy="30" r="2"/><circle cx="180" cy="85" r="2"/><circle cx="240" cy="40" r="2"/></g></svg></span>' +
              '<span class="cbh-top"><span class="cbh-pill"><i></i><span data-x="adminBrainTag"></span></span><span class="cbh-ver">QUANT ENGINE</span></span>' +
              '<span class="cbh-main">' + '<span class="cbh-ico"><span class="cbh-ring"></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4.5a3 3 0 0 0-3 3v.2A3 3 0 0 0 4 10.5a3 3 0 0 0 1 2.2A3 3 0 0 0 6.5 18 3 3 0 0 0 12 19V5.5a2.5 2.5 0 0 0-3-1z"/><path d="M15 4.5a3 3 0 0 1 3 3v.2a3 3 0 0 1 2 2.8 3 3 0 0 1-1 2.2A3 3 0 0 1 17.5 18 3 3 0 0 1 12 19"/><path d="M12 9h2.5M12 13h3"/></svg></span>' +
                '<span class="cbh-t"><small>SPACEZ · MARKET BRAIN</small><b data-x="adminBrain"></b><em data-x="adminBrainSub"></em></span>' +
              '</span>' +
              '<span class="cbh-chips"><i data-x="adminBrainC1"></i><i data-x="adminBrainC2"></i><i data-x="adminBrainC3"></i><i data-x="adminBrainC4"></i><i data-x="adminBrainC5"></i></span>' +
              '<span class="cbh-cta"><span data-x="adminBrainGo"></span><span class="cbh-go">→</span></span>' +
            '</button>' +
            /* 2026-11-07: mock-exam room as its own featured button under Market Brain (user request: make it stand out) */
            '<button class="cag-admin-link cag-brain-hero cag-exam-hero" type="button" id="cagBtnArena">' +
              '<span class="cbh-top"><span class="cbh-pill"><i></i><span>ADMIN · EDITOR</span></span><span class="cbh-ver">EXAM ROOM</span></span>' +
              '<span class="cbh-main"><span class="cbh-ico"><span class="cbh-ring"></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 4h10v5a5 5 0 01-10 0V4z"/><path d="M17 5h3v2a3 3 0 01-3 3"/><path d="M7 5H4v2a3 3 0 003 3"/></svg></span>' +
                '<span class="cbh-t"><small>SPACEZ · MOCK EXAMS</small><b data-x="adminArena"></b><em data-x="adminArenaSub"></em></span></span>' +
              '<span class="cbh-chips"><i>CEWA</i><i>IC Plain</i></span>' +
              '<span class="cbh-cta"><span data-x="adminArenaGo"></span><span class="cbh-go">→</span></span>' +
            '</button>' +
              '<div class="cag-admin-group">' +
                '<div class="cag-admin-group-h" data-x="adminGroupPublish"></div>' +
                '<div class="cag-admin-grid">' +
                  '<button class="cag-admin-link" type="button" id="cagBtnAddAnalysis">' +
                    '<svg class="cag-admin-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3h5l5 5v12a1 1 0 01-1 1H8a1 1 0 01-1-1V4a1 1 0 011-1z"/><path d="M13 3v5h5"/><path d="M12 12.5v5M9.4 15h5.2"/></svg>' +
                    '<span data-x="adminAddAnalysis"></span>' +
                  '</button>' +
                  '<button class="cag-admin-link" type="button" id="cagBtnAnnouncements">' +
                    '<svg class="cag-admin-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11v2a1 1 0 001 1h3l4 4V6L7 10H4a1 1 0 00-1 1z"/><path d="M16 8a4 4 0 010 8"/><path d="M19 5a8 8 0 010 14"/></svg>' +
                    '<span data-x="adminAnnouncements"></span>' +
                  '</button>' +
                '</div>' +
              '</div>' +
              '<div class="cag-admin-group">' +
                '<div class="cag-admin-group-h" data-x="adminGroupReports"></div>' +
                '<div class="cag-admin-grid">' +
                  '<button class="cag-admin-link" type="button" id="cagBtnPrintAll">' +
                    '<svg class="cag-admin-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4.5h11l5 5V20a.5.5 0 01-.5.5H4.5A.5.5 0 014 20z"/><path d="M15 4.5V9.5h5"/><path d="M7.5 12h9M7.5 15h9M7.5 18h5"/><path d="M2 7v14.5a1 1 0 001 1h13"/></svg>' +
                    '<span data-x="adminPrintAll"></span>' +
                  '</button>' +
                  '<button class="cag-admin-link" type="button" id="cagBtnPrintReport">' +
                    '<svg class="cag-admin-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 9V3.5h11V9"/><path d="M5.5 17.5h-2a1 1 0 01-1-1v-6a1 1 0 011-1h17a1 1 0 011 1v6a1 1 0 01-1 1h-2"/><path d="M6.5 14h11v6.5h-11z"/></svg>' +
                    '<span data-x="adminPrintReport"></span>' +
                  '</button>' +
                  /* 2026-11-23: "Compare Stocks PDF" and "Institutional Brief" tiles removed — both are report types inside
                     Print Report now (part-99: compare / brief), so the panel no longer has two doors to the same thing */
                  '<button class="cag-admin-link" type="button" id="cagBtnConnectedUsers">' +
                    '<svg class="cag-admin-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>' +
                    '<span data-x="adminConnectedUsers"></span>' +
                  '</button>' +
                '</div>' +
              '</div>' +
              '<div class="cag-admin-group">' +
                '<div class="cag-admin-group-h" data-x="adminGroupTools"></div>' +
                '<div class="cag-admin-grid">' +
                  '<button class="cag-admin-link" type="button" id="cagBtnBoard">' +
                    '<svg class="cag-admin-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>' +
                    '<span data-x="adminBoard"></span>' +
                  '</button>' +
                  '<button class="cag-admin-link" type="button" id="cagBtnPro">' +
                    '<svg class="cag-admin-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>' +
                    '<span data-x="adminPro"></span>' +
                  '</button>' +
                  '<button class="cag-admin-link" type="button" id="cagBtnQrCode">' +
                    '<svg class="cag-admin-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3z"/><path d="M20 14v3h-3"/><path d="M14 20h3"/><path d="M20 20v-2"/></svg>' +
                    '<span data-x="adminQrCode"></span>' +
                  '</button>' +
                  '<button class="cag-admin-link" type="button" id="cagBtnElliott">' +
                    '<svg class="cag-admin-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 19 7 11 11 14 15 6 18 10 22 5"/><circle cx="7" cy="11" r="1.3" fill="currentColor" stroke="none"/><circle cx="11" cy="14" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.3" fill="currentColor" stroke="none"/></svg>' +
                    '<span data-x="adminElliott"></span>' +
                  '</button>' +
                  '<button class="cag-admin-link" type="button" id="cagBtnNotes">' +
                    '<svg class="cag-admin-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/><circle cx="12" cy="15.5" r="1.2" fill="currentColor" stroke="none"/></svg>' +
                    '<span data-x="adminNotes"></span>' +
                  '</button>' +
                  '<button class="cag-admin-link" type="button" id="cagBtnGradebook">' +
                    '<svg class="cag-admin-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h12a3 3 0 013 3v13H7a3 3 0 01-3-3V4z"/><path d="M4 17a3 3 0 013-3h12"/><path d="M8 8h7"/><path d="M8 11h4"/></svg>' +
                    '<span data-x="adminGradebook"></span>' +
                  '</button>' +
                  '<button class="cag-admin-link" type="button" id="cagBtnEbook">' +
                    '<svg class="cag-admin-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 012-2h9l5 5v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5z"/><path d="M14 3v5h5"/><circle cx="12" cy="14" r="2.5"/><path d="M12 11.5V10M12 18v-1.5M9.5 14H8M16 14h-1.5"/></svg>' +
                    '<span data-x="adminEbook"></span>' +
                  '</button>' +
                  '<button class="cag-admin-link" type="button" id="cagBtnSecMap">' +
                    '<svg class="cag-admin-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5l8-3z"/><path d="M9 12l2 2 4-4"/></svg>' +
                    '<span data-x="adminSecMap"></span>' +
                  '</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="cag-connect-section">' +
              '<button class="cag-connect-toggle" type="button" id="cagConnectToggle" aria-expanded="false">' +
                '<svg class="cag-connect-toggle-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 007.07 0l1.93-1.93a5 5 0 00-7.07-7.07L10.5 5.5"/><path d="M14 11a5 5 0 00-7.07 0L5 12.93a5 5 0 007.07 7.07L13.5 18.5"/></svg>' +
                '<span class="cag-connect-label" data-x="connectMoreToggle"></span>' +
                '<span class="cag-connect-count" id="cagConnectCount"></span>' +
                '<svg class="cag-connect-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>' +
              '</button>' +
              '<div class="cag-connect-rows" id="cagConnectRows">' +
                '<div class="cag-connect-rows-inner">' +
                  '<div class="cag-line-row" id="cagLineRow">' +
                    '<img class="cag-line-avatar hidden" id="cagLineAvatar" alt="">' +
                    '<div class="cag-line-info">' +
                      '<span class="cag-line-name" id="cagLineName" data-x="lineName"></span>' +
                      '<span class="cag-line-status" data-x="lineStatus"></span>' +
                    '</div>' +
                    '<button type="button" class="cag-line-wl-btn hidden" id="cagLineWlBtn" aria-label="" data-x-title="lineWlBtn">' +
                      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5.5A2.5 2.5 0 015.5 3h13A2.5 2.5 0 0121 5.5v15L12 16l-9 4.5v-15z"/></svg>' +
                    '</button>' +
                    '<button type="button" class="cag-line-btn" id="cagLineRowBtn" data-x="lineBtn"></button>' +
                  '</div>' +
                  '<div class="cag-tg-row" id="cagTgRow">' +
                    '<div class="cag-tg-info">' +
                      '<span class="cag-tg-name" id="cagTgName" data-x="tgName"></span>' +
                      '<span class="cag-tg-status" data-x="tgStatus"></span>' +
                    '</div>' +
                    '<button type="button" class="cag-tg-btn" id="cagTgRowBtn" data-x="tgBtn"></button>' +
                  '</div>' +
                  '<div class="cag-fb-row" id="cagFbRow">' +
                    '<img class="cag-fb-avatar hidden" id="cagFbAvatar" alt="">' +
                    '<div class="cag-fb-info">' +
                      '<span class="cag-fb-name" id="cagFbName" data-x="fbName"></span>' +
                      '<span class="cag-fb-status" data-x="fbStatus"></span>' +
                    '</div>' +
                    '<button type="button" class="cag-fb-btn" id="cagFbRowBtn" data-x="fbBtn"></button>' +
                  '</div>' +
                  '<div class="cag-google-row" id="cagGoogleRow">' +
                    '<img class="cag-google-avatar hidden" id="cagGoogleAvatar" alt="">' +
                    '<div class="cag-google-info">' +
                      '<span class="cag-google-name" id="cagGoogleName" data-x="googleName"></span>' +
                      '<span class="cag-google-status" data-x="googleStatus"></span>' +
                    '</div>' +
                    '<button type="button" class="cag-google-btn" id="cagGoogleRowBtn" data-x="googleBtn"></button>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<button class="cag-btn" type="button" id="cagBtnLogout" data-x="logoutBtn"></button>' +
            '<button class="cag-ghost hidden" type="button" id="cagUpgradeBtn" data-x="upgradeBtn"></button>' +
          '</div>' +

          '<div class="cag-pane" id="cagPaneMember">' +
            '<p class="cag-lead" id="cagLead"></p>' +
            '<div class="cag-goo" id="cagGoo"></div>' +
            '<div class="cag-soc">' +
              '<button class="cag-socb l" type="button" id="cagMemberLineBtn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5c-5 0-9 3.2-9 7.2 0 3.6 3.2 6.6 7.5 7.1l-.4 2.7c-.1.5.4.8.8.6 2.9-1.6 6.5-4.2 8.2-6.6 1.2-1.4 1.9-2.6 1.9-3.8 0-4-4-7.2-9-7.2z"/></svg>LINE</button>' +
              '<button class="cag-socb t" type="button" id="cagMemberTgBtn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.5 4.5L2.8 11.6c-.8.3-.7 1.4.1 1.6l4.6 1.3 1.7 5.3c.2.7 1.1.9 1.6.3l2.5-2.6 4.6 3.4c.6.4 1.4.1 1.6-.6l3-14.4c.2-.9-.6-1.6-1.4-1.2z"/><path d="M7.5 14.5L18 7.5l-8.2 8.4"/></svg>Telegram</button>' +
            '</div>' +
            '<div class="cag-acc">' +
              '<div class="cag-acc-or" data-x="accOr"></div>' +
              '<div class="cag-two">' +
              '<input class="cag-pw cag-acc-in" type="text" id="cagAccUser" autocomplete="username" spellcheck="false" autocapitalize="characters">' +
              '<input class="cag-pw cag-acc-in" type="password" id="cagAccPass" autocomplete="current-password" spellcheck="false">' +
              '</div>' +
              '<div class="cag-err hidden" id="cagErrAcc"></div>' +
              '<button class="cag-btn" type="button" id="cagAccGo" data-x="accGo"></button>' +
            '</div>' +
            '<div class="cag-member-bio" id="cagMemberBio"></div>' +
          '</div>' +

          '<div class="cag-pane" id="cagPaneEditor">' +
            '<div class="cag-head"><div><b data-x="editorT"></b><span data-x="editorS"></span></div></div>' +
            '<div class="cag-member-linenote" data-x="editorNote"></div>' +
            '<div class="cag-pw-wrap">' +
              '<input class="cag-pw" type="password" id="cagEditorInput" autocomplete="off" spellcheck="false">' +
            '</div>' +
            '<div class="cag-rev-acc cag-two" id="cagRevAcc" hidden>' +
              '<input class="cag-pw cag-acc-in" type="text" id="cagRevUser" autocomplete="username" spellcheck="false" autocapitalize="characters">' +
              '<input class="cag-pw cag-acc-in" type="password" id="cagRevPass" autocomplete="current-password" spellcheck="false">' +
            '</div>' +
            '<div class="cag-err hidden" id="cagErrEditor"></div>' +
            '<button class="cag-btn" type="button" id="cagEditorSubmit" data-x="editorSubmit"></button>' +
          '</div>' +

          '<div class="cag-pane" id="cagPaneAdv">' +
            '<div class="cag-head"><div><b data-x="fullT"></b><span data-x="fullS"></span></div>' +
              '<div class="cag-count"><b id="cagAdvFilled">0</b> / 50</div></div>' +
            '<div class="cag-prog"><i id="cagAdvBar"></i></div>' +
            '<div class="cag-grid" id="cagAdvGrid"></div>' +
            '<div class="cag-tools">' +
              '<button class="cag-tool" type="button" id="cagImportBtn">' + '<svg class="cag-tico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2h7.5A2.5 2.5 0 0 1 21 9.5v8A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5z"/><path d="M12 10.5v6M9.5 14l2.5 2.5 2.5-2.5"/></svg>' + '<span data-x="importTxt"></span></button>' +
              '<input type="file" id="cagImportFile" accept=".txt,text/plain" hidden>' +
              '<button class="cag-tool" type="button" id="cagBulkBtn">' + '<svg class="cag-tico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="4" width="10" height="4" rx="1.2"/><path d="M15.5 6H18a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2.5"/><path d="M8.5 13h7M8.5 16.5h4.5"/></svg>' + '<span data-x="bulk"></span></button>' +
              '<button class="cag-tool" type="button" id="cagMaskBtn">' + '<svg class="cag-tico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>' + '<span data-x="mask"></span></button>' +
              '<button class="cag-tool" type="button" id="cagClearBtn">' + '<svg class="cag-tico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4.5h6V7"/></svg>' + '<span data-x="clear"></span></button>' +
            '</div>' +
            '<div class="cag-bulk" id="cagBulkBox">' +
              '<textarea id="cagBulkText" spellcheck="false"></textarea>' +
              '<button class="cag-tool" type="button" id="cagSpreadBtn" data-x="spread"></button>' +
              '<div class="cag-bulk-hint" data-x="bulkHint"></div>' +
            '</div>' +
            '<div class="cag-err hidden" id="cagErrAdv"></div>' +
            '<button class="cag-btn" type="button" id="cagBtnAdv"><span data-x="enterAdv"></span></button>' +
          '</div>' +
          '<button class="cag-ranks" type="button" id="cagRanks" data-x="ranksBtn"></button>' +
        '</div>' +
      '</div>' +
      '<div class="cag-boot" id="cagBoot">' +
        '<div class="cag-boot-ring"><i></i><i></i></div>' +
        '<div class="cag-boot-steps"></div>' +
        '<div class="cag-boot-console"></div>' +
        '<div class="cag-boot-fail"></div>' +
      '</div>';
    document.body.appendChild(gate);
    gate.classList.add('adv');

    paneAdv = gate.querySelector('#cagPaneAdv');
    errAdv = gate.querySelector('#cagErrAdv');
    btnAdv = gate.querySelector('#cagBtnAdv');
    advFilled = gate.querySelector('#cagAdvFilled');
    advBar = gate.querySelector('#cagAdvBar');
    paneOut = gate.querySelector('#cagPaneOut');
    paneMember = gate.querySelector('#cagPaneMember');
    paneEditor = gate.querySelector('#cagPaneEditor');
    errEditor = gate.querySelector('#cagErrEditor');
    editorInput = gate.querySelector('#cagEditorInput');
    btnEditor = gate.querySelector('#cagEditorSubmit');
    tabsEl = gate.querySelector('#cagTabs');
    memberLineBtn = gate.querySelector('#cagMemberLineBtn');
    memberTgBtn = gate.querySelector('#cagMemberTgBtn');
    upgradeBtn = gate.querySelector('#cagUpgradeBtn');

    /* Round U (#219): drop the same developer/analyst bio card used on the
       Home hub and the nav-menu popup into two more spots she asked for --
       the logged-out "Member" tab (so an anonymous visitor who opens the
       gate and hasn't picked LINE/Telegram/Member/Full yet still sees who's
       behind the site) and the Terminal Admin view (paired with the admin
       shortcut grid, toggled hidden/shown together -- see the matching
       adminBio.classList.toggle a few lines down in paint()). Reuses
       window.__spzBioCard exactly as-is, no new markup/styling of the card
       itself -- just two more slots for the same DOM node pattern part-15.js
       already uses for the nav-menu popup.
       window.__spzBioCard is defined by part-15.js's Home-hub builder, which
       (unlike this gate) doesn't necessarily run before DOMContentLoaded --
       so a single check right here can race it and find nothing yet. Poll
       instead, same 400ms/60-try pattern every other late-bound feature
       module on this site already uses. */
    (function wireBioCards(tries){
      tries = tries || 0;
      if(!window.__spzBioCard){ if(tries < 60) setTimeout(function(){ wireBioCards(tries + 1); }, 400); return; }
      var memberBioSlot = gate.querySelector('#cagMemberBio');
      if(memberBioSlot && !memberBioSlot.firstChild) memberBioSlot.appendChild(window.__spzBioCard('in-menu'));
      var adminBioSlot = gate.querySelector('#cagAdminBio');
      /* Round W (#222): admin-blend tones the card down to match the
         Terminal Admin panel instead of the flashy black-hole treatment it
         gets everywhere else (Home hub, nav drawer, Member pane). */
      if(adminBioSlot && !adminBioSlot.firstChild) adminBioSlot.appendChild(window.__spzBioCard('in-menu admin-blend'));
    })();

    var advGrid = gate.querySelector('#cagAdvGrid');
    for(var i = 1; i <= 50; i++){
      var row = document.createElement('div');
      row.className = 'cag-row';
      var nn = (i < 10 ? '0' : '') + i;
      row.innerHTML = '<span class="cag-no">' + nn + '</span><input class="cag-in" type="password" data-i="' + (i - 1) + '" placeholder="' + nn + '"/>';
      advGrid.appendChild(row);
      advInputs.push(row.querySelector('input'));
    }
    advInputs.forEach(function(inp, idx){
      inp.addEventListener('input', function(){
        inp.classList.toggle('filled', inp.value.trim().length > 0);
        updateAdvCount();
      });
      inp.addEventListener('keydown', function(ev){
        if(ev.key === 'Enter'){
          if(idx < 49) advInputs[idx + 1].focus();
          else tryFull();
        }
      });
    });

    function updateAdvCount(){
      var n = advInputs.filter(function(x){ return x.value.trim().length > 0; }).length;
      advFilled.textContent = n;
      advBar.style.width = (n / 50 * 100) + '%';
    }

    gate.querySelector('#cagClose').addEventListener('click', function(){ gate.hidden = true; });
    gate.querySelector('#cagBtnLogout').addEventListener('click', logout);

    // Round Y (#242): the LINE/Telegram/Facebook/Google rows now live inside
    // a collapsed-by-default "Connect more accounts" toggle (see the markup
    // above and part-45.css) instead of sitting open in a row every time
    // the signed-in pane shows. Plain open/close state on the wrapper --
    // paint() never touches it, so toggling a provider on/off doesn't
    // collapse the section the admin is actively looking at.
    var connectToggleBtn = gate.querySelector('#cagConnectToggle');
    var connectRowsEl = gate.querySelector('#cagConnectRows');
    if(connectToggleBtn && connectRowsEl){
      connectToggleBtn.addEventListener('click', function(){
        var open = connectRowsEl.classList.toggle('open');
        connectToggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }
    gate.querySelector('#cagBtnAddAnalysis').addEventListener('click', function(){ gate.hidden = true; location.hash = '#/journalNew'; });
    gate.querySelector('#cagBtnPrintAll').addEventListener('click', function(){ gate.hidden = true; location.hash = '#/printall'; });
    gate.querySelector('#cagBtnBoard').addEventListener('click', function(){ gate.hidden = true; location.hash = '#/board'; });
    gate.querySelector('#cagBtnPrintReport').addEventListener('click', function(){ gate.hidden = true; location.hash = '#/printreport'; });
    gate.querySelector('#cagBtnArena').addEventListener('click', function(){ gate.hidden = true; location.hash = '#/exams'; });   /* 2026-11-07: now opens the exam room (part-86), which links on to the Arena */
    // Compare Stocks PDF is admin-only (see cmpIsAdmin()/cmpPaintDownloadGate()
    // in the comparator module) -- this shortcut just gets an already-logged-in
    // admin to the picker; the actual download still needs stocks selected there.
    var cagCmp = gate.querySelector('#cagBtnCompareDownload');
    if(cagCmp) cagCmp.addEventListener('click', function(){ gate.hidden = true; location.hash = '#/directory'; });
    gate.querySelector('#cagBtnConnectedUsers').addEventListener('click', function(){ gate.hidden = true; location.hash = '#/connectedusers'; });
    gate.querySelector('#cagBtnAnnouncements').addEventListener('click', function(){ gate.hidden = true; location.hash = '#/announcements'; });
    gate.querySelector('#cagBtnPro').addEventListener('click', function(){ gate.hidden = true; location.hash = '#/pro'; });
    /* Institutional Briefing isn't a route -- it's a generated report
       overlay (see window.__SPZ_BRIEFING in part-57.js) -- so this opens it
       directly instead of navigating. Falls back to Cockpit, where the
       trigger card also lives, on the very unlikely chance part-57.js
       hasn't finished loading yet. */
    var cagBrief = gate.querySelector('#cagBtnBriefing');
    if(cagBrief) cagBrief.addEventListener('click', function(){
      gate.hidden = true;
      if(window.__SPZ_BRIEFING && typeof window.__SPZ_BRIEFING.open === 'function') window.__SPZ_BRIEFING.open();
      /* Round S5: Institutional Briefing's own trigger card lives on the
         Command Center tab, which is now part of Pro Desk (#/pro) rather
         than its own #/cockpit route -- see part-47.js. */
      else location.hash = '#/pro';
    });
    /* 2026-10-29: Quiet Value Scanner moved out of this panel into the normal top menu (Workbench), next to Early Signal (user request); access unchanged (admin + editor) */
    gate.querySelector('#cagBtnQrCode').addEventListener('click', function(){ gate.hidden = true; location.hash = '#/qrcode'; });
    gate.querySelector('#cagBtnElliott').addEventListener('click', function(){ gate.hidden = true; location.hash = '#/elliott'; });
    gate.querySelector('#cagBtnNotes').addEventListener('click', function(){ gate.hidden = true; location.hash = '#/adminnotes'; });
    gate.querySelector('#cagBtnGradebook').addEventListener('click', function(){ gate.hidden = true; location.hash = '#/gradebook'; });
    gate.querySelector('#cagBtnSecMap').addEventListener('click', function(){ gate.hidden = true; location.hash = '#/secmap'; });
    gate.querySelector('#cagBtnEbook').addEventListener('click', function(){ gate.hidden = true; location.hash = '#/ebookreg'; });
    gate.querySelector('#cagBtnBrain').addEventListener('click', function(){
      gate.hidden = true;
      /* 2026-10-26: if the address already says #/brain, setting it again fires no
         hashchange and nothing opens -- step the hash off and back so it always routes */
      if(location.hash === '#/brain'){ try { history.replaceState(null, '', '#/home'); } catch(e){} }
      location.hash = '#/brain';
      setTimeout(function(){ window.scrollTo(0, 0); }, 60);
    });

    gate.querySelector('#cagMaskBtn').addEventListener('click', function(){
      var show = advInputs[0] && advInputs[0].type === 'password';
      advInputs.forEach(function(inp){ inp.type = show ? 'text' : 'password'; });
    });
    gate.querySelector('#cagClearBtn').addEventListener('click', function(){
      advInputs.forEach(function(inp){ inp.value = ''; inp.classList.remove('filled'); });
      updateAdvCount();
    });
    var bulkBox = gate.querySelector('#cagBulkBox');
    gate.querySelector('#cagBulkBtn').addEventListener('click', function(){ bulkBox.classList.toggle('show'); });
    /* Shared by the Bulk paste box and the .txt import. One numbered line per
       field ("01. code") is read line by line first, so codes that contain
       spaces survive; otherwise fall back to the run-together scan below. */
    function spreadCodes(text){
      var byIndex = {}, lineHits = 0;
      String(text || '').split(/\r?\n/).forEach(function(ln){
        var lm = /^\s*(\d{1,2})\s*[.)]\s?(.*?)\s*$/.exec(ln);
        if(lm && lm[2]){ var q = parseInt(lm[1], 10); if(q >= 1 && q <= 50){ byIndex[q] = lm[2]; lineHits++; } }
      });
      if(lineHits < 2){ byIndex = {}; spreadLegacy(String(text || ''), byIndex); }
      var n = 0;
      Object.keys(byIndex).forEach(function(k){
        var idx = parseInt(k, 10) - 1;
        if(idx >= 0 && idx < 50){ advInputs[idx].value = byIndex[k]; advInputs[idx].classList.add('filled'); n++; }
      });
      updateAdvCount();
      return n;
    }
    var importFile = gate.querySelector('#cagImportFile');
    gate.querySelector('#cagImportBtn').addEventListener('click', function(){ importFile.value = ''; importFile.click(); });
    importFile.addEventListener('change', function(){
      var f = importFile.files && importFile.files[0], err = gate.querySelector('#cagErrAdv');
      if(!f) return;
      function say(t, ok){ err.textContent = t; err.classList.remove('hidden'); err.classList.toggle('cag-ok', !!ok); }
      if(f.size > 200000){ importFile.value = ''; say(Tt(TXT.importBad)); return; }
      var rd = new FileReader();
      rd.onload = function(){
        var n = spreadCodes(rd.result);
        importFile.value = '';
        say(n ? Tt(TXT.importDone).replace('{n}', n) : Tt(TXT.importBad), n > 0);
      };
      rd.onerror = function(){ importFile.value = ''; say(Tt(TXT.importBad)); };
      rd.readAsText(f);
    });
    function spreadLegacy(text, byIndex){
      /* Numbered fragments can arrive as one per line OR run together on a
         single line/paragraph (common when pasted from voice-to-text notes),
         and can be out of order. So we scan the whole blob for "NN. frag" /
         "NN) frag" pairs and place each fragment straight into slot NN,
         instead of assuming line position == slot position. */
      var re = /(?:^|\s)(\d{1,2})\s*[.)]\s*(\S+)/g, m;
      while((m = re.exec(text))){
        var n = parseInt(m[1], 10);
        if(n >= 1 && n <= 50) byIndex[n] = m[2];
      }
      if(Object.keys(byIndex).length === 0){
        /* no numbering at all — fall back to treating each whitespace-
           separated token as sequential, in the order it appears */
        var toks = text.split(/\s+/).map(function(s){ return s.trim(); }).filter(Boolean);
        toks.forEach(function(t, i){ byIndex[i + 1] = t; });
      }
    }
    gate.querySelector('#cagSpreadBtn').addEventListener('click', function(){
      spreadCodes(gate.querySelector('#cagBulkText').value);
    });

    btnAdv.addEventListener('click', tryFull);
    btnEditor.addEventListener('click', tryEditor);
    editorInput.addEventListener('keydown', function(ev){ if(ev.key === 'Enter') tryEditor(); });
    gate.querySelector('#cagRevPass').addEventListener('keydown', function(ev){ if(ev.key === 'Enter') tryEditor(); });
    gate.querySelector('#cagRevUser').addEventListener('keydown', function(ev){ if(ev.key === 'Enter') gate.querySelector('#cagRevPass').focus(); });

    tabsEl.querySelectorAll('[data-tab]').forEach(function(btn){
      btn.addEventListener('click', function(){
        activeTab = btn.getAttribute('data-tab');
        if(activeTab === 'team') activeTab = lastTeam;
        clearErr(errAdv);
        clearErr(errEditor);
        paint();
      });
    });
    memberLineBtn.addEventListener('click', function(){
      if(window.__SPZ_LINE) window.__SPZ_LINE.open();
    });
    memberTgBtn.addEventListener('click', function(){
      if(window.__SPZ_TG) window.__SPZ_TG.open();
    });
    gate.querySelector('#cagTeam').addEventListener('click', function(ev){
      var b = ev.target.closest('[data-team]'); if(!b) return;
      activeTab = lastTeam = b.getAttribute('data-team'); try { localStorage.setItem('spz.gate.team', lastTeam); } catch(e){}
      clearErr(errAdv); clearErr(errEditor); paint();
    });
    gate.querySelector('#cagMyId').addEventListener('click', function(){
      var b = this, c = b.querySelector('code'); try { navigator.clipboard.writeText(c.textContent).then(function(){ b.querySelector('i').textContent = Tt(TXT.myIdDone); }, function(){}); } catch(e){}
    });
    gate.querySelector('#cagRanks').addEventListener('click', function(){ loginHelper(function(H){ var st = window.__SPZ_ACC ? window.__SPZ_ACC.state() : {}; H.ranks(Lg(), st.status === 'linked' ? st.rank : ''); }); });
    upgradeBtn.addEventListener('click', function(){ activeTab = 'full'; logout(); paint(); });

    // LINE identity is a separate, personal login layered on top of this
    // gate -- it never grants member/full site-edit tiers. Both the tab
    // (shown pre-login, alongside Member/Full) and the row inside the
    // logged-in pane (shown to an already-logged-in member/admin so they
    // can *also* link their own LINE watchlist) reuse the exact same
    // shared session/modal that the Watchlist page owns via
    // window.__SPZ_LINE, so there is only ever one LINE popup/session
    // no matter which entry point opened it.
    gate.querySelector('#cagLineRowBtn').addEventListener('click', function(){
      if(!window.__SPZ_LINE) return;
      var st = window.__SPZ_LINE.state();
      if(st.status === 'linked') window.__SPZ_LINE.logout();
      else window.__SPZ_LINE.open();
    });
    gate.querySelector('#cagLineWlBtn').addEventListener('click', function(){
      gate.hidden = true;
      location.hash = '#/watchlist';
    });
    // Repaint whenever LINE state changes from ANY entry point (this gate's
    // own tab/button, or the Watchlist page's connect card/modal) so the
    // two stay in sync without polling each other.
    document.addEventListener('spz:line', function(){ paint(); });
    // A display-name-only edit (topbar "Signed in with LINE" card) uses the
    // narrower 'spz:identity' event instead of 'spz:line' -- see
    // lineUpdateIdentity's own comment -- so this row also needs to listen
    // for it, or a name changed up there wouldn't show here until the next
    // real link/unlink.
    document.addEventListener('spz:identity', function(){ paint(); });

    // Telegram tab/row -- same wiring as the LINE block just above, one
    // provider swapped for the other (see part-61.js's window.__SPZ_TG).
    gate.querySelector('#cagTgRowBtn').addEventListener('click', function(){
      if(!window.__SPZ_TG) return;
      var st = window.__SPZ_TG.state();
      if(st.status === 'linked') window.__SPZ_TG.logout();
      else window.__SPZ_TG.open();
    });
    document.addEventListener('spz:tg', function(){ paint(); });

    // Facebook / Google -- same wiring shape as LINE/Telegram just above,
    // against window.__SPZ_FB / window.__SPZ_GOOGLE (part-64.js). No tab
    // button of their own (mirroring how LINE/Telegram's tabs are really
    // just login-popup triggers, not content panes) -- just the row here in
    // the signed-in view and the two CTA buttons on the Member tab below.
    gate.querySelector('#cagFbRowBtn').addEventListener('click', function(){
      if(!window.__SPZ_FB) return;
      var st = window.__SPZ_FB.state();
      if(st.status === 'linked') window.__SPZ_FB.logout();
      else window.__SPZ_FB.open();
    });
    gate.querySelector('#cagGoogleRowBtn').addEventListener('click', function(){
      if(!window.__SPZ_GOOGLE) return;
      var st = window.__SPZ_GOOGLE.state();
      if(st.status === 'linked') window.__SPZ_GOOGLE.logout();
      else window.__SPZ_GOOGLE.open();
    });
    document.addEventListener('spz:fb', function(){ paint(); });
    document.addEventListener('spz:google', function(){ paint(); });

    /* Round AM: username + password accounts (window.__SPZ_ACC, part-74.js) */
    var accU = gate.querySelector('#cagAccUser'), accP = gate.querySelector('#cagAccPass'), accBtn = gate.querySelector('#cagAccGo'), accErr = gate.querySelector('#cagErrAcc');
    function accTry(){
      if(!window.__SPZ_ACC) return;
      var u = accU.value.trim(), pw = accP.value.trim();
      if(!u || !pw){ showErr(accErr, Tt(TXT.errEmpty)); return; }
      accBtn.disabled = true; clearErr(accErr);
      window.__SPZ_ACC.login(u, pw).then(function(r){
        accBtn.disabled = false;
        if(r && r.ok){ accP.value = ''; accU.value = ''; gate.hidden = true; return; }
        showErr(accErr, Tt(r && r.error === 'locked' ? TXT.accLocked : r && r.error === 'disabled' ? TXT.accOff : r && r.error === 'expired' ? TXT.accExp : r && r.error === 'no_site' ? TXT.accNoSite : TXT.accBad));
      });
    }
    if(accBtn) accBtn.addEventListener('click', accTry);
    [accU, accP].forEach(function(x){ if(x) x.addEventListener('keydown', function(ev){ if(ev.key === 'Enter') accTry(); }); });
    document.addEventListener('spz:acc', function(){ paint(); });

    paint();
  }

  /* 2026-12-31: the Google button and the table of rights are shared with SPACEZ Chart (assets/js/spz-login.js, loaded when the card is opened) */
  var helperWait = null;
  function loginHelper(cb){
    if(window.__SPZ_LOGIN){ cb(window.__SPZ_LOGIN); return; }
    if(helperWait){ helperWait.push(cb); return; }
    helperWait = [cb];
    var s = document.createElement('script'); s.src = 'assets/js/spz-login.js';
    s.onload = function(){ var q = helperWait; helperWait = null; if(window.__SPZ_LOGIN) q.forEach(function(f){ f(window.__SPZ_LOGIN); }); };
    s.onerror = function(){ helperWait = null; };
    document.head.appendChild(s);
  }
  var gooKey = '';
  function paintGoogle(){
    var box = gate && gate.querySelector('#cagGoo'); if(!box || gate.hidden || !box.offsetParent) return;
    var err = gate.querySelector('#cagErrAcc'), RK = { free:'Free', pro:'Pro', ultra:'Ultra', elite:'Elite', hole:'Singularity' };
    loginHelper(function(H){
      H.options().then(function(o){ var l = gate.querySelector('#cagLead'); if(l && o && !o.old) l.textContent = o.open === false ? Tt(TXT.leadClosed) : Tt(TXT.lead).replace('{r}', RK[o.rank] || 'Free'); });
      var key = Lg() + '|' + Math.min(400, box.clientWidth); if(key === gooKey && box.firstChild) return; gooKey = key;
      H.google(box, { lang:Lg(), site:'terminal', width:Math.min(400, box.clientWidth), wait:function(on){ box.classList.toggle('busy', on); if(on) clearErr(err); },
        ok:function(j){ if(window.__SPZ_ACC) window.__SPZ_ACC.accept(j); gate.hidden = true; },
        bad:function(e){ showErr(err, Tt(e === 'signup_closed' ? TXT.leadClosed : e === 'signup_full' ? TXT.gFull : e === 'disabled' ? TXT.accOff : e === 'expired' ? TXT.accExp : e === 'no_site' ? TXT.accNoSite : e === 'locked' ? TXT.accLocked : TXT.gBad)); } })
        .then(function(r){ if(r === 'inapp') box.innerHTML = '<p>' + Tt(TXT.gInapp) + '</p>'; else if(r === 'net') box.innerHTML = '<p>' + Tt(TXT.gNet) + '</p>'; });
    });
  }

  function paint(){
    if(!gate) return;

    // LINE identity status -- independent of currentTier. This reads the
    // one shared session the Watchlist module owns; if that module hasn't
    // booted yet (window.__SPZ_LINE not yet defined), treat it as idle.
    // Computed up front (moved ahead of the loggedIn/pane checks below) so
    // a visitor who only linked LINE -- never entered the member code --
    // also lands on the persistent "signed in" screen with their name and
    // a logout button, instead of the tab picker reappearing once the QR
    // popup's own brief "connected" beat closes itself.
    var lineSt = window.__SPZ_LINE ? window.__SPZ_LINE.state() : { status:'idle', displayName:null, pictureUrl:null };
    var lineLinked = lineSt.status === 'linked';
    // Same idea, second provider (see part-61.js) -- computed the same way,
    // up front, for the same reason lineSt is.
    var tgSt = window.__SPZ_TG ? window.__SPZ_TG.state() : { status:'idle', displayName:null };
    var tgLinked = tgSt.status === 'linked';
    // Round U (#205): same idea, two more providers (see part-64.js).
    var fbSt = window.__SPZ_FB ? window.__SPZ_FB.state() : { status:'idle', displayName:null, pictureUrl:null };
    var fbLinked = fbSt.status === 'linked';
    var googleSt = window.__SPZ_GOOGLE ? window.__SPZ_GOOGLE.state() : { status:'idle', displayName:null, pictureUrl:null };
    var googleLinked = googleSt.status === 'linked';

    var accLinked = accIsLinkedNow();
    var loggedIn = currentTier === 'full' || currentTier === 'member' || currentTier === 'editor' || lineLinked || tgLinked || fbLinked || googleLinked || accLinked;
    var accUi = gate.querySelector('#cagAccUser'); if(accUi){ accUi.placeholder = Tt(TXT.accUser); gate.querySelector('#cagAccPass').placeholder = Tt(TXT.accPass); }
    gate.classList.toggle('out', !loggedIn); gateCls();
    if(paneOut) paneOut.classList.toggle('active', loggedIn);
    if(tabsEl) tabsEl.style.display = loggedIn ? 'none' : 'flex';
    var adminLinks = gate.querySelector('#cagAdminLinks');
    if(adminLinks){
      /* 2026-12-02: a member account also sees the panel, but only Market Brain / exam room / Print Report —
         locked when its switch is off. Connected Users and the other admin tools: admin only. */
      var memberOnly = currentTier !== 'full' && currentTier !== 'editor';
      adminLinks.classList.toggle('hidden', memberOnly && !accLinked);
      ['#cagBtnAddAnalysis','#cagBtnAnnouncements','#cagBtnConnectedUsers','#cagBtnCompareDownload','#cagBtnNotes','#cagBtnGradebook','#cagBtnPrintReport','#cagBtnPrintAll','#cagBtnBoard','#cagBtnEbook'].forEach(function(sel){
        var b = adminLinks.querySelector(sel); if(b) b.classList.toggle('hidden', currentTier !== 'full');
      });
      var prb = adminLinks.querySelector('#cagBtnPrintReport');
      if(prb && currentTier !== 'full') prb.classList.toggle('hidden', !canPerm('docs'));   /* not opened for this account = not shown */
      if(memberOnly) adminLinks.querySelectorAll('.cag-admin-link').forEach(function(b){
        if(['cagBtnBrain','cagBtnArena','cagBtnPrintReport','cagBtnElliott'].indexOf(b.id) === -1) b.classList.add('hidden');
      });
      var elb = adminLinks.querySelector('#cagBtnElliott'); if(elb && memberOnly) elb.classList.remove('hidden');
      ['#cagBtnBrain','#cagBtnArena'].forEach(function(q){ var b = adminLinks.querySelector(q); if(b && !memberOnly) b.classList.remove('hidden'); });
      [['#cagBtnBrain','brain'],['#cagBtnArena','exams'],['#cagBtnPrintReport','docs'],['#cagBtnElliott','elliott']].forEach(function(x){
        var b = adminLinks.querySelector(x[0]); if(b){ b.classList.toggle('cag-perm-off', !canPerm(x[1])); if(memberOnly) b.classList.toggle('hidden', !canPerm(x[1])); }   /* a member sees only what the rank opens; the table of ranks is one press away */
      });
      /* 2026-11-16: an Editor / Reviewer saw empty "publish" and "reports" headings -- hide a group with nothing in it */
      adminLinks.querySelectorAll('.cag-admin-group').forEach(function(g){
        g.style.display = g.querySelector('.cag-admin-link:not(.hidden)') ? '' : 'none';
      });
    }
    var idEl = gate.querySelector('#cagMyId'), ast = window.__SPZ_ACC ? window.__SPZ_ACC.state() : {};
    if(idEl){ idEl.hidden = !(accLinked && ast.username); idEl.innerHTML = idEl.hidden ? '' : '<span>' + Tt(TXT.myId) + '</span><code></code><i>' + Tt(TXT.myIdCopy) + '</i>'; if(!idEl.hidden) idEl.querySelector('code').textContent = ast.username; }
    var adminBioEl = gate.querySelector('#cagAdminBio');
    if(adminBioEl) adminBioEl.classList.toggle('hidden', currentTier !== 'full');
    if(paneMember) paneMember.classList.toggle('active', !loggedIn && activeTab === 'member');
    if(paneEditor) paneEditor.classList.toggle('active', !loggedIn && (activeTab === 'editor' || activeTab === 'reviewer'));
    if(paneAdv) paneAdv.classList.toggle('active', !loggedIn && activeTab === 'full');
    if(tabsEl){
      tabsEl.querySelectorAll('[data-tab]').forEach(function(btn){
        var dt = btn.getAttribute('data-tab');
        btn.classList.toggle('on', dt === activeTab || (dt === 'team' && (activeTab === 'editor' || activeTab === 'full')));
      });
    }
    var teamEl = gate.querySelector('#cagTeam');
    if(teamEl){
      teamEl.hidden = loggedIn || (activeTab !== 'editor' && activeTab !== 'full');
      teamEl.querySelectorAll('[data-team]').forEach(function(x){ x.classList.toggle('on', x.getAttribute('data-team') === activeTab); });
    }
    var leadEl = gate.querySelector('#cagLead'); if(leadEl && !leadEl.textContent) leadEl.textContent = Tt(TXT.lead).replace('{r}', 'Free');
    if(!loggedIn && activeTab === 'member') setTimeout(paintGoogle, 0);
    /* Facebook and the old identity-only Google were never set up: Google is a real account now */
    ['#cagFbRow', '#cagGoogleRow'].forEach(function(q){ var r = gate.querySelector(q); if(r) r.style.display = 'none'; });
    if(upgradeBtn) upgradeBtn.classList.toggle('hidden', currentTier !== 'member');
    // The generic site "Log out" only makes sense once a member/admin code
    // was actually entered -- for a visitor who is only here via LINE
    // (currentTier stays 'basic'), showing it next to "Log out of LINE"
    // would be a confusing second button that does nothing.
    var siteLogoutBtn = gate.querySelector('#cagBtnLogout');
    if(siteLogoutBtn) siteLogoutBtn.classList.toggle('hidden', currentTier !== 'full' && currentTier !== 'member' && currentTier !== 'editor' && !accLinked);

    // Per the LINE tab's own styling comment above (.cag-tier.line), it is
    // intentionally not a real tier tab and never takes the .on state that
    // Member/Full use -- linked status is communicated by #cagLineRow below
    // instead, which is visible on this pane regardless of which tab is active.
    var lineNameTxt = lineLinked ? ((lineSt.nameOverride || lineSt.displayName || '').trim()) : '';
    var lineStatusTxt = lineLinked ? Tt(TXT.lineRowConnected) : Tt(TXT.lineRowNote);
    var lineBtnTxt = lineLinked ? Tt(TXT.lineRowLogout) : Tt(TXT.lineRowConnect);
    var lineAvatarEl = gate.querySelector('#cagLineAvatar');
    var lineRowEl = gate.querySelector('#cagLineRow');
    if(lineRowEl) lineRowEl.classList.toggle('linked', lineLinked);
    if(lineAvatarEl){
      if(lineLinked && lineSt.pictureUrl){ lineAvatarEl.src = lineSt.pictureUrl; lineAvatarEl.classList.remove('hidden'); }
      else { lineAvatarEl.removeAttribute('src'); lineAvatarEl.classList.add('hidden'); }
    }
    var lineWlBtnEl = gate.querySelector('#cagLineWlBtn');
    if(lineWlBtnEl){
      lineWlBtnEl.classList.toggle('hidden', !lineLinked);
      var wlTitle = Tt(TXT.lineWlBtn);
      lineWlBtnEl.setAttribute('aria-label', wlTitle);
      lineWlBtnEl.setAttribute('title', wlTitle);
    }

    // Telegram row -- same treatment as the LINE row just above (no avatar,
    // no watchlist button: see part-61.js's header comment for why).
    var tgNameTxt = tgLinked ? (tgSt.displayName || '').trim() : '';
    var tgStatusTxt = tgLinked ? Tt(TXT.tgRowConnected) : Tt(TXT.tgRowNote);
    var tgBtnTxt = tgLinked ? Tt(TXT.tgRowLogout) : Tt(TXT.tgRowConnect);
    var tgRowEl = gate.querySelector('#cagTgRow');
    if(tgRowEl) tgRowEl.classList.toggle('linked', tgLinked);

    // Facebook / Google rows -- same treatment as LINE's row (avatar + name
    // + status + connect/logout button).
    var fbNameTxt = fbLinked ? (fbSt.displayName || '').trim() : '';
    var fbStatusTxt = fbLinked ? Tt(TXT.fbRowConnected) : Tt(TXT.fbRowNote);
    var fbBtnTxt = fbLinked ? Tt(TXT.fbRowLogout) : Tt(TXT.fbRowConnect);
    var fbAvatarEl = gate.querySelector('#cagFbAvatar');
    var fbRowEl = gate.querySelector('#cagFbRow');
    if(fbRowEl) fbRowEl.classList.toggle('linked', fbLinked);
    if(fbAvatarEl){
      if(fbLinked && fbSt.pictureUrl){ fbAvatarEl.src = fbSt.pictureUrl; fbAvatarEl.classList.remove('hidden'); }
      else { fbAvatarEl.removeAttribute('src'); fbAvatarEl.classList.add('hidden'); }
    }
    var googleNameTxt = googleLinked ? (googleSt.displayName || '').trim() : '';
    var googleStatusTxt = googleLinked ? Tt(TXT.googleRowConnected) : Tt(TXT.googleRowNote);
    var googleBtnTxt = googleLinked ? Tt(TXT.googleRowLogout) : Tt(TXT.googleRowConnect);
    var googleAvatarEl = gate.querySelector('#cagGoogleAvatar');
    var googleRowEl = gate.querySelector('#cagGoogleRow');
    if(googleRowEl) googleRowEl.classList.toggle('linked', googleLinked);
    if(googleAvatarEl){
      if(googleLinked && googleSt.pictureUrl){ googleAvatarEl.src = googleSt.pictureUrl; googleAvatarEl.classList.remove('hidden'); }
      else { googleAvatarEl.removeAttribute('src'); googleAvatarEl.classList.add('hidden'); }
    }

    // Round Y (#242): small "N connected" badge on the collapsed toggle so
    // the admin can tell at a glance whether anything is already linked
    // without having to open the section first.
    var connectCountEl = gate.querySelector('#cagConnectCount');
    if(connectCountEl){
      var connectedN = [lineLinked, tgLinked, fbLinked, googleLinked].filter(Boolean).length;
      connectCountEl.textContent = connectedN;
      connectCountEl.classList.toggle('show', connectedN > 0);
    }

    gate.querySelectorAll('[data-x]').forEach(function(el){
      var k = el.getAttribute('data-x');
      var map = {
        brand: TXT.brand, hiT: TXT.hiT, hiS: TXT.hiS, skip: TXT.skip,
        status: loggedIn
          ? (Lg() === 'th' ? 'เข้าสู่ระบบแล้ว' : 'Signed in')
          : (Lg() === 'th' ? 'ตรวจสอบสิทธิ์การเข้าถึง' : 'Verifying access'),
        // Priority when more than one is true at once (rare -- e.g. someone
        // linked both LINE and Telegram): real tier first, then LINE (it
        // alone also carries a personal watchlist), then Telegram.
        loggedT: currentTier === 'full' ? TXT.loggedT : currentTier === 'editor' ? (isReviewer() ? TXT.reviewerLoggedT : TXT.editorLoggedT) : currentTier === 'member' ? TXT.memberLoggedT : accLinked ? TXT.accLoggedT : lineLinked ? TXT.lineLoggedT : TXT.tgLoggedT,
        loggedS: currentTier === 'full' ? TXT.loggedS : currentTier === 'editor' ? (isReviewer() ? TXT.reviewerLoggedS : TXT.editorLoggedS) : currentTier === 'member' ? TXT.memberLoggedS : accLinked ? accLine() : lineLinked ? TXT.lineLoggedS : TXT.tgLoggedS,
        accH: TXT.accH, accGo: TXT.accGo, accOr: TXT.accOr,
        logoutBtn: TXT.logoutBtn, upgradeBtn: TXT.upgradeBtn,
        adminAddAnalysis: TXT.adminAddAnalysis, adminPrintReport: TXT.adminPrintReport, adminPrintAll: TXT.adminPrintAll, adminBoard: TXT.adminBoard,
        adminCompareDownload: TXT.adminCompareDownload, adminConnectedUsers: TXT.adminConnectedUsers,
        adminAnnouncements: TXT.adminAnnouncements,
        adminPro: TXT.adminPro, adminBriefing: TXT.adminBriefing, adminQuietValue: TXT.adminQuietValue,
        adminQrCode: TXT.adminQrCode, adminElliott: TXT.adminElliott, adminArena: TXT.adminArena, adminArenaSub: TXT.adminArenaSub, adminArenaGo: TXT.adminArenaGo, adminNotes: TXT.adminNotes, adminGradebook: TXT.adminGradebook, adminEbook: TXT.adminEbook, adminBrain: TXT.adminBrain, adminBrainSub: TXT.adminBrainSub, adminBrainTag: TXT.adminBrainTag, adminBrainGo: TXT.adminBrainGo, adminBrainC1: TXT.adminBrainC1, adminBrainC2: TXT.adminBrainC2, adminBrainC3: TXT.adminBrainC3, adminBrainC4: TXT.adminBrainC4, adminBrainC5: TXT.adminBrainC5, adminSecMap: TXT.adminSecMap,
        adminGroupPublish: TXT.adminGroupPublish, adminGroupReports: TXT.adminGroupReports, adminGroupTools: TXT.adminGroupTools,
        tabMember: TXT.tabMember, tabFull: TXT.tabFull, tabLine: TXT.tabLine, tabTg: TXT.tabTg, tabEditor: TXT.tabEditor, tabTeam: TXT.tabTeam, tabTeamD: TXT.tabTeamD, tabMemberD: TXT.tabMemberD, tabReviewerD: TXT.tabReviewerD, teamAdmin: TXT.teamAdmin, ranksBtn: TXT.ranksBtn,
        editorT: activeTab === 'reviewer' ? TXT.reviewerT : TXT.editorT, editorS: activeTab === 'reviewer' ? TXT.reviewerS : TXT.editorS, editorNote: activeTab === 'reviewer' ? TXT.reviewerNote : TXT.editorNote, editorSubmit: TXT.editorSubmit, tabReviewer: TXT.tabReviewer,
        lineName: lineNameTxt, lineStatus: lineStatusTxt, lineBtn: lineBtnTxt,
        tgName: tgNameTxt, tgStatus: tgStatusTxt, tgBtn: tgBtnTxt,
        fbName: fbNameTxt, fbStatus: fbStatusTxt, fbBtn: fbBtnTxt,
        googleName: googleNameTxt, googleStatus: googleStatusTxt, googleBtn: googleBtnTxt,
        connectMoreToggle: TXT.connectMoreToggle,
        memberT: TXT.memberT, memberS: TXT.memberS,
        memberLineNote: TXT.memberLineNote, memberLineCta: TXT.memberLineCta, memberTgCta: TXT.memberTgCta,
        memberFbCta: TXT.memberFbCta, memberGoogleCta: TXT.memberGoogleCta,
        toFullLink: TXT.toFullLink, toMemberLink: TXT.toMemberLink,
        fullT: TXT.fullT, fullS: TXT.fullS,
        bulk: TXT.bulk, importTxt: TXT.importTxt, mask: TXT.mask, clear: TXT.clear, spread: TXT.spread, bulkHint: TXT.bulkHint,
        enterAdv: TXT.enter
      };
      if(typeof map[k] === 'string') el.textContent = map[k];
      else if(map[k]) el.textContent = Tt(map[k]);
    });
    gate.querySelector('#cagBulkText').placeholder = Tt(TXT.bulkPh);
    if(editorInput) editorInput.placeholder = Tt(TXT.editorPh);
    var ru = gate.querySelector('#cagRevUser'), rp = gate.querySelector('#cagRevPass');
    if(ru){ ru.placeholder = Tt(TXT.revUser); rp.placeholder = Tt(TXT.revPass); }
    var rev = activeTab === 'reviewer', ra = gate.querySelector('#cagRevAcc'), cw = editorInput && editorInput.closest('.cag-pw-wrap');
    if(ra) ra.hidden = !rev;
    if(cw) cw.style.display = rev ? 'none' : '';
  }

  function accLine(){
    var st = window.__SPZ_ACC ? window.__SPZ_ACC.state() : {}, RK = { free:'Free', pro:'Pro', ultra:'Ultra', elite:'Elite', hole:'Singularity' };
    if(!st.username) return TXT.accLoggedS;
    return { en:[st.displayName, RK[st.rank] ? 'rank ' + RK[st.rank] : ''].filter(Boolean).join(' · ') || TXT.accLoggedS.en, th:[st.displayName, RK[st.rank] ? 'ยศ ' + RK[st.rank] : ''].filter(Boolean).join(' · ') || TXT.accLoggedS.th };
  }

  function lockedNow(){ return Date.now() < lockUntil; }
  function registerFail(){
    attempts++;
    if(attempts >= 5) lockUntil = Date.now() + 30000;
  }
  function showErr(el, msg){ el.textContent = msg; el.classList.remove('hidden'); el.classList.remove('cag-ok'); }
  function clearErr(el){ el.classList.add('hidden'); }

  function finishUnlock(tier){
    try { sessionStorage.setItem('spacez.auth', JSON.stringify({ tier:tier, t:Date.now() })); } catch(e){}
    advInputs.forEach(function(inp){ inp.value = ''; inp.classList.remove('filled'); });
    gate.hidden = true;
    applyTier(tier);
  }

  function isReviewer(){ try { return sessionStorage.getItem('spz.role') === 'reviewer'; } catch(e){ return false; } }
  var revBadge = null;
  function paintReviewerBadge(){
    var on = currentTier === 'editor' && isReviewer();
    if(!on){ if(revBadge) revBadge.hidden = true; return; }
    if(!revBadge){
      revBadge = document.createElement('button'); revBadge.type = 'button'; revBadge.className = 'spz-rev-badge';
      revBadge.addEventListener('click', function(){ openGate(); });
      document.body.appendChild(revBadge);
    }
    revBadge.hidden = false;
    revBadge.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg><span>' + Tt(TXT.reviewerBadge) + '</span>';
  }
  document.addEventListener('spz:tier', paintReviewerBadge);
  new MutationObserver(paintReviewerBadge).observe(document.documentElement, { attributes:true, attributeFilter:['lang'] });
  function logout(){
    try { sessionStorage.removeItem('spacez.auth'); sessionStorage.removeItem(EDITOR_CODE_KEY); sessionStorage.removeItem('spz.role'); sessionStorage.removeItem('spz.cht'); sessionStorage.removeItem('spz.pass'); } catch(e){}
    /* one sign-in for both sites (2026-12-31): the team's sign-in on SPACEZ Chart ends here as well (members: part-74 does it) */
    try { var g = JSON.parse(localStorage.getItem('spz.chart.gate') || 'null'); if(g && g.token && g.role !== 'basic'){ localStorage.removeItem('spz.chart.gate'); fetch(PASS_BASE + '/api/chart/logout', { method:'POST', headers:{ 'Content-Type':'text/plain' }, body:JSON.stringify({ token:g.token }) }).catch(function(){}); } } catch(e){}
    try { if(window.__SPZ_ACC) window.__SPZ_ACC.logout(); } catch(e){}
    applyTier('basic');
  }

  function tryFull(){
    if(lockedNow()){ showErr(errAdv, Tt(TXT.errLock) + Math.ceil((lockUntil - Date.now()) / 1000) + 's'); return; }
    var pw = advInputs.map(function(inp){ return inp.value.trim(); }).join('');
    if(!pw){ showErr(errAdv, Tt(TXT.errEmpty)); return; }
    clearErr(errAdv);
    btnAdv.disabled = true;
    var p = openVault(VAULT_FULL, pw);
    runBoot(p).then(function(data){
      btnAdv.disabled = false;
      if(!data){ registerFail(); showErr(errAdv, Tt(TXT.errBad)); return; }
      finishUnlock('full');
      chartFrom50(pw);
    });
  }

  /* 2026-12-31 (owner's request: no second sign-in when going from one site to the other).
     - SPACEZ Chart -> here: the chart's sign-in sits in localStorage 'spz.chart.gate'. The Worker is asked who it belongs to (POST /api/chart/pass); only its
       answer opens anything here. Admin / Editor code: the tier. An account: part-74 takes the short sign-in it sends.
     - here -> SPACEZ Chart: the admin's 50 codes also open the chart (chart/gate.js takes over the Editor code, an account or the admin key of this tab by itself).
     'spz.cht' = the key this tab may READ with ("cht." + the chart's token); saving anything still asks for the admin key. */
  var PASS_BASE = 'https://spacez-line-link.spacezblack.workers.dev';
  function passPost(path, body){
    return fetch(PASS_BASE + path, { method:'POST', headers:{ 'Content-Type':'text/plain' }, body:JSON.stringify(body), cache:'no-store' }).then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ j = j || {}; j.__s = r.status; return j; }); });
  }
  function chartFromEditor(code){   /* 2027-01-01: the Editor code opens the chart as well, in any tab */
    try { var g = JSON.parse(localStorage.getItem('spz.chart.gate') || 'null'); if(g && g.token && g.exp > Date.now() && g.role !== 'basic') return; } catch(e){}
    passPost('/api/chart/login', { key:code }).then(function(j){
      if(!j.ok || !j.token || j.role !== 'editor') return;
      localStorage.setItem('spz.chart.gate', JSON.stringify({ token:j.token, role:j.role, exp:j.exp, at:Date.now(), until:j.until || 0, name:j.name || '', as:j.as || '', id:j.id || '' }));
      try { sessionStorage.setItem('spz.pass', String(j.token).slice(0, 12)); } catch(e){}
    }).catch(function(){});
  }
  function chartFrom50(codes){
    try { var g = JSON.parse(localStorage.getItem('spz.chart.gate') || 'null'); if(g && g.role === 'admin' && g.exp > Date.now()){ passIn(); return; } } catch(e){}
    passPost('/api/chart/login', { key50:codes }).then(function(j){
      if(!j.ok || !j.token || j.role !== 'admin') return;
      localStorage.setItem('spz.chart.gate', JSON.stringify({ token:j.token, role:j.role, exp:j.exp, at:Date.now(), until:0, name:j.name || '', as:'', id:'' }));
      passIn();
    }).catch(function(){});
  }
  function passIn(){
    var g = null; try { g = JSON.parse(localStorage.getItem('spz.chart.gate') || 'null'); } catch(e){}
    if(!g || !g.token || !(g.exp > Date.now())) return;
    var mark = String(g.token).slice(0, 12); try { if(sessionStorage.getItem('spz.pass') === mark) return; } catch(e){}
    var has = !!(window.__SPZ_ACC && window.__SPZ_ACC.token && window.__SPZ_ACC.token()); if(has) return;
    passPost('/api/chart/pass', { token:g.token }).then(function(j){
      if(j.__s === 404) return passPost('/api/chart/me', { token:g.token }).then(function(m){ return m.ok && m.role === 'admin' ? { ok:true, role:'admin', old:true } : {}; });   /* an older Worker */
      return j;
    }).then(function(j){
      if(!j || !j.ok) return;
      try { sessionStorage.setItem('spz.pass', mark); } catch(e){}
      if(j.account && j.token){ if(window.__SPZ_ACC && window.__SPZ_ACC.pass) window.__SPZ_ACC.pass(j); return; }
      if(j.role !== 'admin' && !(j.role === 'editor' && j.as !== 'reviewer')) return;
      if(!j.old) try { sessionStorage.setItem('spz.cht', 'cht.' + g.token); } catch(e){}
      if(j.role === 'admin'){ if(currentTier !== 'full') finishUnlock('full'); else applyTier('full'); } else if(currentTier === 'basic') finishUnlock('editor');
    }).catch(function(){});
  }
  window.__SPZ_PASSIN = passIn;

  /* Round U (#220): Editor/Contributor access code -- PLACEHOLDER ONLY.
     Deliberately a single plain-text compare, not the 50-field cascade
     vault Full Access uses (openVault/VAULT_FULL above) -- Editor is meant
     to be one simple phrase she can hand a contributor, nothing more. Swap
     this string for the real code whenever she's ready; nothing else needs
     to change. Shares the same attempts/lockUntil lockout as Admin login,
     so repeated wrong guesses here lock out both forms together. */
  /* Round AD: the Editor code is no longer shipped in plain text (this repo
     is public, so anyone could read it from the source). Only a salted
     PBKDF2-SHA256 (100,000 rounds) fingerprint is kept here; the Worker keeps
     the same fingerprint so it can let an Editor READ the classroom / control
     grid / quiet-value content. The code a visitor types is checked against
     it and, on success, kept in sessionStorage (this tab only) so read-only
     pages can open the Editor copy of the notes vault without asking again. */
  var EDITOR_SALT = 'nvW5Nk2WzNHZhmZ7ntVq/w==';
  var EDITOR_HASH = 'bb2c41992b2748b99f43d468a2ff7d1852b8d446c11c3f2dfb366abce5ec5d41';
  var EDITOR_CODE_KEY = 'spz_editor_code';
  function editorCodeMatches(pw){
    try {
      var sb = atob(EDITOR_SALT), salt = new Uint8Array(sb.length);
      for(var i = 0; i < sb.length; i++) salt[i] = sb.charCodeAt(i);
      var c = window.crypto.subtle;
      return c.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']).then(function(k){
        return c.deriveBits({ name:'PBKDF2', hash:'SHA-256', salt:salt, iterations:100000 }, k, 256);
      }).then(function(bits){
        var h = Array.prototype.map.call(new Uint8Array(bits), function(b){ return ('0' + b.toString(16)).slice(-2); }).join('');
        return h === EDITOR_HASH;
      }).catch(function(){ return false; });
    } catch(e){ return Promise.resolve(false); }
  }
  function tryReviewer(){
    var ru = gate.querySelector('#cagRevUser'), rp = gate.querySelector('#cagRevPass');
    var u = (ru.value || '').trim(), pw = (rp.value || '').trim();
    if(!u || !pw){ showErr(errEditor, Tt(TXT.errEmpty)); return; }
    if(!window.__SPZ_ACC){ showErr(errEditor, Tt(TXT.accBad)); return; }
    btnEditor.disabled = true; clearErr(errEditor);
    window.__SPZ_ACC.login(u, pw).then(function(r){
      btnEditor.disabled = false;
      if(!r || !r.ok){
        showErr(errEditor, Tt(r && r.error === 'locked' ? TXT.accLocked : r && r.error === 'disabled' ? TXT.accOff : r && r.error === 'expired' ? TXT.accExp : r && r.error === 'no_site' ? TXT.accNoSite : TXT.accBad));
        return;
      }
      var st0 = window.__SPZ_ACC.state();
      if(!st0 || st0.role !== 'reviewer'){ window.__SPZ_ACC.logout(); showErr(errEditor, Tt(TXT.revNotRev)); return; }
      ru.value = ''; rp.value = '';
      /* part-74 apply() has already set spz.role = reviewer and opened the editor tier */
      if(pendingRoute) return;
      location.hash = '#/home';
    });
  }
  function tryEditor(){
    if(activeTab === 'reviewer'){ tryReviewer(); return; }
    if(lockedNow()){ showErr(errEditor, Tt(TXT.errLock) + Math.ceil((lockUntil - Date.now()) / 1000) + 's'); return; }
    var pw = editorInput.value.trim();
    if(!pw){ showErr(errEditor, Tt(TXT.errEmpty)); return; }
    btnEditor.disabled = true;
    editorCodeMatches(pw).then(function(ok){
      btnEditor.disabled = false;
      if(!ok){ registerFail(); showErr(errEditor, Tt(TXT.errBad)); return; }
      clearErr(errEditor);
      editorInput.value = '';
      try { sessionStorage.setItem(EDITOR_CODE_KEY, pw); } catch(e){}
      chartFromEditor(pw);
      var asRev = false;   /* 2026-12-02: the code only opens Editor; reviewers use their own account */
      try { if(asRev) sessionStorage.setItem('spz.role', 'reviewer'); else sessionStorage.removeItem('spz.role'); } catch(e){}
      finishUnlock('editor');
      /* a pending locked page (from the lock pop-up) wins; otherwise Editor lands on the Asset Analysis Log
         (Round AD) and a Reviewer on the home page, to start the tour from the top */
      if(pendingRoute) return;
      location.hash = asRev ? '#/home' : '#/journal';
    });
  }

  /* ---------------- tier gating on the live site ---------------- */
  /* No password is required to read the site at all — every visitor lands
     as 'basic' the instant the page loads (see init(), below: it is a
     synchronous default, not something the visitor waits on). Entering the
     50-field key only ever adds the Workbench tools on top of that. */
  var currentTier = 'basic';

  function extractRouteId(elm){
    var rt = elm.getAttribute && elm.getAttribute('data-route-to');
    if(rt) return rt;
    var hv = elm.getAttribute && elm.getAttribute('data-hvgo');
    if(hv) return hv;
    var hg = elm.getAttribute && elm.getAttribute('data-hub-go');
    if(hg) return hg;
    var href = elm.getAttribute && elm.getAttribute('href');
    var m = href && /^#\/([a-z0-9_-]+)$/i.exec(href);
    return m ? m[1] : null;
  }
  /* 2026-10-30 (user request): every page listed in the top menu opens for a
     signed-in member (LINE / Telegram / Facebook / Google / site account),
     EXCEPT the ones that stay admin-only: 'autowave' (Auto Wave Count),
     'controlgrid' (Who Controls the World's Money?), 'quietValue' (its
     ranking is computed on the Worker for admin/editor keys only) and
     'elliott' (Elliott Wave Classroom, 2026-10-30). The Stock Classroom
     ('stockclass') is open to everyone, no sign-in needed. Pages reached only from
     the Terminal Admin panel (NAV_HIDDEN in part-15.js) are unchanged. */
  /* 2026-11-15 (user request): 'earlysignal' left this list -- both scanners are admin-only now (ADMIN_ONLY_ROUTES) */
  /* 2026-12-04 (owner's request): the Decision Desk names single stocks, so it is admin-only now (left MEMBER_ROUTES) */
  /* 2026-12-04 (b, owner's request): the Bubble Radar uses Cboe / FINRA data licensed for personal use -> admin + editor only (left this list, PERM_OF bubble:'team') */
  var MEMBER_ROUTES = ['stock','watchlist','chartlab','directory','regime',
    'globe','universe','scenarios','anomaly','correl','rulelab','daily','proof'];
  /* Round U (#220): new "Editor" tier -- a separate, simpler login zone next
     to LINE/Telegram/Member/Admin, for a contributor who should be able to
     read everything Admin can (the full analysis/tools catalogue) but has
     no business in Terminal Admin and can't post or edit anything. The
     split is: every LOCKED_ROUTES id EXCEPT the true admin-utility pages
     (adding/editing content, viewing visitor data, the new QR tool) goes in
     EDITOR_ROUTES; isLockedRoute() below unlocks exactly that set for the
     'editor' tier, nothing more. The admin-utility pages themselves stay
     reachable by route (so a curious Editor doesn't hit a dead link) but
     every one of them already gates its real content behind its own
     `window.__SPZ_TIER() !== 'full'` check (see part-50/51/57/63) -- which
     'editor' always fails, same as 'member' or 'basic' -- so Editor lands
     on the same "Admins only." placeholder a logged-out visitor would. */
  /* 2026-11-04: 'brain' (Market Brain) and 'secmap' (Security map) opened to Editor too (user request); Connected Users stays admin-only */
  var ADMIN_ONLY_ROUTES = ['journalNew','connectedusers','announcements','gradebook','adminnotes','printreport','ebookreg','earlysignal','quietValue','printall','board','desk'];
  var EDITOR_ROUTES = LOCKED_ROUTES.filter(function(id){ return ADMIN_ONLY_ROUTES.indexOf(id) === -1; });
  /* A LINE-linked visitor gets the same MEMBER_ROUTES access as a Member-code
     login, without also having to paste that code in -- a stand-in for a
     real membership system, not a change to what "Member" means: this only
     reads window.__SPZ_LINE (the Watchlist module's own status accessor,
     already used elsewhere), never touches sessionStorage.spacez.auth or
     currentTier itself, and Admin ('full' tier) is untouched either way --
     only the real admin password ever clears that check. */
  function accIsLinkedNow(){
    try { return !!(window.__SPZ_ACC && window.__SPZ_ACC.state().status === 'linked'); }
    catch(e){ return false; }
  }
  /* an Editor-role account becomes an Editor here once part-74 has verified it with the Worker */
  window.__spzAccEditor = function(){
    try { var st = window.__SPZ_ACC && window.__SPZ_ACC.state(); if(st && st.status === 'linked' && (st.role === 'editor' || st.role === 'reviewer') && currentTier !== 'full') finishUnlock('editor'); } catch(e){}
  };
  function lineIsLinkedNow(){
    try { return !!(window.__SPZ_LINE && window.__SPZ_LINE.state && window.__SPZ_LINE.state().status === 'linked'); }
    catch(e){ return false; }
  }
  // Same stand-in, second provider -- see part-61.js and the comment above.
  function tgIsLinkedNow(){
    try { return !!(window.__SPZ_TG && window.__SPZ_TG.state && window.__SPZ_TG.state().status === 'linked'); }
    catch(e){ return false; }
  }
  // Round U (#205): same stand-in, two more providers -- see part-64.js.
  function fbIsLinkedNow(){
    try { return !!(window.__SPZ_FB && window.__SPZ_FB.state && window.__SPZ_FB.state().status === 'linked'); }
    catch(e){ return false; }
  }
  function googleIsLinkedNow(){
    try { return !!(window.__SPZ_GOOGLE && window.__SPZ_GOOGLE.state && window.__SPZ_GOOGLE.state().status === 'linked'); }
    catch(e){ return false; }
  }
  /* 2026-12-02 (user request): three things are switched on per account in Connected Users —
     Market Brain, the exam room + Elliott classroom, and Print Report. Admin: always. Editor code: always.
     Editor / reviewer accounts: on unless switched off. Member accounts: off unless switched on. */
  var PERM_OF = { brain:'brain', exams:'exams', arena:'exams', elliott:'elliott', autowave:'autowave', printreport:'docs', bubble:'team' };   /* 2026-12-02 (b): Elliott classroom + auto wave count have their own switches */
  function accStNow(){ try { var a = window.__SPZ_ACC && window.__SPZ_ACC.state(); return a && a.status === 'linked' ? a : null; } catch(e){ return null; } }
  /* a reviewer (ผู้ประเมิน) signs in on the editor tier; some things are for the admin + editor team only */
  function isReviewerNow(){
    try { var a = accStNow(); if(a && a.role === 'reviewer') return true; return sessionStorage.getItem('spz.role') === 'reviewer'; } catch(e){ return false; }
  }
  function canPerm(p){
    if(currentTier === 'full') return true;
    /* 2026-12-04 (owner's request): Market Brain names single stocks -> admin only, for every other role */
    /* 2026-12-04 (d, owner chose "ก"): reviewers open the reviewer version of the Market Brain (the Brain itself leaves out
       licensed data and stock picks for them); editors and members still do not see it */
    if(p === 'brain'){
      if(currentTier !== 'editor' || !isReviewerNow()) return false;
      var ab = accStNow();
      return !(ab && ab.perms && ab.perms.brain === false);
    }
    /* 2026-12-04 (b): 'team' = admin + editor, not reviewers or members (pages built on data licensed for personal use) */
    if(p === 'team') return currentTier === 'editor' && !isReviewerNow();
    var a = accStNow(), pm = (a && a.perms) || {};
    /* 2026-12-04 (owner's request): the IC + CEWA practice exams (exam room, Exam Arena) -> admin + editor only;
       2026-12-04 (b): reviewers have them back (her own practice sets with the not-affiliated notice, no licensed data);
       member plans still do not see them */
    if(p === 'exams'){
      if(currentTier !== 'editor') return false;
      if(a && (a.role === 'editor' || a.role === 'reviewer')) return pm.exams !== false;
      return true;
    }
    /* 2027-01-01 (b) (owner's order): only the admin prints documents. 'docs' = may LOOK at the Print Report menu: chosen account by
       account (users page on both sites); an Editor may unless switched off, everybody else only when switched on */
    if(p === 'print') return false;
    if(p === 'docs'){
      if(a && a.role === 'editor') return pm.docs !== false;
      if(a && pm.docs === true) return true;
      return currentTier === 'editor' && !isReviewerNow();   /* signed in with the Editor code */
    }
    if(a && (a.role === 'editor' || a.role === 'reviewer')) return pm[p] !== false;
    if(currentTier === 'editor') return true;
    if(a) return pm[p] === true;
    return false;
  }
  window.__SPZ_CAN = canPerm;
  /* true for the people who may see the IC / CEWA practice exams (admin, editor, reviewer) — read by part-101 */
  window.__SPZ_EXSTAFF = function(){ return canPerm('exams'); };
  window.__SPZ_ISREV = isReviewerNow;
  /* the key other modules send to the Worker: admin key, else the Editor code / account key */
  window.__SPZ_READKEY = function(){
    try {
      var k = sessionStorage.getItem('spz_admin_users_key') || '';
      if(!k && currentTier === 'editor') k = sessionStorage.getItem(EDITOR_CODE_KEY) || '';
      if(!k && (currentTier === 'full' || currentTier === 'editor')) k = sessionStorage.getItem('spz.cht') || '';
      if(!k){ var t = window.__SPZ_ACC && window.__SPZ_ACC.token && window.__SPZ_ACC.token(); if(t) k = 'acc.' + t; }
      return k;
    } catch(e){ return ''; }
  };
  function isLockedRoute(id){
    if(LOCKED_ROUTES.indexOf(id) === -1) return false;
    if(currentTier === 'full') return false;
    if(PERM_OF[id]) return !canPerm(PERM_OF[id]);
    if(currentTier === 'editor') return EDITOR_ROUTES.indexOf(id) === -1;
    /* Round AA (#264): the old `currentTier === 'member'` branch that used
       to sit here is gone -- it trusted the exact same unsigned
       sessionStorage flag a visitor can hand-write in devtools
       (`sessionStorage.setItem('spacez.auth', JSON.stringify({tier:'member',t:Date.now()}))`,
       reload, done), and nothing in this file ever legitimately produces
       tier:'member' through a real login (see init()'s own comment on the
       accepted-tier list above). MEMBER_ROUTES access now rests entirely
       on the real, server-verified LINE/Telegram/Facebook/Google link
       state below, which a forged flag cannot fake. */
    if(MEMBER_ROUTES.indexOf(id) !== -1 && (lineIsLinkedNow() || tgIsLinkedNow() || fbIsLinkedNow() || googleIsLinkedNow() || accIsLinkedNow())) return false;
    return true;
  }
  /* true when this visitor cannot open the page yet: the new look (assets/nl) shows a small lock on it */
  window.__SPZ_LOCKED = isLockedRoute;
  var LOCK_SEL = '[data-route-to], [data-hvgo], [data-hub-go], a[href^="#/"]';

  /* which tier opens this route: the member code covers MEMBER_ROUTES, and
     everything else in LOCKED_ROUTES needs the full admin key */
  function neededTier(id){
    return MEMBER_ROUTES.indexOf(id) === -1 ? 'admin' : 'member';
  }

  function paintLockVeils(){
    document.querySelectorAll(LOCK_SEL).forEach(function(elm){
      var id = extractRouteId(elm);
      if(!id) return;
      var locked = isLockedRoute(id);
      if(elm.classList.contains('spz-locked-item') !== locked){
        elm.classList.toggle('spz-locked-item', locked);
      }
      var tier = locked ? neededTier(id) : '';
      elm.classList.toggle('spz-need-admin', tier === 'admin');
      elm.classList.toggle('spz-need-member', tier === 'member');
      var label = locked ? Tt(id === 'elliott' || id === 'autowave' ? TXT.lockNeed : tier === 'admin' ? TXT.lockAdmin : TXT.lockMember) : '';
      var badge = elm.querySelector('.spz-lock-badge');
      if(locked && !badge){
        badge = document.createElement('span');
        badge.className = 'spz-lock-badge';
        badge.innerHTML = '<i class="spz-lock-ico" aria-hidden="true"></i><span class="spz-lock-txt"></span>';
        badge.querySelector('.spz-lock-txt').textContent = label;
        badge.dataset.label = label;
        elm.insertBefore(badge, elm.firstChild);
      } else if(!locked && badge){
        badge.remove();
      } else if(locked && badge && badge.dataset.label !== label){
        badge.querySelector('.spz-lock-txt').textContent = label;
        badge.dataset.label = label;
      }
    });
  }

  /* 2026-11-15 (user request): the locked-page pop-up is a proper card -- lock icon, which page,
     what opens it -- and its button remembers the page, so after a successful sign-in the visitor
     lands on it (pendingRoute, checked on 'spz:tier' and when the gate closes). */
  var toastEl = null, pendingRoute = null, pendingT = 0;
  function routeTitle(id, elm){
    var t = '';
    try {
      var n = elm && elm.querySelector && elm.querySelector('.np-t, .hv-t, .hub-t, h3, h4, b, strong');
      t = (n ? n.textContent : (elm && elm.textContent) || '').replace(/\s+/g, ' ').trim();
      if(!t || t.length > 70){ var h = document.querySelector('#' + id + ' .section-head h2, #' + id + ' h2'); t = h ? h.textContent.replace(/\s+/g, ' ').trim() : ''; }
    } catch(e){}
    if(t.length > 70) t = t.slice(0, 68) + '…';
    return t;
  }
  function hideToast(){ if(toastEl){ toastEl.classList.remove('show'); clearTimeout(toastEl.__t); } }
  function toast(id, elm){
    if(!toastEl){
      toastEl = document.createElement('div');
      toastEl.className = 'cag-toast';
      toastEl.setAttribute('role', 'dialog');
      toastEl.setAttribute('aria-live', 'polite');
      toastEl.innerHTML =
        '<span class="cag-tz-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.6"/><path d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9"/><circle cx="12" cy="15.4" r="1.3"/><path d="M12 16.7v1.6"/></svg></span>' +
        '<span class="cag-tz-body"><span class="cag-tz-k" data-t></span><span class="cag-tz-pg" data-p></span><span class="cag-tz-why" data-w></span>' +
        '<span class="cag-tz-btns"><button type="button" class="cag-tz-go" data-b></button><button type="button" class="cag-tz-no" data-x></button></span></span>' +
        '<span class="cag-tz-bar" aria-hidden="true"></span>';
      document.body.appendChild(toastEl);
      toastEl.querySelector('[data-b]').addEventListener('click', function(){
        hideToast();
        pendingRoute = toastEl.__id && toastEl.__id.indexOf('__') !== 0 ? toastEl.__id : null;
        pendingT = Date.now();
        openGate();
      });
      toastEl.querySelector('[data-x]').addEventListener('click', hideToast);
      toastEl.addEventListener('mouseenter', function(){ clearTimeout(toastEl.__t); toastEl.classList.add('hold'); });
      toastEl.addEventListener('mouseleave', function(){ toastEl.classList.remove('hold'); toastEl.__t = setTimeout(hideToast, 3500); });
    }
    var adm = !(id && neededTier(id) === 'member');
    toastEl.__id = id || '';
    toastEl.classList.toggle('is-admin', adm);
    toastEl.classList.toggle('is-member', !adm);
    toastEl.querySelector('[data-t]').textContent = Tt(id === 'elliott' ? TXT.toastRoom : adm ? TXT.toastAdmin : TXT.lockMember);   /* 2026-12-25: the Elliott room is not admin-only */
    var ttl = id && id.indexOf('__') !== 0 ? routeTitle(id, elm) : '';
    var pg = toastEl.querySelector('[data-p]');
    pg.textContent = ttl ? Tt(TXT.toastPage) + ' · ' + ttl : '';
    pg.hidden = !ttl;
    toastEl.querySelector('[data-w]').textContent = Tt(id === 'elliott' ? TXT.toastRoomWhy : adm ? TXT.toastAdminWhy : TXT.toastMemberWhy);
    toastEl.querySelector('[data-b]').textContent = Tt(ttl ? TXT.toastGo : TXT.toastBtn);
    toastEl.querySelector('[data-x]').textContent = Tt(TXT.toastClose);
    toastEl.classList.remove('show'); void toastEl.offsetWidth;
    toastEl.classList.add('show');
    clearTimeout(toastEl.__t);
    toastEl.__t = setTimeout(hideToast, 7000);
  }
  function goPending(){
    if(!pendingRoute) return;
    if(Date.now() - pendingT > 10 * 60 * 1000){ pendingRoute = null; return; }
    if(isLockedRoute(pendingRoute)) return;
    var id = pendingRoute; pendingRoute = null;
    setTimeout(function(){ location.hash = '#/' + id; }, 60);
  }
  ['spz:tier', 'spz:line', 'spz:tg', 'spz:fb', 'spz:google', 'spz:acc'].forEach(function(ev){
    document.addEventListener(ev, function(){ setTimeout(goPending, 0); });
  });

  /* html.nl-gate = the sign-in page is open: the new look lifts its sky in front of the page (skin.css) and moves the camera (app.js look) */
  function gateCls(){ document.documentElement.classList.toggle('nl-gate', !!gate && !gate.hidden && gate.classList.contains('out')); }
  function openGate(){
    if(!gate) return;
    if(!gate.__w){ gate.__w = 1; new MutationObserver(gateCls).observe(gate, { attributes:true, attributeFilter:['hidden'] }); }
    gate.hidden = false;
    paint();
    if(activeTab === 'full' && currentTier !== 'full' && advInputs[0]) advInputs[0].focus();
  }

  /* Auto-open this login gate once per browser tab session, the first time
     a visitor lands on the site -- but only after the earlier disclaimer
     gate (#spzGate) has closed, since that gate's z-index (9000) sits BELOW
     this one (9500) and an unconditional auto-open would render this gate
     on top of a disclaimer the visitor hasn't even read/accepted yet. If
     the visitor dismisses this with the X (or never interacts with it),
     they carry on as a normal 'basic' visitor exactly as today -- this only
     decides whether the gate offers itself once, not whether it's required. */
  function maybeAutoOpenGate(){
    try { if(sessionStorage.getItem('spz_auth_gate_auto_shown')) return; } catch(e){}
    var tries = 0, clearAt = 0;
    var iv = setInterval(function(){
      tries++;
      var dg = document.getElementById('spzGate');
      var disclaimerOpen = !!(dg && !dg.hidden);
      /* 2026-11-15 (user request: show the sign-in on the first visit): wait for the disclaimer however long
         it takes to read -- it used to give up after 30 s, so a first-time visitor who read it properly never
         saw the sign-in at all. Also wait for the loading screen to finish. */
      var booting = document.documentElement.classList.contains('spz-pre') || !!document.querySelector('.boot3:not(.off)');
      var firstPage = /\bnl-(wait|intro)\b/.test(document.documentElement.className); /* 2027-01-01: the new look's first page is seen first */
      if(disclaimerOpen || firstPage) clearAt = 0; else if(!clearAt) clearAt = Date.now();
      /* the loading screen starts a moment after the disclaimer closes, so wait 1.2 s of "clear" before trusting it */
      if((disclaimerOpen || firstPage || booting || Date.now() - clearAt < 1200) && tries < 36000) return; // keep waiting (up to an hour)
      clearInterval(iv);
      try { sessionStorage.setItem('spz_auth_gate_auto_shown', '1'); } catch(e){}
      if(disclaimerOpen) return; // gave up waiting -- don't stack on top of it
      if(currentTier === 'basic' && !lineIsLinkedNow() && !tgIsLinkedNow() && !accIsLinkedNow() && gate && gate.hidden) openGate();
    }, 100);
  }

  function applyTier(tier){
    currentTier = tier;
    paintLockVeils();
    paint();
    try { document.dispatchEvent(new CustomEvent('spz:tier', { detail:{ tier: currentTier } })); } catch(e){}
  }

  // Cross-module accessor, following the site's established convention
  // (window.__SPZ_LIVE, window.__SPZ_BUBBLE, window.__SPZ_RANK, window.__SPZ_DIR, ...)
  // so other closures (e.g. the Compare Stocks module) can check whether the
  // current visitor is logged in as admin ('full' tier) without needing
  // access to this module's private currentTier variable.
  /* Round AA (#264): a plain `window.__SPZ_TIER = function(){ return currentTier; };`
     assignment (as it was before) can be overwritten by anyone with
     devtools just as easily as the sessionStorage flag can be forged --
     `window.__SPZ_TIER = () => 'full'` in the console would have worked
     every bit as well as faking the storage key. defineProperty with
     writable:false/configurable:false makes that exact one-liner silently
     fail (assigning to a non-writable property is a no-op outside strict
     mode, and throws under it) -- it does not stop someone willing to dig
     into the Sources panel and patch the underlying closure directly, but
     it does close the single-line console trick, same spirit as the
     sessionStorage fix above. */
  try {
    Object.defineProperty(window, '__SPZ_TIER', {
      value: function(){ return currentTier; },
      writable: false, configurable: false, enumerable: true
    });
  } catch(e){
    window.__SPZ_TIER = function(){ return currentTier; };
  }
  // '__cmpAdminOnly__' is not a real route id / never appears in MEMBER_ROUTES,
  // so neededTier() on it always resolves to 'admin' -- reusing the existing
  // toast() copy/UI ("please log in as admin") for the Compare Stocks PDF
  // download button, which is gated outside this closure.
  window.__SPZ_REQUIRE_ADMIN = function(){ toast('__cmpAdminOnly__'); };
  // Same convention: lets a locked-content CTA elsewhere (e.g. the Asset
  // Analysis Log's "log in to view this" overlay in part-57.js) open THIS
  // gate -- the one modal with every sign-in method (LINE / Telegram /
  // Member / Admin) -- instead of jumping straight to one specific
  // provider's own popup.
  window.__SPZ_OPEN_GATE = function(){ openGate(); };

  document.addEventListener('click', function(ev){
    var t = ev.target, elm = t && t.closest && t.closest(LOCK_SEL);
    if(!elm) return;
    var id = extractRouteId(elm);
    if(id && isLockedRoute(id)){
      ev.preventDefault(); ev.stopPropagation();
      if(ev.stopImmediatePropagation) ev.stopImmediatePropagation();
      toast(id, elm);
    }
  }, true);

  window.addEventListener('hashchange', function(){
    var m = /^#\/([a-z0-9_-]+)$/i.exec(location.hash || '');
    if(m && isLockedRoute(m[1])){
      toast(m[1]);
      location.hash = '#/now';
    }
  });

  /* registered unconditionally (not inside buildGate(), which only runs
     once the corner login popup has been opened at least once) so nav lock
     badges refresh the instant LINE links or unlinks, even for a visitor
     who never opened that popup -- covers both a fresh link/logout action
     and the async "already linked from a previous visit" resolution on
     page load (lineRestoreFromWorker fires this same event when it's done). */
  document.addEventListener('spz:line', function(){ paintLockVeils(); });
  document.addEventListener('spz:tg', function(){ paintLockVeils(); });
  document.addEventListener('spz:fb', function(){ paintLockVeils(); });
  document.addEventListener('spz:google', function(){ paintLockVeils(); });
  document.addEventListener('spz:acc', function(){ paintLockVeils(); });

  document.addEventListener('keydown', function(ev){
    if(ev.key === 'Escape' && gate && !gate.hidden) gate.hidden = true;
  });

  function veilRelevant(records){
    for(var i = 0; i < records.length; i++){
      var add = records[i].addedNodes;
      for(var j = 0; j < add.length; j++){
        var n = add[j];
        if(n.nodeType !== 1 || n.classList.contains('spz-lock-badge')) continue;
        if((n.matches && n.matches(LOCK_SEL)) || (n.querySelector && n.querySelector(LOCK_SEL))) return true;
      }
    }
    return false;
  }
  var mo = new MutationObserver(function(records){
    if(records && !veilRelevant(records)) return;   /* ticker text updates etc. never add links */
    // guard: paintLockVeils() itself mutates the DOM (badge insert/remove),
    // so without this, observing document.body/subtree would re-trigger the
    // observer on its own writes -> infinite loop. Matches the debounce
    // idiom already used elsewhere in this file (see the `decorate` grid
    // observer) plus the idempotent writes above, belt-and-suspenders.
    /* Round AM (speed): coalesce bursts. During page load dozens of modules
       write into the DOM one after another; scanning the whole 35k-node page
       after each tick cost ~0.35 s. Now it runs once per quiet 150 ms. */
    if(mo.__busy) return;
    mo.__busy = true;
    setTimeout(function(){ mo.__busy = false; if(currentTier) paintLockVeils(); }, 150);
  });
  mo.observe(document.body, { childList:true, subtree:true });

  /* ---------------- boot ---------------- */
  function init(){
    buildGate();

    adminTrigger = document.createElement('button');
    adminTrigger.id = 'spzAdminTrigger';
    adminTrigger.type = 'button';
    /* Round T: was a small trend-chart glyph, deliberately disguised as just
       another market/info icon rather than "this is a login button" -- she
       asked for the opposite now that it sits right next to the System
       Status trigger: a plain account/login glyph (head-and-shoulders in a
       frame) that reads clearly as sign-in, same stroke-only style as every
       other icon on the site (no fill, no emoji). */
    adminTrigger.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>';
    adminTrigger.title = Tt(TXT.adminTriggerTitle);
    adminTrigger.setAttribute('aria-label', Tt(TXT.adminTriggerTitle));
    adminTrigger.addEventListener('click', openGate);
    document.body.appendChild(adminTrigger);

    /* Tier is decided synchronously, right here — nobody waits on this.
       Default is always 'basic' (the whole site, minus Workbench); a
       still-fresh Full-Access session (<12h, sessionStorage only) upgrades
       it immediately. There is no password prompt standing between a
       visitor and the site. */
    var tier = 'basic';
    try {
      var raw = sessionStorage.getItem('spacez.auth');
      if(raw){
        var o = JSON.parse(raw);
        /* Round AA (#264): 'member' was removed from this accepted-tier list
           on purpose -- there has never actually been a password/code input
           that produces a real finishUnlock('member') anywhere in this
           file (grep confirms it; the Member pane only has LINE/Telegram/
           Facebook/Google buttons, no text field), so the only way
           sessionStorage.spacez.auth could ever legitimately contain
           tier:'member' was by someone hand-writing it in devtools -- a
           real bypass she specifically flagged, not a hypothetical one.
           Real member access already has its own, genuinely server-backed
           check (lineIsLinkedNow()/tgIsLinkedNow()/fbIsLinkedNow()/
           googleIsLinkedNow() in isLockedRoute() below), so dropping
           'member' here closes that forged-flag path for every real
           visitor with zero behavior change -- nobody was ever reaching
           it honestly in the first place. */
        if(o && (o.tier === 'full' || o.tier === 'editor') && o.t && (Date.now() - o.t) < 12 * 60 * 60 * 1000) tier = o.tier;
      }
    } catch(e){}
    applyTier(tier);
    maybeAutoOpenGate();
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__spzRepaintAuthGate = paint;
  if(window.repaint && window.repaint.push) window.repaint.push(paint);
})();
