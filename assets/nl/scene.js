/* The view behind the glass, drawn live by the graphics chip, in three steps:
     1. the sky (a black hole, a sunrise, a nebula, a ringed planet or a galaxy), with real light bending for the black hole: the path of every ray is worked out once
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
  const MAP = H + `uniform vec2 R,Z,C;uniform float G,Hh;uniform int Q;layout(location=0)out vec4 A0;layout(location=1)out vec4 A1;layout(location=2)out vec4 A2;
void main(){
  vec2 q=(vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R*Z-C)/(Hh*G);q.y=-q.y;float ro_=-.2;q=mat2(cos(ro_),sin(ro_),-sin(ro_),cos(ro_))*q;
  vec3 p=vec3(0.,2.15,-25.),f=normalize(-p),r=normalize(cross(vec3(0,1,0),f)),u=cross(f,r),v=normalize(q.x*r+q.y*u+2.5*f);
  vec3 L=cross(p,v);float h2=dot(L,L),rm=99.;A0=A1=vec4(0);bool in_=false;int k=0;float st=Q>100?.085:.15;
  for(int i=0;i<230;i++){if(i>=Q)break;float r2=dot(p,p),l=sqrt(r2);rm=min(rm,l);if(l<1.01){in_=true;break;}if(l>27.&&dot(p,v)>0.)break;
    float dt=max(.025,st*l*(l<4.?.6:1.));v+=-1.5*h2*p/(r2*r2*l)*dt;vec3 a=p+v*dt;
    if(p.y*a.y<0.){vec3 x=mix(p,a,p.y/(p.y-a.y));float e=length(x.xz);if(e>2.3&&e<11.5){vec4 o=vec4(e,atan(x.z,x.x),1.+.6*dot(normalize(vec3(x.z,0.,-x.x)),normalize(v)),1.);if(k==0)A0=o;else if(k==1)A1=o;k++;}}
    p=a;}
  A2=vec4(normalize(v),in_?-1.:rm);}`;
  const SKY = H + `uniform vec2 R,Z,P,C;uniform float T,M,G,Y;uniform int S;uniform vec4 Wn;uniform sampler2D U0,U1,U2;out vec4 O;` + LIB + `
/* glowing gas: threads that run round the hole, faster near it. Two copies take turns so they never wind up */
float gas(float e,float a){float w=4.5*pow(e,-1.5),tt=16.,s=0.;for(int k=0;k<2;k++){float t=mod(T+float(k)*tt*.5,tt),u=1.-abs(2.*t/tt-1.),y=(a+w*t)/6.28318+.5+float(k)*.37;
  float b=pn(vec2(e*2.1,y*7.),7.),c=pn(vec2(e*7.5+3.,y*11.),11.),d=pn(vec2(e*24.,y*9.),9.);s+=u*(.15+2.*b*b*b+1.35*c*c*b+.55*d*d*(.35+c));}return s;}
vec4 disk(vec4 x){float e=x.x,a=x.y,b=x.z;if(x.w<.5)return vec4(0);
  float de=smoothstep(2.45,3.05,e)*dn(5.2,11.2,e)*pow(3.1/e,1.15),g=gas(e,a),hot=0.;
  for(int i=0;i<8;i++){float f=float(i),r=2.95+.55*f+.2*sin(f*4.),an=f*2.39-4.5*pow(r,-1.5)*T,l=mod(a-an+628.318,6.28318);hot+=exp(-pow((e-r)*(6.5-.35*f),2.))*(exp(-l*1.9)+exp(-(6.28318-l)*22.))*(1.-.06*f);}
  float br=pow(b,2.7);vec3 c=mix(vec3(1.,.9,.74),vec3(1.,.5,.17),smoothstep(2.7,5.4,e));c=mix(c,vec3(.86,.16,.06),smoothstep(5.,10.5,e));c=mix(c,c*vec3(.86,.96,1.25),clamp(br-1.,0.,1.)*.55);
  c=mix(c*vec3(1.05,.42,.3),c,smoothstep(.12,.5,M));
  return vec4(c*de*(pow(g,1.35)*.85+hot*4.6)*br*mix(.5,1.08,M),clamp(de*(g*1.5+hot),0.,1.));}
vec3 hole(vec2 px){vec2 uv=(gl_FragCoord.xy+Wn.xy)/Wn.zw;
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
void main(){vec2 uv=gl_FragCoord.xy/R,px=vec2(uv.x,1.-uv.y)*Z;vec3 c=S==1?hole(px):dawn(px);O=vec4(min(c,vec3(24.)),1);}`;

  /* three more places (31 Dec 2026, in place of the aurora and the stills). The nebula is worked out once into a big plate (a few strips per picture) and then only breathes. */
  const TOP = H + `uniform vec2 R,Z,P,C;uniform float T,M,G;out vec4 O;` + LIB + `
vec2 rel(){vec2 px=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R*Z;return vec2(px.x-C.x,C.y-px.y)/Z.y+P*vec2(.006,.004);}`;
  const PLATE = H + `uniform vec2 R;uniform vec4 W;out vec4 O;` + LIB.replace('sin(T*', 'sin(0.*') + `
float f8(vec2 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
float rg(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){float v=1.-abs(2.*n2(p)-1.);s+=a*v*v;p=mat2(1.6,1.2,-1.2,1.6)*p+3.3;a*=.5;}return s;}
vec4 fld(vec2 p){p*=1.25;vec2 q=vec2(f8(p),f8(p+vec2(5.2,1.3))),r=vec2(f8(p+2.6*q+vec2(1.7,9.2)),f8(p+2.6*q+vec2(8.3,2.8)));float f=f8(p+2.4*r);return vec4(f,rg(p*1.5+2.2*r+3.),length(q-.5),r.x);}
void main(){vec2 S1=vec2(.245,.095),p=S1+W.xy+gl_FragCoord.xy/R*W.zw;vec2 C=S1+vec2(-.07,-.05);vec4 f=fld(p);vec2 ts=S1-p;float ls=length(ts);vec2 u=ts/max(ls,.001);float e=.007;vec4 f1=fld(p+u*e),f2=fld(p+vec2(-u.y,u.x)*e);float gr=(f.x*.75+f.y*.35)-(f1.x*.75+f1.y*.35),g2=f.x-f2.x;
  float l=length((p-C)*vec2(.78,1.12)),wl=l+.42*(f.x-.5)+.16*(f.y-.4),m=smoothstep(.10,.34,wl),deep=smoothstep(.42,.95,wl),lit=clamp(gr*16.+.28,0.,1.7),fall=1./(1.+ls*ls*13.);
  vec3 c=mix(vec3(.06,.44,.50),vec3(.18,.36,.92),smoothstep(.35,.62,f.w))*(1.-.72*m)*(.12+1.35*pow(f.x,1.6))*exp(-l*2.1)*.95;c+=vec3(.45,.75,1.1)*exp(-ls*7.)*.32*(.4+f.x);
  vec3 wa=mix(vec3(.62,.10,.20),vec3(1.15,.50,.22),smoothstep(.36,.66,f.x+.22*lit));wa=mix(wa,vec3(.42,.16,.62),smoothstep(.55,.32,f.w)*.75);c+=wa*m*(lit*lit*1.15*(fall+.05)+.085*(1.-.6*deep))*(.4+1.1*f.y);c+=vec3(1.5,1.05,.66)*m*pow(lit,4.)*fall*fall*.42*smoothstep(.2,.6,f.y);
  float du=smoothstep(.50,.74,f.y*.62+f.x*.52)*m*(1.-.5*clamp(lit-.5,0.,1.));c*=1.-.86*du;c+=vec3(.012,.05,.075)*exp(-ls*1.3)*(1.-du);c*=mix(1.,.62,deep);c+=wa*pow(max(g2*9.,0.),2.)*m*fall*.4;O=vec4(max(c,0.),clamp(1.-m*(.35+.75*du+.35*f.x),0.,1.));}`;
  const NEB = TOP + `uniform sampler2D U0;uniform vec4 W;
vec3 st(vec2 q,float s,float k,float g2){vec2 g=q*s,i=floor(g),f=fract(g)-.5;float r=h(i+3.7);vec2 o=(vec2(h(i),h(i+9.1))-.5)*.7,e=(f-o)/s*Z.y;float d=length(e),b=smoothstep(1.-k,1.,r);vec3 c=mix(vec3(.6,.8,1.3),vec3(1.3,.8,.55),h(i+2.2))*b*b*(.78+.22*sin(T*(.6+1.8*h(i+5.))+r*50.));return c*(exp(-d*d*.9)*1.8+exp(-d*.55)*.16*b+g2*b*(exp(-abs(e.x)*1.6-abs(e.y)*.14)+exp(-abs(e.y)*1.6-abs(e.x)*.14))*.5);}
void main(){vec2 p=rel(),q=p/mix(1.,1.15,G);float br=1.+.03*sin(T*.09);vec2 fl=vec2(fb(p*2.3+vec2(T*.02,0.)),fb(p*2.3+vec2(5.,-T*.02)))-.5;vec4 a=texture(U0,(q/br-W.xy)/W.zw+fl*.012);
  float pu=(.9+.14*sin(T*.37)+.05*sin(T*.9+1.))*mix(.62,1.12,M),t=a.a;vec3 c=mix(a.rgb*vec3(1.25,.62,.6),a.rgb,smoothstep(.1,.5,M))*pu*1.25;
  c+=(st(p+vec2(T*.0006,0.),30.,.05,1.)+st(p+vec2(T*.0009,4.),62.,.10,0.)+st(p+vec2(T*.0012,8.),120.,.16,0.)*.6)*(.08+.92*t*t)+vec3(.012,.012,.035)*t;
  float l=length(p);vec3 sc=mix(vec3(1.6,.8,.6),vec3(1.1,1.35,1.7),smoothstep(.1,.55,M));c+=sc*(exp(-l*330.)*7.+exp(-l*52.)*.55+(exp(-abs(p.x)*420.-abs(p.y)*17.)+exp(-abs(p.y)*420.-abs(p.x)*17.))*1.2)*pu;O=vec4(min(c,vec3(20.)),1.);}`;
  const RING = TOP + `
float bd(float x){return .55*n2(vec2(x,1.))+.3*n2(vec2(x*2.7,5.))+.15*n2(vec2(x*7.3,9.));}
vec4 rg(vec2 v){float r=length(vec2(v.x,v.y/.21)),d=smoothstep(1.24,1.3,r)*dn(2.2,2.3,r)*(1.-.85*smoothstep(1.79,1.8,r)*dn(1.86,1.875,r))*(1.-.6*smoothstep(2.09,2.1,r)*dn(2.115,2.125,r)),b=bd(r*38.);d*=.22+1.05*b*b+.25*bd(r*150.);return vec4(r,d,b,0.);}
void main(){vec2 p=rel();float Rp=.31*G,k=Rp/.6;vec2 S=normalize(vec2(-.74,.68)),u=p/Rp;float l=length(u),a=-.30;vec2 v=vec2(cos(a)*u.x+sin(a)*u.y,-sin(a)*u.x+cos(a)*u.y);
  vec2 sp=S*Rp*(1.004+.006*sin(T*.21));float sd=length(p-sp)/k,al=l>0.?dot(u/l,S):0.,pw=mix(.55,1.15,M);vec3 c=stars(p*.9+vec2(T*.0011,0.))*smoothstep(1.,1.02,l)*(.55+.45*smoothstep(.2,.7,sd));c+=(vec3(.014,.022,.05)+vec3(.05,.02,.07)*smoothstep(.5,-.3,p.x))*pow(fb(p*2.1+4.),2.)*2.;
  float rim=pow(max(0.,al*.5+.5),7.);vec3 at=mix(mix(vec3(1.,.25,.2),vec3(.12,.42,1.1),smoothstep(.1,.5,M)),vec3(1.25,.72,.4),pow(max(al,0.),26.));if(l>1.)c+=pw*at*rim*(exp(-(l-1.)*46.)*1.9+exp(-(l-1.)*11.)*.34);
  if(l<1.){float z=sqrt(1.-l*l);vec3 n=vec3(u,z),L=normalize(vec3(S,-.12));float lt=max(0.,dot(n,L)),lat=v.y+.05*sin(v.x*3.),b1=fb(vec2(lat*8.5,atan(v.x,z)*.55+T*.006)),b2=n2(vec2(lat*31.,3.));vec3 g=mix(vec3(.07,.26,.46),vec3(.56,.68,.78),b1);g=mix(g,vec3(.92,.70,.48),smoothstep(.52,.82,b1)*.7);g*=.72+.45*b2;
    c=pw*(g*(pow(lt,.8)*1.7+.016)+at*rim*(exp(-(1.-l)*30.)*1.5+exp(-(1.-l)*8.)*.32));vec2 w=vec2(v.x+.06,v.y+.12);c*=1.-.55*rg(w*1.02).y*step(0.,v.y)*lt;c+=vec3(.02,.05,.1)*pow(1.-z,2.);}
  vec4 q=rg(v);float fr=step(v.y,0.),vis=l<1.?fr:1.,shd=1.-.9*smoothstep(-.3,.25,(l>0.?dot(u/l,-S):0.)-.35)*dn(.90,1.04,abs(u.x*S.y-u.y*S.x))*dn(1.25,1.95,l),gl=.42+1.3*exp(-sd*2.1)+3.*exp(-sd*9.),ga=atan(v.y/.21,v.x)+T*.05*pow(q.x,-1.5),spk=pow(h(floor(vec2(q.x*240.,ga*190.))),42.)*2.6;
  vec3 rc=mix(vec3(.62,.74,.95),vec3(1.05,.84,.62),q.z)*gl*shd*pw;c=mix(c,rc*(.55+.6*q.z),q.y*vis*.86);c+=spk*q.y*vis*gl*shd*vec3(1.,.95,.85)*pw;
  vec2 mo=vec2(-2.9+.04*sin(T*.02),1.05+.03*cos(T*.03))*Rp,e2=p-mo;float mr=.075*Rp,ml=length(e2)/mr;if(ml<1.){vec2 kk=e2/mr;float mz=sqrt(1.-ml*ml);vec3 L2=normalize(vec3(normalize(sp-mo),.25));c=vec3(.82,.84,.9)*pow(max(0.,dot(vec3(kk,mz),L2)),.7)*(.7+.5*n2(kk*4.))*1.1+.006;}
  float fl=(.94+.06*sin(T*1.3))*pw;c+=fl*(vec3(1.5,1.2,.92)*exp(-sd*70.)*6.+vec3(1.3,.82,.45)*exp(-sd*13.)*.75+vec3(.9,.5,.3)*exp(-sd*3.6)*.13);vec2 e=(p-sp)/k;c+=fl*vec3(1.1,.8,.55)*(exp(-abs(e.y)*230.-abs(e.x)*3.4)*.75+exp(-abs(e.x)*330.-abs(e.y)*8.)*.5);
  O=vec4(min(c,vec3(20.)),1.);}`;
  const GALA = TOP + `
mat2 ro(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float gs(vec2 q,float s,float k){vec2 g=q*s,i=floor(g),f=fract(g)-.5;float r=h(i+3.7);vec2 o=(vec2(h(i),h(i+9.1))-.5)*.7;float d=length(f-o),b=smoothstep(1.-k,1.,r);return b*b*dn(0.,.22,d)*(.7+.3*sin(T*(.8+2.*h(i+5.))+r*50.));}
vec3 gx(vec2 d,float rm,float sq,float an,float sg,vec3 kc,float gr){d=ro(-an)*d;d.y/=sq;float R0=length(d),r=R0/rm,th=atan(d.y,d.x),w=sg*2.35*log(r*20.+1.)-sg*T*.02;float s=cos(2.*(th-w)),s2=cos(2.*(th-w)-.75),n=fb(d/rm*3.4+sg*3.),n4=fb(d/rm*11.+n*2.),dl=smoothstep(.35,.95,s2)*smoothstep(.3,.62,n4+.18*n);
  float arm=pow(.5+.5*s,3.);vec3 c=vec3(1.3,.92,.6)*(exp(-r*17.)*3.4+exp(-r*5.2)*.62);c+=mix(vec3(1.05,.8,.62),kc,smoothstep(.06,.42,r))*exp(-r*1.85)*(.2+1.6*arm)*(.22+1.5*n*n4*1.7)*smoothstep(1.35,.55,r);c*=1.-.74*dl*smoothstep(.05,.2,r)*smoothstep(1.1,.5,r);
  c+=vec3(1.5,.32,.55)*pow(arm,2.)*smoothstep(.62,.85,n4)*exp(-r*1.5)*1.2*smoothstep(.12,.3,r)*smoothstep(.95,.6,r);
  vec2 q=ro(sg*T*.012)*d/rm;c+=gr*mix(vec3(1.2,.95,.75),vec3(.75,.88,1.35),smoothstep(.1,.5,r))*(gs(q,46.,.30)*.9+gs(q+3.,88.,.42)*.7)*(arm*1.3+.18)*exp(-r*1.7)*smoothstep(1.3,.7,r)*2.2;return c;}
void main(){vec2 p=rel();float k=G,pw=mix(.6,1.2,M);vec3 bl=mix(vec3(.95,.32,.4),vec3(.34,.5,1.25),smoothstep(.12,.52,M));vec3 c=stars(p*.85+vec2(3.+T*.0006,1.))*.8;c+=vec3(.022,.02,.055)*pow(fb(p*1.8+2.),2.)*2.6;
  c+=pw*gx(p,.92*k,.40,-.34,1.,bl,1.)+pw*.8*gx(p-vec2(1.02,.30)*k,.20*k,.62,.95,-1.,vec3(.55,.36,.95),0.);
  c+=vec3(1.,.8,.55)*pw*.05*exp(-length(p)*4.5/k);O=vec4(min(c,vec3(20.)),1.);}`;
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
  const el = document.getElementById('sky'), KEYS = { dawn: 0, hole: 1, neb: 2, ring: 3, gala: 4 }, AC = [[1, .78, .6], [1, .82, .58], [.62, .84, 1], [.8, .88, 1], [.84, .78, 1]], SRC = { neb: NEB, ring: RING, gala: GALA, plate: PLATE };
  let gl = null, PR = {}, FB = {}, mkp = null, PL = { n: 0, key: '' }, low = 0, hdr = false, on = false, mode = 0, raf = 0, last = 0, q = 1, slow = 0, cnt = 0, M = .5, goal = .5, open = 0, clock = 12, busy = 0, P = [0, 0], G = [0, 0], Mo = [-999, -999], mapKey = '', WM = null, SPOT = [], TR = 0, big = 0, K = 1, fixed = 0, tiny = 0;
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
    mkp = pr; PL = { n: 0, key: '' };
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
  const prog = k => { if (PR[k]) return PR[k]; try { PR[k] = mkp(SRC[k]); } catch (e) { console.warn('scene', k, e.message); PR[k] = null; } return PR[k]; };
  const bind = (f, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f ? f.f : null); gl.viewport(0, 0, w, h); }, tex = (u, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, i); }, tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  /* the nebula's plate: a window W = [left, bottom, width, height] around the star, in screen heights; worked out once, sixteen strips, four per picture */
  function plate(Zx, Zy, W, all) {
    const pw = Math.min(2200, Math.round(Zy * W[2] * .85)), ph = Math.round(pw * W[3] / W[2]), key = pw + 'x' + ph, N = 16, g = prog('plate'); if (!g) return;
    const f = fb('plate', pw, ph, 1); if (PL.key !== key) { PL = { n: 0, key }; bind(f, pw, ph); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    if (PL.n >= N) return; bind(f, pw, ph); gl.enable(gl.SCISSOR_TEST); gl.useProgram(g.p); gl.uniform2f(g.u.R, pw, ph); gl.uniform4f(g.u.W, W[0], W[1], W[2], W[3]);
    for (let i = 0; i < (all ? N : 4) && PL.n < N; i++, PL.n++) { const k = N - 1 - PL.n, y0 = Math.floor(ph * k / N); gl.scissor(0, y0, pw, Math.floor(ph * (k + 1) / N) - y0); tri(); } gl.disable(gl.SCISSOR_TEST); open = Math.min(open, .1);
  }
  function draw(o) {
    o = o || {};
    const Zx = o.w || innerWidth, Zy = o.h || innerHeight, mv = Math.abs(cam.z - to.z) > .002, s = o.q || (mv && mode === 1 ? q * .82 : q), w = Math.max(8, Math.round(Zx * s)), hh = Math.max(8, Math.round(Zy * s));
    const cq = o.w ? 1 : Math.min(2, devicePixelRatio || 1) * (tiny ? .6 : 1), cw = Math.round(Zx * cq), ch = Math.round(Zy * cq);
    if (el.width !== cw || el.height !== ch) { el.width = cw; el.height = ch; }
    const c = o.cam || cam;
    if (mode === 1) {
      const kx = w / Zx, ky = hh / Zy, key = [w, hh, c.z.toFixed(3), Zx, Zy, mv && !o.w ? 1 : 0].join(), L0 = -c.x, T0 = -c.y;   // the screen, seen from the hole
      if (key !== mapKey || !WM || L0 < WM.x - .01 || T0 < WM.y - .01 || L0 + Zx > WM.x + WM.w + .01 || T0 + Zy > WM.y + WM.h + .01) {
        let x0 = L0, y0 = T0, x1 = L0 + Zx, y1 = T0 + Zy; if (!o.w && !mv) SPOT.concat([to]).forEach(p => { if (Math.abs((p.z == null ? c.z : p.z) - c.z) > .002 || Math.abs(p.x - c.x) > Zx * .5 || Math.abs(p.y - c.y) > Zy * .5) return; x0 = Math.min(x0, -p.x); y0 = Math.min(y0, -p.y); x1 = Math.max(x1, Zx - p.x); y1 = Math.max(y1, Zy - p.y); });
        const mw = Math.ceil((x1 - x0) * kx - .01) + 2, mh = Math.ceil((y1 - y0) * ky - .01) + 2; WM = { x: x0, y: y0, w: mw / kx, h: mh / ky, mw, mh }; mapKey = key; TR++;
        const f = fb('map', mw, mh, 3, true); bind(f, mw, mh); const u = PR.map.u; gl.useProgram(PR.map.p); gl.uniform2f(u.R, mw, mh); gl.uniform2f(u.Z, WM.w, WM.h); gl.uniform2f(u.C, -WM.x, -WM.y); gl.uniform1f(u.G, c.z); gl.uniform1f(u.Hh, Zy); gl.uniform1i(u.Q, mv && !o.w ? 120 : 210); tri(); }
    }
    const nm = mode > 1 ? Object.keys(KEYS)[mode] : 'sky', pg = nm === 'sky' ? PR.sky : prog(nm) || PR.sky, wide = Math.max(1, Zx / Zy / 1.9), WN = [-1.32 * wide, -1.0, 2.45 * wide, 1.62];
    if (nm === 'neb') plate(Zx, Zy, WN, !!o.w);
    const a = fb('sky', w, hh, 1), u = pg.u; bind(a, w, hh); gl.useProgram(pg.p); gl.uniform2f(u.R, w, hh); gl.uniform2f(u.Z, Zx, Zy); if (u.P) gl.uniform2f(u.P, P[0], P[1]); gl.uniform2f(u.C, c.x, c.y); gl.uniform1f(u.T, clock); gl.uniform1f(u.M, M); if (u.G) gl.uniform1f(u.G, c.z); if (u.Y) gl.uniform1f(u.Y, c.h); if (u.S) gl.uniform1i(u.S, mode > 1 ? 0 : mode); if (u.Wn && WM && mode === 1) gl.uniform4f(u.Wn, Math.round((-c.x - WM.x) * w / Zx), WM.mh - hh - Math.round((-c.y - WM.y) * hh / Zy), WM.mw, WM.mh);
    const m = FB.map; if (nm === 'neb') { tex(u.U0, 0, FB.plate.t[0]); gl.uniform4f(u.W, WN[0], WN[1], WN[2], WN[3]); } else if (nm === 'sky') { if (m) { tex(u.U0, 0, m.t[0]); tex(u.U1, 1, m.t[1]); tex(u.U2, 2, m.t[2]); } else [u.U0, u.U1, u.U2].forEach((x, i) => gl.uniform1i(x, i + 4)); } tri();
    const bw = Math.max(8, Math.round(Zx / 6)), bh = Math.max(8, Math.round(Zy / 6)); let src = a.t[0]; gl.useProgram(PR.soft.p); const v = PR.soft.u;
    [['s1', 1, 0, .8], ['s2', 0, 1, .8], ['s1b', 1, 0, 1.7], ['s2b', 0, 1, 1.7]].forEach(k => { const f = fb(k[0], bw, bh, 1); bind(f, bw, bh); gl.uniform2f(v.R, bw, bh); gl.uniform2f(v.D, k[1] * k[3] / bw, k[2] * k[3] / bh); tex(v.I, 0, src); tri(); src = f.t[0]; });
    const B = o.w ? [] : PANES(), x = PR.fin.u; bind(null, cw, ch); gl.useProgram(PR.fin.p); gl.uniform2f(x.R, cw, ch); gl.uniform2f(x.Z, Zx, Zy); gl.uniform2f(x.Mo, Mo[0], Mo[1]); gl.uniform1f(x.T, clock); gl.uniform1f(x.Op, o.w ? 1 : open); gl.uniform1f(x.K, K); gl.uniform1f(x.Zen, 1); gl.uniform1i(x.N, B.length); gl.uniform3fv(x.Ac, AC[mode]);
    const b4 = new Float32Array(16), e4 = new Float32Array(8); B.forEach((r, i) => { b4.set([r.x, r.y, r.w, r.h], i * 4); e4.set([r.r, r.a], i * 2); }); gl.uniform4fv(x.B, b4); gl.uniform2fv(x.E, e4); tex(x.A, 0, a.t[0]); tex(x.F, 1, src); tri();
  }
  function loop(t) {
    raf = requestAnimationFrame(loop);
    const d = t - last, fast = t < busy; if (!fast && d < (tiny ? 60 : 24)) return;       // calm sky: about 30 to 40 pictures a second; while something moves: every one
    last = t; const s = Math.min(.1, d / 1000); clock += s; const e = 1 - Math.exp(-s * 3.4);
    open += (1 - open) * Math.min(1, s * 2.4); M += (goal - M) * Math.min(1, s * 1.7); P[0] += (G[0] - P[0]) * .06; P[1] += (G[1] - P[1]) * .06; 
    ['x', 'y', 'z', 'h'].forEach(k => { cam[k] += (to[k] - cam[k]) * e; if (Math.abs(to[k] - cam[k]) < (k === 'z' ? .002 : .35)) cam[k] = to[k]; });
    draw();
    if (d < 400 && !fast && !fixed) { slow += d; if (++cnt === 36) { const a = slow / cnt; cnt = slow = 0; if (a > 58) { low++; if (q > .5) q *= .8; else tiny = 1; } else if (a < 34 && low < 3 && q < base() * .98) q = Math.min(base(), q / .8); } }   // too heavy: fewer dots, never a stop
  }
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  function run() { if (raf || !on || document.hidden) return; if (calm) { open = 1; M = goal; K = 1; Object.assign(cam, to); draw(); return; } last = performance.now(); raf = requestAnimationFrame(loop); }
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : run()));
  addEventListener('resize', () => { if (on && !raf) { Object.assign(cam, to); draw(); } });
  addEventListener('pointermove', e => { G = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; Mo = [e.clientX, e.clientY]; }, { passive: true });
  return {
    set(k) { if (!(k in KEYS)) { on = false; stop(); el.classList.remove('on'); return true; } if (!init()) return false; const n = KEYS[k]; if (n !== mode || !on) { mode = n; mapKey = ''; if (!fixed) q = base(); tiny = low = 0; cnt = slow = 0; open = on ? .12 : 0; } on = true; el.classList.add('on'); run(); if (!raf) draw(); return true; },
    market(v, now) { goal = Math.min(1, Math.max(0, v)); if (now) M = goal; if (on && !raf) { M = goal; draw(); } },
    look(o, now) { Object.assign(to, o); if (now || calm) Object.assign(cam, to); if (typeof now === 'object' && now) Object.assign(cam, now); if (on && !raf && !document.hidden) { if (calm) draw(); else run(); } },
    stir(ms) { busy = performance.now() + (ms || 900); if (on && !raf && calm) requestAnimationFrame(() => draw()); },
    panes(f) { PANES = f; },
    spots(a) { SPOT = a || []; },   // where the camera will also stand: the window is made large enough at once
    still(k, m, t, W, Hh, c, qq) { stop(); if (!init()) return null; const s = [mode, M, clock]; mode = KEYS[k]; M = m; clock = t || 20; mapKey = ''; draw({ w: W, h: Hh, q: qq || 1, cam: c }); const u = el.toDataURL('image/jpeg', .86); [mode, M, clock] = s; mapKey = ''; if (on) run(); return u; },
    get info() { return { traced: TR, on, mode, q, tiny, M, K, cam: Object.assign({}, cam), panes: PANES() }; }, fix(v) { q = v; fixed = 1; }
  };
})();
