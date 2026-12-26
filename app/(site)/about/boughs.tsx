import { rand } from './rand';

// 叶影：几枝从右上角斜着伸进来的枝条，模糊成影子。线结松开时的窗光、桌面、结尾共用，和首屏地上的叶影是同一阵风。
// 只是画，动由各处的样式管。

const LEAF = 'M0 0C8-9 26-10 38 0C26 10 8 9 0 0Z';

export type Branch = { d: string; leaves: string[] };

/** 叶子沿着枝条长，左右交替、各歪一点 */
export function grow(count: number, seed: string): Branch[] {
  return Array.from({ length: count }, (_, b) => {
    const r = (salt: number) => rand(`${seed}-${b}`, salt);
    const x0 = 1000 - r(1) * 120;
    const y0 = -20 + r(2) * 260;
    const angle = Math.PI * (0.78 + r(3) * 0.2);
    const length = 380 + r(4) * 360;
    const bend = (r(5) - 0.5) * 160;
    const x1 = x0 + Math.cos(angle) * length;
    const y1 = y0 + Math.sin(angle) * length;
    const cx = (x0 + x1) / 2 + Math.sin(angle) * bend;
    const cy = (y0 + y1) / 2 - Math.cos(angle) * bend;
    const at = (t: number) => ({
      x: (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1,
      y: (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1,
    });
    const leaves = Array.from(
      { length: 16 + Math.floor(r(6) * 10) },
      (_leaf, i) => {
        const t = 0.08 + (i / 26) * 0.92 + (r(10 + i) - 0.5) * 0.04;
        const p = at(Math.min(t, 1));
        const q = at(Math.min(t + 0.01, 1));
        const along = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
        const side = i % 2 ? 1 : -1;
        const turn = along + side * (38 + r(40 + i) * 34);
        const size = 0.9 + r(70 + i) * 1.1;
        return `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${size.toFixed(2)})`;
      },
    );
    return {
      d: `M${x0.toFixed(1)} ${y0.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`,
      leaves,
    };
  });
}

export function Boughs({ branches }: { branches: Branch[] }) {
  return (
    <svg viewBox="0 0 1000 700" preserveAspectRatio="xMaxYMin slice">
      {branches.map((branch, b) => (
        <g key={b}>
          <path className="bo-twig" d={branch.d} />
          {branch.leaves.map((transform, i) => (
            <path key={i} d={LEAF} transform={transform} />
          ))}
        </g>
      ))}
    </svg>
  );
}
