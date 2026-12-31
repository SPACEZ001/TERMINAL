/* The view behind the glass, drawn live by the graphics chip, in three steps:
     1. the sky (a black hole, a sunrise or an aurora), with real light bending for the black hole: the path of every ray is worked out once
        and kept, so afterwards only the glowing gas has to be moved and the picture stays smooth
     2. a soft copy of it, for the frosted glass and the glow around bright things
     3. the picture itself: outside the panes the sharp sky, inside them the soft one, bent and split into colours at the rim like thick glass
   The light follows the market: M = share of stocks that rose today. No library. */
window.SPZ_SCENE = (() => {
  const V = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}', H = '#version 300 es\nprecision highp float;\n';
  const LIB = `
float dn(float a,float b,float x){return 1.-smoothstep(a,b,x);}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
float pn(vec2 p,float m){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float y0=mod(i.y,m),y1=mod(i.y+1.,m);return mix(mix(h(vec2(i.x,y0)),h(vec2(i.x+1.,y0)),f.x),mix(h(vec2(i.x,y1)),h(vec2(i.x+1.,y1)),f.x),f.y);}
vec3 stars(vec2 q){vec3 c=vec3(0);float fw=min(.02,.5*length(fwidth(q)));for(int k=0;k<3;k++){float s=20.+float(k)*21.;vec2 g=q*s+float(k)*17.3,i=floor(g),f=fract(g)-.5;float r=h(i+3.7);vec2 o=(vec2(h(i),h(i+9.1))-.5)*.7;float d=length(f-o),b=pow(r,11.)*1.8,w=.72+.28*sin(T*(.6+2.*h(i+5.))+r*40.);float rs=clamp(fw*s*1.9,.03,.16);c+=b*w*(dn(0.,rs,d)*1.5+.1*dn(0.,rs*3.2,d)*step(.95,r))*mix(vec3(.7,.82,1.),vec3(1.,.84,.66),h(i+2.2));}return c;}`;
  /* step 1a, black hole: follow every ray once. Kept: where it crosses the gas disk (distance, angle, how much it comes towards us), twice, and where it leaves to */
  const MAP = H + `uniform vec2 R,Z,C;uniform float G;uniform int Q;layout(location=0)out vec4 A0;layout(location=1)out vec4 A1;layout(location=2)out vec4 A2;
void main(){
  vec2 q=(vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R*Z-C)/(Z.y*G);q.y=-q.y;float ro_=-.2;q=mat2(cos(ro_),sin(ro_),-sin(ro_),cos(ro_))*q;
  vec3 p=vec3(0.,2.15,-25.),f=normalize(-p),r=normalize(cross(vec3(0,1,0),f)),u=cross(f,r),v=normalize(q.x*r+q.y*u+2.5*f);
  vec3 L=cross(p,v);float h2=dot(L,L),rm=99.;A0=A1=vec4(0);bool in_=false;int k=0;float st=Q>100?.085:.15;
  for(int i=0;i<230;i++){if(i>=Q)break;float r2=dot(p,p),l=sqrt(r2);rm=min(rm,l);if(l<1.01){in_=true;break;}if(l>27.&&dot(p,v)>0.)break;
    float dt=max(.025,st*l*(l<4.?.6:1.));v+=-1.5*h2*p/(r2*r2*l)*dt;vec3 a=p+v*dt;
    if(p.y*a.y<0.){vec3 x=mix(p,a,p.y/(p.y-a.y));float e=length(x.xz);if(e>2.3&&e<11.5){vec4 o=vec4(e,atan(x.z,x.x),1.+.6*dot(normalize(vec3(x.z,0.,-x.x)),normalize(v)),1.);if(k==0)A0=o;else if(k==1)A1=o;k++;}}
    p=a;}
  A2=vec4(normalize(v),in_?-1.:rm);}`;
  const SKY = H + `uniform vec2 R,Z,P,C;uniform float T,M,G,Y;uniform int S;uniform sampler2D U0,U1,U2;out vec4 O;` + LIB + `
/* glowing gas: threads that run round the hole, faster near it. Two copies take turns so they never wind up */
float gas(float e,float a){float w=4.5*pow(e,-1.5),tt=16.,s=0.;for(int k=0;k<2;k++){float t=mod(T+float(k)*tt*.5,tt),u=1.-abs(2.*t/tt-1.),y=(a+w*t)/6.28318+.5+float(k)*.37;
  float b=pn(vec2(e*2.1,y*7.),7.),c=pn(vec2(e*7.5+3.,y*11.),11.),d=pn(vec2(e*24.,y*9.),9.);s+=u*(.15+2.*b*b*b+1.35*c*c*b+.55*d*d*(.35+c));}return s;}
vec4 disk(vec4 x){float e=x.x,a=x.y,b=x.z;if(x.w<.5)return vec4(0);
  float de=smoothstep(2.45,3.05,e)*dn(5.2,11.2,e)*pow(3.1/e,1.15),g=gas(e,a),hot=0.;
  for(int i=0;i<8;i++){float f=float(i),r=2.95+.55*f+.2*sin(f*4.),an=f*2.39-4.5*pow(r,-1.5)*T,l=mod(a-an+628.318,6.28318);hot+=exp(-pow((e-r)*(6.5-.35*f),2.))*(exp(-l*1.9)+exp(-(6.28318-l)*22.))*(1.-.06*f);}
  float br=pow(b,2.7);vec3 c=mix(vec3(1.,.9,.74),vec3(1.,.5,.17),smoothstep(2.7,5.4,e));c=mix(c,vec3(.86,.16,.06),smoothstep(5.,10.5,e));c=mix(c,c*vec3(.86,.96,1.25),clamp(br-1.,0.,1.)*.55);
  c=mix(c*vec3(1.05,.42,.3),c,smoothstep(.12,.5,M));
  return vec4(c*de*(pow(g,1.35)*.85+hot*4.6)*br*mix(.5,1.08,M),clamp(de*(g*1.5+hot),0.,1.));}
vec3 hole(vec2 px,vec2 uv){
  vec4 a=texture(U0,uv),b=texture(U1,uv),z=texture(U2,uv);vec3 c=vec3(0);vec2 q=(px-C)/(Z.y*G);float th=atan(q.y,q.x),l=length(q);
  if(z.w>0.){float w=T*.004;vec3 v=z.xyz;v.xz=mat2(cos(w),sin(w),-sin(w),cos(w))*v.xz;vec2 s=v.xy/(1.+abs(v.z))*1.75;float bd=exp(-pow((s.y*.9+s.x*.45+.06)*3.,2.));
    vec2 jx=dFdx(s),jy=dFdy(s);float cal=smoothstep(.03,.3,abs(jx.x*jy.y-jx.y*jy.x)/max(1e-9,max(dot(jx,jx),dot(jy,jy))));c=stars(s)*cal*(.7+.9*bd)+vec3(.006,.007,.016)+(vec3(.05,.032,.075)*bd+vec3(.012,.016,.04))*pow(fb(s*3.2+2.),2.)*2.2;
    float ring=exp(-max(z.w-1.5,0.)*15.);c+=ring*mix(vec3(1.,.72,.42),vec3(1.,.93,.84),M)*(.5+2.6*pow(max(0.,cos(th-T*1.05)),18.)+1.2*pow(max(0.,cos(th-T*1.05+2.7)),10.))*mix(.7,1.2,M);}
  vec4 d1=disk(a),d2=disk(b);c=(c*(1.-d2.w)+d2.rgb*.95)*(1.-d1.w*.94)+d1.rgb;
  c+=vec3(1.,.62,.32)*mix(.035,.09,M)*exp(-l*4.2)*(1.+.12*sin(T*.7))*(z.w>0.?1.:.16);
  return c;}
vec3 dawn(vec2 px){
  vec2 q=(px-vec2(C.x,Y))/Z.y;q.y=-q.y;q+=P*vec2(.012,.006);float Rr=2.6,D=length(q-vec2(-.18,-Rr))-Rr;
  float sx=0.,ly=-Rr+sqrt(Rr*Rr-.0324);vec2 sun=vec2(sx,ly+mix(-.05,.075,M));float s=length(q-sun),pw=mix(.34,1.32,M);
  vec3 hot=mix(vec3(1.,.27,.15),vec3(1.,.62,.32),M),rose=mix(vec3(.62,.12,.2),vec3(.84,.32,.36),M);
  float g=exp(-s*2.5),w=exp(-s*1.05),al=smoothstep(-.0016,.0016,D);vec3 c=vec3(.008,.011,.03)+vec3(.05,.035,.1)*pow(fb(q*2.2+3.),2.)*.9,sk;
  {float d=max(D,0.);c+=stars(q+P*.01)*smoothstep(0.,.13,d)*(1.-.8*g);
   c+=pw*exp(-d*36.)*mix(mix(vec3(.62,.07,.12),vec3(.12,.32,1.),smoothstep(.12,.55,M))*.7,hot*2.2,g);
   c+=pw*exp(-d*7.5)*mix(mix(vec3(.2,.02,.06),vec3(.04,.1,.36),smoothstep(.1,.5,M)),rose,w)*(.3+1.1*w);c+=pw*exp(-d*2.4)*w*vec3(.16,.09,.2);
   float ra=atan(q.y-sun.y,q.x-sun.x);c+=pw*hot*.11*w*pow(n2(vec2(ra*7.,T*.12)),2.)*smoothstep(0.,.05,d);
   c+=pw*(dn(.026,.031,s)*vec3(4.2,3.4,2.5)+hot*.0065/(s*s+.0036)*.6);sk=c;}
  if(al<1.){float d=min(D,0.),t=fb(vec2(q.x*5.+T*.012,(q.y-d)*9.));
   c=vec3(.004,.006,.014)+pw*exp(d*30.)*mix(vec3(.05,.12,.4),hot*1.25,g)*(.55+.7*t)+pw*exp(d*8.)*w*w*rose*.4*(.35+t);
   vec2 cg=vec2(q.x*150.,d*330.),ci=floor(cg),cf=fract(cg)-.5;float cr=h(ci+1.7),ct=dn(0.,.34,length(cf-(vec2(h(ci+4.),h(ci+8.))-.5)*.75))*smoothstep(.52,1.,cr)*smoothstep(.5,.68,fb(vec2(q.x*6.,d*11.)+2.));c+=ct*vec3(1.,.7,.34)*1.3*(.75+.25*sin(T*2.+cr*90.))*dn(-.05,-.012,d)*(1.-g);}
  c=mix(c,sk,al);c+=pw*hot*.32*exp(-abs(q.y-sun.y)*44.)*exp(-abs(q.x-sun.x)*2.2);return c;}
vec3 aur(vec2 px){
  vec2 q=(px-vec2(C.x,Y))/Z.y;q.y=-q.y;q+=P*vec2(.012,.004);float ref=1.;vec2 o=q;if(q.y<0.){q.y=-q.y*1.15;q.x+=.018*(n2(vec2(q.x*3.,q.y*34.+T*.7))-.5)+.01*(n2(vec2(q.x*9.,q.y*90.-T*.9))-.5);ref=.45;}
  float rid=.018+.075*fb(vec2(q.x*2.1+4.,1.))+.02*fb(vec2(q.x*13.,4.));
  vec3 c=mix(vec3(.015,.045,.08),vec3(.006,.01,.03),smoothstep(0.,.5,q.y))+stars(q)*(ref<1.?.12:1.),lo=mix(vec3(1.,.2,.28),vec3(.16,1.,.56),smoothstep(.25,.6,M)),hi=mix(vec3(.5,.1,.5),vec3(.48,.26,1.),M);
  for(int k=0;k<3;k++){float z=float(k),x=q.x*(1.25+.35*z)+z*2.3,b=.045+.05*z+.055*sin(x*1.9+T*.09+z)+.12*(fb(vec2(x*1.4,T*.05+z*7.))-.5),d=q.y-b,
    ray=.42+.58*n2(vec2(x*30.+4.*n2(vec2(x*3.,T*.14)),T*.3+z)),i=(d>0.?exp(-d*(6.5+z)):exp(d*40.))*ray*(.5+.9*n2(vec2(x*1.7-T*.09,z)));c+=ref*i*mix(lo,hi,clamp(d*4.6,0.,1.))*(.72-.14*z)*mix(.7,1.3,M);}
  if(q.y<rid)c=mix(vec3(.003,.006,.012),c,.06);if(o.y<0.)c+=vec3(0.,.01,.017);return c;}
void main(){vec2 uv=gl_FragCoord.xy/R,px=vec2(uv.x,1.-uv.y)*Z;vec3 c=S==1?hole(px,uv):S==2?aur(px):dawn(px);O=vec4(min(c,vec3(24.)),1);}`;
  const SOFT = H + `uniform vec2 R,D;uniform sampler2D I;out vec4 O;void main(){vec2 u=gl_FragCoord.xy/R;vec3 c=texture(I,u).rgb*.2;float w=.2;for(int i=1;i<6;i++){float f=float(i),g=.2*exp(-f*f*.09);c+=g*(min(texture(I,u+D*f*1.5).rgb,vec3(6.))+min(texture(I,u-D*f*1.5).rgb,vec3(6.)));w+=2.*g;}O=vec4(c/w,1);}`;
  const FIN = H + `uniform vec2 R,Z,Mo;uniform float T,Op,K,Zen;uniform int N;uniform vec4 B[4];uniform vec2 E[4];uniform vec3 Ac;uniform sampler2D A,F;out vec4 O;
float rr(vec2 p,vec4 b,float r){vec2 e=.5*b.zw,a=abs(p-b.xy-e)-e+r;return length(max(a,0.))+min(max(a.x,a.y),0.)-r;}
float sd(vec2 p){float d=1e4;for(int i=0;i<4;i++){if(i>=N)break;float x=rr(p,B[i],E[i].x)+(1.-E[i].y)*36.;if(i==0){d=x;continue;}float k=max(K-abs(d-x),0.)/K;d=min(d,x)-k*k*K*.25;}return d;}
vec3 big(vec2 u){return texture(F,u).rgb;}
float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  vec2 px=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R*Z,uv=vec2(px.x,Z.y-px.y)/Z;float d=N>0?sd(px):1e4;
  vec3 sh=texture(A,uv).rgb,so=big(uv),o=sh+so*.42;o*=1.-.42*exp(-max(d,0.)/20.)*step(d,900.);
  vec3 c=o;
  if(d<1.){vec2 n=vec2(sd(px+vec2(1.,0.))-sd(px-vec2(1.,0.)),sd(px+vec2(0.,1.))-sd(px-vec2(0.,1.)));n/=max(length(n),1e-4);
    float k=clamp(1.+d/30.,0.,1.),b=k*k*k;vec2 f=vec2(n.x,-n.y)*b*58./Z;
    vec3 cl=vec3(texture(A,uv+f*.86).r,texture(A,uv+f).g,texture(A,uv+f*1.16).b),g=mix(big(uv+f*.6)*.85,cl*1.05,b*.8);
    float l=dot(g,vec3(.3,.5,.2));g*=1./(1.+l*mix(2.1,.35,b));g=g*mix(.62,1.,b)+vec3(.0125,.0135,.021)*(1.-b*.5);
    vec2 ld=normalize(vec2(-.5,-.86));float li=pow(abs(dot(n,ld)),2.5),rim=smoothstep(-1.9,-.6,d),mo=length(px-Mo);
    g+=(rim*(.1+.62*li)+.05*smoothstep(1.6,0.,abs(d+5.))*(.3+li))*mix(vec3(1.),Ac,.45);
    g+=Ac*(rim*.95*exp(-mo/120.)+.03*exp(-mo*mo/52000.));
    g+=.02*Ac*exp(-max(px.y-B[0].y,0.)/170.);
    c=mix(g,o,smoothstep(-.5,.7,d));}
  c=1.-exp(-c*1.45);c=pow(c,vec3(.86));c=mix(c,c*c*(3.-2.*c),.35);c*=Op*(1.-.22*pow(length((px/Z-.5)*vec2(1.1,1.)),2.)*Zen);c+=(hh(gl_FragCoord.xy+fract(T)*91.)-.5)/170.;O=vec4(c,1);}`;
  const el = document.getElementById('sky'), KEYS = { dawn: 0, hole: 1, aurora: 2 }, AC = { dawn: [1, .78, .6], hole: [1, .82, .58], aurora: [.6, 1, .84] };
  let gl = null, PR = {}, FB = {}, hdr = false, on = false, mode = 0, raf = 0, last = 0, q = 1, slow = 0, cnt = 0, M = .5, goal = .5, open = 0, clock = 12, busy = 0, P = [0, 0], G = [0, 0], Mo = [-999, -999], mapKey = '', big = 0, K = 1, fixed = 0, tiny = 0;
  const cam = { x: 900, y: 150, z: 1, h: 200 }, to = { x: 900, y: 150, z: 1, h: 200 }, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const base = () => (innerWidth < 760 ? Math.min(1.5, devicePixelRatio) * .72 : Math.min(1.35, devicePixelRatio || 1));
  let PANES = () => [];
  function init() {
    if (gl) return true;
    try { gl = el.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
    if (!gl) return false;
    hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    if (!hdr) { gl = null; return false; }                      // too old for this sky: the page shows a still picture
    const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = f => { const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, V)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, k); } return { p, u }; };
    try { PR = { map: pr(MAP), sky: pr(SKY), soft: pr(SOFT), fin: pr(FIN) }; } catch (e) { console.warn('scene', e.message); gl = null; return false; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    el.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); gl = null; FB = {}; el.classList.remove('on'); });
    return true;
  }
  function fb(name, w, h, n, near) {          // a picture to draw into; made again when its size changes
    let f = FB[name]; if (f && f.w === w && f.h === h) return f;
    if (f) { f.t.forEach(t => gl.deleteTexture(t)); gl.deleteFramebuffer(f.f); }
    f = FB[name] = { w, h, f: gl.createFramebuffer(), t: [] }; gl.bindFramebuffer(gl.FRAMEBUFFER, f.f);
    for (let i = 0; i < n; i++) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); const F = near ? gl.NEAREST : gl.LINEAR; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, F); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, F); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); f.t.push(t); }
    gl.drawBuffers(f.t.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f;
  }
  const bind = (f, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f ? f.f : null); gl.viewport(0, 0, w, h); }, tex = (u, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, i); }, tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  function draw(o) {
    o = o || {};
    const Zx = o.w || innerWidth, Zy = o.h || innerHeight, mv = Math.abs(cam.x - to.x) + Math.abs(cam.y - to.y) > .4 || Math.abs(cam.z - to.z) > .002, s = o.q || (mv && mode === 1 ? Math.min(q, .55) : q), w = Math.max(8, Math.round(Zx * s)), hh = Math.max(8, Math.round(Zy * s));
    const cq = o.w ? 1 : Math.min(2, devicePixelRatio || 1) * (tiny ? .6 : 1), cw = Math.round(Zx * cq), ch = Math.round(Zy * cq);
    if (el.width !== cw || el.height !== ch) { el.width = cw; el.height = ch; }
    const c = o.cam || cam;
    if (mode === 1) {
      const key = [w, hh, c.x.toFixed(1), c.y.toFixed(1), c.z.toFixed(3), Zx, Zy].join();
      if (key !== mapKey) { mapKey = key; const f = fb('map', w, hh, 3, true); bind(f, w, hh); const u = PR.map.u; gl.useProgram(PR.map.p); gl.uniform2f(u.R, w, hh); gl.uniform2f(u.Z, Zx, Zy); gl.uniform2f(u.C, c.x, c.y); gl.uniform1f(u.G, c.z); gl.uniform1i(u.Q, mv && !o.w ? 90 : 210); tri(); }
    }
    const a = fb('sky', w, hh, 1), u = PR.sky.u; bind(a, w, hh); gl.useProgram(PR.sky.p); gl.uniform2f(u.R, w, hh); gl.uniform2f(u.Z, Zx, Zy); gl.uniform2f(u.P, P[0], P[1]); gl.uniform2f(u.C, c.x, c.y); gl.uniform1f(u.T, clock); gl.uniform1f(u.M, M); gl.uniform1f(u.G, c.z); gl.uniform1f(u.Y, c.h); gl.uniform1i(u.S, mode);
    const m = FB.map; if (m) { tex(u.U0, 0, m.t[0]); tex(u.U1, 1, m.t[1]); tex(u.U2, 2, m.t[2]); } else [u.U0, u.U1, u.U2].forEach((x, i) => gl.uniform1i(x, i + 4)); tri();
    const bw = Math.max(8, Math.round(Zx / 6)), bh = Math.max(8, Math.round(Zy / 6)); let src = a.t[0]; gl.useProgram(PR.soft.p); const v = PR.soft.u;
    [['s1', 1, 0, .8], ['s2', 0, 1, .8], ['s1b', 1, 0, 1.7], ['s2b', 0, 1, 1.7]].forEach(k => { const f = fb(k[0], bw, bh, 1); bind(f, bw, bh); gl.uniform2f(v.R, bw, bh); gl.uniform2f(v.D, k[1] * k[3] / bw, k[2] * k[3] / bh); tex(v.I, 0, src); tri(); src = f.t[0]; });
    const B = o.w ? [] : PANES(), x = PR.fin.u; bind(null, cw, ch); gl.useProgram(PR.fin.p); gl.uniform2f(x.R, cw, ch); gl.uniform2f(x.Z, Zx, Zy); gl.uniform2f(x.Mo, Mo[0], Mo[1]); gl.uniform1f(x.T, clock); gl.uniform1f(x.Op, o.w ? 1 : open); gl.uniform1f(x.K, K); gl.uniform1f(x.Zen, 1); gl.uniform1i(x.N, B.length); gl.uniform3fv(x.Ac, AC[Object.keys(KEYS)[mode]]);
    const b4 = new Float32Array(16), e4 = new Float32Array(8); B.forEach((r, i) => { b4.set([r.x, r.y, r.w, r.h], i * 4); e4.set([r.r, r.a], i * 2); }); gl.uniform4fv(x.B, b4); gl.uniform2fv(x.E, e4); tex(x.A, 0, a.t[0]); tex(x.F, 1, src); tri();
  }
  function loop(t) {
    raf = requestAnimationFrame(loop);
    const d = t - last, fast = t < busy; if (!fast && d < (tiny ? 60 : 24)) return;       // calm sky: about 30 to 40 pictures a second; while something moves: every one
    last = t; const s = Math.min(.1, d / 1000); clock += s; const e = 1 - Math.exp(-s * 3.4);
    open += (1 - open) * Math.min(1, s * 2.4); M += (goal - M) * Math.min(1, s * 1.7); P[0] += (G[0] - P[0]) * .06; P[1] += (G[1] - P[1]) * .06; K += ((fast ? 64 : 1) - K) * Math.min(1, s * 7);
    ['x', 'y', 'z', 'h'].forEach(k => { cam[k] += (to[k] - cam[k]) * e; if (Math.abs(to[k] - cam[k]) < (k === 'z' ? .002 : .35)) cam[k] = to[k]; });
    draw();
    if (d < 400 && !fast && !fixed) { slow += d; if (++cnt === 36) { const a = slow / cnt; cnt = slow = 0; if (a > 58) { if (q > .38) q *= .76; else tiny = 1; } } }   // too heavy: fewer dots, never a stop
  }
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  function run() { if (raf || !on || document.hidden) return; if (calm) { open = 1; M = goal; K = 1; Object.assign(cam, to); draw(); return; } last = performance.now(); raf = requestAnimationFrame(loop); }
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : run()));
  addEventListener('resize', () => { if (on && !raf) { Object.assign(cam, to); draw(); } });
  addEventListener('pointermove', e => { G = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; Mo = [e.clientX, e.clientY]; }, { passive: true });
  return {
    set(k) { if (!(k in KEYS)) { on = false; stop(); el.classList.remove('on'); return true; } if (!init()) return false; const n = KEYS[k]; if (n !== mode || !on) { mode = n; mapKey = ''; if (!fixed) q = base(); tiny = 0; cnt = slow = 0; open = on ? .12 : 0; } on = true; el.classList.add('on'); run(); if (!raf) draw(); return true; },
    market(v, now) { goal = Math.min(1, Math.max(0, v)); if (now) M = goal; if (on && !raf) { M = goal; draw(); } },
    look(o, now) { Object.assign(to, o); if (now || calm) Object.assign(cam, to); if (typeof now === 'object' && now) Object.assign(cam, now); if (on && !raf && !document.hidden) { if (calm) draw(); else run(); } },
    stir(ms) { busy = performance.now() + (ms || 900); if (on && !raf && calm) requestAnimationFrame(() => draw()); },
    panes(f) { PANES = f; },
    still(k, m, t, W, Hh, c, qq) { stop(); if (!init()) return null; const s = [mode, M, clock]; mode = KEYS[k]; M = m; clock = t || 20; mapKey = ''; draw({ w: W, h: Hh, q: qq || 1, cam: c }); const u = el.toDataURL('image/jpeg', .86); [mode, M, clock] = s; mapKey = ''; if (on) run(); return u; },
    get info() { return { on, mode, q, tiny, M, K, cam: Object.assign({}, cam), panes: PANES() }; }, fix(v) { q = v; fixed = 1; }
  };
})();
