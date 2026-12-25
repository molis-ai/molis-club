// 五处地方的背景。每处只有一张浅景深的照片，走动感来自切换方式和画面里还在动的那一点东西。
import { createStage, fit } from './gl';

/** 四种切场方式：推门、甩头、翻叶，和最初的一路走过去。 */
export const cuts = ['door', 'whip', 'slats', 'walk'] as const;
export type Cut = (typeof cuts)[number];

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uRatio; uniform float uP; uniform float uCut; uniform float uTime;
uniform vec4 uPhone; uniform float uCorner; uniform vec4 uFitA; uniform vec4 uFitB; uniform float uKindA; uniform float uKindB;
uniform vec4 uScreen;
uniform sampler2D uA; uniform sampler2D uB; uniform sampler2D uOut; uniform sampler2D uMac; uniform sampler2D uRoom; uniform sampler2D uDesk;
out vec4 color;
float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
// 每处一点活气：0 工作室的屏幕 1 客户家的纱帘 2 车窗外的海 3 作坊窗外的雾 4 海浪
vec3 look(sampler2D tex, vec2 uv, float kind, float lod){
  float t=uTime;
  if(kind>.5&&kind<1.5){ float m=smoothstep(.64,.70,uv.x)*smoothstep(.83,.77,uv.x)*smoothstep(.0,.55,uv.y)*smoothstep(.93,.80,uv.y); uv.x+=m*(sin(uv.y*5.+t*.8)*.0050+sin(uv.y*11.-t*1.3)*.0018); }
  else if(kind>3.5){ float m=smoothstep(.52,.62,uv.y)*smoothstep(.98,.80,uv.y+uv.x*.12); uv+=m*vec2(sin(uv.y*70.+t*1.1)*.0014,sin(uv.x*16.+uv.y*42.-t*.9)*.0021); }
  else if(kind>2.5){ float m=smoothstep(.31,.34,uv.x)*smoothstep(.96,.93,uv.x)*smoothstep(.24,.29,uv.y)*smoothstep(.42,.36,uv.y); uv.x+=m*(noise(vec2(uv.x*5.-t*.10,uv.y*9.+t*.03))-.5)*.030; }
  uv=clamp(uv,.0008,.9992);
  vec4 c=textureLod(tex,uv,lod);
  if(kind>1.5&&kind<2.5){ vec2 o=vec2(uv.x*.86+t*.018,uv.y+sin(t*2.3)*.0008); vec3 sea=textureLod(uOut,o,lod).rgb; float g=fract(t/6.3+.45)*7.; float post=1.45-g*1.25; sea*=1.-.30*smoothstep(.034,.012,abs(uv.x-post)); return c.rgb+sea*(1.-c.a); }
  if(kind<.5){ vec2 s=(uv-uScreen.xy)/(uScreen.zw-uScreen.xy); if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.){ vec3 ui=textureLod(uMac,s,lod+.35).rgb; return ui*.93+.012; } }
  return c.rgb; }
vec3 A(vec2 px, float lod){ return look(uA,px*uFitA.xy+uFitA.zw,uKindA,lod); }
vec3 B(vec2 px, float lod){ return look(uB,px*uFitB.xy+uFitB.zw,uKindB,lod); }
// 一路走过去：每处拆成远近两层，近的走得快。extra 是近处多走的像素。
vec3 strip(sampler2D tex, vec4 fit, float kind, vec2 p, float extra, float lod){
  vec2 far=clamp(p*fit.xy+fit.zw,.0008,.9992); vec2 near=vec2(p.x+extra,p.y)*fit.xy+fit.zw;
  if(kind<.5){
    vec3 room=textureLod(uRoom,far,lod).rgb; vec4 d=textureLod(uDesk,near,lod); vec2 s=(near-uScreen.xy)/(uScreen.zw-uScreen.xy);
    if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.) return textureLod(uMac,s,lod+.35).rgb*.93+.012;
    // 照片右边以外，桌面接着往前铺，只取没放东西的那一截木头。
    float past=smoothstep(.93,.985,near.x)*smoothstep(0.,.08,uP); if(near.y<.79) d*=step(near.x,1.);
    else if(past>0.) d=mix(d,textureLod(uDesk,vec2(.36+.13*(1.-abs(fract(near.x*3.8)*2.-1.)),near.y),lod),past);
    return d.rgb+room*(1.-d.a); }
  if(kind>1.5&&kind<2.5){ vec4 c=textureLod(tex,clamp(near,.0008,.9992),lod); return c.rgb+textureLod(uOut,vec2((p.x*fit.x+fit.z)*.86+uTime*.018,far.y),lod).rgb*(1.-c.a); }
  float ground=smoothstep(.5,1.,far.y); return look(tex,vec2(p.x+extra*.16*ground,p.y)*fit.xy+fit.zw,kind,lod); }
float frame(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float ease(float x){ return x*x*(3.-2.*x); }
void main(){
  vec2 size=uRes/uRatio; vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uRatio; vec3 c;
  float grain=(hash(px+fract(uTime))-.5)*.010;
  float base=max(0.,log2(1.35/uRatio*max(uFitA.x*2400.,1.)));
  if(uP<=.0005){ color=vec4(A(px,base)+grain,1.); return; }
  if(uP>=.9995){ color=vec4(B(px,base)+grain,1.); return; }
  vec2 o=uPhone.xy;
  if(uCut<.5){
    // 推门：下一处从手机的轮廓里撑开，玻璃边把两边的光都折进来。
    float e=pow(uP,1.55); vec2 far=max(o,size-o)*1.06; vec2 h=mix(uPhone.zw*.97,far,e); float r=mix(uCorner,uCorner*2.6,smoothstep(0.,.5,uP))*(1.-smoothstep(.72,1.,uP));
    vec2 q=px-o; float d=frame(q,h,r); vec2 g=normalize(vec2(frame(q+vec2(1,0),h,r)-frame(q-vec2(1,0),h,r),frame(q+vec2(0,1),h,r)-frame(q-vec2(0,1),h,r))+1e-4);
    float rim=mix(16.,46.,smoothstep(0.,.35,uP));
    if(d<0.){ float k=smoothstep(-rim,0.,d); float s=mix(1.20,1.,ease(uP)); vec2 at=o+q/s-g*k*k*rim*1.5; c=B(at,base+k*2.2);
      c=mix(c,vec3(1.),k*k*.13); c+=smoothstep(2.4,0.,abs(d+1.6))*.55*(.55+.45*dot(g,normalize(vec2(-.6,-.8)))); }
    else { float s=mix(1.,1.16,ease(uP)); c=A(o+q/s,base+uP*2.4); c*=1.-.42*exp(-d/38.)*smoothstep(0.,.08,uP); }
  } else if(uCut<1.5){
    // 甩头：两处连成一条长景，扫过去，最快的时候只剩光的拖影。
    float e=ease(ease(uP)); float shift=e*size.x; float speed=4.*uP*(1.-uP); speed*=speed; float reach=speed*size.x*.34; vec3 s=vec3(0); float w=0.;
    float j=hash(px)-.5;
    for(int i=0;i<22;i++){ float k=(float(i)+.5+j)/22.-.5; float x=px.x+shift+k*reach; float f=1.-abs(k)*1.1; vec3 v=x<size.x?A(vec2(x,px.y),base+speed*2.5):B(vec2(x-size.x,px.y),base+speed*2.5); s+=v*v*f; w+=f; }
    c=sqrt(s/w);
  } else if(uCut<2.5) {
    // 翻叶：画面是一排立着的窄叶，从手机两侧依次转过来，背面就是下一处。
    float n=max(5.,floor(size.x/118.)); float wide=size.x/n; float i=floor(px.x/wide); float mid=(i+.5)*wide; float late=abs(mid-o.x)/size.x*.55;
    float a=clamp((uP*1.55-late)/1.,0.,1.); a=ease(a)*3.14159265; float cs=cos(a); float x=(px.x-mid)/max(abs(cs),.02); 
    if(abs(x)<wide*.5){ bool back=cs<0.; vec2 at=vec2(mid+x,px.y); c=back?B(at,base):A(at,base); float lit=back?mix(.62,1.,-cs):mix(.72,1.,cs); c*=mix(.86,1.,lit); c+=smoothstep(.0,1.,1.-abs(cs))*.10; c*=.93+.07*smoothstep(0.,3.,wide*.5-abs(x)); }
    else { float side=clamp(abs(px.x-mid)/wide*2.,0.,1.); c=mix(A(px,base+4.5),B(px,base+4.5),clamp(a/3.14159,0.,1.))*mix(.80,.95,side); }
  } else {
    // 一路走过去：两处的边化在一起，手机带着人从这头走到那头。
    float reach=size.x*(1.-.34*sin(3.14159265*uP)); float x=px.x+uP*reach;
    vec3 a=strip(uA,uFitA,uKindA,vec2(x,px.y),uP*size.x*.52,base); vec3 b=strip(uB,uFitB,uKindB,vec2(x-reach,px.y),(uP-1.)*size.x*.52,base);
    c=mix(a,b,smoothstep(reach,max(size.x,reach+1.),x));
    // 半路上标题会压着东西，字那一侧多垫一层光。
    c=mix(c,vec3(.97,.965,.95),.46*sqrt(sin(3.14159265*uP))*smoothstep(.62,.12,px.x/size.x)*step(size.y,size.x));
  }
  c+=grain;
  color=vec4(c,1.);
}`;

export type Place = { focus: number; kind: number };
/** 照片一律 2400×1500，等比铺满，横向以 focus 对到 anchor。 */
export function cover(
  width: number,
  height: number,
  focus: number,
  anchor: number,
) {
  const scale = Math.max(width / 1.6, height);
  const w = scale * 1.6;
  const left = Math.min(0, Math.max(width - w, width * anchor - w * focus));
  const top = (height - scale) * 0.5;
  return [1 / w, 1 / scale, -left / w, -top / scale] as const;
}

export function createWorld(canvas: HTMLCanvasElement, places: Place[]) {
  const stage = createStage(canvas, FRAGMENT);
  if (!stage) return null;
  const a = places.map(() => stage.texture('uA'));
  const b = a.map((texture) => ({ ...texture, name: 'uB' }));
  const out = stage.texture('uOut', true);
  const mac = stage.texture('uMac');
  const room = stage.texture('uRoom');
  const desk = stage.texture('uDesk');
  return {
    place: (index: number, source: TexImageSource) => a[index].set(source),
    outside: (source: TexImageSource) => out.set(source),
    mac: (source: TexImageSource) => mac.set(source),
    /** 只有一路走过去才用得上：工作室的房间和桌子分开。 */
    layers(back: TexImageSource, front: TexImageSource) {
      room.set(back);
      desk.set(front);
    },
    ready: (index: number) => a[index].ready && (index !== 2 || out.ready),
    draw({
      from,
      to,
      p,
      cut,
      time,
      phone,
      corner,
      anchor,
      sharp,
    }: {
      from: number;
      to: number;
      p: number;
      cut: Cut;
      time: number;
      phone: readonly [number, number, number, number];
      corner: number;
      anchor: number;
      /** 画得慢时调低，1 是原样 */
      sharp: number;
    }) {
      if (!a[from].ready) return false;
      const next = a[to].ready ? to : from;
      const ratio = fit(canvas, 1.75 * sharp);
      const [w, h] = [canvas.clientWidth, canvas.clientHeight];
      stage.draw(
        {
          uRes: [canvas.width, canvas.height],
          uRatio: ratio,
          uP: next === from ? 0 : p,
          uCut: cuts.indexOf(cut),
          uTime: time,
          uPhone: phone,
          uCorner: corner,
          uFitA: cover(w, h, places[from].focus, anchor),
          uFitB: cover(w, h, places[next].focus, anchor),
          uKindA: places[from].kind,
          uKindB: places[next].kind,
          // 渲染图里显示器屏幕的位置，由 link-render 的机位算出。
          uScreen: [0.5123, 0.3159, 0.9581, 0.7173],
        },
        [a[from], b[next], out, mac, ...(desk.ready ? [room, desk] : [])],
      );
      return true;
    },
    dispose: () => stage.dispose(),
  };
}
