// 离线渲染首屏里没有现成照片的部分：工作室的桌子和显示器，路上的车窗和小桌。
// 用法：PLAYWRIGHT_MODULE=… CHROMIUM_PATH=… node scripts/link-render/render.mjs desk 2400 1500 400
// 输出同目录的 <名字>.webp，窗外和背景留透明。礼盒和车共用一份：… truck 1200 746 260 scripts/link-render/gift.webp 'M 1.'
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const [name, W = '2400', H = '1500', SPP = '400', to, define] =
  process.argv.slice(2);
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ?? 'playwright'
);
const here = new URL('./', import.meta.url);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage();
page.on('console', (message) => console.log(message.text()));
const url = await page.evaluate(
  async ({ trace, W, H, SPP }) => {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const g = canvas.getContext('webgl2', {
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
    });
    g.getExtension('EXT_color_buffer_float');
    const vertex = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`;
    const develop = `#version 300 es
precision highp float;uniform sampler2D t;uniform float n;out vec4 o;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec4 c=texelFetch(t,ivec2(gl_FragCoord.xy),0)/n;vec3 k=c.a>0.?c.rgb/c.a:vec3(0);o=vec4(pow(aces(k*.62),vec3(1./2.2)),c.a);}`;
    const make = (fragment) => {
      const program = g.createProgram();
      for (const [type, source] of [
        [g.VERTEX_SHADER, vertex],
        [g.FRAGMENT_SHADER, fragment],
      ]) {
        const shader = g.createShader(type);
        g.shaderSource(shader, source);
        g.compileShader(shader);
        if (!g.getShaderParameter(shader, g.COMPILE_STATUS))
          console.log(g.getShaderInfoLog(shader));
        g.attachShader(program, shader);
      }
      g.linkProgram(program);
      return program;
    };
    const [tracer, final] = [make(trace), make(develop)];
    const buffers = [0, 1].map(() => {
      const texture = g.createTexture();
      g.bindTexture(g.TEXTURE_2D, texture);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, W, H, 0, g.RGBA, g.FLOAT, null);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST);
      const frame = g.createFramebuffer();
      g.bindFramebuffer(g.FRAMEBUFFER, frame);
      g.framebufferTexture2D(
        g.FRAMEBUFFER,
        g.COLOR_ATTACHMENT0,
        g.TEXTURE_2D,
        texture,
        0,
      );
      g.clear(g.COLOR_BUFFER_BIT);
      return { texture, frame };
    });
    g.viewport(0, 0, W, H);
    g.enable(g.SCISSOR_TEST);
    for (let i = 0; i < SPP; i++) {
      g.useProgram(tracer);
      g.bindFramebuffer(g.FRAMEBUFFER, buffers[(i + 1) % 2].frame);
      g.bindTexture(g.TEXTURE_2D, buffers[i % 2].texture);
      g.uniform2f(g.getUniformLocation(tracer, 'uRes'), W, H);
      g.uniform1i(g.getUniformLocation(tracer, 'uFrame'), i + 1);
      for (let y = 0; y < H; y += 250) {
        g.scissor(0, y, W, 250);
        g.drawArrays(g.TRIANGLES, 0, 3);
        g.flush();
      }
      if (i % 4 === 3)
        g.readPixels(0, 0, 1, 1, g.RGBA, g.FLOAT, new Float32Array(4));
    }
    g.disable(g.SCISSOR_TEST);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.useProgram(final);
    g.bindTexture(g.TEXTURE_2D, buffers[SPP % 2].texture);
    g.uniform1f(g.getUniformLocation(final, 'n'), SPP);
    g.drawArrays(g.TRIANGLES, 0, 3);
    return canvas.toDataURL('image/png');
  },
  {
    trace: (await readFile(new URL(`${name}.frag`, here), 'utf8')).replace(
      'precision highp int;',
      (all) => all + (define ? `\n#define ${define}` : ''),
    ),
    W: Number(W),
    H: Number(H),
    SPP: Number(SPP),
  },
);
await browser.close();
await sharp(Buffer.from(url.split(',')[1], 'base64'))
  .webp({ quality: 92, alphaQuality: 100, smartSubsample: true })
  .toFile(to ?? new URL(`${name}.webp`, here).pathname);
