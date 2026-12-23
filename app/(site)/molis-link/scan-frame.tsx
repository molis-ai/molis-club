import { useRef, type ReactNode } from 'react';

const width = 212,
  height = 272;
const corners = ['左上', '右上', '右下', '左下'];
type Point = { x: number; y: number };
export const edges: Point[] = [
  { x: 0, y: 0 },
  { x: width, y: 0 },
  { x: width, y: height },
  { x: 0, y: height },
];

// 从矩形的四个角算出到取景框的透视变换，再反过来把选中的纸面铺平。
// 坐标只对示例纸张有效，不调用摄像头或上传图片。
function straighten([a, b, c, d]: Point[]) {
  const dx = a.x - b.x + c.x - d.x,
    dy = a.y - b.y + c.y - d.y;
  const ux = b.x - c.x,
    uy = b.y - c.y,
    vx = d.x - c.x,
    vy = d.y - c.y;
  const det = ux * vy - uy * vx;
  const g = (dx * vy - dy * vx) / det,
    h = (dy * ux - dx * uy) / det;
  return new DOMMatrix([
    ((1 + g) * b.x - a.x) / width,
    ((1 + g) * b.y - a.y) / width,
    0,
    g / width,
    ((1 + h) * d.x - a.x) / height,
    ((1 + h) * d.y - a.y) / height,
    0,
    h / height,
    0,
    0,
    1,
    0,
    a.x,
    a.y,
    0,
    1,
  ])
    .inverse()
    .toString();
}

export function ScanFrame({
  points,
  onMove,
  editing,
  children,
}: {
  points: Point[];
  onMove: (positions: Point[]) => void;
  editing: boolean;
  children: ReactNode;
}) {
  const grid = useRef<SVGSVGElement>(null);
  function adjust(i: number, x: number, y: number) {
    const origin = edges[i];
    // 只允许在各自的页边内微调，避免把示例正文裁掉或让取景框翻转。
    const left = origin.x ? width - 19 : 0;
    const top = origin.y ? height - 18 : 0;
    const point = {
      x: Math.max(left, Math.min(left + 19, x)),
      y: Math.max(top, Math.min(top + 18, y)),
    };
    onMove(points.map((previous, k) => (k === i ? point : previous)));
  }

  return (
    <div className="m-ml-scan-page" style={{ width, height }}>
      <div className="m-ml-page-clip">
        <div style={{ transform: editing ? 'none' : straighten(points) }}>
          {children}
        </div>
      </div>
      {editing && (
        <div className="m-ml-crop">
          <svg ref={grid} width={width} height={height} aria-hidden="true">
            <path
              fillRule="evenodd"
              fill="#242d4480"
              d={`M0,0H${width}V${height}H0Z M${points.map((p) => p.x + ',' + p.y).join(' ')}Z`}
            />
            <polygon
              points={points.map((p) => p.x + ',' + p.y).join(' ')}
              fill="none"
              stroke="#8cc7ed"
              strokeWidth="2"
            />
          </svg>
          {points.map(({ x, y }, i) => (
            <button
              key={corners[i]}
              type="button"
              aria-label={'调整' + corners[i] + '角'}
              title="拖动或用方向键微调，按回车复位"
              style={{ left: x, top: y }}
              onPointerDown={(e) => {
                if (e.isPrimary && e.button === 0)
                  e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                const transform = grid.current?.getScreenCTM();
                if (!transform) return;
                const point = new DOMPoint(
                  e.clientX,
                  e.clientY,
                ).matrixTransform(transform.inverse());
                adjust(i, point.x, point.y);
              }}
              onKeyDown={(e) => {
                if (
                  !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(
                    e.key,
                  )
                )
                  return;
                e.preventDefault();
                adjust(
                  i,
                  x +
                    Number(e.key === 'ArrowRight') -
                    Number(e.key === 'ArrowLeft'),
                  y +
                    Number(e.key === 'ArrowDown') -
                    Number(e.key === 'ArrowUp'),
                );
              }}
              onClick={(e) => {
                if (e.detail === 0) adjust(i, edges[i].x, edges[i].y);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
