'use client';

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import {
  AlignLeft,
  BatteryFull,
  Check,
  ChevronDown,
  ChevronRight,
  Clipboard,
  FileText,
  Folder,
  Search,
  Settings,
  SquareTerminal,
  Wifi,
} from 'lucide-react';
import { still } from '../../_site/matrix/spring';
import {
  actions,
  example,
  petals,
  program,
  type Petal,
  type Recipe,
  type Result,
} from './samples';
import { hit, petalAt, petalPath, RING } from './ring';

// 吸住后文件停在内圈，让出花瓣上的字。
const PULL = 32;
const ORIGINAL = '/site/drop-agent/by-the-sea.pdf';
// 没有脚本时直接摆出译稿。
const translated = example('translate');
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function digest() {
  // 只有安全来源才有 crypto.subtle，取不到就不显示校验值。
  const bytes = await (await fetch(ORIGINAL)).arrayBuffer();
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const hex = Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}…${hex.slice(-6)}`;
}

type Phase = 'idle' | 'drag' | 'pick' | 'move' | 'work' | 'done';
type Spot = { x: number; y: number };

function Paper({ cover }: { cover: ReactNode }) {
  return (
    <span className="dp-paper" lang="en">
      <span>
        <i>FIELD NOTES</i>
        <i>SUMMER 08</i>
      </span>
      {cover}
      <b>{program.title}</b>
      <strong>{program.when}</strong>
      <span>{program.body}</span>
    </span>
  );
}

function Preview({ result }: { result: Result }) {
  if (result.action === 'extract')
    return <pre className="dp-code">{result.text}</pre>;
  const [head, ...rest] = result.text.split('\n\n');
  const titled = head.startsWith('# ');
  return (
    <div className="dp-text">
      {titled && <h2>{head.slice(2)}</h2>}
      {(titled ? rest : [head, ...rest]).map((p) => (
        <p key={p}>{p}</p>
      ))}
    </div>
  );
}

/** 一张桌面。抓起放映单，轮盘在指针旁展开。跟着手走的是副本，原件一直在原处。 */
export function Tray({ cover }: { cover: ReactNode }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [ring, setRing] = useState<Spot>({ x: 0, y: 0 });
  const [hot, setHot] = useState<Petal | null>(null);
  const [away, setAway] = useState(false);
  const [target, setTarget] = useState<Petal | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [proof, setProof] = useState<string[]>([]);
  const root = useRef<HTMLElement>(null);
  const paper = useRef<HTMLButtonElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const wheel = useRef<HTMLFieldSetElement>(null);
  // 每次新动作换一个编号，先前没演完的那一段看到编号变了就停。
  const job = useRef({ id: 0, off: null as AbortController | null });
  const touched = useRef(false);
  const dragged = useRef(false);
  const body = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    s: 1,
    tx: 0,
    ty: 0,
    ts: 1,
    k: 420,
    frame: 0,
    last: 0,
  });
  const grab = useRef<{
    id: number;
    x: number;
    y: number;
    ring: Spot;
    open: boolean;
    out: boolean;
    off: AbortController;
  } | null>(null);
  const open = phase === 'drag' || phase === 'pick';
  const recipe = target && target !== 'shelf' && target !== 'send';

  const inside = (x: number, y: number): Spot => {
    const box = root.current?.getBoundingClientRect();
    return { x: x - (box?.x ?? 0), y: y - (box?.y ?? 0) };
  };
  const middle = (el: Element | null): Spot => {
    const r = el?.getBoundingClientRect();
    return r ? inside(r.x + r.width / 2, r.y + r.height / 2) : { x: 0, y: 0 };
  };

  // 副本有重量：弹簧追着目标走，走得快就往后仰。
  function chase() {
    const b = body.current;
    if (b.frame) return;
    b.last = 0;
    const step = (now: number) => {
      let left = b.last ? Math.min(48, now - b.last) / 1000 : 1 / 60;
      b.last = now;
      const damp = 2 * Math.sqrt(b.k) * 0.82;
      while (left > 0) {
        const dt = Math.min(left, 1 / 240);
        b.vx += (b.k * (b.tx - b.x) - damp * b.vx) * dt;
        b.vy += (b.k * (b.ty - b.y) - damp * b.vy) * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.s += (b.ts - b.s) * Math.min(1, dt * 16);
        left -= dt;
      }
      const lean = Math.max(-11, Math.min(11, b.vx / 130));
      if (copy.current)
        copy.current.style.transform = `translate3d(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px,0) translate(-50%,-50%) rotate(${lean.toFixed(2)}deg) scale(${b.s.toFixed(3)})`;
      const resting =
        Math.hypot(b.tx - b.x, b.ty - b.y) < 0.3 &&
        Math.hypot(b.vx, b.vy) < 4 &&
        Math.abs(b.ts - b.s) < 0.004;
      b.frame = resting ? 0 : requestAnimationFrame(step);
    };
    b.frame = requestAnimationFrame(step);
  }
  function aim(spot: Spot, scale = 1, stiffness = 420) {
    Object.assign(body.current, {
      tx: spot.x,
      ty: spot.y,
      ts: scale,
      k: stiffness,
    });
    chase();
  }
  function place(spot: Spot) {
    Object.assign(body.current, { ...spot, vx: 0, vy: 0, s: 1.25 });
  }
  /** 轮盘贴着指针开，靠边时往里让。 */
  function around(spot: Spot): Spot {
    const width = root.current?.clientWidth ?? 0;
    const height = root.current?.clientHeight ?? 0;
    const m = RING / 2 + 10;
    return {
      x: Math.max(m, Math.min(width - m, spot.x)),
      y: Math.max(m + 90, Math.min(height - m, spot.y)),
    };
  }

  async function deliver(to: Petal) {
    const token = ++job.current.id;
    const live = () => token === job.current.id;
    setHot(null);
    setTarget(to);
    setResult(null);
    setProof([]);
    const before = digest().catch(() => '');
    setPhase('move');
    await wait(20);
    aim(middle(row.current), 0.16, 150);
    await wait(still() ? 0 : 640);
    if (!live()) return;
    if (to === 'shelf' || to === 'send') {
      setPhase('done');
      return;
    }
    setPhase('work');
    await wait(still() ? 0 : 1250);
    const [a, b] = await Promise.all([before, digest().catch(() => '')]);
    if (!live()) return;
    setResult(example(to as Recipe));
    setProof(a && b ? [a, b] : []);
    setPhase('done');
  }

  function lift(spot: Spot, next: Phase) {
    job.current.id++;
    const at = around(spot);
    setRing(at);
    setAway(false);
    setHot(null);
    setPhase(next);
    return at;
  }

  function down(e: ReactPointerEvent<HTMLElement>) {
    dragged.current = false;
    if (!e.isPrimary || e.button !== 0 || grab.current) return;
    touched.current = true;
    const spot = inside(e.clientX, e.clientY);
    const off = new AbortController();
    grab.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      ring: spot,
      open: false,
      out: false,
      off,
    };
    job.current.off = off;
    const { signal } = off;
    addEventListener('pointermove', move, { signal });
    addEventListener('pointerup', up, { signal });
    addEventListener('pointercancel', up, { signal });
  }
  function move(e: PointerEvent) {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    if (!g.open) {
      if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5) return;
      g.open = true;
      dragged.current = true;
      const start = inside(g.x, g.y);
      g.ring = lift(start, 'drag');
      place(start);
    }
    const spot = inside(e.clientX, e.clientY);
    const dx = spot.x - g.ring.x;
    const dy = spot.y - g.ring.y;
    const over = hit(dx, dy);
    // 移出外圈后轮盘让开。回到圆心附近再重新打开。
    if (over === 'outside') g.out = true;
    else if (g.out && Math.hypot(dx, dy) < 60) g.out = false;
    const petal = g.out || over === 'outside' ? null : over;
    setAway(g.out);
    setHot(petal);
    if (petal) {
      const c = petalAt(petals.indexOf(petal), PULL);
      aim(
        {
          x: spot.x + (g.ring.x + c.x - spot.x) * 0.86,
          y: spot.y + (g.ring.y + c.y - spot.y) * 0.86,
        },
        0.6,
        520,
      );
    } else aim(spot);
  }
  function up(e: PointerEvent) {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    g.off.abort();
    grab.current = null;
    setTimeout(() => {
      dragged.current = false;
    });
    if (!g.open) return;
    const spot = inside(e.clientX, e.clientY);
    const over =
      g.out || e.type === 'pointercancel'
        ? null
        : hit(spot.x - g.ring.x, spot.y - g.ring.y);
    if (over && over !== 'outside') void deliver(over);
    else back();
  }
  /** 没选动作：副本回到原件上，收掉。 */
  function back() {
    const token = ++job.current.id;
    setHot(null);
    setPhase('move');
    aim(middle(paper.current), 1.25, 260);
    void wait(still() ? 0 : 380).then(() => {
      if (token === job.current.id) setPhase(target ? 'done' : 'idle');
    });
  }
  /** 点按和键盘走这条路：轮盘停在文件旁边，直接选一瓣。 */
  function pick() {
    if (dragged.current) return;
    touched.current = true;
    if (phase === 'pick') return back();
    const from = middle(paper.current);
    const narrow = (root.current?.clientWidth ?? 0) < 720;
    const at = lift(narrow ? from : { x: from.x + 270, y: from.y }, 'pick');
    place(from);
    aim(at, 0.9, 170);
    setTimeout(() => {
      // 焦点已经进了轮盘就不再抢。
      const w = wheel.current;
      if (w && !w.contains(document.activeElement))
        w.querySelector('button')?.focus({ preventScroll: true });
    }, 60);
  }

  function escape(e: ReactKeyboardEvent) {
    if (e.key !== 'Escape' || phase !== 'pick') return;
    back();
    paper.current?.focus();
  }

  // 没人碰它时，自己演一遍翻译。碰过就停手。
  const autoplay = useEffectEvent(async () => {
    if (touched.current) return;
    if (still()) {
      setTarget('translate');
      setResult(example('translate'));
      setPhase('done');
      return;
    }
    const from = middle(paper.current);
    const at = lift({ x: from.x + 40, y: from.y - 30 }, 'drag');
    const token = job.current.id;
    const live = () => token === job.current.id && !touched.current;
    place(from);
    aim(at, 1, 60);
    await wait(900);
    if (!live()) return;
    setHot('translate');
    const c = petalAt(petals.indexOf('translate'), PULL);
    aim({ x: at.x + c.x, y: at.y + c.y }, 0.6, 90);
    await wait(760);
    if (live()) void deliver('translate');
  });
  useEffect(() => {
    let timer = 0;
    const b = body.current;
    const jobs = job.current;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        timer = window.setTimeout(() => void autoplay(), still() ? 0 : 2200);
      },
      { threshold: 0.6 },
    );
    if (paper.current) seen.observe(paper.current);
    return () => {
      seen.disconnect();
      clearTimeout(timer);
      cancelAnimationFrame(b.frame);
      b.frame = 0;
      jobs.id++;
      jobs.off?.abort();
    };
  }, []);

  const stored = target !== null && phase !== 'move';
  return (
    <section
      className="dp-desktop"
      ref={root}
      data-phase={phase}
      aria-label="把文件拖进 Drop Agent，拿走新文件"
    >
      <div className="dp-menubar" aria-hidden="true">
        <b>访达</b>
        <span>文件</span>
        <span>编辑</span>
        <span>显示</span>
        <span>前往</span>
        <span>窗口</span>
        <span className="dp-tray">
          <i data-awake={phase !== 'idle'}>D</i>
          <Wifi />
          <BatteryFull />
          周六 9:41
        </span>
      </div>

      <div className="dp-original">
        <button
          type="button"
          ref={paper}
          aria-label="放映单.pdf，拖到动作上，或按回车选择动作"
          aria-expanded={phase === 'pick'}
          onPointerDown={down}
          onClick={pick}
          onKeyDown={escape}
        >
          <Paper cover={cover} />
          <span className="dp-label">{program.file}</span>
        </button>
        {proof.length > 0 && (
          <dl className="dp-proof">
            <div>
              <dt>处理前</dt>
              <dd>{proof[0]}</dd>
            </div>
            <div>
              <dt>处理后</dt>
              <dd>
                {proof[1]}
                {proof[0] === proof[1] && <Check aria-label="一致" />}
              </dd>
            </div>
          </dl>
        )}
      </div>

      <div className="dp-panel" data-target={target ?? undefined}>
        <div className="dp-panel-top">
          <i aria-hidden="true">D</i>
          <strong>DropAgent</strong>
          <span className="dp-crumb">
            {result ? '生成结果' : '材料'}
            {stored && (
              <>
                <ChevronRight aria-hidden="true" />
                {result?.file ?? program.file}
              </>
            )}
          </span>
          <span className="dp-agent">
            <SquareTerminal aria-hidden="true" />
            Codex
            <ChevronDown aria-hidden="true" />
          </span>
          <Settings aria-hidden="true" />
        </div>
        <div className="dp-list">
          <p className="dp-search" aria-hidden="true">
            <Search />
            搜索或添加文件
          </p>
          <p>
            <Folder aria-hidden="true" />
            材料
          </p>
          <div className="dp-row" ref={row} data-on={stored}>
            <FileText aria-hidden="true" />
            <span>{program.file}</span>
          </div>
          <p>
            <AlignLeft aria-hidden="true" />
            生成结果
          </p>
          <div className="dp-row dp-row-new" data-on={!!result}>
            <AlignLeft aria-hidden="true" />
            <span>{result?.file ?? 'translated.md'}</span>
          </div>
          <p>
            <Clipboard aria-hidden="true" />
            剪贴板历史
          </p>
        </div>
        <div className="dp-view" aria-live="polite">
          {result ? (
            <Preview key={result.file} result={result} />
          ) : phase === 'work' && recipe ? (
            <div className="dp-working">
              <span aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              正在副本上{actions[target].label}
            </div>
          ) : stored && target === 'send' ? (
            <pre className="dp-code">
              {
                '› 读一下 放映单.pdf\n\n已收到副本。\n这是终端会话，沿用 Codex 自己的权限。'
              }
            </pre>
          ) : stored ? (
            <div className="dp-kept">
              <Paper cover={cover} />
            </div>
          ) : (
            <div className="dp-empty">
              <strong>放入材料，生成新文件</strong>
              <span>原件留在原处</span>
            </div>
          )}
          <noscript>
            <style>{'.dp-empty{display:none!important}'}</style>
            <Preview result={translated} />
          </noscript>
        </div>
        <div className="dp-verbs" aria-hidden="true">
          {(['summary', 'extract', 'translate', 'convert'] as const).map(
            (id) => {
              const { icon: Icon, label } = actions[id];
              return (
                <span key={id} data-on={target === id}>
                  <Icon />
                  {label}
                </span>
              );
            },
          )}
          <span>
            <SquareTerminal />
            对话
          </span>
        </div>
        {result && phase === 'done' && (
          <a
            className="dp-result"
            href={`/site/drop-agent/${result.file}`}
            download={result.file}
            draggable
            aria-label={`取走 ${result.file}`}
            onDragStart={(e) => {
              // Chromium 认这个类型，松手时把真文件写到访客自己的桌面。
              const link = e.currentTarget;
              const mime = result.file.endsWith('json')
                ? 'application/json'
                : 'text/markdown';
              e.dataTransfer.setData(
                'DownloadURL',
                `${mime}:${result.file}:${link.href}`,
              );
              e.dataTransfer.effectAllowed = 'copy';
            }}
          >
            <span className="dp-sheet" aria-hidden="true">
              <b>{result.file.split('.')[1].toUpperCase()}</b>
              {result.text.replace(/^# /, '').slice(0, 60)}
            </span>
            <span className="dp-label">{result.file}</span>
          </a>
        )}
      </div>

      <fieldset
        className="dp-ring"
        ref={wheel}
        data-open={open && !away}
        style={{ left: ring.x, top: ring.y }}
        aria-label="选择动作"
      >
        <svg viewBox="-134 -134 268 268" aria-hidden="true">
          {petals.map((id, i) => (
            <g key={id} data-hot={hot === id}>
              <path d={petalPath(i)} strokeWidth="66" />
              <path d={petalPath(i)} strokeWidth="64" />
            </g>
          ))}
        </svg>
        {petals.map((id, i) => {
          const { icon: Icon, label } = actions[id];
          const { x, y } = petalAt(i);
          return (
            <button
              key={id}
              type="button"
              data-kind={id}
              data-hot={hot === id}
              tabIndex={phase === 'pick' ? 0 : -1}
              style={{ left: x + RING / 2, top: y + RING / 2 }}
              onPointerEnter={() => phase === 'pick' && setHot(id)}
              onFocus={() => setHot(id)}
              onKeyDown={escape}
              onClick={() => {
                aim({ x: ring.x + x * 0.8, y: ring.y + y * 0.8 }, 0.72, 520);
                void deliver(id);
                paper.current?.focus({ preventScroll: true });
              }}
            >
              <Icon />
              {label}
            </button>
          );
        })}
      </fieldset>

      <div
        className="dp-copy"
        ref={copy}
        aria-hidden="true"
        data-on={open || phase === 'move'}
      >
        <Paper cover={cover} />
      </div>
      <span className="mx-sample">示意</span>
    </section>
  );
}
