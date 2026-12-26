'use client';

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import {
  AlignLeft,
  Clipboard,
  FileText,
  Folder,
  Link as Chain,
} from 'lucide-react';
import { Glyph, Hopper } from './glyphs';
import { grip, type Grip } from './grip';
import { still, wait } from './loop';
import { Paper, Preview } from './paper';
import {
  example,
  petals,
  program,
  type Petal,
  type Recipe,
  type Result,
} from './samples';
import { digest, Seals } from './seal';
import { INNER, OUTER, petalPath, SLOP, TAB_SAFE } from './wheel';

const translate = petals.findIndex(({ id }) => id === 'translate');
const spokes = Array.from({ length: 6 }, (_, i) => {
  const angle = (i * Math.PI) / 3;
  const at = (r: number) =>
    `${(Math.cos(angle) * r).toFixed(1)} ${(Math.sin(angle) * r).toFixed(1)}`;
  return `M${at(INNER)}L${at(OUTER + SLOP)}`;
}).join('');
/** 尺寸线：从圆上某个角度引出来，写上半径。 */
const sizes = [
  { r: INNER, angle: -60, text: String(INNER) },
  { r: OUTER, angle: -36, text: String(OUTER) },
  { r: OUTER + SLOP, angle: -17, text: `+${SLOP}　离开即收` },
].map(({ r, angle, text }) => {
  const x = Math.cos((angle * Math.PI) / 180);
  const y = Math.sin((angle * Math.PI) / 180);
  const end = OUTER + 38;
  return {
    r,
    text,
    x: x * end + 20,
    y: y * end + 4,
    line: `M${(x * r).toFixed(1)} ${(y * r).toFixed(1)}L${(x * end).toFixed(1)} ${(y * end).toFixed(1)}h14`,
  };
});

/** 一张桌面。抓起放映单，轮盘在手边张开。跟着手走的是副本，原件一直在原处。 */
export function Desk({ cover }: { cover: ReactNode }) {
  const [held, setHeld] = useState(false);
  const [parked, setParked] = useState(false);
  const [awake, setAwake] = useState(false);
  const [hot, setHot] = useState<number | null>(null);
  const [landed, setLanded] = useState<Petal | null>(null);
  const [working, setWorking] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [pair, setPair] = useState<[string, string] | null>(null);
  const [drawn, setDrawn] = useState(false);
  const [peek, setPeek] = useState(false);

  const desk = useRef<HTMLElement>(null);
  const paper = useRef<HTMLButtonElement>(null);
  const hand = useRef<HTMLDivElement>(null);
  const chip = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLSpanElement>(null);
  const easel = useRef<HTMLSpanElement>(null);
  const rings = useRef<SVGGElement>(null);
  const reach = useRef<SVGPathElement>(null);
  const read = useRef<SVGTextElement>(null);
  const ring = useRef<HTMLFieldSetElement>(null);

  const hands = useRef<Grip>(null);
  const touched = useRef(false);
  const dragged = useRef(false);
  const press = useRef<{ id: number; x: number; y: number } | null>(null);
  const turnOf = useRef(0);

  useEffect(() => {
    const els = {
      desk: desk.current,
      paper: paper.current,
      hand: hand.current,
      easel: easel.current,
      chip: chip.current,
      row: row.current,
      panel: panel.current,
      rings: rings.current,
      reach: reach.current,
      read: read.current,
    };
    for (const el of Object.values(els)) if (!el) return;
    const g = grip(
      {
        ...(els as { [K in keyof typeof els]: NonNullable<(typeof els)[K]> }),
        petals: Array.from(ring.current?.querySelectorAll('button') ?? []),
      },
      {
        hold: setHeld,
        near: () => setAwake(true),
        hot: setHot,
      },
    );
    hands.current = g;
    return () => {
      g.dispose();
      hands.current = null;
    };
  }, []);

  /** 塞进第几瓣，后面就按那一瓣办。 */
  async function deliver(index: number) {
    const g = hands.current;
    if (!g) return;
    const { id } = petals[index];
    const mine = ++turnOf.current;
    const live = () => mine === turnOf.current;
    setParked(false);
    setLanded(null);
    setWorking(false);
    setResult(null);
    setPair(null);
    const before = digest();
    if (!(await g.swallow(index)) || !live()) return;
    setLanded(id);
    if (id === 'shelf' || id === 'send') return;
    setWorking(true);
    const [first] = await Promise.all([before, wait(430)]);
    if (!live()) return;
    finish(id);
    const second = await digest();
    if (live() && first && second) setPair([first, second]);
  }
  function finish(recipe: Recipe) {
    setWorking(false);
    setResult(example(recipe));
  }

  function takeOver() {
    touched.current = true;
    if (cursor.current) hands.current?.interrupt(cursor.current);
  }
  function down(e: ReactPointerEvent<HTMLElement>) {
    dragged.current = false;
    if (!e.isPrimary || e.button !== 0) return;
    takeOver();
    press.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: ReactPointerEvent) {
    const g = hands.current;
    const from = press.current;
    if (!g || from?.id !== e.pointerId) return;
    const now = performance.now();
    if (!dragged.current) {
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < 4) return;
      dragged.current = true;
      setParked(false);
      g.begin(g.local(from.x, from.y), now, e.pointerType === 'touch');
    }
    g.moveTo(g.local(e.clientX, e.clientY), now);
  }
  function up(e: ReactPointerEvent) {
    if (press.current?.id !== e.pointerId) return;
    press.current = null;
    if (!dragged.current) return;
    const index = hands.current?.release(e.type === 'pointercancel') ?? null;
    if (index !== null) void deliver(index);
    // 松手后浏览器还会补一次点击，等它过去再放开。
    setTimeout(() => {
      dragged.current = false;
    });
  }
  function putBack() {
    setParked(false);
    hands.current?.back();
  }
  /** 点一下或按回车：轮盘停在文件旁边，直接选一瓣。 */
  function pick(e: ReactMouseEvent) {
    if (dragged.current) return;
    takeOver();
    if (parked) {
      putBack();
      return;
    }
    hands.current?.park();
    setParked(true);
    if (e.detail === 0)
      ring.current?.querySelector('button')?.focus({ preventScroll: true });
  }
  function steer(e: ReactKeyboardEvent, index: number) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: 5, ArrowUp: 5 }[
      e.key
    ];
    if (!step) return;
    e.preventDefault();
    ring.current
      ?.querySelectorAll('button')
      [(index + step) % 6].focus({ preventScroll: true });
  }
  function escape(e: ReactKeyboardEvent) {
    if (e.key !== 'Escape' || !parked) return;
    putBack();
    paper.current?.focus({ preventScroll: true });
  }

  const outside = useEffectEvent((target: Element) => {
    if (target.closest('.dp-paper-grip, .dp-petal, .dp-plan-key')) return;
    if (parked) {
      putBack();
      return;
    }
    // 点在面板上它就醒，点到别处它就让开，和真的窗口一样。
    setAwake(!!target.closest('.dp-panel'));
  });
  const demo = useEffectEvent(async () => {
    const g = hands.current;
    if (touched.current || !g || !cursor.current) return;
    if (still()) {
      setLanded('translate');
      setAwake(true);
      finish('translate');
      const [a, b] = [await digest(), await digest()];
      if (a && b) setPair([a, b]);
      return;
    }
    const index = await g.rehearse(translate, cursor.current);
    if (index !== null && !touched.current) void deliver(index);
  });
  useEffect(() => {
    const el = desk.current;
    const sheet = paper.current;
    if (!el || !sheet) return;
    let timer = 0;
    let shown = false;
    const click = (e: MouseEvent) =>
      e.target instanceof Element && outside(e.target);
    const seen = new IntersectionObserver(([entry]) => {
      shown = entry.isIntersecting;
      if (!shown) setPeek(false);
    });
    const start = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        start.disconnect();
        timer = window.setTimeout(() => void demo(), still() ? 0 : 1300);
      },
      { threshold: 0.6 },
    );
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Alt') setPeek(shown && e.type === 'keydown');
    };
    const blur = () => setPeek(false);
    // 构造线先画在画架前，那里就是轮盘张开的地方。
    const spot = easel.current;
    if (spot)
      rings.current?.setAttribute(
        'transform',
        `translate(${Math.round(spot.offsetLeft + spot.offsetWidth / 2)} ${Math.round(spot.offsetTop + spot.offsetHeight / 2)})`,
      );
    seen.observe(el);
    start.observe(sheet);
    el.addEventListener('click', click);
    addEventListener('keydown', key);
    addEventListener('keyup', key);
    addEventListener('blur', blur);
    return () => {
      clearTimeout(timer);
      seen.disconnect();
      start.disconnect();
      el.removeEventListener('click', click);
      removeEventListener('keydown', key);
      removeEventListener('keyup', key);
      removeEventListener('blur', blur);
    };
  }, []);

  const recipe = landed && landed !== 'shelf' && landed !== 'send';
  return (
    <div className="dp-hold">
      <section
        className="dp-scene dp-desk"
        ref={desk}
        data-held={held}
        aria-label="把文件交给 Drop Agent，拿到一份新文件"
      >
        <div className="dp-menubar" aria-hidden="true">
          <b>访达</b>
          <span>文件</span>
          <span>编辑</span>
          <span>显示</span>
          <span>前往</span>
          <span>窗口</span>
          <i data-on={awake}>
            <Hopper />
          </i>
          <span>周六 9:41</span>
        </div>

        <div className="dp-panel" ref={panel} data-awake={awake}>
          <div className="dp-panel-top">
            <i aria-hidden="true">D</i>
            <strong>DropAgent</strong>
            <span>{result ? '生成结果' : '材料'}</span>
          </div>
          <div className="dp-list">
            <p>
              <Folder aria-hidden="true" data-tone="ochre" />
              材料
              <em>{landed ? 1 : 0}</em>
            </p>
            <div
              className="dp-row"
              ref={row}
              data-on={!!landed}
              data-pick={!!landed && !result}
            >
              <FileText aria-hidden="true" data-tone="clay" />
              <span>{program.file}</span>
              {working && <u />}
            </div>
            <p>
              <AlignLeft aria-hidden="true" data-tone="slate" />
              生成结果
              <em>{result ? 1 : 0}</em>
            </p>
            <div className="dp-row" data-on={!!result} data-pick={!!result}>
              <AlignLeft aria-hidden="true" data-tone="slate" />
              {result ? (
                <a
                  href={`/site/drop-agent/${result.file}`}
                  download={result.file}
                  aria-label={`下载 ${result.file}`}
                >
                  {result.file}
                </a>
              ) : (
                <noscript>
                  <a href="/site/drop-agent/translated.md" download>
                    translated.md
                  </a>
                </noscript>
              )}
            </div>
            <p>
              <Clipboard aria-hidden="true" data-tone="ochre" />
              剪贴板历史
              <em>3</em>
            </p>
            <div className="dp-row dp-clip" data-on="true">
              <AlignLeft aria-hidden="true" data-tone="slate" />
              <span>最后一班车 21:10</span>
              <small>当前</small>
            </div>
            <div className="dp-row dp-clip" data-on="true">
              <Chain aria-hidden="true" data-tone="blue" />
              <span>molis.ai</span>
            </div>
            <div className="dp-row dp-clip" data-on="true">
              <AlignLeft aria-hidden="true" data-tone="slate" />
              <span>带两条毯子，风大</span>
            </div>
            <footer aria-hidden="true">
              <span>副本工作区</span>
              <span>⌘V</span>
            </footer>
          </div>
          <div className="dp-view" key={result?.file ?? landed ?? 'none'}>
            {result ? (
              <Preview result={result} />
            ) : landed === 'send' ? (
              <>
                <pre>› {program.file}</pre>
                <p className="dp-quiet">在终端执行，不是副本沙箱</p>
              </>
            ) : working && recipe ? (
              <p className="dp-quiet">正在副本里运行</p>
            ) : landed ? (
              <div className="dp-kept">
                <Paper cover={cover} />
              </div>
            ) : (
              <p className="dp-quiet dp-idle">选择一份材料</p>
            )}
            <noscript>
              <style>
                {
                  '.dp-idle,.dp-list em{display:none!important}.dp-row{visibility:visible!important}.dp-panel{opacity:1!important}.dp-view>noscript{display:block}'
                }
              </style>
              <Preview result={example('translate')} />
            </noscript>
          </div>
        </div>

        <span className="dp-spot dp-easel" ref={easel} aria-hidden="true" />

        <div className="dp-spot dp-original">
          <button
            type="button"
            className="dp-paper-grip"
            ref={paper}
            aria-label="放映单.pdf，拖到一个动作上，或按回车选择动作"
            aria-expanded={parked}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onClick={pick}
            onKeyDown={escape}
          >
            <Paper cover={cover} />
          </button>
          <span className="dp-name">{program.file}</span>
          {pair && <Seals key={pair.join()} pair={pair} />}
        </div>

        <div className="dp-hand" ref={hand} aria-hidden="true">
          <Paper cover={cover} />
        </div>
        <fieldset
          className="dp-wheel"
          ref={ring}
          data-parked={parked}
          aria-label="选择动作"
        >
          {petals.map(({ id, label, tone }, index) => (
            <button
              key={id}
              type="button"
              className="dp-petal"
              data-tone={tone}
              data-hot={hot === index}
              onPointerEnter={() => parked && hands.current?.heat(index)}
              onPointerLeave={() => parked && hands.current?.heat(null)}
              onFocus={() => parked && hands.current?.heat(index)}
              onKeyDown={(e) => {
                steer(e, index);
                escape(e);
              }}
              onClick={(e) => {
                if (e.detail === 0)
                  paper.current?.focus({ preventScroll: true });
                void deliver(index);
              }}
            >
              <svg viewBox="-60 -60 120 120" aria-hidden="true">
                <path d={petalPath(index)} />
                <path d={petalPath(index)} />
              </svg>
              <Glyph id={id} />
              <span>{label}</span>
            </button>
          ))}
        </fieldset>
        <div className="dp-chip" ref={chip} aria-hidden="true">
          <FileText data-tone="clay" />
          {program.file}
        </div>
        <span className="dp-cursor" ref={cursor} aria-hidden="true">
          <svg viewBox="0 0 16 22">
            <path d="M1.500 1.200v15.600l3.700-3.500 2.400 5.800 2.700-1.100-2.400-5.700h5.200Z" />
          </svg>
        </span>

        <svg className="dp-plan" data-on={drawn || peek} aria-hidden="true">
          <line x1="0" x2="100%" y1={TAB_SAFE} y2={TAB_SAFE} data-dash />
          <text x="50%" y={TAB_SAFE - 8}>
            {TAB_SAFE}　留给标签栏
          </text>
          <g ref={rings}>
            <path d="M-5 0h10M0-5v10" />
            <path d={spokes} data-dash />
            {sizes.map(({ r, line, text, x, y }) => (
              <g key={r}>
                <circle r={r} data-dash={r > OUTER || undefined} />
                <path d={line} />
                <text x={x} y={y}>
                  {text}
                </text>
              </g>
            ))}
          </g>
          <path ref={reach} />
          <text ref={read} />
        </svg>
        <button
          type="button"
          className="dp-plan-key"
          aria-label="构造线"
          aria-pressed={drawn || peek}
          onClick={() => setDrawn((on) => !on)}
        >
          ⌥
        </button>
        <span className="mx-sample">示意</span>
        <span className="sr-only" aria-live="polite">
          {result && `已生成 ${result.file}`}
        </span>
      </section>
    </div>
  );
}
