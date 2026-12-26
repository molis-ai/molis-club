// 光标到哪，画就画到哪。
// 画布上平时只有大笔底色；光标停在哪里，就在哪里一笔一笔往细里画：中号的平色 → 小号的平色 → 揭出画完的那一层。
// 移开以后又是一笔一笔地松回去。笔触当场落下，所以每次画出来的都不一样；没有动静时不占一帧。
// 画由 specs/tool-rebuild/painter 的程序画出，这里只负责在页面上落笔。

const VERT = `#version 300 es
precision highp float;layout(location=0)in vec4 a;layout(location=1)in vec4 b;
uniform vec2 uS;uniform vec4 uC;uniform sampler2D fine;out vec2 q;out vec2 uv;flat out vec4 k;flat out vec3 col;
void main(){float u=float(gl_VertexID/2)/7.*2.-1.,s=float(gl_VertexID%2)*2.-1.;
 vec2 l=vec2(u*a.w*.5,s*b.x*.5+b.y*(u*u-.33)*a.w);float c=cos(a.z),n=sin(a.z);vec2 p=a.xy+vec2(l.x*c-l.y*n,l.x*n+l.y*c);
 gl_Position=vec4(p.x/uS.x*2.-1.,1.-p.y/uS.y*2.,0,1);uv=uC.xy+vec2(p.x/uS.x,1.-p.y/uS.y)*uC.zw;q=vec2(u,s);k=vec4(b.z,b.w,a.w,b.x);
 vec2 m=uC.xy+vec2(a.x/uS.x,1.-a.y/uS.y)*uC.zw;col=textureLod(fine,m,b.z<.5?4.6:3.).rgb;col+=(fract(b.w*7.31)-.5)*.045+mix(vec3(-.014,-.002,.022),vec3(.020,.006,-.016),fract(b.w*3.7))*.8;}`;
const FRAG = `#version 300 es
precision highp float;in vec2 q;in vec2 uv;flat in vec4 k;flat in vec3 col;uniform sampler2D fine,loose;out vec4 o;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){float v=q.y*k.w*.5,u=q.x*k.z*.5,s=k.y;
 float b1=vn(vec2(v/.9+s*91.,u/60.+s*17.)),b2=vn(vec2(v/2.2+s*57.,u/110.+s*31.)),b=b1*.55+b2*.45;
 float load=.95-.55*smoothstep(-.2,1.05,q.x),dry=smoothstep(load-.02,load-.32,b*.92);
 float al=(1.-smoothstep(.78,1.,abs(q.x)+.30*(b2-.5)))*(1.-smoothstep(.72,1.02,abs(q.y)+.25*(b1-.5)))*mix(1.,dry,.85);
 if(al<.02)discard;vec3 c=k.x<1.5?col*(1.+(b-.5)*.10):k.x<2.5?textureLod(fine,uv,0.).rgb:textureLod(loose,uv,0.).rgb;o=vec4(c,al*(k.x<1.5?.93:.97));}`;
const FULL = `#version 300 es
out vec2 q;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);q=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const COPY = `#version 300 es
precision highp float;uniform sampler2D loose;uniform vec4 uC;in vec2 q;out vec4 o;void main(){o=vec4(texture(loose,uC.xy+q*uC.zw).rgb,1);}`;

/** 台面上的一块：左、上、右、下（CSS 像素） */
export type Box = [number, number, number, number];
export type Taken = { blob: Blob; url: string; width: number; height: number };
export type Easel = {
  /** 每样东西的主体在台面上的位置 */
  box: Readonly<Record<number, Box>>;
  size: () => [number, number];
  /** 手在这里（台面坐标） */
  point: (x: number, y: number) => void;
  leave: () => void;
  /** 指着的是哪样东西，0 是背景 */
  near: (x: number, y: number) => number;
  /** 把这样东西整个画完；0 是放开 */
  look: (id: number) => void;
  /** 把这一块画完，从哪一点往外铺；null 是放开 */
  area: (box: Box | null, from?: [x: number, y: number]) => void;
  /** 开灯、关灯：光从台灯那里往外铺，或者收回去 */
  lamp: (on: boolean) => void;
  /** 画完几成：0 到 1，从左上往右下 */
  part: (amount: number) => void;
  /** 等这样东西画完；最多等一秒多，不让人干等 */
  ripen: (id: number) => Promise<void>;
  /** 取下一块：取的就是此刻画成的样子 */
  take: (box: Box, type?: string, quality?: number) => Promise<Taken>;
  /** 现在画完了几成（量出来的） */
  done: () => number;
  stats: () => { strokes: number; cost: number };
  stop: () => void;
};

/** 画布 → 画架。镜头（lens）指到一块画布时从这里找它的画架 */
export const easels = new WeakMap<Element, Easel>();

/** 台灯的编号 */
const LAMP = 13;
const CELL = 22;
const MAX = 2400;
const ramp = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const grab = async (src: string) => {
  const reply = await fetch(src);
  if (!reply.ok) throw new Error(`没有取到 ${src}`);
  return reply.blob();
};
/** 让出一帧：搬画上架要好几步，分开做，页面滑动时不卡 */
const breathe = () =>
  new Promise<void>((next) => {
    requestAnimationFrame(() => next());
  });
const LEAN = [130, 70] as const;

type Rig = {
  g: WebGL2RenderingContext;
  stroke: WebGLProgram;
  copy: WebGLProgram;
};
const rigs = new WeakMap<HTMLCanvasElement, Promise<Rig | null>>();

/** 支起画架：建好 GPU 环境、编好笔刷。趁空闲先做，滑到时就不卡 */
export function prepare(canvas: HTMLCanvasElement): Promise<Rig | null> {
  const ready = rigs.get(canvas);
  if (ready) return ready;
  const rig = (async () => {
    const g = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      powerPreference: 'low-power',
    });
    if (!g) return null;
    const program = (vert: string, frag: string) => {
      const made = g.createProgram();
      for (const [type, code] of [
        [g.VERTEX_SHADER, vert],
        [g.FRAGMENT_SHADER, frag],
      ] as const) {
        const shader = g.createShader(type)!;
        g.shaderSource(shader, code);
        g.compileShader(shader);
        g.attachShader(made, shader);
      }
      g.linkProgram(made);
      return made;
    };
    const stroke = program(VERT, FRAG);
    const copy = program(FULL, COPY);
    // 编译在后台进行，没好之前不去问结果，一问就得干等
    const later = g.getExtension('KHR_parallel_shader_compile');
    for (let n = 0; later && n < 240; n++) {
      if (
        [stroke, copy].every((made) =>
          g.getProgramParameter(made, later.COMPLETION_STATUS_KHR),
        )
      )
        break;
      await breathe();
    }
    if (
      g.isContextLost() ||
      !g.getProgramParameter(stroke, g.LINK_STATUS) ||
      !g.getProgramParameter(copy, g.LINK_STATUS)
    )
      return null;
    return { g, stroke, copy };
  })();
  rigs.set(canvas, rig);
  return rig;
}

/** 整页离开时才真的拆掉 */
export function dismantle(canvas: HTMLCanvasElement) {
  void rigs
    .get(canvas)
    ?.then((rig) => rig?.g.getExtension('WEBGL_lose_context')?.loseContext());
  rigs.delete(canvas);
}

export async function createEasel(
  canvas: HTMLCanvasElement,
  source: {
    fine: string;
    loose: string;
    map: string;
    /** 一开始就画完的东西 */
    start?: number[];
    /** 这几样一直画完，不等人来看 */
    keep?: boolean;
    /** 台面比画窄时，从左边让出几成 */
    pan?: number;
    /** 收得快：给「一拨就亮、一拨就灭」用 */
    swift?: boolean;
  },
): Promise<Easel | null> {
  const rig = await prepare(canvas);
  if (!rig) return null;
  const { g, stroke, copy } = rig;
  // 解码都在主线程外面做
  const upright = { imageOrientation: 'flipY' } as const;
  const whole = grab(source.fine);
  const [fine, loose, map, hint] = await Promise.all([
    whole.then((blob) => createImageBitmap(blob, upright)),
    grab(source.loose).then((blob) => createImageBitmap(blob, upright)),
    grab(source.map).then((blob) => createImageBitmap(blob)),
    whole.then((blob) =>
      createImageBitmap(blob, {
        resizeWidth: LEAN[0],
        resizeHeight: LEAN[1],
        resizeQuality: 'medium',
      }),
    ),
  ]);
  if (g.isContextLost()) return null;
  const shape = fine.width / fine.height;

  // 分成几条传上去，每帧一条
  const textures: WebGLTexture[] = [];
  for (const [unit, image] of [fine, loose].entries()) {
    const { width, height } = image;
    const texture = g.createTexture();
    textures.push(texture);
    const hold = () => {
      g.activeTexture(g.TEXTURE0 + unit);
      g.bindTexture(g.TEXTURE_2D, texture);
    };
    hold();
    g.texStorage2D(
      g.TEXTURE_2D,
      Math.floor(Math.log2(Math.max(width, height))) + 1,
      g.RGBA8,
      width,
      height,
    );
    const tall = Math.ceil(height / 6);
    for (let y = 0; y < height; y += tall) {
      const high = Math.min(tall, height - y);
      const strip = await createImageBitmap(image, 0, y, width, high);
      await breathe();
      if (g.isContextLost()) return null;
      hold();
      g.texSubImage2D(g.TEXTURE_2D, 0, 0, y, g.RGBA, g.UNSIGNED_BYTE, strip);
      strip.close();
    }
    image.close();
    g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
  }
  await breathe();
  const data = new Float32Array(MAX * 8);
  const strokes = g.createVertexArray();
  const bare = g.createVertexArray();
  const buffer = g.createBuffer();
  g.bindVertexArray(strokes);
  g.bindBuffer(g.ARRAY_BUFFER, buffer);
  g.bufferData(g.ARRAY_BUFFER, data.byteLength, g.DYNAMIC_DRAW);
  for (const slot of [0, 1]) {
    g.enableVertexAttribArray(slot);
    g.vertexAttribPointer(slot, 4, g.FLOAT, false, 32, slot * 16);
    g.vertexAttribDivisor(slot, 1);
  }

  const pixels = (image: ImageBitmap, w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true })!;
    x.drawImage(image, 0, 0, w, h);
    return x.getImageData(0, 0, w, h).data;
  };
  // 哪一块是什么东西：一张很小的编号图
  const mw = map.width;
  const mh = map.height;
  const ids = new Uint8Array(mw * mh);
  {
    const p = pixels(map, mw, mh);
    for (let i = 0; i < ids.length; i++) ids[i] = Math.round(p[i * 4]! / 10);
  }
  // 笔往哪边走：顺着画里明暗的边
  const [DW, DH] = LEAN;
  const lean = new Float32Array(DW * DH);
  {
    const p = pixels(hint, DW, DH);
    const light = (x: number, y: number) => {
      const i =
        (Math.min(DH - 1, Math.max(0, y)) * DW +
          Math.min(DW - 1, Math.max(0, x))) *
        4;
      return p[i]! * 0.3 + p[i + 1]! * 0.59 + p[i + 2]! * 0.11;
    };
    for (let y = 0; y < DH; y++)
      for (let x = 0; x < DW; x++) {
        let e = 0;
        let f = 0;
        let h = 0;
        for (let j = -1; j < 2; j++)
          for (let i = -1; i < 2; i++) {
            const dx = light(x + i + 1, y + j) - light(x + i - 1, y + j);
            const dy = light(x + i, y + j + 1) - light(x + i, y + j - 1);
            e += dx * dx;
            f += dx * dy;
            h += dy * dy;
          }
        const sure = Math.hypot(e - h, 2 * f) / (e + h + 60);
        lean[y * DW + x] =
          sure > 0.3
            ? 0.5 * Math.atan2(2 * f, e - h) + Math.PI / 2
            : 0.25 * Math.sin(x * 0.21 + y * 0.13);
      }
  }

  let W = 0;
  let H = 0;
  let dpr = 1;
  let keep: WebGLTexture | null = null;
  let fbo: WebGLFramebuffer | null = null;
  let crop: Box = [0, 0, 1, 1]; // 取景：左、下、宽、高（画面比例）
  let cols = 0;
  let rows = 0;
  let ripe = new Float32Array(0); // 每格画到几成
  let want = new Float32Array(0);
  let seen = new Float64Array(0);
  let owner: Set<number>[] = [];
  let count = 0;
  let laid = 0;
  let glazed = { of: -1, layers: 0 };
  let cost = 0;
  const box: Record<number, Box> = {};
  const hand = { x: 0, y: 0, in: false, speed: 0, still: 0, at: 0 };
  let focus = 0;
  let since = 0;
  let zone: Box | null = null;
  let portion = 0;
  let touched = false;
  let last = 0;
  let raf = 0;
  let ended = false;
  const { start = [], keep: stays = false, pan = 0.24, swift = false } = source;

  const bind = (made: WebGLProgram) => {
    g.useProgram(made);
    g.uniform4f(g.getUniformLocation(made, 'uC'), ...crop);
    g.uniform1i(g.getUniformLocation(made, 'fine'), 0);
    g.uniform1i(g.getUniformLocation(made, 'loose'), 1);
    g.uniform2f(g.getUniformLocation(made, 'uS'), W, H);
  };
  const show = () => {
    g.bindFramebuffer(g.READ_FRAMEBUFFER, fbo);
    g.bindFramebuffer(g.DRAW_FRAMEBUFFER, null);
    const { width: w, height: h } = canvas;
    g.blitFramebuffer(0, 0, w, h, 0, 0, w, h, g.COLOR_BUFFER_BIT, g.NEAREST);
  };
  function fit() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const d = Math.min(2, window.devicePixelRatio || 1);
    if (!w || !h || (w === W && h === H && d === dpr && keep)) return;
    W = w;
    H = h;
    dpr = d;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    // 窄屏取左边一点，花和水罐在画里
    const k = W / H / shape;
    crop = k > 1 ? [0, (1 - 1 / k) / 2, 1, 1 / k] : [(1 - k) * pan, 0, k, 1];
    g.deleteTexture(keep);
    g.deleteFramebuffer(fbo);
    keep = g.createTexture();
    fbo = g.createFramebuffer();
    g.activeTexture(g.TEXTURE2);
    g.bindTexture(g.TEXTURE_2D, keep);
    g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, canvas.width, canvas.height);
    g.bindFramebuffer(g.FRAMEBUFFER, fbo);
    g.framebufferTexture2D(
      g.FRAMEBUFFER,
      g.COLOR_ATTACHMENT0,
      g.TEXTURE_2D,
      keep,
      0,
    );
    g.viewport(0, 0, canvas.width, canvas.height);
    g.disable(g.BLEND);
    g.bindVertexArray(bare);
    bind(copy);
    g.drawArrays(g.TRIANGLES, 0, 3);
    cols = Math.ceil(W / CELL);
    rows = Math.ceil(H / CELL);
    ripe = new Float32Array(cols * rows);
    want = new Float32Array(cols * rows);
    seen = new Float64Array(cols * rows);
    owner = Array.from({ length: cols * rows }, () => new Set<number>());
    const spots: Record<number, [number[], number[]]> = {};
    for (let j = 0; j < mh; j++)
      for (let i = 0; i < mw; i++) {
        const id = ids[j * mw + i]!;
        if (!id) continue;
        const x = (((i + 0.5) / mw - crop[0]) / crop[2]) * W;
        const y = (1 - (1 - (j + 0.5) / mh - crop[1]) / crop[3]) * H;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        owner[Math.floor(y / CELL) * cols + Math.floor(x / CELL)]!.add(id);
        const spot = (spots[id] ??= [[], []]);
        spot[0].push(x);
        spot[1].push(y);
      }
    for (const id of Object.keys(box)) delete box[Number(id)];
    // 框按东西的主体收，不被一根细枝、一片落下的花瓣撑大
    for (const [id, spot] of Object.entries(spots)) {
      const [xs, ys] = spot.map((v) => v.sort((a, b) => a - b)) as [
        number[],
        number[],
      ];
      const cut = Math.floor(xs.length * 0.006);
      box[Number(id)] = [
        xs[cut]!,
        ys[cut]!,
        xs.at(-1 - cut)!,
        ys.at(-1 - cut)!,
      ];
    }
    bind(stroke);
    show();
  }

  const idAt = (x: number, y: number) => {
    const i = Math.floor((crop[0] + (x / W) * crop[2]) * mw);
    const j = Math.floor((1 - (crop[1] + (1 - y / H) * crop[3])) * mh);
    return i < 0 || j < 0 || i >= mw || j >= mh ? 0 : ids[j * mw + i]!;
  };
  const cellAt = (x: number, y: number) =>
    x < 0 || y < 0 || x >= W || y >= H
      ? -1
      : Math.floor(y / CELL) * cols + Math.floor(x / CELL);
  const leanAt = (x: number, y: number) => {
    const i = Math.floor((crop[0] + (x / W) * crop[2]) * DW);
    const j = Math.floor((1 - (crop[1] + (1 - y / H) * crop[3])) * DH);
    return lean[
      Math.min(DH - 1, Math.max(0, j)) * DW + Math.min(DW - 1, Math.max(0, i))
    ]!;
  };
  /** 落一笔。kind：0 中号平色，1 小号平色，2 画完的那一层，3 松回大笔 */
  function dab(x: number, y: number, long: number, wide: number, kind: number) {
    if (count >= MAX) return;
    const t = leanAt(x, y) + (Math.random() - 0.5) * 0.42;
    const dx = Math.cos(t) * long * 0.45;
    const dy = Math.sin(t) * long * 0.45;
    // 笔头笔尾不踩到已经画完的、正被人看着的地方
    for (const s of [-1, 1]) {
      const c = cellAt(x + s * dx, y + s * dy);
      if (c < 0) continue;
      const spoils =
        kind < 2
          ? ripe[c]! > 0.72
          : kind > 2 && (want[c]! > 0.3 || owner[c]!.has(focus));
      if (spoils) {
        long *= 0.42;
        wide *= 0.62;
        break;
      }
    }
    data.set(
      [x, y, t, long, wide, (Math.random() - 0.5) * 0.1, kind, Math.random()],
      count++ * 8,
    );
  }

  function step(now: number) {
    raf = 0;
    if (ended || g.isContextLost()) return;
    const from = performance.now();
    const dt = Math.min(50, last ? now - last : 16);
    last = now;
    if (now - hand.at > 40) hand.speed *= 0.8;
    // 划得快就什么都不画；停得越久，画开的一圈越大
    const calm = hand.in ? 1 - ramp(0.45, 1.3, hand.speed) : 0;
    const reach = 62 + 96 * ramp(0, 900, now - hand.still);
    let busy = false;
    count = 0;
    for (let c = 0; c < ripe.length; c++) {
      const cx = ((c % cols) + 0.5) * CELL;
      const cy = (Math.floor(c / cols) + 0.5) * CELL;
      const far = Math.hypot(cx - hand.x, cy - hand.y);
      const rough = Math.sin(c * 12.9);
      let w =
        calm * (1 - ramp(reach * 0.5, reach, far + 16 * Math.sin(c * 1.7)));
      const waited = now - since;
      if (focus && owner[c]!.has(focus) && waited > far * 0.9) w = 1;
      if ((stays || !touched) && start.some((id) => owner[c]!.has(id))) w = 1;
      if (
        zone &&
        waited > far * 0.8 &&
        cx > zone[0] + rough * 14 &&
        cx < zone[2] + rough * 14 &&
        cy > zone[1] + rough * 14 &&
        cy < zone[3] + rough * 14
      )
        w = 1;
      if (
        portion &&
        (cx / W) * 0.6 + (cy / H) * 0.3 + (rough * 0.5 + 0.5) * 0.1 < portion
      )
        w = 1;
      want[c] = w;
      if (w > ripe[c]! + 0.02) {
        busy = true;
        seen[c] = now;
        const stage = ripe[c]! < 0.3 ? 0 : ripe[c]! < 0.62 ? 1 : 2;
        const rate = [0.0042, 0.0105, 0.017][stage]! * dt;
        for (let n = Math.floor(rate + Math.random()); n > 0; n--) {
          const x = cx + (Math.random() - 0.5) * CELL * 1.5;
          const y = cy + (Math.random() - 0.5) * CELL * 1.5;
          const r = 0.75 + Math.random() * 0.5;
          if (stage === 0) dab(x, y, 96 * r, 25 * r, 0);
          else if (stage === 1) dab(x, y, 42 * r, 10 * r, 1);
          else dab(x, y, 62 * r, 19 * r, 2);
        }
        ripe[c] = Math.min(1, ripe[c]! + dt / 640);
      } else if (ripe[c]! > 0 && w < 0.02) {
        busy = true;
        const rest = swift
          ? Math.max(0, far * 0.5 - waited) + 40
          : 1900 + 900 * rough * rough;
        if (now - seen[c]! > rest) {
          if (Math.random() < (swift ? 0.0026 : 0.00078) * dt) {
            const r = 0.8 + Math.random() * 0.5;
            dab(cx, cy, 170 * r, 46 * r, 3);
          }
          ripe[c] = Math.max(0, ripe[c]! - dt / (swift ? 700 : 2400));
          if (!ripe[c] && Math.random() < 0.5) dab(cx, cy, 120, 40, 3);
        }
      } else if (w >= 0.02) seen[c] = now;
    }
    // 灯全亮或全灭以后，再轻轻罩几层，把笔触之间漏掉的小点盖住
    if (swift && !busy) {
      const lit = ripe.length > 0 && ripe.every((v) => v > 0.98);
      const dark = ripe.every((v) => v < 0.02);
      const side = lit ? 0 : dark ? 1 : -1;
      if (side !== glazed.of) glazed = { of: side, layers: 0 };
      if (side >= 0 && glazed.layers < 26) {
        glazed.layers++;
        busy = true;
        g.bindFramebuffer(g.FRAMEBUFFER, fbo);
        g.bindVertexArray(bare);
        bind(copy);
        g.uniform1i(g.getUniformLocation(copy, 'loose'), side);
        g.enable(g.BLEND);
        g.blendColor(0, 0, 0, glazed.layers === 26 ? 1 : 0.14);
        g.blendFunc(g.CONSTANT_ALPHA, g.ONE_MINUS_CONSTANT_ALPHA);
        g.drawArrays(g.TRIANGLES, 0, 3);
        g.disable(g.BLEND);
        g.uniform1i(g.getUniformLocation(copy, 'loose'), 1);
        bind(stroke);
        show();
      }
    } else glazed.of = -1;
    if (count) {
      g.bindFramebuffer(g.FRAMEBUFFER, fbo);
      g.bindVertexArray(strokes);
      g.enable(g.BLEND);
      // 透明度锁在 1：屏幕上看不出差别，取下来存成图片时才不会发黑
      g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ZERO, g.ONE);
      g.bindBuffer(g.ARRAY_BUFFER, buffer);
      g.bufferSubData(g.ARRAY_BUFFER, 0, data, 0, count * 8);
      g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 16, count);
      g.disable(g.BLEND);
      show();
    }
    laid += count;
    cost = cost * 0.95 + (performance.now() - from) * 0.05;
    // 画是从手边往外铺开的，头一帧还没轮到远处，不能就此停下
    if (busy || now - hand.at < 1200 || now - since < 1800) wake();
    else last = 0;
  }
  function wake() {
    if (!raf && !ended) raf = requestAnimationFrame(step);
  }
  const from = (x: number, y: number) => {
    since = performance.now();
    if (!hand.in) {
      hand.x = x;
      hand.y = y;
    }
  };

  const easel: Easel = {
    box,
    size: () => [W, H],
    point(x, y) {
      const now = performance.now();
      const gone = Math.hypot(x - hand.x, y - hand.y);
      if (hand.in)
        hand.speed =
          hand.speed * 0.7 + (0.3 * gone) / Math.max(1, now - hand.at);
      if (gone > 3) hand.still = now;
      Object.assign(hand, { x, y, in: true, at: now });
      touched = true;
      wake();
    },
    leave() {
      hand.in = false;
      hand.speed = 0;
      wake();
    },
    near(x, y) {
      let id = idAt(x, y);
      for (let k = 0; !id && k < 8; k++)
        id = idAt(x + 9 * Math.cos(k * 0.785), y + 9 * Math.sin(k * 0.785));
      return id;
    },
    look(id) {
      if (id === focus) return;
      focus = id;
      const b = box[id];
      if (b) from((b[0] + b[2]) / 2, (b[1] + b[3]) / 2);
      if (id) touched = true;
      wake();
    },
    area(next, origin) {
      if (origin) {
        since = performance.now();
        Object.assign(hand, { x: origin[0], y: origin[1], in: false });
      } else if (next && !zone)
        from((next[0] + next[2]) / 2, (next[1] + next[3]) / 2);
      zone = next;
      wake();
    },
    lamp(on) {
      const [l, t, r, b] = box[LAMP] ?? [0, 0, W, H];
      easel.area(on ? [-40, -40, W + 40, H + 40] : null, [
        (l + r) / 2,
        t + (b - t) * 0.3,
      ]);
    },
    part(amount) {
      if (amount === portion) return;
      portion = amount;
      wake();
    },
    async ripen(id) {
      const until = performance.now() + 1300;
      while (
        !ended &&
        performance.now() < until &&
        owner.some((has, c) => has.has(id) && ripe[c]! < 0.98)
      )
        await new Promise((next) => requestAnimationFrame(next));
    },
    async take([x0, y0, x1, y1], type = 'image/png', quality = 0.8) {
      const w = Math.round((x1 - x0) * dpr);
      const h = Math.round((y1 - y0) * dpr);
      const up = new Uint8ClampedArray(w * h * 4);
      g.bindFramebuffer(g.FRAMEBUFFER, fbo);
      g.readPixels(
        Math.round(x0 * dpr),
        Math.round((H - y1) * dpr),
        w,
        h,
        g.RGBA,
        g.UNSIGNED_BYTE,
        up,
      );
      const down = new Uint8ClampedArray(up.length);
      for (let y = 0; y < h; y++)
        down.set(up.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      c.getContext('2d')!.putImageData(new ImageData(down, w, h), 0, 0);
      const blob = await new Promise<Blob>((done, fail) =>
        c.toBlob(
          (made) => (made ? done(made) : fail(new Error('没有取到这一块'))),
          type,
          quality,
        ),
      );
      return { blob, url: URL.createObjectURL(blob), width: w, height: h };
    },
    done: () =>
      ripe.length ? ripe.reduce((sum, v) => sum + v, 0) / ripe.length : 0,
    stats: () => ({ strokes: laid, cost }),
    stop() {
      ended = true;
      cancelAnimationFrame(raf);
      watch.disconnect();
      easels.delete(canvas);
      // 只还显存，画架留着，回来时接着用
      for (const texture of [...textures, keep]) g.deleteTexture(texture);
      g.deleteFramebuffer(fbo);
      g.deleteBuffer(buffer);
      g.deleteVertexArray(strokes);
      g.deleteVertexArray(bare);
    },
  };
  const watch = new ResizeObserver(() => {
    fit();
    wake();
  });
  fit();
  watch.observe(canvas);
  wake();
  easels.set(canvas, easel);
  return easel;
}
