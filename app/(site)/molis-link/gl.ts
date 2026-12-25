// 首屏两块画布共用的 WebGL2 小工具。取不到 WebGL2 时返回 null，页面退回静态图。
const VERTEX = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`;

export type Uniform = number | readonly number[];
export type Stage = {
  gl: WebGL2RenderingContext;
  draw(uniforms: Record<string, Uniform>, textures: Texture[]): void;
  texture(name: string, repeat?: boolean): Texture;
  dispose(): void;
};
export type Texture = {
  name: string;
  ready: boolean;
  set(source: TexImageSource): void;
  bind(unit: number): void;
};

export function createStage(
  canvas: HTMLCanvasElement,
  fragment: string,
): Stage | null {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
    powerPreference: 'high-performance',
    // 只有软件渲染时宁可用静态图，不让页面卡住。
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;
  // 上面那个开关拦不住所有软件渲染，再按名字认一次。
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const by = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  if (/swiftshader|llvmpipe|softpipe|basic render/i.test(by)) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    // 只在开发时看得到原因，访客得到的是静态图。
    console.warn('Molis Link hero shader', gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  const places = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!places.has(name))
      places.set(name, gl.getUniformLocation(program, name));
    return places.get(name) ?? null;
  };
  const made: WebGLTexture[] = [];
  return {
    gl,
    texture(name, repeat = false) {
      const id = gl.createTexture();
      made.push(id);
      const texture: Texture = {
        name,
        ready: false,
        set(source) {
          gl.bindTexture(gl.TEXTURE_2D, id);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            source,
          );
          gl.generateMipmap(gl.TEXTURE_2D);
          const wrap = repeat ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE;
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(
            gl.TEXTURE_2D,
            gl.TEXTURE_MIN_FILTER,
            gl.LINEAR_MIPMAP_LINEAR,
          );
          texture.ready = true;
        },
        bind(unit) {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, id);
        },
      };
      return texture;
    },
    draw(uniforms, textures) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      textures.forEach((texture, unit) => {
        texture.bind(unit);
        gl.uniform1i(at(texture.name), unit);
      });
      for (const [name, value] of Object.entries(uniforms)) {
        const list = typeof value === 'number' ? [value] : value;
        if (list.length === 1) gl.uniform1f(at(name), list[0]);
        else if (list.length === 2) gl.uniform2fv(at(name), list);
        else if (list.length === 3) gl.uniform3fv(at(name), list);
        else if (list.length === 4) gl.uniform4fv(at(name), list);
        else gl.uniformMatrix3fv(at(name), false, list);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      made.forEach((id) => gl.deleteTexture(id));
      gl.deleteProgram(program);
    },
  };
}

export async function loadImage(src: string) {
  const image = new Image();
  image.decoding = 'async';
  image.src = src;
  await image.decode();
  return image;
}

/** 画布跟着元素尺寸走，返回实际像素比。 */
export function fit(canvas: HTMLCanvasElement, cap: number) {
  const ratio = Math.min(cap, window.devicePixelRatio || 1);
  const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
  const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  return ratio;
}
