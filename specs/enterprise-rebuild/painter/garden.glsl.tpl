// 小而空旷的工作室。VAR 0 窗边 1 院子 2 阁楼 3 晚上
#define VAR 1
// 院子：CAM 六个机位；HR 0 清晨 1 中午 2 下午 3 傍晚 4 夜里
#define CAM @CAM@
#define HR @HR@
#define MASK @MASK@
const vec2 SK=vec2(@SK@);
#if @CAM@>=6
const float SS=1.24,DW=.98;
#else
const float SS=1.,DW=.80;
#endif
const float CX=@CX@;const float ZM=@ZM@; // 画幅中心、广角（手机竖版用 .64）
#if HR==4
const bool ON=false;
#else
const bool ON=true;
#endif
const float PI=3.14159265;
struct Hit{float d;float m;vec3 l;float id;};
Hit H;
void u(float d,float m,vec3 l,float id){if(d<H.d){H.d=d;H.m=m;H.l=l;H.id=id;}}
float bx(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/max(k1,1e-4);}
float cyl(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float smin2(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z);}
vec3 rx(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
bool gAO=false;
bool away(vec3 q,vec3 c,vec3 b){float d=bx(q-c,b);if(d>.30){if(!gAO)H.d=min(H.d,d);return true;}return false;}
// 人：坐着、站着。脸朝 +z
void headAt(vec3 h,float f){u(ell(h,vec3(.092,.118,.104)),16.,h,f);float hr=ell(h-vec3(0,.034,-.022),vec3(.110,.122,.118));if(f==1.||f==3.)hr=min(hr,ell(h-vec3(0,-.10,-.055),vec3(.100,.165,.07)));u(max(hr,max(h.z-.05,-.20-h.y)),17.,h,f);}
void sitter(vec3 k,float f){float ln=.06*sin(f*2.3+1.);
 float b=ell(k-vec3(0,.80,.02),vec3(.200,.32,.145));b=min(b,cap(k,vec3(-.17,.99,.02),vec3(-.23,.80,.30),.052));b=min(b,cap(k,vec3(.17,.99,.02),vec3(.21,.80,.32),.052));u(b*.9,14.,k,f);
 u(min(cap(k,vec3(-.09,.52,.05),vec3(-.10,.52,.40),.080),cap(k,vec3(.09,.52,.05),vec3(.10,.52,.40),.080)),15.,k,f);u(min(cap(k,vec3(-.10,.50,.42),vec3(-.10,.08,.36),.055),cap(k,vec3(.10,.50,.42),vec3(.10,.08,.36),.055)),15.,k,f);
 u(cap(k,vec3(0,1.08,.03),vec3(ln*.5,1.18,.05),.045),16.,k,f);headAt(k-vec3(ln,1.275,.07),f==6.?3.:f);}
void stander(vec3 k,float f){if(away(k,vec3(0,.85,.1),vec3(.35,.9,.45)))return;
 u(min(cap(k,vec3(-.10,.07,0),vec3(-.085,.86,0),.075),cap(k,vec3(.12,.07,.05),vec3(.085,.86,0),.075)),15.,k,f);
 float b=ell(k-vec3(0,1.14,0),vec3(.205,.33,.14));b=min(b,cap(k,vec3(.18,1.34,0),vec3(.30,1.46,.24),.05));b=min(b,cap(k,vec3(.30,1.46,.24),vec3(.20,1.66,.40),.045));b=min(b,cap(k,vec3(-.18,1.34,0),vec3(-.26,1.02,.06),.052));u(b*.9,14.,k,f);
 u(length(k-vec3(.19,1.69,.42))-.045,16.,k,f);u(cap(k,vec3(0,1.42,0),vec3(0,1.52,.02),.045),16.,k,f);headAt(k-vec3(.02,1.62,.03),f);}
// 电脑椅
void chair(vec3 k,float id){u(bx(k-vec3(0,.465,0),vec3(.215,.022,.205))-.028,13.,k,id);{vec3 b=k-vec3(0,.80,-.235);b.z+=b.x*b.x*-.9;u((bx(rx(b,-.12),vec3(.195,.235,.008))-.022)*.85,13.,k,id);}
 u(cap(k,vec3(0,.09,0),vec3(0,.45,0),.026),8.,k,id);vec3 s=k;float a=atan(s.z,s.x);a=mod(a+PI/5.,2.*PI/5.)-PI/5.;float r=length(s.xz);u(cap(vec3(r*cos(a),s.y,r*sin(a)),vec3(0,.085,0),vec3(.27,.05,0),.017),8.,k,id);}
// 一张桌子：两三块屏、键盘、杯子、一盆小绿植；人坐在 -z 一侧，朝 +z
void screen(vec3 q,vec3 c,float yaw,vec2 s,float id){vec3 k=ry(q-c,yaw);u(bx(k,vec3(s,.009))-.006,11.,vec3(k.x/s.x,k.y/s.y,k.z),id);u(cap(k,vec3(0,-s.y,.012),vec3(0,-s.y-.10,.03),.016),9.,k,id);u(bx(k-vec3(0,-s.y-.115,.02),vec3(.085,.005,.07)),9.,k,id);}
void potted(vec3 q,float s,float id);
void station(vec3 p,vec3 c,float a,float id,float n,bool man){vec3 q=ry(p-c,a);if(away(q,vec3(0,.76,.05),vec3(DW+.17,.80,.85)))return;
 u(bx(q-vec3(0,.725,.36),vec3(DW,.012,.36))-.010,7.,q,id);
 {vec3 l=vec3(abs(q.x),q.y,abs(q.z-.36));u(cap(l,vec3(DW-.14,.71,.26),vec3(DW-.08,.01,.32),.018),8.,q,id);}
 if(n>2.5){float y=.885+.17*SS;screen(q,vec3(0,y,.56),0.,vec2(.285,.170)*SS,id*4.);screen(q,vec3(-.565*SS,y,.47),-.42,vec2(.265,.170)*SS,id*4.+1.);screen(q,vec3(.565*SS,y,.47),.42,vec2(.265,.170)*SS,id*4.+2.);}
 else{screen(q,vec3(-.13*SS,.883+.192*SS,.55),-.06,vec2(.335,.192)*SS,id*4.);screen(q,vec3(.55*SS,.79+.245*SS,.46),.40,vec2(.165,.245)*SS,id*4.+1.);}
 u(bx(q-vec3(-.02,.745,.20),vec3(.17,.006,.055))-.004,12.,q,id);u(ell(q-vec3(.24,.748,.20),vec3(.028,.016,.042)),12.,q,id);
 u(cyl(q-vec3(-.44,.785,.17),.034,.044),18.,q,id);u(bx(ry(q-vec3(.46,.742,.16),.3),vec3(.075,.006,.105)),19.,q,id);
 vec3 k=q-vec3(-.02,0,-.36);chair(k,id);if(man)sitter(k,id);}
// 植物
void pot(vec3 q,float r,float h,float m){float t=clamp(q.y/h,0.,1.);vec2 d=abs(vec2(length(q.xz),q.y-h*.5))-vec2(r*mix(.74,1.,t),h*.5);u((min(max(d.x,d.y),0.)+length(max(d,0.)))*.9-.008,m,q,0.);}
void fig(vec3 p,vec3 c,float s,float id){vec3 q=(p-c)/s;if(away(p-c,vec3(0,.95,0)*s,vec3(.52,.98,.52)*s))return;Hit o=H;H.d/=s;pot(q,.17,.30,id<1.5?21.:22.);u(cap(q,vec3(0,.25,0),vec3(.05,1.45,.02),.022),24.,q,id);u(cap(q,vec3(.03,.75,0),vec3(-.16,1.15,.1),.014),24.,q,id);
 for(int i=0;i<24;i++){float f=float(i);vec3 k=q-vec3(.05*sin(f),.70+f*.043,.04*cos(f*1.7));k=ry(k,f*2.4+id);k=rx(k,-.55+1.25*h1(f+id*7.)+f*.018);k.y+=k.x*k.x*1.1-k.z*k.z*.5;u(ell(k-vec3(0,0,.21),vec3(.125,.013,.185))*.8,23.,k,f+id*20.);}H.d*=s;if(H.d>=o.d)H=o;}
void monst(vec3 p,vec3 c,float s,float id){vec3 q=(p-c)/s;if(away(p-c,vec3(0,.55,0)*s,vec3(.62,.6,.62)*s))return;Hit o=H;H.d/=s;pot(q,.18,.26,id<1.5?22.:21.);
 for(int i=0;i<12;i++){float f=float(i);float a=f*2.4+id*1.3,e=.24+.20*h1(f+id),y=.55+.50*h1(f*3.+id);vec3 t=vec3(sin(a)*e,y,cos(a)*e);u(cap(q,vec3(0,.24,0),t,.009),24.,q,id);vec3 k=ry(q-t,a);k=rx(k,.35+.4*h1(f+2.));k.y+=k.x*k.x*.8;u(ell(k-vec3(0,0,.09),vec3(.135,.012,.165))*.85,23.,k,f+id*20.);}H.d*=s;if(H.d>=o.d)H=o;}
void snake(vec3 p,vec3 c,float s,float id){vec3 q=(p-c)/s;if(away(p-c,vec3(0,.5,0)*s,vec3(.28,.55,.28)*s))return;Hit o=H;H.d/=s;pot(q,.14,.22,22.);
 for(int i=0;i<10;i++){float f=float(i);vec3 k=ry(q-vec3(.07*sin(f*2.4),.2,.07*cos(f*2.4)),f*2.4);k=rx(k,.10+.16*h1(f));float hh=.26+.16*h1(f*5.+id);u(ell(k-vec3(0,hh,0),vec3(.032,hh,.010))*.8,23.,k,f+100.);}H.d*=s;if(H.d>=o.d)H=o;}
void hang(vec3 p,vec3 c,float L,float id){vec3 q=p-c;if(CAM>=6?away(q,vec3(0,.45-L*.5,0),vec3(.32,L*.5+.55,.32)):away(q,vec3(0,-L*.5,0),vec3(.32,L*.5+.18,.32)))return;u(ell(q-vec3(0,.02,0),vec3(.14,.11,.14)),22.,q,id);u(cap(q,vec3(0,.1,0),vec3(0,1.6,0),.004),8.,q,id);
 for(int i=0;i<9;i++){float f=float(i);float a=f*2.4,l=L*(.45+.55*h1(f+id*3.));vec3 b=vec3(sin(a)*.15,.04,cos(a)*.15);vec3 k=q-b;float t=clamp(-k.y/l,0.,1.);k.xz-=vec2(sin(a),cos(a))*.10*sin(t*2.2);float yy=k.y;u(max(length(k.xz)-.006,max(yy,-l-yy)),23.,k,f);float cell=clamp(floor(-yy/.085),0.,floor(l/.085));vec3 m=vec3(k.x,yy+(cell+.5)*.085,k.z);m=ry(m,cell*2.4+f);u(ell(m-vec3(0,0,.036),vec3(.030,.026,.040))*.8,23.,m,f+cell);}}
void potted(vec3 q,float s,float id){vec3 k=q/s;if(away(q,vec3(0,.14,0)*s,vec3(.16,.2,.16)*s))return;Hit o=H;H.d/=s;pot(k,.055,.09,id<.5?21.:22.);for(int i=0;i<9;i++){float f=float(i);vec3 m=ry(k-vec3(0,.09,0),f*2.4);m=rx(m,-.9+.5*h1(f+id));u(ell(m-vec3(0,0,.07),vec3(.026,.008,.07)),23.,m,f+id*9.);}H.d*=s;if(H.d>=o.d)H=o;}
// 猫：0 坐着 1 蜷着睡 2 走路
void cat(vec3 p,vec3 c,float a,float s,float pose,float id){vec3 q=ry(p-c,a)/s;if(away(ry(p-c,a),vec3(0,.2,0)*s,vec3(.28,.32,.36)*s))return;Hit o=H;H.d/=s;float d;vec3 hd;
 if(pose<.5){d=ell(q-vec3(0,.15,-.03),vec3(.098,.15,.125));d=smin2(d,ell(q-vec3(0,.23,.03),vec3(.068,.11,.07)),.05);d=min(d,min(cap(q,vec3(-.035,.17,.07),vec3(-.035,.02,.09),.023),cap(q,vec3(.035,.17,.07),vec3(.035,.02,.09),.023)));d=min(d,min(cap(q,vec3(0,.03,-.13),vec3(.15,.025,-.10),.022),cap(q,vec3(.15,.025,-.10),vec3(.17,.025,.05),.019)));hd=vec3(0,.365,.055);}
 else if(pose<1.5){d=ell(q-vec3(0,.075,0),vec3(.205,.085,.155));d=min(d,cap(q,vec3(-.18,.04,.03),vec3(.02,.035,.165),.026));hd=vec3(.125,.088,.105);}
 else{d=cap(q,vec3(0,.215,-.16),vec3(0,.225,.13),.074);d=min(d,min(cap(q,vec3(-.04,.18,.14),vec3(-.04,.02,.20),.021),cap(q,vec3(.04,.18,.14),vec3(.04,.02,.08),.021)));d=min(d,min(cap(q,vec3(-.04,.18,-.16),vec3(-.04,.02,-.22),.023),cap(q,vec3(.04,.18,-.16),vec3(.04,.02,-.10),.023)));d=min(d,min(cap(q,vec3(0,.25,-.22),vec3(0,.38,-.30),.018),cap(q,vec3(0,.38,-.30),vec3(.02,.50,-.27),.016)));hd=vec3(0,.315,.215);}
 u(d*.9,26.,q,id);vec3 k=q-hd;float e=ell(k,vec3(.070,.060,.062));vec3 r=vec3(abs(k.x)-.040,k.y-.062,k.z+.005);r.xy=mat2(.95,-.3,.3,.95)*r.xy;e=min(e,max(bx(r,vec3(.024,.032,.007)),(r.y*.6+abs(r.x))-.021)-.003);u(e*.85,26.,vec3(k.x,k.y,k.z+9.),id+(pose>.5&&pose<1.5?10.:0.));H.d*=s;if(H.d>=o.d)H=o;}
void board(vec3 p,vec3 c,float a,vec2 s,bool legs){vec3 q=ry(p-c,a);if(away(q,vec3(0,legs?-.6:0.,0),vec3(s.x+.1,s.y+(legs?.75:.1),.3)))return;u(bx(q,vec3(s,.012)),25.,vec3(q.xy,s.x),s.y);{vec2 e=abs(q.xy)-s;float f=max(max(e.x,e.y),-min(-e.x,-e.y)-.0);vec3 k=q;float fr=max(bx(k,vec3(s+.045,.026)),-bx(k,vec3(s,.1)));u(fr,33.,q,0.);}u(bx(q-vec3(0,-s.y-.045,-.045),vec3(s.x*.5,.008,.045)),9.,q,0.);
 if(legs){vec3 k=vec3(abs(q.x)-s.x-.02,q.y,q.z);u(cap(k,vec3(0,s.y,0),vec3(0,-c.y+.08,0),.018),8.,q,0.);u(cap(k,vec3(0,-c.y+.08,-.28),vec3(0,-c.y+.08,.28),.018),8.,q,0.);}}
void sofa(vec3 p,vec3 c,float a,float w){vec3 q=ry(p-c,a);if(away(q,vec3(0,.4,0),vec3(w+.2,.45,.5)))return;u(bx(q-vec3(0,.22,.03),vec3(w,.10,.36))-.05,27.,q,0.);{vec3 k=q;k.x=mod(k.x+w*.5,w)-w*.5;if(abs(q.x)<w)u(bx(k-vec3(0,.40,.06),vec3(w*.5-.05,.05,.31))-.045,27.,q,1.);}u(bx(q-vec3(0,.56,-.34),vec3(w,.24,.07))-.06,27.,q,0.);{vec3 k=vec3(abs(q.x)-w-.03,q.y,q.z);u(bx(k-vec3(0,.36,.0),vec3(.05,.22,.36))-.05,27.,q,0.);}u(bx(ry(q-vec3(-w*.68,.62,-.17),.3),vec3(.15,.13,.035))-.05,28.,q,1.);u(bx(ry(q-vec3(w*.60,.60,-.17),-.25),vec3(.15,.13,.035))-.05,28.,q,2.);}
void shelf(vec3 p,vec3 c,float a,float w,float rows){vec3 q=ry(p-c,a);float hh=rows*.36;if(away(q,vec3(0,hh*.5,0),vec3(w+.05,hh*.5+.05,.2)))return;float y=mod(q.y,.36)-.02;u(max(bx(vec3(q.x,y,q.z),vec3(w,.014,.15)),q.y-hh-.04),31.,q,0.);{vec3 k=q;k.x=mod(k.x+w,.9)-0.;k.x=min(k.x,.9-k.x);u(bx(vec3(k.x,q.y-hh*.5,q.z),vec3(.012,hh*.5,.15)),31.,q,0.);}
 vec2 id=vec2(floor(q.x/.055),floor(q.y/.36));float r=h2(id+c.xz);float r2=h2(vec2(floor(q.x/.5),id.y)+3.);if(id.y>=0.&&id.y<rows&&r2>.28){vec3 k=vec3((fract(q.x/.055)-.5)*.055,q.y-id.y*.36-.03-.10-.05*r,q.z);u(max(bx(k,vec3(.021,.10+.05*r,.09))*.7,abs(q.x)-w+.03),32.,q,r*50.);}}
void pend(vec3 p,vec3 c,float r){vec3 q=p-c;if(away(q,vec3(0,.3,0),vec3(r,.6,r)))return;float t=clamp((.10-q.y)/.2,0.,1.);u(max((length(q.xz)-r*(.18+.82*sqrt(t)))*.6,abs(q.y)-.10),30.,q,0.);u(cap(q,vec3(0,.1,0),vec3(0,2.,0),.006),8.,q,0.);}
void ctable(vec3 p,vec3 c,float r){vec3 q=p-c;if(away(q,vec3(0,.2,0),vec3(r+.05,.3,r+.05)))return;u(cyl(q-vec3(0,.36,0),r,.014)-.008,7.,q,0.);{vec3 l=vec3(abs(q.x)-r*.5,q.y,abs(q.z)-r*.5);u(cap(l,vec3(0,.35,0),vec3(.06,0,.06),.014),24.,q,0.);}u(cyl(q-vec3(.1,.42,.05),.03,.035),18.,q,1.);u(bx(ry(q-vec3(-.12,.385,-.04),.5),vec3(.10,.012,.14)),32.,q,33.);}
// ---------- 四间屋子 ----------
#if VAR==0
const float X=4.5,Z=6.9,HH=3.25;const vec3 SUN=vec3(-.80,.47,-.12);
#elif VAR==1
#if CAM>=6
const float X=4.9,Z=6.6,HH=3.75;
#else
const float X=4.9,Z=6.6,HH=3.05;
#endif
#if HR==0
const vec3 SUN=vec3(-.38,.56,.74);
#elif HR==1
const vec3 SUN=vec3(-.10,.66,.62);
#elif HR==2
const vec3 SUN=vec3(.42,.50,.70);
#else
const vec3 SUN=vec3(.55,.255,.80);
#endif
#elif VAR==2
const float X=4.2,Z=7.4,HH=4.35;const vec3 SUN=vec3(-.52,.80,-.10);
#else
const float X=4.6,Z=6.6,HH=3.15;const vec3 SUN=vec3(-.9,.2,-.1);
#endif
float roof(vec3 p){
#if VAR==2
 return (HH-.74*abs(p.x)-p.y)*.80;
#else
 return HH-p.y;
#endif
}
void map(vec3 p){H=Hit(1e5,0.,vec3(0),0.);u(p.y,1.,p,0.);u(Z-p.z,2.,p,0.);u(p.x+X,3.,p,0.);u(X-p.x,4.,p,0.);u(roof(p),5.,p,0.);
#if VAR==0
 station(p,vec3(-3.55,0,1.35),-PI/2.,0.,3.,true);station(p,vec3(-3.55,0,3.75),-PI/2.,2.,2.,true);station(p,vec3(3.45,0,1.9),PI/2.,1.,3.,true);station(p,vec3(3.45,0,4.3),PI/2.,3.,2.,true);station(p,vec3(-2.95,0,5.75),-.0,4.,3.,false);
 board(p,vec3(1.05,1.72,Z-.04),0.,vec2(2.75,1.18),false);stander(ry(p-vec3(-.25,0,6.0),.12),4.);
 cat(p,vec3(-.62,0.,2.05),2.75,1.45,1.,0.);cat(p,vec3(1.15,0,3.75),-2.5,1.30,0.,1.);
 fig(p,vec3(-4.02,0,2.55),1.25,1.);monst(p,vec3(-3.95,0,5.0),1.15,2.);fig(p,vec3(-4.0,0,6.45),1.42,2.);snake(p,vec3(3.95,0,3.1),1.1,1.);monst(p,vec3(3.75,0,5.75),1.35,1.);fig(p,vec3(4.0,0,6.5),1.3,1.);snake(p,vec3(-1.95,0,6.6),.95,2.);monst(p,vec3(-3.7,0,.1),1.2,1.);monst(p,vec3(3.9,0,.55),1.1,2.);
 hang(p,vec3(-3.9,2.62,1.9),.95,1.);hang(p,vec3(-3.9,2.70,4.4),1.15,2.);hang(p,vec3(-3.75,2.6,.55),.7,3.);
 ctable(p,vec3(.55,0,2.75),.42);
 u(bx(p-vec3(X-.13,1.86,3.0),vec3(.13,.016,1.9)),31.,p,0.);potted(p-vec3(X-.14,1.88,1.5),2.3,1.);potted(p-vec3(X-.14,1.88,2.35),1.9,0.);potted(p-vec3(X-.14,1.88,3.3),2.5,1.);potted(p-vec3(X-.14,1.88,4.35),2.1,0.);hang(p,vec3(X-.2,1.98,2.85),.62,5.);
#elif VAR==1
 station(p,vec3(-3.2,0,2.2),.35,0.,3.,ON);station(p,vec3(-1.25,0,3.55),.12,1.,2.,ON);station(p,vec3(1.1,0,3.7),-.10,2.,3.,ON);station(p,vec3(2.55,0,2.15),-.75,3.,2.,ON);
#if CAM>=6
 station(p,vec3(-3.55,0,4.95),-.80,6.,2.,HR==2);board(p,vec3(X-.04,1.66,4.0),PI/2.,vec2(2.15,1.08),false);
#else
 station(p,vec3(-3.95,0,4.6),-PI/2.,4.,2.,false);board(p,vec3(X-.04,1.60,3.75),PI/2.,vec2(2.15,1.08),false);
#endif
#if HR!=4
 stander(ry(p-vec3(3.95,0,4.35),PI/2.-.15),4.);
#if CAM==2
 {vec3 k=ry(p-vec3(3.55,0,5.15),PI/2.+.35);if(!away(k,vec3(0,.85,.1),vec3(.35,.9,.45))){u(min(cap(k,vec3(-.10,.07,0),vec3(-.085,.86,0),.075),cap(k,vec3(.11,.07,.03),vec3(.085,.86,0),.075)),15.,k,6.);float b=ell(k-vec3(0,1.14,0),vec3(.20,.33,.14));b=min(b,cap(k,vec3(-.18,1.34,0),vec3(-.24,1.06,.10),.05));b=min(b,cap(k,vec3(-.24,1.06,.10),vec3(-.06,1.10,.24),.045));b=min(b,cap(k,vec3(.18,1.34,0),vec3(.24,1.06,.10),.05));b=min(b,cap(k,vec3(.24,1.06,.10),vec3(.06,1.10,.24),.045));u(b*.9,14.,k,6.);u(bx(k-vec3(0,1.12,.25),vec3(.11,.15,.012)),19.,k,6.);u(cap(k,vec3(0,1.42,0),vec3(0,1.52,.02),.045),16.,k,6.);headAt(k-vec3(-.02,1.61,.03),3.);}}
#endif
#endif
 shelf(p,vec3(-X+.17,0,1.35),-PI/2.,1.5,4.);potted(p-vec3(-X+.2,1.48,.9),2.3,1.);potted(p-vec3(-X+.2,1.48,1.9),2.6,0.);
#if CAM>=6
#if HR==0
 cat(p,vec3(-.35,0,1.45),2.6,1.5,1.,2.);cat(p,vec3(1.35,0,1.7),-2.0,1.35,2.,1.);cat(p,vec3(-.12,0,5.4),.25,1.35,0.,0.);
#elif HR==1
 cat(p,vec3(-.35,0,1.45),2.6,1.5,1.,2.);cat(p,vec3(-2.05,0,1.0),1.5,1.35,2.,1.);cat(p,vec3(-.12,0,5.4),.25,1.35,0.,0.);
#elif HR==2
 cat(p,vec3(.55,0,1.55),2.2,1.5,1.,0.);cat(p,vec3(3.75,0,2.9),1.2,1.45,0.,1.);cat(p,vec3(-.6,0,1.15),2.4,1.4,0.,2.);
#elif HR==3
 cat(p,vec3(.55,0,1.55),2.2,1.5,1.,0.);cat(p,vec3(-.12,0,5.4),.2,1.4,0.,1.);cat(p,vec3(-1.5,0,1.2),-1.9,1.35,2.,2.);
#else
 cat(p,vec3(.55,0,1.55),2.2,1.55,1.,2.);cat(p,vec3(-.12,0,5.4),.2,1.4,0.,0.);cat(p,vec3(-2.62,.745,2.35),2.7,1.35,1.,1.);
#endif
#elif HR==4
 cat(p,vec3(.55,0,1.75),2.5,1.55,1.,2.);cat(p,vec3(.15,0,5.75),.2,1.35,0.,0.);cat(p,vec3(-2.62,.745,2.35),2.7,1.35,1.,1.);
#elif CAM==1
 cat(p,vec3(-.02,0,5.6),2.9,1.45,0.,0.);cat(p,vec3(.95,0,1.7),2.5,1.45,1.,2.);
#elif CAM==2
 cat(p,vec3(2.55,0,4.55),1.3,1.5,0.,1.);cat(p,vec3(-.35,0,1.5),2.6,1.45,1.,2.);
#elif CAM==3
 cat(p,vec3(-2.05,0,1.30),2.6,1.5,1.,0.);cat(p,vec3(.3,0,4.9),-.6,1.35,0.,1.);
#elif CAM==4
 cat(p,vec3(.95,0,1.55),2.5,1.55,1.,2.);cat(p,vec3(-.3,0,2.5),-1.9,1.35,2.,1.);cat(p,vec3(.15,0,5.75),.25,1.35,0.,0.);
#else
 cat(p,vec3(.15,0,5.75),.25,1.35,0.,0.);cat(p,vec3(-.35,0,1.5),2.6,1.45,1.,2.);cat(p,vec3(1.05,0,2.05),-2.0,1.3,2.,1.);
#endif
 
#if CAM>=6
 fig(p,vec3(-4.45,0,6.15),1.75,1.);fig(p,vec3(-2.05,0,6.1),1.35,2.);monst(p,vec3(-1.0,0,6.1),1.1,1.);monst(p,vec3(1.95,0,6.1),1.2,2.);fig(p,vec3(4.4,0,6.25),1.6,2.);snake(p,vec3(3.0,0,6.15),1.2,1.);monst(p,vec3(-4.2,0,-.2),1.3,1.);monst(p,vec3(4.25,0,.55),1.45,2.);snake(p,vec3(-4.5,0,3.45),1.15,1.);
 hang(p,vec3(-2.75,2.95,5.7),1.0,1.);hang(p,vec3(-.35,3.0,5.8),.75,2.);hang(p,vec3(2.55,2.9,5.7),1.15,3.);
 {vec3 q=p-vec3(-1.9,2.72,3.3);if(!away(q,vec3(0,.5,0),vec3(.27,.75,.27))){u(ell(q,vec3(.21,.185,.21)),30.,q,1.);u(cap(q,vec3(0,.2,0),vec3(0,1.1,0),.006),8.,q,0.);}q=p-vec3(1.75,2.72,3.4);if(!away(q,vec3(0,.5,0),vec3(.27,.75,.27))){u(ell(q,vec3(.21,.185,.21)),30.,q,0.);u(cap(q,vec3(0,.2,0),vec3(0,1.1,0),.006),8.,q,0.);}}
#else
 fig(p,vec3(-4.35,0,6.0),1.5,1.);fig(p,vec3(-2.6,0,6.05),1.25,2.);monst(p,vec3(-1.5,0,6.05),1.1,1.);monst(p,vec3(1.75,0,6.05),1.2,2.);fig(p,vec3(4.4,0,6.1),1.45,2.);snake(p,vec3(2.75,0,6.15),1.1,1.);monst(p,vec3(-4.15,0,-.35),1.3,1.);monst(p,vec3(4.3,0,.7),1.35,2.);snake(p,vec3(-4.45,0,3.35),1.1,1.);
 hang(p,vec3(-3.3,2.45,5.6),.9,1.);hang(p,vec3(-.6,2.5,5.8),.65,2.);hang(p,vec3(2.3,2.45,5.7),1.0,3.);
 {vec3 q=p-vec3(-2.2,2.32,3.1);if(!away(q,vec3(0,.2,0),vec3(.25,.75,.25))){u(ell(q,vec3(.185,.165,.185)),30.,q,0.);u(cap(q,vec3(0,.2,0),vec3(0,.9,0),.006),8.,q,0.);}q=p-vec3(1.9,2.32,3.3);if(!away(q,vec3(0,.2,0),vec3(.25,.75,.25))){u(ell(q,vec3(.185,.165,.185)),30.,q,0.);u(cap(q,vec3(0,.2,0),vec3(0,.9,0),.006),8.,q,0.);}q=p-vec3(-.15,2.28,2.2);if(CAM!=1&&CAM!=2&&CAM!=3&&CAM<6&&!away(q,vec3(0,.2,0),vec3(.33,.9,.33))){u(ell(q,vec3(.25,.215,.25)),30.,q,1.);u(cap(q,vec3(0,.2,0),vec3(0,1.,0),.006),8.,q,0.);}}
#endif
#elif VAR==2
 station(p,vec3(-1.25,0,3.35),PI/2.,0.,3.,true);station(p,vec3(-1.25,0,5.15),PI/2.,2.,2.,true);station(p,vec3(1.45,0,3.35),-PI/2.,1.,2.,true);station(p,vec3(1.45,0,5.15),-PI/2.,3.,3.,true);station(p,vec3(-2.75,0,1.15),-.75-PI*.25,4.,2.,true);
 board(p,vec3(0.,1.50,Z-.04),0.,vec2(2.45,.90),false);
 shelf(p,vec3(3.35,0,3.9),PI/2.,2.4,2.);
 cat(p,vec3(.85,0,.85),2.8,1.50,1.,1.);cat(p,vec3(3.30,.76,2.6),-1.9,1.25,0.,0.);
 fig(p,vec3(-3.3,0,6.6),1.05,1.);monst(p,vec3(-3.4,0,3.9),1.15,2.);monst(p,vec3(-3.4,0,5.3),1.05,1.);fig(p,vec3(2.9,0,6.7),1.2,2.);snake(p,vec3(-2.35,0,6.9),1.1,1.);monst(p,vec3(3.2,0,.6),1.35,1.);potted(p-vec3(3.3,.76,4.1),1.8,1.);potted(p-vec3(3.3,.76,5.0),2.2,0.);potted(p-vec3(3.3,.76,3.4),1.6,0.);monst(p,vec3(-3.5,0,-.1),1.2,2.);
 hang(p,vec3(-1.35,2.75,2.3),1.05,1.);hang(p,vec3(1.45,2.72,2.6),.8,2.);hang(p,vec3(-1.5,2.65,6.1),.95,3.);hang(p,vec3(1.6,2.6,6.3),1.05,4.);
 {vec3 q=p;q.z=mod(q.z+1.2,2.4)-1.2;u(bx(q-vec3(0,2.93,0),vec3(1.95,.07,.055)),6.,q,0.);u(bx(p-vec3(0,HH-.1,3.),vec3(.07,.1,6.)),6.,p,0.);}
#else
 station(p,vec3(-3.45,0,3.05),-PI/2.,0.,3.,true);station(p,vec3(-3.45,0,5.2),-PI/2.,2.,2.,true);station(p,vec3(-1.45,0,5.55),0.,1.,3.,true);station(p,vec3(3.55,0,2.0),PI/2.,3.,3.,true);station(p,vec3(3.55,0,4.2),PI/2.,4.,2.,false);
 board(p,vec3(1.75,1.62,Z-.04),0.,vec2(2.05,1.05),false);
 sofa(p,vec3(.15,0,2.75),2.95,1.02);sitter(ry(p-vec3(.62,-.06,2.68),2.95),4.);ctable(p,vec3(-.35,0,1.45),.40);
 {vec3 q=ry(p-vec3(.62,-.06,2.68),2.95);u(bx(q-vec3(0,.625,.34),vec3(.16,.008,.11))-.004,9.,q,0.);vec3 k=rx(q-vec3(0,.635,.45),.30);u(bx(k-vec3(0,.10,0),vec3(.16,.10,.005))-.004,9.,q,0.);}
 u(bx(p-vec3(X-.13,1.90,2.9),vec3(.13,.016,1.5)),31.,p,0.);potted(p-vec3(X-.14,1.92,1.75),2.3,1.);potted(p-vec3(X-.14,1.92,2.7),2.5,0.);potted(p-vec3(X-.14,1.92,3.9),2.2,1.);hang(p,vec3(X-.2,2.02,3.3),.62,5.);
 cat(p,vec3(-.42,.45,2.62),2.6,1.30,1.,0.);cat(p,vec3(1.55,0,1.35),-2.2,1.35,0.,1.);
 fig(p,vec3(-3.95,0,1.75),1.3,1.);fig(p,vec3(-3.95,0,6.15),1.35,2.);fig(p,vec3(4.05,0,6.1),1.4,2.);monst(p,vec3(3.95,0,3.1),1.0,1.);snake(p,vec3(-2.75,0,6.25),1.1,1.);monst(p,vec3(-3.6,0,.55),1.35,2.);monst(p,vec3(3.9,0,.35),1.25,1.);
 hang(p,vec3(-3.85,2.55,2.4),.9,1.);hang(p,vec3(-3.85,2.6,4.2),1.05,2.);
 pend(p,vec3(.05,2.12,2.1),.30);pend(p,vec3(-1.75,2.2,5.0),.24);pend(p,vec3(-2.9,2.2,4.1),.24);pend(p,vec3(3.0,2.2,3.1),.24);
#endif
}
vec3 nrm(vec3 p){vec2 e=vec2(.0025,0);map(p);float d=H.d;float a,b,c;map(p+e.xyy);a=H.d;map(p+e.yxy);b=H.d;map(p+e.yyx);c=H.d;return normalize(vec3(a,b,c)-d);}
// 窗洞：返回 0 墙 1 玻璃；mu 是窗框
float hole(vec3 p,float wall,out float mu){mu=1.;vec2 c;vec2 s;vec2 g;
#if VAR==0||VAR==3
 if(wall!=3.)return 0.;c=vec2(mod(p.z+.75,2.4)-1.2,p.y-1.68);s=vec2(1.05,1.36);g=vec2(.70,.68);
#elif VAR==1
 if(wall!=2.)return 0.;
#if CAM>=6
 c=vec2(mod(p.x+.95,1.9)-.95,p.y-1.77);s=vec2(.915,1.75);g=vec2(1.83,2.62);
#else
 c=vec2(mod(p.x+.95,1.9)-.95,p.y-1.42);s=vec2(.915,1.40);g=vec2(1.83,2.05);
#endif
#else
 if(wall==5.){if(p.x>0.)return 0.;c=vec2(mod(p.z+.5,2.4)-1.2,(-p.x-1.75)*1.244);s=vec2(.62,.98);g=vec2(.62,1.96);}
 else if(wall==2.){c=vec2(p.x,p.y-3.05);float r=length(c);if(r>.62)return 0.;mu=smoothstep(.022,.034,min(min(abs(c.x),abs(c.y)),.62-r));return 1.;}else return 0.;
#endif
 if(abs(c.x)>s.x||abs(c.y)>s.y)return 0.;vec2 f=vec2(abs(fract((c.x+s.x)/g.x+.5)-.5)*g.x,abs(fract((c.y+s.y)/g.y+.5)-.5)*g.y);mu=smoothstep(.022,.034,min(f.x,f.y));return 1.;}
float sunlit(vec3 p){vec3 l=normalize(SUN);float mu;
#if VAR==0
 float t=(p.x+X)/-l.x;vec3 h=p+l*t;return hole(h,3.,mu)*mu*smoothstep(.36,.50,fbm(h.zy*vec2(1.9,1.7)+5.)+.30*(2.55-h.y));
#elif VAR==1
 float t=(Z-p.z)/l.z;vec3 h=p+l*t;if(h.y>(CAM>=6?3.52:2.82))return 0.;return hole(h,2.,mu)*mu*smoothstep(.30,.52,fbm(h.xy*1.7+4.));
#elif VAR==2
 float t=(HH+.74*p.x-p.y)/(l.y-.74*l.x);vec3 h=p+l*t;if(h.x>0.||t<0.)return 0.;return hole(h,5.,mu)*mu;
#else
 return 0.;
#endif
}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,c=b-a;return length(q-c*clamp(dot(q,c)/dot(c,c),0.,1.));}
float rct(vec2 p,vec2 c,vec2 s){vec2 d=abs(p-c)-s;return abs(length(max(d,0.))+min(max(d.x,d.y),0.));}
// 白板上的字和图
vec3 marks(vec2 p,vec2 s){vec3 c=hx(0xf7f7f2);vec2 q=p/s;float w=.011;vec3 ink=hx(0x2f4a78),red=hx(0xc9583b),grn=hx(0x3f8a68);
 #define DR(d,col) c=mix(c,col,1.-smoothstep(w,w+.008,d))
 DR(rct(q*s,vec2(-.62,.42)*s,vec2(.17,.17)),ink);DR(rct(q*s,vec2(-.25,.42)*s,vec2(.17,.17)),ink);DR(rct(q*s,vec2(.12,.42)*s,vec2(.17,.17)),red);DR(seg(p,vec2(-.62,.42)*s+vec2(.18,0),vec2(-.25,.42)*s-vec2(.18,0)),ink);DR(seg(p,vec2(-.25,.42)*s+vec2(.18,0),vec2(.12,.42)*s-vec2(.18,0)),ink);
 DR(abs(p.y-(-.42*s.y+.20*s.y*sin(p.x*3.2/s.x*1.3+.6)+.18*p.x))*step(abs(q.x+.35),.42)+step(.42,abs(q.x+.35)),grn);DR(seg(p,vec2(-.80,-.80)*s,vec2(-.80,-.12)*s),ink);DR(seg(p,vec2(-.80,-.80)*s,vec2(.10,-.80)*s),ink);
 for(int i=0;i<5;i++){float f=float(i);DR(seg(p,vec2(-.84,.86-f*.0)*s+vec2(f*.24,0),vec2(-.84,.86)*s+vec2(f*.24+.17,0)),ink);}
 DR(abs(length(p-vec2(.52,-.40)*s)-.17),red);DR(abs(length(p-vec2(.68,-.46)*s)-.17),ink);
 vec2 g=vec2((q.x-.36)/.125,(q.y-.12)/.25);vec2 i=floor(g);if(i.x>=0.&&i.x<5.&&i.y>=0.&&i.y<3.){vec2 f=fract(g);float r=h2(i+2.);if(r>.18&&f.x>.10&&f.x<.88&&f.y>.12&&f.y<.86){c=r<.42?hx(0xf4cf6a):r<.62?hx(0xf0a27c):r<.8?hx(0x9ccbb8):hx(0xa9c4e2);if(abs(fract(f.y*4.)-.5)<.12&&f.x<.7&&f.x>.22)c*=.72;}}
 return c;}
// 屏幕上的界面
vec3 ui(vec2 q,float id){vec2 v=q*.5+.5;float k=h1(id*3.1);vec3 bg=k<.45?hx(0x263038):hx(0xfaf8f3);vec3 fg=k<.45?hx(0x8fb7c4):hx(0x59656c);vec3 c=bg;if(v.y>.90)c=mix(bg,fg,.25);else if(v.x<.20){c=mix(bg,fg,.13);if(abs(fract(v.y*9.)-.5)<.16&&v.x<.16&&v.x>.03)c=mix(c,fg,.5);}
 else if(k<.45){float l=fract(v.y*13.);float len=.35+.6*h2(vec2(floor(v.y*13.),id));if(l>.3&&l<.68&&v.x<.24+.7*len)c=h2(vec2(floor(v.y*13.),floor(v.x*7.)))<.3?hx(0xe2a06a):hx(0x9cc3b4);}
 else if(k<.72){if(v.y>.45){float y=.62+.14*sin(v.x*9.+id)+.12*(v.x-.5);if(v.y<y)c=mix(bg,hx(0xea9260),.55);}else{vec2 g=fract(vec2((v.x-.2)*3.6,v.y*2.4));if(g.x>.08&&g.x<.92&&g.y>.12&&g.y<.88)c=mix(bg,h2(floor(vec2((v.x-.2)*3.6,v.y*2.4))+id)<.5?hx(0x7fa7a0):hx(0xc9d5d8),.65);}}
 else{vec2 g=vec2((v.x-.2)*3.8,v.y*3.4);vec2 f=fract(g);if(f.x>.07&&f.x<.93&&f.y>.1&&f.y<.9){float r=h2(floor(g)+id);c=r<.3?hx(0xefb183):r<.55?hx(0x8fb0c8):r<.75?hx(0x8fbfa0):hx(0xe8e3d8);}}
 return c;}
vec3 coat(float f){return f<.5?hx(0xe39a5e):f<1.5?hx(0xbf5b4c):f<2.5?hx(0x4f7fa6):f<3.5?hx(0x8d74b0):hx(0x5c9070);}
vec3 garden(vec2 p,float n){float a=fbm(p*vec2(1.0,1.3)+2.),b=fbm(p*vec2(2.6,2.9)+9.);vec3 c=mix(hx(0xcfe0e2),hx(0xf7ecce),smoothstep(3.2,1.,p.y));c=mix(c,mix(hx(0x9dbb8a),hx(0x7ba37c),b),smoothstep(.40,.52,a+.24*(1.9-p.y)*.6));c=mix(c,mix(hx(0x5f8f62),hx(0xa9c274),smoothstep(.35,.65,b)),smoothstep(.46,.56,fbm(p*vec2(1.7,1.9)+20.)+.30*(1.1-p.y)));c=mix(c,mix(hx(0x3f6d50),hx(0x86a85e),vn(p*13.)),smoothstep(.62,.35,p.y+.35*(b-.5)));float tr=abs(p.x-1.6+.10*sin(p.y*2.)-0.);c=mix(c,hx(0x6d5743),smoothstep(.10,.07,min(tr,abs(p.x+2.7+.08*sin(p.y*1.7))))*step(.3,p.y));return c;}
vec3 dusk(vec3 c,vec2 p){
#if HR==3
 float L=dot(c,vec3(.3,.59,.11));vec3 k=mix(mix(hx(0x3c4a5a),hx(0xf0a468),smoothstep(.30,.92,L)),c*vec3(1.05,.72,.55),.42);return mix(k,mix(hx(0xf3a86e),hx(0xd98a8e),smoothstep(1.2,2.9,p.y)),smoothstep(.72,.92,L)*.75);
#elif HR==4
 float L=dot(c,vec3(.3,.59,.11));vec3 k=mix(hx(0x141d30),hx(0x3f5478),smoothstep(.30,.98,L))+c*vec3(.05,.09,.10);float d=length((p-vec2(-1.62,2.42))*vec2(1.,1.));k=mix(k,hx(0xfaf0cf),smoothstep(.20,.18,d));k+=hx(0x9fb4d8)*.22*exp(-d*2.2);vec2 g=p*vec2(5.,5.5);vec2 i=floor(g);float r=h2(i+7.);if(r>.86&&p.y<2.&&p.y>.4)k+=hx(0xffe08a)*smoothstep(.17,.03,length(fract(g)-.5-(.25*vec2(h2(i),h2(i+3.))-.12)));return k;
#else
 return c;
#endif
}
vec3 scene(vec2 uv,float T,out vec4 aux){aux=vec4(0,.2,0,1);vec2 q=uv-vec2(CX,.5),sf=vec2(0);vec3 ro,ta;float fl;
#if VAR==0
 ro=vec3(.55,2.1,-3.2);ta=vec3(-.05,.86,4.4);fl=1.03;
#elif VAR==1
#if CAM==0
 ro=vec3(-1.15,2.05,-2.9);ta=vec3(.35,.90,4.2);fl=.98;
#elif CAM==1
 ro=vec3(.25,1.80,.15);ta=vec3(.02,.72,4.6);fl=.92;
#elif CAM==2
 ro=vec3(-1.35,1.98,2.5);ta=vec3(4.9,1.30,4.1);fl=1.06;
#elif CAM==3
 ro=vec3(-1.75,1.78,-.55);ta=vec3(-1.55,.98,3.6);fl=.96;
#elif CAM==4
 ro=vec3(3.55,2.0,-2.1);ta=vec3(-1.05,.86,4.3);fl=.98;
#elif CAM==6
 ro=vec3(.02,3.05,-4.6);ta=vec3(.24,.92,3.7);fl=1.17;sf=vec2(0,.05);
#elif CAM==7
 ro=vec3(1.7,2.95,-3.7);ta=vec3(.75,.9,3.9);fl=1.12;sf=vec2(-.12,.17);
#elif CAM==8
 ro=vec3(-3.7,2.85,-2.9);ta=vec3(1.75,1.0,3.9);fl=1.06;sf=vec2(-.08,.05);
#elif CAM==9
 ro=vec3(1.4,2.85,-3.6);ta=vec3(.35,.9,3.6);fl=1.10;sf=vec2(.22,.10);
#elif CAM==10
 ro=vec3(-2.3,2.9,-3.5);ta=vec3(-.6,.9,3.6);fl=1.10;sf=vec2(-.30,.10);
#elif CAM==11
 ro=vec3(.1,3.15,-4.5);ta=vec3(.24,.92,3.7);fl=1.0;sf=vec2(0,.27);
#elif CAM==12
 ro=vec3(-.1,3.0,-4.2);ta=vec3(.1,.95,3.7);fl=1.02;sf=vec2(-.22,.02);
#else
 ro=vec3(-.55,2.0,-2.5);ta=vec3(.25,.95,4.2);fl=.95;
#endif
#elif VAR==2
 ro=vec3(.75,2.1,-2.7);ta=vec3(-.05,1.08,4.6);fl=.97;
#else
 ro=vec3(.75,2.0,-2.9);ta=vec3(-.1,.95,4.2);fl=1.02;
#endif
 q-=sf*SK;
 vec3 f=normalize(ta-ro),r=normalize(cross(vec3(0,1,0),f)),up=cross(f,r);vec3 rd=normalize(q.x*r+q.y*up+fl*ZM*f);
 float t=.05;for(int i=0;i<200;i++){map(ro+rd*t);if(H.d<.0010*t||t>30.)break;t+=H.d*.85;}
 vec3 p=ro+rd*t;map(p);Hit h=H;
#if MASK==1
 return vec3(h.m>9.5&&h.m<11.5&&h.l.z<-.004&&abs(h.l.x)<.975&&abs(h.l.y)<.965?1.:0.);
#endif
vec3 n=nrm(p);float m=h.m;vec3 c=vec3(.8);float fine=.3,emi=0.;float mu;
#if VAR==3
 const float N=1.;
#else
 const float N=HR==4?1.:HR==3?.75:0.;
#endif
 if(m<1.5){float b=floor(p.x/.17);float r1=h2(vec2(b,floor((p.z+h1(b)*3.)/1.6)));
#if VAR==1
  vec2 g=p.xz/.8;vec2 i=floor(g),e=fract(g);c=CAM>=6?mix(hx(0xe9e1d2),hx(0xe2d8c7),h2(i)):mix(hx(0xd9cfbd),hx(0xcabfab),h2(i));c*=.94+.06*step(.02,min(e.x,e.y));
#elif VAR==3
  c=mix(hx(0xa77a50),hx(0x8d6340),r1);c*=.92+.08*step(.03,fract(p.x/.17));
#else
  c=mix(hx(0xdcbb8c),hx(0xc9a271),r1);c*=.94+.06*step(.03,fract(p.x/.17));
#endif
  fine=.12;vec2 k;float R;
#if VAR==0
  k=p.xz-vec2(.35,2.7);R=1.55;if(length(k)<R){c=mix(hx(0xeadfc9),hx(0xd9886a),step(R-.16,length(k))*step(length(k),R-.09));fine=.3;}
#elif VAR==1
  k=p.xz-vec2(-.1,1.7);R=1.5;if(length(k*vec2(.75,1.25))<1.05){c=mix(hx(0xdfe3d2),hx(0x7f9f86),step(.5,fract(length(k*vec2(.75,1.25))*5.))*.55);fine=.35;}
#elif VAR==2
  k=abs(p.xz-vec2(.35,1.0));if(k.x<1.55&&k.y<1.0){c=hx(0xc56e52);if(abs(k.y-.78)<.05||abs(k.x-1.33)<.05)c=hx(0xf0dcb6);if(fract((k.x+k.y)*2.6)<.22&&k.y<.70&&k.x<1.25)c=hx(0xe2a06f);fine=.45;}
#else
  k=abs(p.xz-vec2(-.05,2.0));if(k.x<1.75&&k.y<1.25){c=hx(0x3f6f72);if(abs(k.y-1.05)<.04||abs(k.x-1.55)<.04)c=hx(0xe6c48f);if(fract(k.x*2.2)<.08||fract(k.y*2.2)<.08)c=mix(c,hx(0x8fb3a8),.5);fine=.4;}
#endif
 }
 else if(m<5.5){float w=hole(p,m,mu);
#if VAR==0
  c=m>2.5&&m<3.5?hx(0xf4ecdd):hx(0xbfd2c4);if(m>4.5)c=hx(0xfaf5ea);
#elif VAR==1
  c=hx(0xc3d4d3);if(m>4.5){c=mix(hx(0xc49a6c),hx(0xb18658),step(.5,h1(floor(p.x/.22))));c*=.9+.1*step(.06,fract(p.x/.22));}if(m>1.5&&m<2.5)c=hx(0x5d4a3a);
#elif VAR==2
  c=m<2.5?hx(0xdfa687):hx(0xf5eee0);if(m>4.5){c=hx(0xfaf4e8);c*=.90+.10*smoothstep(.0,.07,abs(fract(p.x/.42)-.5)*.42*2.);}
#else
  c=m<2.5?hx(0x39615a):hx(0xe5d8c0);if(m>4.5)c=hx(0xd9ccb5);
#endif
  if(w>.5){vec3 o;vec2 g=m>2.5&&m<3.5?vec2(p.z,p.y):m>4.5?vec2(p.z,p.x*1.4+6.):p.xy;
#if VAR==3
   o=mix(hx(0xe9a27c),hx(0x4d5a86),smoothstep(1.,2.9,p.y));float bl=h1(floor(p.z/.42)+3.);float top=.75+.95*bl;if(p.y<top){o=mix(hx(0x39415f),hx(0x4a5170),bl);if(h2(floor(p.zy*vec2(7.,8.)))>.66)o=hx(0xffcf86);}emi=.75;
#elif VAR==2
   o=mix(hx(0xa9cbe0),hx(0xf3f1e4),smoothstep(.42,.62,fbm(g*1.1)));emi=.95;
#else
   o=dusk(garden(g,0.),g);emi=.95;
#endif
   c=mix(N>.5?hx(0x4b4038):VAR==1?hx(0x5d4a3a):hx(0xf2ebdd),o*1.06,mu);if(mu<.5)emi=0.;else{aux.g=.45;aux.r=(fbm(p.zy)-.5)*2.2;fine=-1.;}}}
 else if(m<6.5)c=hx(0xb98d60);else if(m<7.5){c=mix(hx(0xe6c896),hx(0xd9b47c),vn(h.l.xz*vec2(3.,40.)));fine=.7;}else if(m<8.5)c=hx(0x4a443f);else if(m<9.5)c=hx(0xe4e2dc);
 else if(m<11.5){fine=1.;if(h.l.z<-.004&&abs(h.l.x)<.97&&abs(h.l.y)<.96){c=CAM>=6?hx(0xf7f4ec):ui(h.l.xy,h.id);emi=mix(.42,.95,N);}else c=hx(0x3b4145);}
 else if(m<12.5)c=hx(0xf0eee8);else if(m<13.5){c=mod(h.id,2.)<.5?hx(0x5b6a70):hx(0x8a8377);fine=.7;}else if(m<14.5){c=h.id>5.?hx(0xe0b84e):coat(h.id);fine=.9;}else if(m<15.5){c=mod(h.id,2.)<.5?hx(0x45526a):hx(0x6b5f55);fine=.7;}else if(m<16.5){c=hx(0xefc6a2);fine=1.;}else if(m<17.5){c=h.id==3.?hx(0x5a3d2e):hx(0x2f2728);fine=1.;}
 else if(m<18.5){c=h1(h.id+3.)<.5?hx(0xd9744f):hx(0x5f93a6);fine=1.;}else if(m<19.5){c=hx(0xfaf5e8);fine=1.;}else if(m<21.5)c=hx(0xc9744f);else if(m<22.5)c=hx(0xf1ece0);
 else if(m<23.5){float k=h1(h.id*1.7);c=k<.3?hx(0x4c8058):k<.6?hx(0x6ea066):k<.82?hx(0x3a6b4e):hx(0x98bb6c);c=mix(c,hx(0xcfdc8e),.35*smoothstep(.012,.002,abs(h.l.x)));fine=1.;}
 else if(m<24.5)c=hx(0x80664a);else if(m<25.5){fine=1.;c=marks(h.l.xy,vec2(h.l.z,h.id));emi=HR==4?.10:HR==3?.22:.45;}
 else if(m<26.5){fine=1.;bool hd=h.l.z>5.;vec3 l=h.l;if(hd)l.z-=9.;bool zz=h.id>5.;if(zz)h.id-=10.;if(h.id<.5){c=hx(0xe79a4e);c=mix(c,hx(0xc06f2c),smoothstep(.2,.7,sin(l.z*62.+l.x*18.)));if(hd&&l.y<-.012&&l.z>.02)c=hx(0xfbeedb);}else if(h.id<1.5){c=hx(0x3a3638);if((hd&&l.z>.03&&l.y<.012)||(!hd&&l.z>.05&&l.y<.24))c=hx(0xf6f0e6);}else{c=hx(0xfaf3e6);float k=vn(l.xz*13.+vec2(3.,hd?7.:1.)+l.y*5.);if(k>.56)c=hx(0xe0924c);else if(k<.33)c=hx(0x4a4340);if(hd){c=hx(0xfbf5ea);if(l.y>.016)c=l.x>.004?hx(0xe0924c):l.x<-.012?hx(0x4a4340):c;}}if(hd&&l.z>.036&&(zz?(abs(l.y-.004-abs(abs(l.x)-.028)*.35)<.0045&&abs(abs(l.x)-.028)<.015):length(vec2(abs(l.x)-.026,l.y-.008))<.010))c=hx(0x2a2622);if(hd&&l.z>.05&&length(l.xy-vec2(0,-.014))<.008)c=hx(0xd98a80);}
 else if(m<27.5){c=N>.5?hx(0xd9a05c):hx(0xc9b89a);fine=.5;}else if(m<28.5){c=h.id<1.5?hx(0xe9e0cc):hx(0x5f8f86);fine=.6;}else if(m<30.5){c=N>.1&&(HR==3||h.id>.5)?hx(0xffd796):hx(0xf5ecd8);emi=N>.1&&(HR==3||h.id>.5)?.95:0.;fine=.8;}else if(m<31.5)c=hx(0xd0a874);else if(m>32.5){c=hx(0x7a5a40);fine=.9;}else if(m<32.5){float k=h1(h.id);c=k<.2?hx(0xd98a57):k<.4?hx(0x5f8f8a):k<.6?hx(0xf3e8cf):k<.8?hx(0x6d86a8):hx(0xb9604e);fine=.9;}
 // 光
 float ao=1.;gAO=true;for(int i=1;i<5;i++){float d=.08*float(i);map(p+n*d);ao-=max(0.,d-H.d)*(.85/float(i));}ao=clamp(ao,.42,1.);gAO=false;
 vec3 l=normalize(SUN);float nl=max(dot(n,l),0.);float sl=nl>0.?sunlit(p+n*.01)*nl:0.;if(m>22.5&&m<23.5)sl=max(sl,sunlit(p)*.55);
 if(sl>.01){float s=.03;for(int i=0;i<44;i++){vec3 k=p+n*.012+l*s;
#if VAR==0
   if(k.x<-X+.12)break;
#elif VAR==1
   if(k.z>Z-.12)break;
#else
   if(roof(k)<.12)break;
#endif
   map(k);if(H.d<.004){sl=0.;break;}s+=max(H.d,.02);}}
 vec3 wd=VAR==1?normalize(vec3(-.1,.35,1.)):VAR==2?normalize(vec3(-.35,1.,.1)):normalize(vec3(-1.,.45,.0));float side=.5+.5*dot(n,wd);
 vec3 L;
#if VAR==3
 L=mix(hx(0x545f86),hx(0x7e7f97),side)*.62*ao;
 vec3 lp[5];lp[0]=vec3(.05,1.95,2.1);lp[1]=vec3(-1.75,2.03,5.);lp[2]=vec3(-2.9,2.03,4.1);lp[3]=vec3(3.,2.03,3.1);lp[4]=vec3(1.85,2.6,5.9);
 for(int i=0;i<5;i++){vec3 v=lp[i]-p;float d2=dot(v,v);L+=hx(0xffc27a)*(.25+.75*max(dot(n,normalize(v)),0.))*(i==0?1.15:.85)/(.55+d2*.62)*mix(.6,1.,ao);}
#else
 float dep=VAR==0?exp(-(p.x+X)*.10):VAR==1?exp(-(Z-p.z)*.055):1.;
 L=mix(hx(0xe2d6c2),hx(0xfaf3e4),side)*mix(.72,.93,side)*ao*mix(.86,1.05,dep)+(HR==3?hx(0xffa765)*1.15:HR==1?hx(0xfff6e2):hx(0xfff0cf))*sl*.86+hx(0xf6dcb0)*.10*ao*max(0.,.3-n.y*.5);
#if HR>=3
 L=(L-0.)*(HR==3?vec3(.60,.50,.52):vec3(.13,.16,.245));
 {vec3 lp[3];lp[0]=CAM>=6?vec3(-1.9,2.55,3.3):vec3(-.15,2.10,2.2);lp[1]=CAM>=6?vec3(1.75,2.55,3.4):vec3(-2.2,2.24,3.1);lp[2]=CAM>=6?vec3(.1,2.6,1.4):vec3(1.9,2.24,3.3);for(int i=0;i<3;i++){if(HR==4&&i>0)break;vec3 v=lp[i]-p;float d2=dot(v,v);L+=hx(0xffc27a)*(.25+.75*max(dot(n,normalize(v)),0.))*(HR==4?1.15:.62)/(.55+d2*.62)*mix(.6,1.,ao);}
 vec3 sp[5];sp[0]=vec3(-3.06,1.05,2.58);sp[1]=vec3(-1.21,1.05,3.94);sp[2]=vec3(1.06,1.05,4.09);sp[3]=vec3(2.28,1.05,2.44);sp[4]=vec3(-4.3,1.05,4.6);vec3 sf[5];sf[0]=vec3(-.34,0,-.94);sf[1]=vec3(-.12,0,-.99);sf[2]=vec3(.10,0,-.99);sf[3]=vec3(.68,0,-.73);sf[4]=vec3(1.,0,0);
 for(int i=0;i<5;i++){vec3 v=sp[i]-p;float d2=dot(v,v);v/=sqrt(d2);L+=hx(0xa9d4ee)*max(dot(-v,sf[i]),0.)*(.2+.8*max(dot(n,v),0.))*(HR==4?.95:.20)/(.25+d2*1.0)*ao;}}
#endif
#endif
 if(emi>0.)c=mix(c*L,c*1.02,emi);else c*=L*1.08;
#if VAR!=3
 {float s=0.;for(int i=0;i<22;i++){vec3 k=ro+rd*(t*(float(i)+h2(uv*900.))/22.);if(roof(k)>0.&&k.z<Z)s+=sunlit(k);}c+=(HR==3?hx(0xffa25c)*1.25:HR==4?vec3(0):hx(0xffeec6))*s/22.*.13;}
#endif
 vec3 tg=abs(n.y)>.6?vec3(1,0,0):normalize(cross(n,vec3(0,1,0)));if(m>13.5&&m<17.5)tg=normalize(cross(n,vec3(1,.2,0)));if(m>22.5&&m<23.5)tg=normalize(vec3(n.z,.4,-n.x));vec2 s2=vec2(dot(tg,r),dot(tg,up));if(fine>=0.){aux.r=atan(s2.y,s2.x);if(aux.r>1.57)aux.r-=PI;if(aux.r<-1.57)aux.r+=PI;aux.g=fine*mix(1.,.75,smoothstep(5.,12.,t));}
 return clamp(c,0.,1.);}
