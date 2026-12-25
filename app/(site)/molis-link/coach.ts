// 桥上的火车。车是单独画的一长条，按桥的透视一窄条一窄条贴上去，停在哪儿都合得上。
import { COACH, hours, onBridge, TRAIN, WALL, weights } from './coast';
import { fit, loadImage } from './gl';
import { at } from './kit';

const SLICES = 96;

type Place = (s: number, z: number, wide: number) => { x: number; y: number };

export function createCoach(
  canvas: HTMLCanvasElement,
  only?: 'day',
  place: Place = onBridge,
) {
  const c = canvas.getContext('2d');
  const strips: (HTMLImageElement | null)[] = hours.map(() => null);
  let ready = false;
  const load = async () => {
    await Promise.all(
      hours.map(async (hour, i) => {
        if (only && hour !== only) return;
        strips[i] = await loadImage(at(`train-${hour}`));
      }),
    );
    ready = true;
  };
  return {
    load,
    /** s 是车身中点在桥上的位置，t 是天色，wide 是 1300 宽的画在屏幕上多宽 */
    draw(s: number, t = 0, wide = canvas.clientWidth) {
      if (!c || !ready) return false;
      const ratio = fit(canvas, 2);
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.imageSmoothingQuality = 'high';
      const layers = [1, ...(only ? [] : weights(t))];
      const cut = (WALL - COACH.bottom) / (COACH.top - COACH.bottom);
      for (const [i, alpha] of layers.entries()) {
        const strip = strips[i];
        if (!strip || alpha < 0.004) continue;
        c.globalAlpha = alpha;
        const w = strip.naturalWidth / SLICES;
        const h = strip.naturalHeight * (1 - cut);
        for (let n = 0; n < SLICES; n++) {
          const a = s + (n / SLICES - 0.5) * TRAIN;
          const b = s + ((n + 1) / SLICES - 0.5) * TRAIN;
          const top = place(a, COACH.top, wide);
          const foot = place(a, WALL, wide);
          const next = place(b, COACH.top, wide);
          c.drawImage(strip, n * w, 0, w, h, top.x, top.y, next.x - top.x + 0.6, foot.y - top.y);
        }
      }
      c.globalAlpha = 1;
      return true;
    },
  };
}
