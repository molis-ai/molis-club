'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  letter,
  toolBar,
  toolErrand,
  toolMark,
  toolReach,
  translationOf,
} from '../../../content/site/tool';
import type { Box, Easel } from './easel';
import { advance, jump, setCorners, spring } from './frame';
import { Glyph, type GlyphName } from './glyph';
import { Letter } from './letter';
import { Painting } from './painting';
import { caretAt, rangeOf } from './reach';
import { fileSize, sentenceAt, sheet, tally, wordAt } from './sense';
import { shootDesk } from './shoot';

// 它认得出你指的是什么。光标决定从哪儿开始，往下滑决定扩到多大：一个词、一句、一段、整封信、整张桌面。
// 框每退一级，镜头也退一步；最后一级框跑出舞台，整幅画从手边开始一口气画完。往回滑就原路收回来。
// 点动作条最左边的范围，或者按 ⌥↑ ⌥↓，走的是同一条路。

const LAST = toolReach.rungs.length - 1;
type Act = Extract<
  GlyphName,
  | 'translate'
  | 'explain'
  | 'tally'
  | 'decide'
  | 'reply'
  | 'table'
  | 'convert'
  | 'crop'
>;
const acts: Act[][] = [
  ['explain', 'tally'],
  ['translate', 'tally'],
  ['decide', 'translate'],
  ['reply', 'table'],
  ['convert', 'crop'],
];
type Card = {
  act: Act;
  level: number;
  text?: string;
  rows?: [string, string | number][];
  found?: readonly string[][];
  image?: { url: string; note: string; name: string };
};

const ease = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

export function Ladder() {
  const section = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const easel = useRef<Easel | null>(null);
  const go = useRef<(level: number) => void>(() => {});
  const poke = useRef<() => void>(() => {});
  const words = useRef<(level: number) => string>(() => '');
  const [level, setLevel] = useState(0);
  const [open, setOpen] = useState(false);
  const [card, setCard] = useState<Card | null>(null);
  /** 从别的段落开始时，没有备好的待办，就只译 */
  const [plain, setPlain] = useState(false);

  useEffect(() => {
    const el = {
      section: section.current!,
      pin: pin.current!,
      stage: stage.current!,
      world: world.current!,
      frame: frame.current!,
      stack: stack.current!,
    };
    const win = el.world.querySelector<HTMLElement>('[data-letter]')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // 从信里的 seedlings 这个词开始；访客停在别的词上，就从那个词开始
    const lines = [...win.querySelectorAll<HTMLElement>('.tl-mail-in > p')];
    const first = lines.find((p) => p.textContent?.includes('seedlings'))!;
    let anchor = first.firstChild as Text;
    let offset = anchor.data.indexOf('seedlings') + 2;
    let now = 0;
    let raf = 0;
    let last = 0;
    let shown = false;
    let forced: number | null = calm ? 1 : null;
    const s = spring([0, 0, 0, 0]);
    const bar = spring([0, 0]);

    const range = (at: number) => {
      if (at === 0) return rangeOf(anchor, wordAt(anchor.data, offset)!);
      if (at === 1) return rangeOf(anchor, sentenceAt(anchor.data, offset)!);
      return rangeOf(anchor, { start: 0, end: anchor.length });
    };
    words.current = (at) =>
      at >= 3
        ? win.querySelector<HTMLElement>('.tl-mail-in')!.innerText
        : range(at).toString();

    // 尺寸只在变了的时候量一次。滑动时每一帧只读一个数（滑到哪了），不逼浏览器重排
    let zoom = 1;
    const size = {
      W: 0,
      H: 0,
      /** 镜头推向哪里 */
      fx: 0,
      fy: 0,
      /** 钉住之前的留白，和钉住的位置 */
      lead: 0,
      room: 0,
      /** 前四级在台面上的位置 */
      rungs: [] as Box[],
      bar: [0, 0],
    };
    const measure = () => {
      const base = el.stage.getBoundingClientRect();
      const W = el.stage.clientWidth;
      const H = el.stage.clientHeight;
      // 宽屏从右边推近，整扇窗的左右都留在台面里
      const fx = W < 700 ? win.offsetLeft + win.offsetWidth * 0.46 : W;
      const fy = win.offsetTop + first.offsetTop + first.offsetHeight / 2;
      const pad = parseFloat(getComputedStyle(el.section).paddingTop) || 0;
      const top = parseFloat(getComputedStyle(el.pin).top) || 0;
      // 量到的是镜头里的位置，换回台面坐标，镜头再动时框不会掉队
      const x = (v: number) => fx + (v - base.left - fx) / zoom;
      const y = (v: number) => fy + (v - base.top - fy) / zoom;
      const rungs = [
        [2, 1],
        [4, 2],
        [9, 7],
        [10, 10],
      ].map(([dx, dy], at): Box => {
        const r = (at === 3 ? win : range(at)).getBoundingClientRect();
        return [
          x(r.left) - dx!,
          y(r.top) - dy!,
          x(r.right) + dx!,
          y(r.bottom) + dy!,
        ];
      });
      Object.assign(size, {
        W,
        H,
        fx,
        fy,
        lead: pad - top,
        room: el.section.offsetHeight - pad - el.pin.offsetHeight,
        rungs,
      });
      el.world.style.transformOrigin = `${fx}px ${fy}px`;
    };
    /** 滑到哪了：0 到 1 */
    const travel = () =>
      size.room > 40
        ? -(el.section.getBoundingClientRect().top + size.lead) / size.room
        : 0;
    const tick = (time: number) => {
      raf = 0;
      const dt = last ? time - last : 16;
      last = time;
      const p = calm ? 1 : Math.min(1, Math.max(0, travel()));
      const { W, H, fx, fy, rungs } = size;
      const at = forced ?? Math.min(LAST, Math.floor(p * 0.999 * (LAST + 1)));
      // 镜头：从那一段的近处退到整张桌子
      const near = W < 700 ? 1.22 : 1.48;
      const next = calm ? 1 : near + (1 - near) * ease(p / 0.82);
      if (next !== zoom) {
        zoom = next;
        el.world.style.transform = zoom > 1.001 ? `scale(${zoom})` : 'none';
      }
      if (at !== now || !shown) {
        now = at;
        setLevel(at);
        setCard(null);
        setOpen(false);
        const page = rungs[3]!;
        easel.current?.area(
          at === LAST
            ? [-30, -30, W + 30, H + 30]
            : at === 3
              ? [page[0] - 60, page[1] - 50, page[2] + 60, page[3] + 50]
              : null,
        );
      }
      const X = (v: number) => fx + (v - fx) * zoom;
      const Y = (v: number) => fy + (v - fy) * zoom;
      // 最后一级跑出舞台。框用台面坐标走弹簧，再按镜头换到舞台上
      const out = W < 700 ? 8 : 12;
      const to: Box =
        now === LAST
          ? [
              fx + (-out - fx) / zoom,
              fy + (-out - fy) / zoom,
              fx + (W + out - fx) / zoom,
              fy + (H + out - fy) / zoom,
            ]
          : rungs[now]!;
      if (!shown || calm) jump(s, to);
      else s.to = [...to];
      let moving = advance(s, dt, 0.13, 0.7);
      // 镜头近的时候一句话会伸出舞台，框就停在舞台边上
      const edge = now === LAST ? 40 : -8;
      setCorners(el.frame, [
        Math.max(-edge, X(s.now[0]!)),
        Math.max(-edge, Y(s.now[1]!)),
        Math.min(W + edge, X(s.now[2]!)),
        Math.min(H + edge, Y(s.now[3]!)),
      ]);
      // 动作条：小的贴在下面，整封信和整张桌面贴着底边往上长
      const [w, h] = size.bar as [number, number];
      const foot = Y(to[3]);
      const low = now >= 3 ? Math.min(foot, H) - h - 14 : foot + 10;
      const x = Math.max(
        10,
        Math.min(
          now === LAST ? 34 : X(to[0]) + (now === 3 ? 20 : 0),
          W - w - 10,
        ),
      );
      const y = Math.min(low, H - h - 12);
      if (!shown || calm) jump(bar, [x, y]);
      else bar.to = [x, y];
      moving = advance(bar, dt, 0.18, 0.66) || moving;
      el.stack.style.transform = `translate(${bar.now[0]}px, ${bar.now[1]}px)`;
      if (!shown) {
        shown = true;
        el.stage.setAttribute('data-shown', '');
      }
      if (moving) wake();
      else last = 0;
    };
    function wake() {
      if (!raf) raf = requestAnimationFrame(tick);
    }
    poke.current = wake;
    go.current = (to) => {
      const at = Math.min(LAST, Math.max(0, to));
      if (calm) {
        forced = at;
        wake();
        return;
      }
      const start = el.section.getBoundingClientRect().top + size.lead;
      window.scrollTo({
        top: window.scrollY + start + (size.room * (at + 0.55)) / (LAST + 1),
        behavior: 'smooth',
      });
    };

    let seen = false;
    const watch = new IntersectionObserver(
      ([entry]) => {
        seen = entry?.isIntersecting ?? false;
        if (seen) wake();
      },
      { rootMargin: '20% 0px' },
    );
    watch.observe(el.section);
    const onScroll = () => {
      if (seen) wake();
    };
    // 停在信里的哪个词上，就从哪儿往外扩
    let dwell = 0;
    const onMove = (event: PointerEvent) => {
      const over = event.target as Element;
      if (event.pointerType === 'mouse') {
        if (over instanceof HTMLCanvasElement) {
          const base = el.stage.getBoundingClientRect();
          const { fx, fy } = size;
          easel.current?.point(
            fx + (event.clientX - base.left - fx) / zoom,
            fy + (event.clientY - base.top - fy) / zoom,
          );
        } else easel.current?.leave();
      }
      window.clearTimeout(dwell);
      if (!over.closest('[data-letter]')) return;
      dwell = window.setTimeout(() => {
        const caret = caretAt(event.clientX, event.clientY);
        if (!caret || !win.contains(caret[0]) || !isPlain(caret[0])) return;
        const word = wordAt(caret[0].data, caret[1]);
        // 数字不是词，不从它开始
        if (!word || /^\d/.test(caret[0].data.slice(word.start, word.end)))
          return;
        [anchor, offset] = caret;
        setPlain(!anchor.data.includes('seedlings'));
        measure();
        setCard(null);
        wake();
      }, 200);
    };
    const isPlain = (node: Text) => !!node.parentElement?.closest('p, td');
    const onOut = () => {
      window.clearTimeout(dwell);
      easel.current?.leave();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setCard(null);
        setOpen(false);
        return;
      }
      if (!event.altKey || !/^Arrow(Up|Down)$/.test(event.key)) return;
      const p = el.stage.getBoundingClientRect();
      if (p.top > window.innerHeight * 0.5 || p.bottom < window.innerHeight / 3)
        return;
      event.preventDefault();
      go.current(now + (event.key === 'ArrowUp' ? 1 : -1));
    };
    const fit = new ResizeObserver(() => {
      size.bar = [el.stack.offsetWidth, el.stack.offsetHeight];
      measure();
      wake();
    });
    fit.observe(el.stage);
    fit.observe(el.stack);
    window.addEventListener('scroll', onScroll, { passive: true });
    el.stage.addEventListener('pointermove', onMove, { passive: true });
    el.stage.addEventListener('pointerleave', onOut);
    document.addEventListener('keydown', onKey);
    measure();
    void document.fonts.ready.then(() => {
      measure();
      wake();
    });
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(dwell);
      watch.disconnect();
      fit.disconnect();
      window.removeEventListener('scroll', onScroll);
      el.stage.removeEventListener('pointermove', onMove);
      el.stage.removeEventListener('pointerleave', onOut);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const ready = useCallback((made: Easel | null) => {
    easel.current = made;
    const [w, h] = made?.size() ?? [0, 0];
    if (made && stage.current?.dataset.level === String(LAST))
      made.area([-30, -30, w + 30, h + 30]);
    poke.current();
  }, []);

  const run = async (act: Act) => {
    setOpen(false);
    const text = words.current(level).trim();
    if (act === 'convert' || act === 'crop') {
      const e = easel.current;
      const win = world.current?.querySelector<HTMLElement>('[data-letter]');
      if (!e || !win) return;
      // 「裁切」只要画，「转换图片」要整张桌面
      const [w, h] = e.size();
      const png =
        act === 'crop'
          ? await e.take([0, 0, w, h])
          : await shootDesk(e, win, 'image/png');
      const out = act === 'crop' ? png : await shootDesk(e, win, 'image/jpeg');
      const name = act === 'crop' ? '窗边.png' : '整张桌面.jpg';
      setCard({
        act,
        level,
        image: {
          url: out.url,
          name,
          note: `${out.width} × ${out.height} · ${
            act === 'crop' ? '' : `PNG ${fileSize(png.blob.size)} → JPEG `
          }${fileSize(out.blob.size)}`,
        },
      });
      return;
    }
    if (act === 'decide' || act === 'table' || act === 'reply') {
      const book = sheet(letter.rows);
      const { zh } = toolErrand.reply(book.pots, book.sum);
      setCard({
        act,
        level,
        ...(act === 'decide'
          ? { found: toolReach.found }
          : act === 'reply'
            ? { text: zh.join('') + toolErrand.hands[0]!.zh }
            : {
                rows: book.lines.map((line): [string, string] => [
                  line.name,
                  `${line.pots} × ${line.price}`,
                ]),
              }),
      });
      return;
    }
    setCard(
      act === 'tally'
        ? {
            act,
            level,
            rows: tally(text).map((n, i) => [toolBar.tally[i]!, n]),
          }
        : { act, level, text: translationOf(text) ?? '' },
    );
  };

  return (
    <section
      ref={section}
      className="tl-act tl-ladder"
      aria-labelledby="tl-ladder"
    >
      <div ref={pin} className="tl-pin">
        <div className="tl-in">
          <h2 id="tl-ladder" data-read>
            {toolReach.title}
            <span>{toolReach.more}</span>
          </h2>
          <section
            ref={stage}
            className="tl-stage"
            data-own
            data-level={level}
            aria-label={toolReach.label}
          >
            <div className="tl-clip">
              <div ref={world} className="tl-world">
                <Painting name="desk" onReady={ready} />
                <Letter />
              </div>
            </div>
            <div ref={frame} className="tl-frame" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </div>
            <div ref={stack} className="tl-stack">
              {card && card.level === level ? (
                <section className="tl-card" aria-live="polite">
                  <header>
                    <div>
                      <b>{toolBar.actions[card.act]}</b>
                      <span className="tl-path">
                        {toolReach.rungs[level]} › {toolBar.actions[card.act]}
                      </span>
                    </div>
                    {card.act !== 'tally' && !card.image ? (
                      <small>{toolMark.sketch}</small>
                    ) : null}
                  </header>
                  <div className="tl-body">
                    {card.text ? <p>{card.text}</p> : null}
                    {card.found ? (
                      <dl className="tl-found">
                        {card.found.map(([kind, line]) => (
                          <div key={kind}>
                            <dt>{kind}</dt>
                            <dd>{line}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : null}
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
                        <img
                          src={card.image.url}
                          alt=""
                          onLoad={() => poke.current()}
                        />
                        <figcaption>{card.image.note}</figcaption>
                      </figure>
                    ) : null}
                  </div>
                  {card.image ? (
                    <footer>
                      <a
                        className="tl-take"
                        href={card.image.url}
                        download={card.image.name}
                      >
                        {toolBar.save}
                      </a>
                    </footer>
                  ) : null}
                </section>
              ) : null}
              {open ? (
                <fieldset className="tl-pop" aria-label={toolReach.range}>
                  {toolReach.rungs.map((name, i) => (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={i === level}
                      onClick={() => go.current(i)}
                    >
                      {name}
                    </button>
                  ))}
                  <small>
                    ⌥↑ {toolReach.wider} · ⌥↓ {toolReach.tighter}
                  </small>
                </fieldset>
              ) : null}
              <div
                className="tl-bar"
                role="toolbar"
                aria-label={toolBar.region}
              >
                <button
                  type="button"
                  className="tl-chip"
                  aria-expanded={open}
                  onClick={() => {
                    setCard(null);
                    setOpen(!open);
                  }}
                >
                  <Glyph name="frame" />
                  <span key={level}>{toolReach.rungs[level]}</span>
                  <Glyph name="down" />
                </button>
                <span className="tl-acts" key={level}>
                  {(plain && level === 2 ? acts[1]! : acts[level]!).map(
                    (name, i) => (
                      <button
                        key={name}
                        type="button"
                        data-rec={i === 0 || undefined}
                        aria-pressed={card?.act === name}
                        onClick={() => void run(name)}
                      >
                        <Glyph name={name} />
                        {toolBar.actions[name]}
                      </button>
                    ),
                  )}
                </span>
              </div>
            </div>
            <span className="tl-note">{toolMark.sketch}</span>
          </section>
        </div>
      </div>
    </section>
  );
}
