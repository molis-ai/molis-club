'use client';

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Check, Search, X } from 'lucide-react';
import { spring, still } from '../../_site/matrix/spring';
import { ActHead } from '../../_site/matrix/title';
import { Handset } from './handset';
import { Clock } from './phone-ui';
import {
  css,
  invert,
  multiply,
  toQuad,
  type Point,
  type Quad,
} from './homography';

// 桌面这块取景区按 720×560 算，纸是 300×400。纸真正的四个角在 paper，取景框的四个角在 frame。
const BOARD = { w: 720, h: 560 };
const SHEET = { w: 300, h: 400 };
const paper: Quad = [
  { x: 226, y: 62 },
  { x: 474, y: 34 },
  { x: 584, y: 446 },
  { x: 176, y: 500 },
];
const loose: Quad = [
  { x: 168, y: 26 },
  { x: 546, y: 14 },
  { x: 650, y: 518 },
  { x: 96, y: 532 },
];
const corners = ['左上', '右上', '右下', '左下'];
const SNAP = 20;
const placed = css(toQuad(SHEET.w, SHEET.h, paper));
const near = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
/** 把取景框里的画面铺成一张正的纸。 */
const flatten = (frame: Quad) =>
  css(
    multiply(
      invert(toQuad(SHEET.w, SHEET.h, frame)),
      toQuad(SHEET.w, SHEET.h, paper),
    ),
  );

const page = {
  head: '在野 / 夏日放映',
  title: '西岸灯塔',
  lines: [
    '18:00　在灯塔南侧架幕布',
    '18:30　开门入场',
    '19:00　露天放映，两部短片',
    '散场后，沿灯塔旁的小路走到北门。',
  ],
};

function Marked({ text, query }: { text: string; query: string }) {
  if (!query) return text;
  return text.split(query).map((part, i) => (
    <span key={i}>
      {i > 0 && <mark>{query}</mark>}
      {part}
    </span>
  ));
}

function Sheet({ query = '' }: { query?: string }) {
  return (
    <div className="lk-sheet">
      <small>{page.head}</small>
      <strong>
        <Marked text={page.title} query={query} />
      </strong>
      {page.lines.map((line) => (
        <p key={line}>
          <Marked text={line} query={query} />
        </p>
      ))}
      <svg viewBox="0 0 120 70" aria-hidden="true">
        <path d="M58 60V26l4-8 4 8v34M54 26h16M20 60h84M66 20l36-10M66 22l38 4" />
      </svg>
    </div>
  );
}

/** 拖四个角对准纸边，手机里的画面实时拉正。添加到 Mac，落进「预览」里就是一份能搜的 PDF。
    手机上的按钮和勾选照着 0.5.7 的「扫描文档」。搜索是 Mac「预览」的事，不画在手机上。 */
export function Scan({ desk }: { desk: ReactNode }) {
  // 服务端先给出完成后的样子，浏览器接手后再退回没对准的那一步。
  const [frame, setFrame] = useState<Quad>(paper);
  const [made, setMade] = useState(true);
  const [term, setTerm] = useState('灯塔');
  // 产品里默认勾着。取消后合成的 PDF 没有文字层，搜不到。
  const [layer, setLayer] = useState(true);
  const root = useRef<HTMLElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const shot = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const stop = useRef(() => {});
  const fits = frame.map((p, i) => near(p, paper[i]) < 1);
  const straight = fits.every(Boolean);
  const query = made && layer ? term.trim() : '';
  const hits = query
    ? [page.title, ...page.lines].reduce(
        (sum, line) => sum + line.split(query).length - 1,
        0,
      )
    : 0;

  function put(i: number, { x, y }: Point) {
    // 四个角各管一块，取景框不会翻过来。
    const right = i === 1 || i === 2;
    const low = i > 1;
    const point = {
      x: Math.max(right ? 390 : 20, Math.min(right ? 700 : 330, x)),
      y: Math.max(low ? 300 : 6, Math.min(low ? 552 : 250, y)),
    };
    const next = near(point, paper[i]) < SNAP ? paper[i] : point;
    setMade(false);
    setFrame((old) => old.map((p, k) => (k === i ? next : p)) as Quad);
  }
  function settle(then?: () => void) {
    stop.current();
    const from = frame;
    stop.current = spring(
      0,
      1,
      (t) =>
        setFrame(
          from.map((p, i) => ({
            x: p.x + (paper[i].x - p.x) * t,
            y: p.y + (paper[i].y - p.y) * t,
          })) as Quad,
        ),
      { stiffness: 60, damping: 13, rest: 0.002, onRest: then },
    );
  }
  function again() {
    touched.current = true;
    stop.current();
    setTerm('灯塔');
    setMade(false);
    setFrame(loose);
  }

  const reset = useEffectEvent(() => {
    if (touched.current || still()) return;
    setFrame(loose);
    setMade(false);
  });
  const demo = useEffectEvent(() => {
    if (touched.current || still()) return;
    settle(() => {
      window.setTimeout(() => {
        if (!touched.current) setMade(true);
      }, 420);
    });
  });
  useEffect(() => {
    const fit = new ResizeObserver((entries) => {
      for (const { target, contentRect } of entries)
        (target as HTMLElement).style.setProperty(
          '--k',
          String(
            target === board.current
              ? contentRect.width / BOARD.w
              : contentRect.width / SHEET.w,
          ),
        );
    });
    if (board.current) fit.observe(board.current);
    if (shot.current) fit.observe(shot.current);
    if (sheet.current) fit.observe(sheet.current);
    return () => fit.disconnect();
  }, []);
  useEffect(() => {
    const start = window.setTimeout(() => reset());
    let timer = 0;
    const halt = stop;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        timer = window.setTimeout(() => demo(), 1500);
      },
      { threshold: 0.55 },
    );
    if (root.current) seen.observe(root.current);
    return () => {
      clearTimeout(start);
      clearTimeout(timer);
      seen.disconnect();
      halt.current();
    };
  }, []);

  function drag(i: number, e: React.PointerEvent<HTMLButtonElement>) {
    const box = board.current?.getBoundingClientRect();
    if (!box || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const k = BOARD.w / box.width;
    put(i, { x: (e.clientX - box.x) * k, y: (e.clientY - box.y) * k });
  }

  return (
    <section className="lk-scan" ref={root} data-made={made}>
      <div className="lk-scan-desk" aria-hidden="true">
        {desk}
      </div>
      <div className="m-wrap">
        <ActHead
          title="拍下这张纸，它就能搜。"
          rest="对准四个角，歪的自己变正。识字在 Mac 本机完成。"
        />
        <div className="lk-scan-body">
          <div className="lk-board" ref={board}>
            <div className="lk-board-in">
              <div className="lk-paper" style={{ transform: placed }}>
                <Sheet />
              </div>
              <svg
                viewBox={`0 0 ${BOARD.w} ${BOARD.h}`}
                aria-hidden="true"
                data-fit={straight}
              >
                <path
                  fillRule="evenodd"
                  d={`M-3000,-3000H4000V4000H-3000Z M${frame.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}Z`}
                />
                <polygon
                  points={frame
                    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
                    .join(' ')}
                />
              </svg>
            </div>
            {frame.map((p, i) => (
              <button
                key={corners[i]}
                type="button"
                aria-label={`${corners[i]}角${fits[i] ? '，已对准' : ''}`}
                disabled={made}
                data-fit={fits[i]}
                style={{
                  left: `${((p.x / BOARD.w) * 100).toFixed(3)}%`,
                  top: `${((p.y / BOARD.h) * 100).toFixed(3)}%`,
                }}
                onPointerDown={(e) => {
                  if (!e.isPrimary || e.button !== 0) return;
                  touched.current = true;
                  stop.current();
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => drag(i, e)}
                onKeyDown={(e) => {
                  const step = {
                    ArrowLeft: [-8, 0],
                    ArrowRight: [8, 0],
                    ArrowUp: [0, -8],
                    ArrowDown: [0, 8],
                  }[e.key];
                  if (!step) return;
                  e.preventDefault();
                  touched.current = true;
                  stop.current();
                  put(i, { x: p.x + step[0], y: p.y + step[1] });
                }}
                onClick={(e) => {
                  // 键盘回车：这个角直接对准。
                  if (e.detail !== 0) return;
                  touched.current = true;
                  put(i, paper[i]);
                }}
              />
            ))}
            <div className="lk-pdf" inert={!made} aria-hidden={!made}>
              <header>
                <i />
                <i />
                <i />
                <span>扫描.pdf</span>
                <label>
                  <Search aria-hidden="true" />
                  <input
                    aria-label="在这份 PDF 里搜索"
                    value={term}
                    maxLength={12}
                    onChange={(e) => setTerm(e.target.value)}
                  />
                  <output>{term.trim() ? `${hits} 处` : ''}</output>
                </label>
              </header>
              <div ref={sheet}>
                <Sheet query={query} />
              </div>
            </div>
          </div>

          <Handset className="lk-scanner">
            <Clock at="16:30" near={false} />
            <div className="lk-studio">
              <strong>扫描文档</strong>
              <X aria-hidden="true" />
            </div>
            <div className="lk-shot">
              <div className="lk-shot-in" ref={shot}>
                <div>
                  <div style={{ transform: flatten(frame) }}>
                    <Sheet />
                  </div>
                </div>
              </div>
            </div>
            <div className="lk-studio-tools">
              <button type="button" onClick={again}>
                拍照
              </button>
              <label>
                <input
                  type="checkbox"
                  checked={layer}
                  onChange={(e) => {
                    touched.current = true;
                    setLayer(e.target.checked);
                  }}
                />
                可搜索 PDF
              </label>
              <button
                type="button"
                disabled={made}
                onClick={() => {
                  touched.current = true;
                  stop.current();
                  setMade(true);
                }}
              >
                {made ? (
                  <>
                    <Check aria-hidden="true" />
                    已添加到 Mac
                  </>
                ) : (
                  '添加到 Mac 当前窗口'
                )}
              </button>
            </div>
          </Handset>
        </div>
      </div>
      <span className="mx-sample">示意</span>
    </section>
  );
}
