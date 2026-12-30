// 桥上的火车。车是单独画的一长条，按桥的透视一窄条一窄条贴上去，停在哪儿都合得上。
import { COACH, onBridge, TRAIN, WALL } from './coast';
import { fit, loadImage } from './gl';
import { at } from './kit';

const SLICES = 96;

type Place = (s: number, z: number, wide: number) => { x: number; y: number };

export function createCoach(canvas: HTMLCanvasElement, place: Place = onBridge) {
  const c = canvas.getContext('2d');
  let strip: HTMLImageElement | null = null;
  const load = async () => {
    strip = await loadImage(at('train-day'));
  };
  return {
    load,
    /** s 是车身中点在桥上的位置，wide 是 1300 宽的画在屏幕上多宽 */
    draw(s: number, wide = canvas.clientWidth) {
      if (!c || !strip) return false;
      const ratio = fit(canvas, 2);
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.imageSmoothingQuality = 'high';
      const cut = (WALL - COACH.bottom) / (COACH.top - COACH.bottom);
      const w = strip.naturalWidth / SLICES;
      const h = strip.naturalHeight * (1 - cut);
      for (let n = 0; n < SLICES; n++) {
        const a = s + (n / SLICES - 0.5) * TRAIN;
        const b = s + ((n + 1) / SLICES - 0.5) * TRAIN;
        const top = place(a, COACH.top, wide);
        const foot = place(a, WALL, wide);
        const next = place(b, COACH.top, wide);
        c.drawImage(
          strip,
          n * w,
          0,
          w,
          h,
          top.x,
          top.y,
          next.x - top.x + 0.6,
          foot.y - top.y,
        );
      }
      return true;
    },
  };
}
