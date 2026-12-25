// 一台真的手机：钛框、玻璃和按键都由这段着色器按几何算出来，反光取自它所在的地方。
// 屏幕区域留透明，下面垫着同一套旋转的 DOM 界面，所以字是清楚的，也点得动。
import { createStage, fit, type Texture } from './gl';

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uRatio; uniform vec2 uSize; uniform float uDeep; uniform float uDist;
uniform mat3 uRot; uniform vec4 uShape; uniform float uMix; uniform sampler2D uFrom; uniform sampler2D uTo;
out vec4 color;
float W,H,T,R,E,FW;
float outline(vec2 p){ vec2 q=abs(p)-vec2(W,H)+R; vec2 m=max(q,0.); return pow(pow(m.x,2.45)+pow(m.y,2.45),1./2.45)+min(max(q.x,q.y),0.)-R; }
float key(vec3 p, float x, float y, float l){ vec3 q=abs(p-vec3(x,y,0.))-vec3(W*.012,l,T*.40)+W*.010; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-W*.010; }
float body(vec3 p){ vec2 w=vec2(outline(p.xy)+E,abs(p.z)-T+E); return min(max(w.x,w.y),0.)+length(max(w,0.))-E; }
float map(vec3 p){
  float d=body(p);
  if(uShape.w<.5) return d;
  d=min(d,key(p,W,-H*.30,H*.105));
  d=min(d,key(p,-W,-H*.47,H*.034));
  d=min(d,key(p,-W,-H*.325,H*.064));
  d=min(d,key(p,-W,-H*.165,H*.064));
  return d; }
vec3 normal(vec3 p){ vec2 e=vec2(.35,-.35); return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx)); }
vec3 lin(vec3 c){ return c*c*(c*.305306+.682171)+c*.012523; }
vec3 place(vec2 uv, float lod){ return mix(lin(textureLod(uFrom,uv,lod).rgb),lin(textureLod(uTo,uv,lod).rgb),uMix); }
// 周围：所在的那个地方，加一左一右两盏柔光。y 朝下。
vec3 around(vec3 d, float lod){
  vec2 uv=.5+.5*d.xy/(1.+abs(d.z));
  vec3 c=place(uv,lod); vec3 tone=place(vec2(.3,.35),8.)+.12;
  c=pow(c,vec3(1.25))*1.25*mix(1.,.34,smoothstep(-.15,.95,d.y));
  float a=atan(d.x,d.z); float soft=.05+lod*.045;
  float left=smoothstep(.30+soft,.30-soft,abs(a+1.02))*smoothstep(.86,.52,abs(d.y+.08));
  float right=smoothstep(.11+soft,.11-soft,abs(a-1.42))*smoothstep(.95,.6,abs(d.y));
  c+=tone*(left*2.5+right*2.3);
  return c; }
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
vec4 shade(vec3 p, vec3 rd){
  vec3 n=normal(p); float d2=outline(p.xy); float rim=-d2; vec4 o;
  bool front=p.z>T*.4&&rim>FW&&abs(d2)<9e3;
  if(front){
    // 玻璃边缘微微弯下去，收一道细亮线
    vec2 e=vec2(.6,0.); vec2 g=normalize(vec2(outline(p.xy+e.xy)-outline(p.xy-e.xy),outline(p.xy+e.yx)-outline(p.xy-e.yx))+1e-5);
    float curve=smoothstep(FW+W*.030,FW,rim); n=normalize(vec3(g*curve*.55,1.));
    float c=clamp(-dot(rd,n),0.,1.); float f=.040+.96*pow(1.-c,5.);
    vec3 r=uRot*reflect(rd,n); vec3 s=around(r,1.6)*f;
    float screen=smoothstep(-.6,.6,rim-FW-W*uShape.z);
    vec3 border=vec3(.0032)+s*.42; vec3 over=s*.62; float a=clamp(max(over.r,max(over.g,over.b))*.55,0.,.5);
    o=mix(vec4(border,1.),vec4(over,a),screen);
  } else {
    vec3 r=uRot*reflect(rd,n); float c=clamp(-dot(rd,n),0.,1.);
    float across=abs(n.x)>abs(n.y)?p.y:p.x; float grain=hash(vec2(floor(p.z*3.),floor(across*.7)));
    vec3 metal=vec3(.655,.625,.580); vec3 fr=metal+(1.-metal)*pow(1.-c,5.);
    vec3 k=mix(around(r,4.6),around(r,2.4),.36)*fr*(.985+.03*grain);
    k+=metal*place(vec2(.5,.3),8.)*.05;
    // 天线断点
    float s=abs(n.x)>.5?abs(abs(p.y)-(H-R*1.62)):abs(abs(p.x)-(W-R*1.62)); float band=smoothstep(W*.010,W*.007,s)*step(W*.02,W);
    k=mix(k,k*.72+vec3(.02),band);
    // 框和玻璃之间那道缝
    k*=1.-.82*smoothstep(W*.010,0.,abs(rim-FW))*step(0.,p.z);
    // 按键落在框上的细影
    float kd=min(min(key(p,W,-H*.30,H*.105),key(p,-W,-H*.47,H*.034)),min(key(p,-W,-H*.325,H*.064),key(p,-W,-H*.165,H*.064)));
    if(uShape.w>.5&&body(p)<kd) k*=mix(.45,1.,smoothstep(0.,W*.016,kd));
    o=vec4(k,1.);
  }
  return o; }
vec4 look(vec3 ro, vec3 rd, out bool edge){
  float t=uDist-length(uSize)*.62; float nearest=1e5; bool hit=false;
  for(int i=0;i<72;i++){ float d=map(ro+rd*t); nearest=min(nearest,d); if(d<.03){ hit=true; break; } t+=d; if(t>uDist+length(uSize)*.62) break; }
  if(!hit){ edge=nearest<2.; return vec4(0); }
  vec3 p=ro+rd*t; edge=!(p.z>T*.4&&-outline(p.xy)>FW+W*.10);
  vec4 c=shade(p,rd);
  c.rgb=c.rgb*(1.+c.rgb*.10)/(1.+c.rgb*.32)*1.10;
  c.rgb=pow(max(c.rgb,0.),vec3(1./2.2));
  // 屏幕上的反光按叠加给，预乘。
  if(c.a<1.) c.rgb=min(c.rgb*c.a*1.25,vec3(c.a));
  return c; }
void main(){
  W=uSize.x*.5; H=uSize.y*.5; T=uDeep*.5; R=uSize.x*uShape.x; E=T*.42; FW=uSize.x*uShape.y;
  vec2 px=(gl_FragCoord.xy-.5*uRes)/uRatio; px.y=-px.y;
  vec3 ro=vec3(0,0,uDist)*uRot; vec3 rd=normalize(vec3(px,-uDist))*uRot;
  bool edge; vec4 c=look(ro,rd,edge);
  // 屏幕里面一条光线就够，只有机身边缘多采几条。
  if(edge) for(int i=1;i<4;i++){ vec2 j=vec2(i==1?.5:0.,i==2?.5:0.)+(i==3?vec2(.5):vec2(0.)); vec3 r2=normalize(vec3(px+(j-.25)/uRatio,-uDist))*uRot; bool e; vec4 k=look(ro,r2,e); c+=k; if(i==3) c*=.25; }
  color=c;
}`;

/** 圆角、边框、黑边（都按宽度算），有没有按键，厚度。 */
export type Shape = {
  corner: number;
  frame: number;
  border: number;
  keys: boolean;
  deep: number;
};
export type Pose = { yaw: number; pitch: number; roll: number };
export const DEEP = 0.118;
export const FAR = 5.2;
export const handset: Shape = {
  corner: 0.196,
  frame: 0.0165,
  border: 0.052,
  keys: true,
  deep: DEEP,
};

const turn = (deg: number) => (deg * Math.PI) / 180;
/** 和 CSS rotateY() rotateX() rotateZ() 同一套矩阵，按列给着色器。 */
export function rotation({ yaw, pitch, roll }: Pose) {
  const [a, b, c] = [turn(yaw), turn(pitch), turn(roll)];
  const [ca, sa, cb, sb, cc, sc] = [
    Math.cos(a),
    Math.sin(a),
    Math.cos(b),
    Math.sin(b),
    Math.cos(c),
    Math.sin(c),
  ];
  return [
    ca * cc + sa * sb * sc,
    cb * sc,
    -sa * cc + ca * sb * sc,
    -ca * sc + sa * sb * cc,
    cb * cc,
    sa * sc + ca * sb * cc,
    sa * cb,
    -sb,
    ca * cb,
  ];
}
/** 宽度交给样式里的 --w，服务端就能写出同一个姿势。 */
export const poseCss = ({ yaw, pitch, roll }: Pose) =>
  `perspective(calc(var(--w) * ${FAR})) rotateY(${yaw.toFixed(3)}deg) rotateX(${pitch.toFixed(3)}deg) rotateZ(${roll.toFixed(3)}deg) translateZ(calc(var(--w) * ${DEEP / 2}))`;

export function createDevice(
  canvas: HTMLCanvasElement,
  count: number,
  shape = handset,
) {
  const stage = createStage(canvas, FRAGMENT);
  if (!stage) return null;
  const from = Array.from({ length: count }, () => stage.texture('uFrom'));
  const to = from.map((texture) => ({ ...texture, name: 'uTo' }) as Texture);
  return {
    /** 反光只要一张小图。 */
    place(index: number, source: TexImageSource) {
      from[index].set(source);
    },
    ready: (index: number) => from[index].ready,
    draw(
      pose: Pose,
      size: readonly [number, number],
      a: number,
      b: number,
      mix: number,
      sharp: number,
    ) {
      if (!from[a].ready) return false;
      const target = from[b].ready ? b : a;
      const ratio = fit(canvas, 2 * sharp);
      stage.draw(
        {
          uRes: [canvas.width, canvas.height],
          uRatio: ratio,
          uSize: size,
          uDeep: size[0] * shape.deep,
          uShape: [shape.corner, shape.frame, shape.border, Number(shape.keys)],
          uDist: size[0] * FAR,
          uRot: rotation(pose),
          uMix: target === a ? 0 : mix,
        },
        [from[a], to[target]],
      );
      return true;
    },
    dispose: () => stage.dispose(),
  };
}
