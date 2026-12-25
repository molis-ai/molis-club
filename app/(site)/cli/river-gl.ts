import { ASPECT, COLS, type View } from './views';

// 一格字在图集里的大小
const CW = 18;
const RH = 34;

const VERT = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`;

// 每个像素反推它落在地面的哪一点，再去图集里取字。相机和河道与底图是同一套数。
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uR;uniform vec4 uV;uniform vec3 uC;uniform vec2 uO;uniform float uS,uN;uniform sampler2D uT;out vec4 o;
float river(float z){return 1.5*clamp(abs(mod(z/4.6,2.)-1.)*2.6-.8,0.,1.)-.75;}
void main(){
  vec2 q=(vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y)-uV.xy)/uV.zw;
  float d=.672-(uC.y+(1.-q.y)*uC.z);
  if(d<.06){o=vec4(0);return;}
  float z=1.02/d;
  float X=(uC.x+q.x*uC.z*${ASPECT.toFixed(5)}-2.5)*z+uO.x,Z=z+uO.y;
  vec2 t=vec2((X-river(Z))/.9+.5,((${(1.55).toFixed(2)}+uO.y-Z)/.06-uS)/uN);
  vec4 c=texture(uT,t);
  float a=step(0.,t.x)*step(t.x,1.)*(1.-smoothstep(8.,15.,z));
  o=c*a*.9;
}`;

const DAY = ['#5f7f95', '#4f7a55', '#b0582f', '#8a5a86', '#264a66'];
const NIGHT = ['#8fa6ba', '#c9dca8', '#f0a878', '#ffdf9e', '#cfe0ea'];
const TOKEN =
  /("[^"]*"?|`[^`]*`?)|\b(const|let|return|if|else|for|of|await|async|function|throw|new|import|from|export|type|interface|typeof|null|true|false|undefined)\b|\b(\d[\w.]*)|([A-Za-z_$][\w$]*)|\s+|./g;

/** 把一段源码画成一张竖长的字图，一行一格 */
function atlas(lines: string[], night: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = COLS * CW;
  canvas.height = lines.length * RH;
  const g = canvas.getContext('2d');
  if (!g) return canvas;
  g.font = `700 ${CW / 0.602}px ui-monospace, Menlo, Consolas, monospace`;
  g.textBaseline = 'alphabetic';
  const colours = night ? NIGHT : DAY;
  lines.forEach((line, row) => {
    let col = 0;
    for (const match of line.matchAll(TOKEN)) {
      const kind = match.slice(1).findIndex(Boolean) + 1;
      g.fillStyle = colours[kind];
      for (const letter of match[0]) {
        if (letter !== ' ')
          g.fillText(letter, col * CW, row * RH + RH * 0.8, CW * 1.05);
        col += 1;
      }
    }
  });
  return canvas;
}

export type Box = { x: number; y: number; w: number; h: number };
export type River = {
  /** 画一帧。box 是整幅底图在画布里的位置，单位是画布像素 */
  draw(
    to: CanvasRenderingContext2D,
    id: number,
    view: View,
    lines: string[],
    box: Box,
    scroll: number,
  ): void;
};

let made: River | null | undefined;

/** 全页共用一个 WebGL 上下文，画好了再贴到各屏自己的画布上。不支持就返回 null，留着静态的那层字。 */
export function river(): River | null {
  if (made !== undefined) return made;
  made = null;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
  });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  const at = Object.fromEntries(
    ['uR', 'uV', 'uC', 'uO', 'uS', 'uN'].map((name) => [
      name,
      gl.getUniformLocation(program, name),
    ]),
  );
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  const textures = new Map<number, WebGLTexture>();
  const texture = (id: number, lines: string[], night: boolean) => {
    const have = textures.get(id);
    if (have) return have;
    // 同时看得见的最多两屏，再多就把最早的还回去。
    for (const [old, value] of textures) {
      if (textures.size < 3) break;
      gl.deleteTexture(value);
      textures.delete(old);
    }
    const next = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, next);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      atlas(lines, night),
    );
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    if (sharp)
      gl.texParameterf(
        gl.TEXTURE_2D,
        sharp.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(8, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
      );
    textures.set(id, next);
    return next;
  };
  made = {
    draw(to, id, view, lines, box, scroll) {
      const { width, height } = to.canvas;
      if (gl.isContextLost() || !width || !height) return;
      if (canvas.width < width) canvas.width = width;
      if (canvas.height < height) canvas.height = height;
      gl.viewport(0, canvas.height - height, width, height);
      gl.useProgram(program);
      gl.bindTexture(gl.TEXTURE_2D, texture(id, lines, !!view.night));
      // 视口贴着画布顶边，gl_FragCoord 从画布底边数起。
      gl.uniform2f(at.uR, width, canvas.height);
      gl.uniform4f(at.uV, box.x, box.y, box.w, box.h);
      gl.uniform3f(at.uC, view.x0, view.y0, view.wh);
      gl.uniform2f(at.uO, view.xo, view.zo);
      gl.uniform1f(at.uS, scroll);
      gl.uniform1f(at.uN, lines.length);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      to.clearRect(0, 0, width, height);
      to.drawImage(canvas, 0, 0, width, height, 0, 0, width, height);
    },
  };
  return made;
}
