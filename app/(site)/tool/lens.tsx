'use client';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  letter,
  toolBar,
  toolErrand,
  toolHero,
  toolMark,
  translationOf,
} from '../../../content/site/tool';
import { easels, type Box, type Easel } from './easel';
import { advance, jump, setCorners, spring } from './frame';
import { Glyph, type GlyphName } from './glyph';
import { Letter } from './letter';
import { Painting } from './painting';
import { pieceOf, sentenceTarget, targetInStage, type Target } from './reach';
import { fileSize, sentenceAt, sheet, tally } from './sense';
import { Things } from './things';

// 首屏交互舞台：光标停在哪里，那里的画才画完整，铜角取景框吸住对象并浮出随手动作。
// 交互严格限定在首屏 .tl-stage 内，不劫持页面标题、正文或文字拖选。
// 无人触碰时轻柔巡游示范一次，指针一进入舞台即刻完全听手；离开或按 Esc 安静收起。

type Act = Extract<GlyphName, 'translate' | 'tally' | 'crop' | 'sum'>;
type Card = {
  act: Act;
  path: string;
  text?: string;
  rows?: [string, string | number][];
  image?: { url: string; note: string };
  sketch?: boolean;
};
type View = { target: Target; card: Card | null };

const actsFor = (target: Target): Act[] => {
  if (target.kind === 'piece') return ['crop'];
  if (target.kind === 'table') return ['sum'];
  return translationOf(target.text) ? ['translate', 'tally'] : ['tally'];
};

async function perform(act: Act, target: Target): Promise<Card> {
  const { actions } = toolBar;
  const label =
    target.kind === 'piece'
      ? `${toolBar.original} › ${target.name}`
      : target.label;
  const path = `${label} › ${actions[act]}`;

  if (target.kind === 'piece') {
    await target.easel.ripen(target.id);
    const png = await target.easel.take(target.box);
    return {
      act,
      path: `${path} · ${toolMark.local}`,
      image: {
        url: png.url,
        note: `${png.width} × ${png.height} · ${fileSize(png.blob.size)}`,
      },
    };
  }

  if (target.kind === 'table') {
    const { lines, pots, sum } = sheet(
      letter.rows.map((row) => ({ ...row, zh: row.en })),
    );
    return {
      act,
      path: `${path} · ${toolMark.local}`,
      rows: [
        ...lines.map((line): [string, string] => [
          `${line.name} · ${line.pots} × ${line.price}`,
          line.sum,
        ]),
        [`${toolErrand.total} · ${pots}`, sum],
      ],
    };
  }

  if (act === 'tally') {
    return {
      act,
      path: `${path} · ${toolMark.local}`,
      rows: tally(target.text).map((n, i) => [toolBar.tally[i]!, n]),
    };
  }

  return {
    act,
    path,
    text: translationOf(target.text) ?? '',
    sketch: true,
  };
}

/** 键盘焦点走到画里某件东西时派发的事件名 */
export const LOOK = 'tl-look';

export function HeroStage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const easelRef = useRef<Easel | null>(null);
  const placeRef = useRef<() => void>(() => {});
  const dropRef = useRef<() => void>(() => {});
  const blobRef = useRef<string>('');
  const [view, setView] = useState<View | null>(null);

  const revokeBlob = useCallback(() => {
    if (blobRef.current) {
      URL.revokeObjectURL(blobRef.current);
      blobRef.current = '';
    }
  }, []);

  useEffect(() => revokeBlob, [revokeBlob]);

  useEffect(() => {
    const stage = stageRef.current;
    const corners = frameRef.current;
    const bar = stackRef.current;
    if (!stage || !corners || !bar) return;

    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const s = spring([0, 0, 0, 0]);
    let target: Target | null = null;
    let raf = 0;
    let dwell = 0;
    let later = 0;
    let leaving = 0;
    let lastFrame = 0;
    let handOwned = calm;
    let open = false;
    let hand = { x: 0, y: 0, at: 0, speed: 0 };
    let closed = -1e4;
    let back: HTMLElement | null = null;
    let returning = false;
    const tourTimers: number[] = [];

    const clearTour = () => {
      for (const id of tourTimers) window.clearTimeout(id);
      tourTimers.length = 0;
    };

    const local = ([l, t, r, b]: Box): Box => {
      const o = stage.getBoundingClientRect();
      return [l - o.left, t - o.top, r - o.left, b - o.top];
    };

    const tick = (now: number) => {
      raf = 0;
      const moving = advance(s, lastFrame ? now - lastFrame : 16);
      lastFrame = moving ? now : 0;
      setCorners(corners, s.now as Box);
      if (moving) raf = requestAnimationFrame(tick);
    };
    const run = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const paint = (id: number) => {
      easelRef.current?.look(id);
    };

    const settle = () => {
      if (!target) return;
      const [l, t, r, b] = local(target.rect());
      s.to = [l, t, r, b];
      run();
      const w = bar.offsetWidth;
      const h = bar.offsetHeight;
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      const x = Math.round(Math.max(12, Math.min(l, W - w - 12)));
      const below = b + 10 + h <= H - 12;
      const above = t - 10 - h >= 12;
      let y = below ? b + 10 : above ? t - 10 - h : Math.max(12, H - h - 12);
      // 窄屏上油画在上方、信窗在下方：框住画中物体时，动作条停在信窗上方，不遮住窗口标题栏
      if (target.kind === 'piece' && W < 744) {
        const win = stage.querySelector<HTMLElement>('.tl-win');
        if (win && y + h > win.offsetTop - 8) {
          y = Math.max(12, win.offsetTop - h - 12);
        }
      }
      bar.style.transform = `translate(${x}px, ${Math.round(y)}px)`;
    };
    placeRef.current = settle;

    const release = () => {
      open = false;
      window.clearTimeout(later);
      window.clearTimeout(leaving);
      paint(0);
      target = null;
      corners.hidden = true;
      revokeBlob();
      setView(null);
    };

    const lock = (next: Target, instant = false) => {
      if (next.key === target?.key) return;
      const fresh = corners.hidden;
      open = false;
      window.clearTimeout(leaving);
      paint(0);
      target = next;
      const to = local(next.rect());
      if (calm) {
        jump(s, to);
      } else {
        if (fresh) {
          const o = stage.getBoundingClientRect();
          const useMid = instant || !hand.at;
          const x = useMid ? (to[0] + to[2]) / 2 : hand.x - o.left;
          const y = useMid ? (to[1] + to[3]) / 2 : hand.y - o.top;
          jump(s, [x - 16, y - 16, x + 16, y + 16]);
        }
        s.to = [...to];
      }
      setCorners(corners, s.now as Box);
      corners.hidden = false;
      corners.dataset.on = next.kind;
      run();
      paint(next.kind === 'piece' ? next.id : 0);
      revokeBlob();
      setView(null);
      window.clearTimeout(later);
      later = window.setTimeout(
        () => {
          if (target === next) setView({ target: next, card: null });
        },
        calm || instant ? 0 : 220,
      );
    };

    const sampleSentence = (): Target | null => {
      const p = [...stage.querySelectorAll<HTMLElement>('.tl-mail-in > p')].find(
        (node) => node.textContent?.includes('seedlings'),
      );
      const text = p?.firstChild;
      if (!(text instanceof Text)) return null;
      const span = sentenceAt(text.data, 10);
      return span ? sentenceTarget(text, span) : null;
    };

    /** 进场轻柔示范一次（花和水罐 → 信中一句 → 回到花和水罐），手一动立刻交权 */
    const startOpeningTour = () => {
      if (handOwned || calm) return;
      const canvas = stage.querySelector('canvas');
      const vase = canvas ? pieceOf(canvas, 1) : null;
      if (!vase) return;
      clearTour();
      lock(vase, true);
      tourTimers.push(
        window.setTimeout(() => {
          if (handOwned) return;
          const sentence = sampleSentence();
          if (sentence) lock(sentence, true);
        }, 2400),
      );
      tourTimers.push(
        window.setTimeout(() => {
          if (handOwned) return;
          const backVase = canvas ? pieceOf(canvas, 1) : null;
          if (backVase) lock(backVase, true);
        }, 5000),
      );
    };

    const holding = (x: number, y: number) => {
      if (!target) return false;
      let [l, t, r, b] = target.rect();
      if (bar.childElementCount) {
        const q = bar.getBoundingClientRect();
        l = Math.min(l, q.left);
        t = Math.min(t, q.top);
        r = Math.max(r, q.right);
        b = Math.max(b, q.bottom);
      }
      return x > l - 14 && x < r + 14 && y > t - 14 && y < b + 14;
    };

    const look = () => {
      const wait = closed + 550 - performance.now();
      if (wait > 0) {
        dwell = window.setTimeout(look, wait + 20);
        return;
      }
      const next = targetInStage(stage, hand.x, hand.y);
      if (next) lock(next);
    };

    const claimHand = () => {
      if (!handOwned) {
        handOwned = true;
        clearTour();
      }
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      claimHand();
      const now = performance.now();
      const { clientX: x, clientY: y } = event;
      const gone = Math.hypot(x - hand.x, y - hand.y);
      hand = {
        x,
        y,
        at: now,
        speed: hand.speed * 0.6 + (0.4 * gone) / Math.max(1, now - hand.at),
      };
      const over = event.target instanceof Element ? event.target : null;
      const canvas = over instanceof HTMLCanvasElement ? over : null;
      const easel = canvas ? easels.get(canvas) : null;
      if (easel && canvas) {
        const r = canvas.getBoundingClientRect();
        easel.point(x - r.left, y - r.top);
      } else {
        easelRef.current?.leave();
      }
      window.clearTimeout(dwell);
      if (event.buttons || over?.closest('.tl-stack')) {
        window.clearTimeout(leaving);
        return;
      }
      if (target && !holding(x, y)) {
        window.clearTimeout(leaving);
        leaving = window.setTimeout(release, 180);
      } else {
        window.clearTimeout(leaving);
      }
      dwell = window.setTimeout(
        look,
        open ? 400 : hand.speed > 0.9 ? 250 : 165,
      );
    };

    const onLeave = () => {
      window.clearTimeout(dwell);
      easelRef.current?.leave();
      if (!handOwned) return;
      window.clearTimeout(leaving);
      leaving = window.setTimeout(release, 220);
    };

    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') return;
      claimHand();
      const over = event.target instanceof Element ? event.target : null;
      if (over?.closest('.tl-stack')) return;
      const next = targetInStage(stage, event.clientX, event.clientY);
      if (next) lock(next, true);
      else release();
    };

    const onClick = (event: MouseEvent) => {
      if (target?.kind !== 'piece' || event.target !== target.canvas) return;
      const [l, t, r, b] = target.rect();
      const { clientX: x, clientY: y } = event;
      if (x > l && x < r && y > t && y < b) {
        bar.querySelector<HTMLElement>('.tl-acts button')?.click();
      }
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && target) {
        claimHand();
        const inside = bar.contains(document.activeElement);
        release();
        closed = performance.now();
        returning = true;
        if (inside) back?.focus();
        returning = false;
        return;
      }
      const inside = bar.contains(document.activeElement);
      if (inside && /^Arrow(Left|Right)$/.test(event.key)) {
        const all = [...bar.querySelectorAll<HTMLElement>('button')];
        const i = all.indexOf(document.activeElement as HTMLElement);
        const step = event.key === 'ArrowRight' ? 1 : -1;
        all[(i + step + all.length) % all.length]?.focus();
        event.preventDefault();
      }
    };

    const onLook = (event: Event) => {
      claimHand();
      const {
        canvas: on,
        id,
        enter,
      } = (event as CustomEvent).detail as {
        canvas: Element;
        id: number;
        enter: boolean;
      };
      const next = returning ? null : pieceOf(on, id);
      if (!next) return;
      back = document.activeElement as HTMLElement | null;
      lock(next, true);
      if (enter) {
        window.setTimeout(() => bar.querySelector('button')?.focus(), 40);
      }
    };

    const onFocus = (event: FocusEvent) => {
      const to = event.target as Element;
      if (bar.contains(to) || to === back) return;
      if (back && target) release();
      back = null;
    };

    const onOpen = () => {
      claimHand();
      open = true;
    };

    const onResize = () => {
      if (target) settle();
    };

    const onReadyEvent = () => startOpeningTour();

    const sizes = new ResizeObserver(settle);
    sizes.observe(bar);
    sizes.observe(stage);

    dropRef.current = () => {
      claimHand();
      release();
      closed = performance.now();
    };

    stage.addEventListener('pointermove', onMove, { passive: true });
    stage.addEventListener('pointerleave', onLeave);
    stage.addEventListener('pointerup', onPointerUp, { passive: true });
    stage.addEventListener('click', onClick);
    stage.addEventListener(LOOK, onLook);
    stage.addEventListener('tl-easel-ready', onReadyEvent);
    bar.addEventListener('click', onOpen);
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocus);
    window.addEventListener('resize', onResize);

    // 若画架已先行就绪，立即启动轻柔开场示范
    if (easelRef.current) startOpeningTour();

    return () => {
      cancelAnimationFrame(raf);
      clearTour();
      window.clearTimeout(dwell);
      window.clearTimeout(later);
      window.clearTimeout(leaving);
      sizes.disconnect();
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerleave', onLeave);
      stage.removeEventListener('pointerup', onPointerUp);
      stage.removeEventListener('click', onClick);
      stage.removeEventListener(LOOK, onLook);
      stage.removeEventListener('tl-easel-ready', onReadyEvent);
      bar.removeEventListener('click', onOpen);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocus);
      window.removeEventListener('resize', onResize);
    };
  }, [revokeBlob]);

  useLayoutEffect(() => placeRef.current(), [view]);

  const onEaselReady = useCallback((made: Easel | null) => {
    easelRef.current = made;
    if (made) stageRef.current?.dispatchEvent(new Event('tl-easel-ready'));
  }, []);

  const runAct = useCallback(
    async (name: Act, now: View) => {
      if (now.card?.act === name) return;
      const card = await perform(name, now.target);
      revokeBlob();
      if (card.image) blobRef.current = card.image.url;
      setView((old) =>
        old?.target.key === now.target.key ? { ...old, card } : old,
      );
    },
    [revokeBlob],
  );

  const card = view?.card ?? null;

  return (
    <div ref={stageRef} className="tl-stage">
      <Things ids={[1, 2, 3, 4, 11]} />
      <div className="tl-clip">
        <Painting
          name="table"
          alt={toolHero.painting}
          start={[1]}
          keep
          eager
          onReady={onEaselReady}
        />
        <Letter />
      </div>
      <div ref={frameRef} className="tl-frame" aria-hidden="true" hidden>
        <i />
        <i />
        <i />
        <i />
      </div>
      <div ref={stackRef} className="tl-stack">
        {view ? (
          <>
            {card ? (
              <section
                className="tl-card"
                data-act={card.act}
                aria-live="polite"
              >
                <header>
                  <div>
                    <b>{toolBar.actions[card.act]}</b>
                    <span className="tl-path">{card.path}</span>
                  </div>
                  {card.sketch ? <small>{toolMark.sketch}</small> : null}
                </header>
                <div className="tl-body">
                  {card.text ? <p>{card.text}</p> : null}
                  {card.rows ? (
                    <table className="tl-sheet">
                      <tbody>
                        {card.rows.map(([name, value]) => (
                          <tr key={name}>
                            <th scope="row">{name}</th>
                            <td>{value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : null}
                  {card.image ? (
                    <figure>
                      <img src={card.image.url} alt={view.target.label} />
                      <figcaption>{card.image.note}</figcaption>
                    </figure>
                  ) : null}
                </div>
              </section>
            ) : null}
            <div className="tl-bar" role="toolbar" aria-label={toolBar.region}>
              <span className="tl-chip">
                <Glyph name="frame" />
                {view.target.label}
              </span>
              <span className="tl-acts">
                {actsFor(view.target).map((name, i) => (
                  <button
                    key={name}
                    type="button"
                    data-rec={i === 0 || undefined}
                    aria-pressed={card?.act === name}
                    onClick={() => void runAct(name, view)}
                  >
                    <Glyph name={name} />
                    {toolBar.actions[name]}
                  </button>
                ))}
              </span>
              <button
                type="button"
                className="tl-x"
                aria-label={toolBar.close}
                onClick={() => dropRef.current()}
              >
                <Glyph name="close" />
              </button>
            </div>
          </>
        ) : null}
      </div>
      <span className="tl-note">{toolMark.sketch}</span>
    </div>
  );
}
