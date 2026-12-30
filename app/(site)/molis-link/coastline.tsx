'use client';

import { still } from '../../_site/matrix/spring';
import { createCoach } from './coach';
import { at, clamp, onScroll, smooth, TRAIN } from './coast';
import { useScene } from './kit';
import { live } from './motion';

/** 结尾的整幅长卷。桥上那趟车还在开。 */
export function Coastline() {
  const root = useScene(run);
  return (
    <div className="co-coastline" ref={root}>
      <img
        src={at('scroll-all')}
        alt="一幅海岸长卷，左边是清晨的工作室，右边是黄昏的灯塔，火车正从桥上开过"
        width={4200}
        height={700}
        loading="lazy"
        decoding="async"
        draggable={false}
      />
      <canvas aria-hidden="true" />
    </div>
  );
}

function run(root: HTMLElement) {
  const act = live(root);
  const canvas = act.need<HTMLCanvasElement>('canvas');
  const coach = createCoach(canvas, (s, z) => {
    const k = canvas.clientWidth / 4200;
    const p = onScroll(s, z);
    return { x: p.x * k, y: p.y * k };
  });
  const [from, to] = [TRAIN / 2 + 0.02, 1 - TRAIN / 2 - 0.02];
  let s = 0.5;
  let way = 1;
  let rest = 0;
  act.near(() => {
    coach.load().then(
      () => coach.draw(s),
      () => {},
    );
  });
  act.size(canvas, () => {
    coach.draw(s);
  });
  // 开到头歇一会儿，再开回来。
  act.frame((_now, dt) => {
    if (still()) return;
    if (rest > 0) {
      rest -= dt;
      return;
    }
    const near = Math.min(s - from, to - s);
    s = clamp(s + way * dt * 0.045 * (0.12 + smooth(0, 0.09, near)), from, to);
    if (s === from || s === to) {
      way = -way;
      rest = 2.4;
      s += way * 1e-4;
    }
    coach.draw(s);
  });
  root.dataset.on = '';
  return () => act.dispose();
}
