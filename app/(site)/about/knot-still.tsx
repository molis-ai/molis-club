import {
  COAT,
  FEET,
  FOLDS,
  HAIR,
  LEFT_ARM,
  LEFT_HAND,
  rightArm,
  TROUSERS,
} from './figure';
import { curve, plan, strandAt, strandCount } from './knot-plan';

// 没有 JS 时「线结」那一屏的画：同一套几何，画一张缠着的。只在 <noscript> 里。

const scene = plan(1440, 900);
const u = scene.man.h / 100;
const arm = rightArm(0);
const threads = Array.from({ length: strandCount }, (_, i) => {
  // 隔一个点取一个，够圆滑了
  return curve(strandAt(scene, i, 0).filter((_bead, j) => j % 2 === 0));
});

export function KnotStill() {
  return (
    <svg
      className="kn-still"
      viewBox="590 70 850 700"
      fill="none"
      stroke="#3b372f"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M600 752.5H1400" strokeOpacity={0.3} />
      {threads.map((d) => (
        <path key={d} d={d} strokeOpacity={0.6} strokeWidth={1.1} />
      ))}
      <g
        transform={`translate(${scene.man.from} ${scene.floor - scene.man.h}) scale(${u.toFixed(3)})`}
        stroke="#1e1d1b"
        strokeWidth={0.5}
        fill="#fdfaf3"
      >
        <path d={FEET} />
        <path d={TROUSERS} fill="#efe7d8" />
        <path d={LEFT_HAND} />
        <path d={LEFT_ARM} />
        <path d={arm.hand} />
        <path d={arm.sleeve} />
        <path d={COAT} />
        <path d={FOLDS} fill="none" strokeOpacity={0.55} strokeWidth={0.3} />
        <path d={HAIR} fill="#39322a" />
      </g>
      <path
        d="M1044 624C1080 700 1150 740 1218 664"
        stroke="#ea9260"
        strokeWidth={2.4}
      />
    </svg>
  );
}
