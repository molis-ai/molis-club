'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  goods,
  toolBar,
  toolMark,
  toolResume,
} from '../../../content/site/tool';
import { enough } from './frame';
import { Glyph } from './glyph';
import { Painting } from './painting';
import { read, useStore, write } from './store';

// 先收起来，有事它叫你。盯着网页上那一格的动作条自己收进菜单栏，手去写便签，名额在后面一位一位少下去；
// 少到说好的数，菜单栏才落下来说一声。正在打字就先只亮一个点，手停下来再说。
// 落下来的那张里还留着访客在这一页真的做过的事，点一下回到原来的地方。

const { bar, note, page, panel, counts } = toolResume;
const site = goods.watch.site;

export function Resume() {
  const stage = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLTextAreaElement>(null);
  const watching = useRef<HTMLDivElement>(null);
  const glyph = useRef<HTMLButtonElement>(null);
  const { log, watch } = useStore();
  /** 动作条收进菜单栏了 */
  const [away, setAway] = useState(false);
  const [open, setOpen] = useState(false);
  /** 说过「稍后」：不再自己落下来，但一直留在里面 */
  const [told, setTold] = useState(false);
  /** 回到网页看过了 */
  const [seen, setSeen] = useState(false);
  const quiet = useRef(0);
  /** 刚落下来的时刻：这时点图标是想看它，不是想关它 */
  const fell = useRef(-1e4);
  const hit = watch.count < watch.below;

  /** 动作条缩成一点，飞进菜单栏的图标里 */
  const fold = useCallback((byHand: boolean) => {
    const from = watching.current?.getBoundingClientRect();
    const to = glyph.current?.getBoundingClientRect();
    if (from && to && watching.current) {
      const x = to.left + to.width / 2 - from.left - from.width / 2;
      const y = to.top + to.height / 2 - from.top - from.height / 2;
      watching.current.style.setProperty('--fly', `${x}px ${y}px`);
    }
    setAway(true);
    // 是人自己收的，光标就回到刚才在写的地方
    if (byHand && matchMedia('(pointer: fine)').matches) {
      paper.current?.focus({ preventScroll: true });
      paper.current?.setSelectionRange(1e4, 1e4);
    }
  }, []);

  // 走到眼前：先收起来，名额再一位一位往下掉
  useEffect(() => {
    const board = stage.current;
    if (!board) return;
    let timer = 0;
    const next = () => {
      const { watch: now } = read();
      const lower = counts.find((n) => n < now.count);
      if (now.count < now.below || lower === undefined) return;
      write({ watch: { ...now, on: true, count: lower } });
      timer = window.setTimeout(next, 1000);
    };
    const near = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(timer);
        if (!entry?.isIntersecting) return;
        timer = window.setTimeout(() => {
          fold(false);
          timer = window.setTimeout(next, 1100);
        }, 1900);
      },
      { threshold: enough(board, 0.6) },
    );
    near.observe(board);
    return () => {
      near.disconnect();
      window.clearTimeout(timer);
    };
  }, [fold]);

  // 够数了，等手停下来，才落下来说一声
  useEffect(() => {
    if (!away || !hit || told || seen || open) return;
    const timer = window.setInterval(() => {
      if (performance.now() - quiet.current < 1300) return;
      fell.current = performance.now();
      setOpen(true);
    }, 120);
    return () => window.clearInterval(timer);
  }, [away, hit, told, seen, open]);

  const close = () => {
    if (hit) setTold(true);
    setOpen(false);
  };
  return (
    <div ref={stage} className="tl-stage" data-own>
      <div className="tl-clip">
        <Painting name="pots" alt={toolResume.painting} start={[8]} keep />
        <div className="tl-menubar">
          <b>{seen ? bar.browser : bar.app}</b>
          {bar.menus.map((name) => (
            <span key={name}>{name}</span>
          ))}
          <button
            ref={glyph}
            type="button"
            aria-expanded={open}
            aria-label={open ? bar.close : bar.open}
            onClick={() => {
              if (!open) setOpen(true);
              else if (performance.now() - fell.current > 700) close();
            }}
          >
            <Glyph name="frame" />
            {away && hit && !seen ? <i>1</i> : null}
          </button>
          <time>
            {bar.day} {bar.clocks[Math.max(0, counts.indexOf(watch.count))]}
          </time>
        </div>
        <article className="tl-win tl-web" data-front={seen || undefined}>
          <header>{site}</header>
          <h3>{page.title}</h3>
          <p>{page.line}</p>
          <div className="tl-spot" data-on={!away || seen || undefined}>
            <span>{page.count}</span>
            <strong key={watch.count}>{watch.count}</strong>
            <i />
            <i />
            <i />
            <i />
          </div>
        </article>
        <div className="tl-win tl-paper">
          <header>{note.title}</header>
          <textarea
            ref={paper}
            aria-label={note.label}
            defaultValue={note.text}
            spellCheck={false}
            onFocus={() => setSeen(false)}
            onInput={() => {
              quiet.current = performance.now();
              if (open) setOpen(false);
            }}
          />
        </div>
        <div
          ref={watching}
          className="tl-bar tl-watching"
          data-away={away || undefined}
          inert={away}
        >
          <span className="tl-chip">
            <Glyph name="watch" />
            {goods.watch.on}
          </span>
          <span className="tl-still">{toolResume.asked(watch.below)}</span>
          <button
            type="button"
            className="tl-x"
            aria-label={toolBar.close}
            onClick={() => fold(true)}
          >
            <Glyph name="close" />
          </button>
        </div>
        <div aria-live="polite">
          {open ? (
            <section className="tl-panel" aria-label={panel.title}>
              {hit && !seen ? (
                <div className="tl-need">
                  <Glyph name="watch" />
                  <div>
                    <b>{toolResume.hit(watch.count)}</b>
                    <span>{toolResume.why(watch.below, counts[0])}</span>
                    <p>
                      <button
                        type="button"
                        className="tl-dark"
                        onClick={() => {
                          setSeen(true);
                          setOpen(false);
                        }}
                      >
                        {panel.go}
                      </button>
                      <button type="button" onClick={close}>
                        {panel.later}
                      </button>
                    </p>
                  </div>
                </div>
              ) : (
                <p className="tl-row">
                  <Glyph name="watch" />
                  <span>
                    <b>{toolResume.now(watch.count)}</b>
                    {toolResume.asked(watch.below)}
                  </span>
                </p>
              )}
              {log.length ? <h3>{panel.recent}</h3> : null}
              {log.slice(0, 4).map((row) => (
                <button
                  key={row.key}
                  type="button"
                  className="tl-row"
                  onClick={row.back}
                >
                  {row.image ? (
                    <img src={row.image} alt="" />
                  ) : (
                    <Glyph name={row.act} />
                  )}
                  <span>
                    <b>{row.title}</b>
                    {row.from}
                  </span>
                  <em>{panel.back}</em>
                </button>
              ))}
            </section>
          ) : null}
        </div>
      </div>
      <span className="tl-note">{toolMark.sketch}</span>
    </div>
  );
}
