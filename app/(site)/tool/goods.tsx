'use client';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { goods, toolBar, toolMark } from '../../../content/site/tool';
import { Glyph, type GlyphName } from './glyph';
import { csv, fileSize, money, tallyCells, type Cell } from './sense';
import { peaks, RATE, record, SECONDS, wav } from './sound';
import { useStore, write } from './store';

// 桌上那几样东西各自能做的事。裁切、压缩、合计、图表、CSV、截音频都在访客的浏览器里真的做，
// 存出来的是真文件；决定与待办、网页关注是写好的示意。

export type GoodsAct = Extract<
  GlyphName,
  | 'decide'
  | 'crop'
  | 'compress'
  | 'convert'
  | 'sum'
  | 'chart'
  | 'csv'
  | 'clip'
  | 'watch'
>;
/** 哪几个动作的结果是写好的，不是当场算的 */
export const sketched: readonly string[] = ['decide', 'watch'];

const PHOTO = '/site/tool/postcard.webp';
const clamp = (low: number, value: number, high: number) =>
  Math.max(low, Math.min(high, value));

/** 一个会自己收回的文件地址 */
function useFile(blob: Blob | null) {
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : ''), [blob]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  return url;
}

const Save = ({ blob, name }: { blob: Blob | null; name: string }) => {
  const url = useFile(blob);
  return (
    <a
      className="tl-take"
      href={url || undefined}
      download={name}
      aria-disabled={!url}
    >
      {toolBar.save}
    </a>
  );
};

const Foot = ({ children }: { children: ReactNode }) => (
  <footer>{children}</footer>
);

/* ---------- 明信片 ---------- */

function usePhoto() {
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    let on = true;
    const image = new Image();
    image.src = PHOTO;
    void image.decode().then(() => on && setPhoto(image));
    return () => {
      on = false;
    };
  }, []);
  return photo;
}
type Area = [left: number, top: number, right: number, bottom: number];
const pixelsOf = (photo: HTMLImageElement, [l, t, r, b]: Area) =>
  [
    Math.round(l * photo.naturalWidth),
    Math.round(t * photo.naturalHeight),
    Math.round((r - l) * photo.naturalWidth),
    Math.round((b - t) * photo.naturalHeight),
  ] as const;

function encode(
  photo: HTMLImageElement,
  area: Area,
  type: string,
  quality?: number,
) {
  const [x, y, w, h] = pixelsOf(photo, area);
  const board = document.createElement('canvas');
  board.width = w;
  board.height = h;
  board.getContext('2d')!.drawImage(photo, x, y, w, h, 0, 0, w, h);
  return new Promise<Blob | null>((done) => {
    board.toBlob(done, type, quality);
  });
}
const whole: Area = [0, 0, 1, 1];

function Crop() {
  const photo = usePhoto();
  const [area, setArea] = useState<Area>([0.14, 0.12, 0.72, 0.86]);
  const [blob, setBlob] = useState<Blob | null>(null);
  const board = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!photo) return;
    let on = true;
    const later = window.setTimeout(() => {
      void encode(photo, area, 'image/png').then((made) => on && setBlob(made));
    }, 120);
    return () => {
      on = false;
      window.clearTimeout(later);
    };
  }, [photo, area]);

  const pull = (corner: number, x: number, y: number) =>
    setArea(([l, t, r, b]) => [
      corner % 2 ? l : clamp(0, x, r - 0.12),
      corner > 1 ? t : clamp(0, y, b - 0.12),
      corner % 2 ? clamp(l + 0.12, x, 1) : r,
      corner > 1 ? clamp(t + 0.12, y, 1) : b,
    ]);
  const onDrag = (corner: number) => (event: PointerEvent) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const o = board.current!.getBoundingClientRect();
    pull(
      corner,
      (event.clientX - o.left) / o.width,
      (event.clientY - o.top) / o.height,
    );
  };
  const onKey = (corner: number) => (event: KeyboardEvent) => {
    const [dx, dy] =
      {
        ArrowLeft: [-0.02, 0],
        ArrowRight: [0.02, 0],
        ArrowUp: [0, -0.02],
        ArrowDown: [0, 0.02],
      }[event.key] ?? [];
    if (dx === undefined || dy === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    pull(corner, area[corner % 2 ? 2 : 0] + dx, area[corner > 1 ? 3 : 1] + dy);
  };
  const [l, t, r, b] = area;
  const size = photo ? pixelsOf(photo, area) : null;
  return (
    <>
      <div className="tl-body">
        <div
          ref={board}
          className="tl-crop"
          style={
            {
              '--l': l,
              '--t': t,
              '--r': 1 - r,
              '--b': 1 - b,
            } as CSSProperties
          }
        >
          <img src={PHOTO} alt="" width={900} height={600} draggable={false} />
          <span>
            {goods.crop.corners.map((name, i) => (
              <button
                key={name}
                type="button"
                aria-label={name}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={onDrag(i)}
                onKeyDown={onKey(i)}
              />
            ))}
          </span>
        </div>
      </div>
      <Foot>
        <span className="tl-count">
          {size ? `${size[2]} × ${size[3]} ${goods.crop.pixels}` : ''}
          {blob ? ` · ${fileSize(blob.size)}` : ''}
        </span>
        <Save blob={blob} name="明信片-裁切.png" />
      </Foot>
    </>
  );
}

function Compress() {
  const photo = usePhoto();
  const [quality, setQuality] = useState(42);
  const [before, setBefore] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const url = useFile(blob);
  useEffect(() => {
    if (photo)
      void encode(photo, whole, 'image/jpeg', 0.96).then((made) =>
        setBefore(made?.size ?? 0),
      );
  }, [photo]);
  useEffect(() => {
    if (!photo) return;
    let on = true;
    void encode(photo, whole, 'image/jpeg', quality / 100).then(
      (made) => on && setBlob(made),
    );
    return () => {
      on = false;
    };
  }, [photo, quality]);
  return (
    <>
      <div className="tl-body">
        <img
          className="tl-photo"
          src={url || PHOTO}
          alt=""
          width={900}
          height={600}
        />
        <label className="tl-slide">
          {goods.compress.quality}
          <input
            type="range"
            min={5}
            max={90}
            value={quality}
            onChange={(event) => setQuality(event.target.valueAsNumber)}
            onKeyDown={(event) => event.stopPropagation()}
          />
          <output>{quality}</output>
        </label>
      </div>
      <Foot>
        <span className="tl-count">
          {before && blob ? `${fileSize(before)} → ${fileSize(blob.size)}` : ''}
        </span>
        <Save blob={blob} name="明信片-压缩.jpg" />
      </Foot>
    </>
  );
}

const formats = [
  ['PNG', 'image/png', 'png'],
  ['JPG', 'image/jpeg', 'jpg'],
  ['WebP', 'image/webp', 'webp'],
] as const;

function Format({ name, blob }: { name: string; blob: Blob }) {
  return (
    <tr>
      <th scope="row">{name}</th>
      <td>{fileSize(blob.size)}</td>
      <td>
        <Save blob={blob} name={`明信片.${name.toLowerCase()}`} />
      </td>
    </tr>
  );
}
function Convert() {
  const photo = usePhoto();
  const [made, setMade] = useState<[string, Blob][]>([]);
  useEffect(() => {
    if (!photo) return;
    void Promise.all(
      formats.map(async ([name, type]) => {
        const blob = await encode(photo, whole, type, 0.86);
        // 有的浏览器不会编 WebP，会悄悄给一张 PNG；那就不列出来
        return blob?.type === type ? ([name, blob] as [string, Blob]) : null;
      }),
    ).then((all) => setMade(all.filter((one) => one !== null)));
  }, [photo]);
  return (
    <div className="tl-body">
      <table className="tl-sheet tl-formats">
        <tbody>
          {made.map(([name, blob]) => (
            <Format key={name} name={name} blob={blob} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- 账本 ---------- */

const { ledger } = goods;
type Pick = [from: Cell, to: Cell];
const cellAt = (event: PointerEvent): Cell | null => {
  const cell = document
    .elementFromPoint(event.clientX, event.clientY)
    ?.closest<HTMLElement>('[data-cell]');
  return cell ? [Number(cell.dataset.row), Number(cell.dataset.cell)] : null;
};

function Sum() {
  // 一打开，「收回」这一列已经选好
  const [pick, setPick] = useState<Pick>([
    [0, 2],
    [ledger.rows.length - 1, 2],
  ]);
  const { cells, sum, average } = tallyCells(ledger.rows, pick);
  const [[r1, c1], [r2, c2]] = pick;
  const inside = (r: number, c: number) =>
    r >= Math.min(r1, r2) &&
    r <= Math.max(r1, r2) &&
    c >= Math.min(c1, c2) &&
    c <= Math.max(c1, c2);
  const onKey = (event: KeyboardEvent) => {
    const step = {
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
    }[event.key];
    if (!step) return;
    event.preventDefault();
    event.stopPropagation();
    const to: Cell = [
      clamp(0, r2 + step[0]!, ledger.rows.length - 1),
      clamp(1, c2 + step[1]!, 2),
    ];
    setPick(event.shiftKey ? [pick[0], to] : [to, to]);
  };
  return (
    <>
      <div className="tl-body">
        <table
          className="tl-sheet tl-cells"
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role -- 能用方向键选格的表格就是 grid，换成 div 反而丢了行列关系
          role="grid"
          aria-label={ledger.label}
          tabIndex={0}
          onKeyDown={onKey}
          onPointerDown={(event) => {
            const at = cellAt(event);
            if (!at) return;
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            setPick([at, at]);
          }}
          onPointerMove={(event) => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
            const at = cellAt(event);
            if (at) setPick(([from]) => [from, at]);
          }}
        >
          <thead>
            <tr>
              {ledger.head.map((name) => (
                <th key={name} scope="col">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ledger.rows.map(([month, ...values], r) => (
              <tr key={month}>
                <th scope="row">{month}</th>
                {values.map((value, i) => (
                  <td
                    key={ledger.head[i + 1]}
                    data-row={r}
                    data-cell={i + 1}
                    data-in={inside(r, i + 1) || undefined}
                  >
                    {money(value)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Foot>
        <span className="tl-count" aria-live="polite">
          {ledger.picked(cells)}
          <b>
            {ledger.sum} {money(sum)}
          </b>
          {ledger.average} {money(average)}
        </span>
      </Foot>
    </>
  );
}

const W = 356;
const H = 190;
function Chart() {
  const drawn = useRef<SVGSVGElement>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [over, setOver] = useState(-1);
  const top = Math.max(...ledger.rows.map((row) => row[2]));
  const base = H - 24;
  const slot = W / ledger.rows.length;
  useEffect(() => {
    if (!drawn.current) return;
    const text = new XMLSerializer().serializeToString(drawn.current);
    setBlob(new Blob([text], { type: 'image/svg+xml' }));
  }, []);
  return (
    <>
      <div className="tl-body">
        <svg
          ref={drawn}
          className="tl-chart"
          xmlns="http://www.w3.org/2000/svg"
          viewBox={`0 0 ${W} ${H}`}
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- 内联 SVG 要能原样导出，换成 img 就取不到了
          role="img"
          aria-label={`${ledger.chart}：${ledger.rows.map((row) => `${row[0]} ${money(row[2])}`).join('，')}`}
          fontFamily="sans-serif"
          fontSize="12"
          textAnchor="middle"
          onPointerLeave={() => setOver(-1)}
        >
          <line x1="0" x2={W} y1={base} y2={base} stroke="#d9d4ca" />
          {ledger.rows.map(([month, , value], i) => {
            const h = (value / top) * (base - 26);
            const x = i * slot + slot / 2;
            return (
              <g
                key={month}
                opacity={over < 0 || over === i ? 1 : 0.45}
                onPointerEnter={() => setOver(i)}
              >
                <rect x={i * slot} width={slot} height={H} fill="transparent" />
                <path
                  d={`M${x - 14} ${base}v${4 - h}a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4V${base}z`}
                  fill="#93604b"
                />
                <text x={x} y={base - h - 8} fill="#22252b">
                  {money(value)}
                </text>
                <text x={x} y={H - 6} fill="#6f7176">
                  {month}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <Foot>
        <span className="tl-count">{ledger.chart}</span>
        <Save blob={blob} name={`${ledger.chart}.svg`} />
      </Foot>
    </>
  );
}

function Csv() {
  const text = useMemo(() => csv([ledger.head, ...ledger.rows]), []);
  const blob = useMemo(
    () => new Blob(['\uFEFF', text], { type: 'text/csv' }),
    [text],
  );
  return (
    <>
      <div className="tl-body">
        <pre className="tl-plain">{text}</pre>
      </div>
      <Foot>
        <span className="tl-count">{fileSize(blob.size)}</span>
        <Save blob={blob} name="账本.csv" />
      </Foot>
    </>
  );
}

/* ---------- 录音 ---------- */

const BARS = 96;
function Clip() {
  const sound = useMemo(() => record(), []);
  const bars = useMemo(() => peaks(sound, BARS), [sound]);
  const [range, setRange] = useState<[number, number]>([0.5, 2.05]);
  const [on, setOn] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const needle = useRef<HTMLElement>(null);
  const player = useRef<{ stop: () => void } | null>(null);
  const [from, to] = range;
  const blob = useMemo(() => wav(sound, from, to), [sound, from, to]);
  useEffect(() => () => player.current?.stop(), []);

  const halt = () => {
    player.current?.stop();
    player.current = null;
    setOn(false);
  };
  const play = () => {
    if (on) return halt();
    const speaker = new AudioContext();
    const buffer = speaker.createBuffer(1, sound.length, RATE);
    buffer.copyToChannel(sound, 0);
    const source = speaker.createBufferSource();
    source.buffer = buffer;
    source.connect(speaker.destination);
    source.start(0, from, to - from);
    let raf = 0;
    const step = () => {
      if (needle.current)
        needle.current.style.left = `${(Math.min(to, from + speaker.currentTime) / SECONDS) * 100}%`;
      raf = requestAnimationFrame(step);
    };
    step();
    source.onended = halt;
    player.current = {
      stop: () => {
        cancelAnimationFrame(raf);
        source.onended = null;
        void speaker.close();
      },
    };
    setOn(true);
  };
  const move = (end: number, at: number) => {
    halt();
    setRange(([a, b]) =>
      end ? [a, clamp(a + 0.2, at, SECONDS)] : [clamp(0, at, b - 0.2), b],
    );
  };
  // 在波形上直接拖出一段；按在两头，就只动那一头
  const drag = useRef<{ end: number } | { from: number }>({ from: 0 });
  const at = (event: PointerEvent) => {
    const o = track.current!.getBoundingClientRect();
    return clamp(0, ((event.clientX - o.left) / o.width) * SECONDS, SECONDS);
  };
  return (
    <>
      <div className="tl-body">
        <div
          ref={track}
          className="tl-wave"
          onPointerDown={(event) => {
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            const now = at(event);
            const end = Math.abs(now - to) < Math.abs(now - from) ? 1 : 0;
            drag.current =
              Math.abs(now - range[end]!) < 0.3 ? { end } : { from: now };
          }}
          onPointerMove={(event) => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
            const now = at(event);
            const held = drag.current;
            if ('end' in held) return move(held.end, now);
            if (Math.abs(now - held.from) < 0.2) return;
            halt();
            setRange([Math.min(now, held.from), Math.max(now, held.from)]);
          }}
        >
          <svg
            viewBox={`0 0 ${BARS * 4} 100`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {bars.map((loud, i) => {
              const second = ((i + 0.5) / BARS) * SECONDS;
              const h = 4 + loud * 104;
              return (
                <rect
                  key={second}
                  x={i * 4 + 0.7}
                  y={50 - h / 2}
                  width={2.6}
                  height={h}
                  rx={1.3}
                  data-in={(second > from && second < to) || undefined}
                />
              );
            })}
          </svg>
          {[from, to].map((second, end) => (
            <span
              key={end ? 'to' : 'from'}
              style={{ left: `${(second / SECONDS) * 100}%` }}
            >
              <input
                type="range"
                className="sr-only"
                aria-label={end ? goods.clip.to : goods.clip.from}
                min={0}
                max={SECONDS}
                step={0.1}
                value={second}
                onChange={(event) => move(end, event.target.valueAsNumber)}
                onKeyDown={(event) => event.stopPropagation()}
              />
            </span>
          ))}
          <i ref={needle} hidden={!on} />
        </div>
      </div>
      <Foot>
        <button type="button" className="tl-next" data-rec onClick={play}>
          <Glyph name={on ? 'stop' : 'play'} />
          {on ? goods.clip.stop : goods.clip.play}
        </button>
        <span className="tl-count">
          {(to - from).toFixed(1)} {goods.clip.seconds} · {fileSize(blob.size)}
        </span>
        <Save blob={blob} name="鸟叫.wav" />
      </Foot>
    </>
  );
}

/* ---------- 信、网页 ---------- */

function Decide() {
  return (
    <>
      <div className="tl-body">
        <dl className="tl-found">
          {goods.decide.lines.map(([kind, line]) => (
            <div key={kind}>
              <dt>{kind}</dt>
              <dd>{line}</dd>
            </div>
          ))}
        </dl>
      </div>
      <Foot>
        <span className="tl-count">{goods.decide.note}</span>
      </Foot>
    </>
  );
}

function Watch() {
  const { watch } = useStore();
  const set = (below: number) =>
    write({ watch: { ...watch, below: clamp(1, below, 11) } });
  const text = goods.watch;
  return (
    <>
      <div className="tl-body">
        <p className="tl-when">
          {text.when[0]}
          <span>
            <button
              type="button"
              aria-label={text.fewer}
              onClick={() => set(watch.below - 1)}
            >
              −
            </button>
            <output>{watch.below}</output>
            <button
              type="button"
              aria-label={text.more}
              onClick={() => set(watch.below + 1)}
            >
              +
            </button>
          </span>
          {text.when[1]}
        </p>
        <small>{text.every}</small>
      </div>
      <Foot>
        <button
          type="button"
          className="tl-next"
          data-rec
          aria-pressed={watch.on}
          onClick={() => write({ watch: { ...watch, on: !watch.on } })}
        >
          <Glyph name="watch" />
          {watch.on ? text.pause : text.start}
        </button>
        <span className="tl-count">
          {watch.on ? `${text.on} · ` : ''}
          {text.now} {watch.count}
        </span>
      </Foot>
    </>
  );
}

const made: Record<GoodsAct, () => ReactNode> = {
  decide: Decide,
  crop: Crop,
  compress: Compress,
  convert: Convert,
  sum: Sum,
  chart: Chart,
  csv: Csv,
  clip: Clip,
  watch: Watch,
};

export function Goods({ act }: { act: GoodsAct }) {
  const Made = made[act];
  return <Made />;
}
export const localPath = (act: GoodsAct) =>
  sketched.includes(act) ? '' : ` · ${toolMark.local}`;
