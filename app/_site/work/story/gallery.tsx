'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { galleryCards, type GalleryId } from '../../../../content/site/work-story/home-gallery';
import { galleryViews } from './gallery/registry';
import { ChapterHead, DemoNote, FitStage, Glyph, Workbench } from './kit';
import { usePhone, useReducedMotion } from './motion';
import './gallery.css';

// 04 画廊：一间有日光的陈列室。八件插件是摆在墙上、搁板上和台面上的物件；
// 点一件，它原地长成同一只工作台窗口，收回时落回原位。
// 约定：卡片按钮带 data-gallery-card，展开的容器带 data-gallery-open，收回按钮带 data-gallery-close。

type Vars = CSSProperties & Record<`--${string}`, string | number>;
type Tier = 'table' | 'ledge' | 'wall';
type Phase = 'idle' | 'from' | 'open' | 'closing';

/** 画布 1280×760 上的八个位置，由近及远：台面三件最大，搁板两件，墙上三件最小 */
const SPOTS: readonly { tier: Tier; x: number; y: number; w: number; tilt: number }[] = [
  { tier: 'table', x: 46, y: 462, w: 300, tilt: -1.1 },
  { tier: 'table', x: 490, y: 478, w: 300, tilt: 0.7 },
  { tier: 'table', x: 934, y: 466, w: 300, tilt: -0.5 },
  { tier: 'ledge', x: 288, y: 230, w: 252, tilt: 0.9 },
  { tier: 'ledge', x: 740, y: 230, w: 252, tilt: -0.8 },
  { tier: 'wall', x: 566, y: 30, w: 216, tilt: -0.6 },
  { tier: 'wall', x: 796, y: 16, w: 216, tilt: 0.5 },
  { tier: 'wall', x: 1026, y: 30, w: 216, tilt: -0.4 },
];
const PAD = 9;
const CAPTION: Record<Tier, number> = { table: 42, ledge: 40, wall: 38 };
const DEPTH: Record<Tier, number> = { table: 10, ledge: 6, wall: 3 };
const CLOSE_MS = 470;

export function Gallery() {
  const [open, setOpen] = useState<GalleryId | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const reduced = useReducedMotion();
  const phone = usePhone();
  const sectionRef = useRef<HTMLElement>(null);
  const roomRef = useRef<HTMLDivElement>(null);
  const winRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<GalleryId | null>(null);

  const show = (id: GalleryId) => {
    setOpen(id);
    setPhase(reduced || phone ? 'open' : 'from');
  };
  const hide = () => {
    if (!open || phase === 'closing') return;
    returnTo.current = open;
    if (reduced || phone) {
      setOpen(null);
      setPhase('idle');
    } else {
      setPhase('closing');
    }
  };

  // 先按卡片的位置渲染一帧，再放开，让窗口长出来
  useEffect(() => {
    if (phase !== 'from') return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setPhase('open'));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'closing') return;
    const timer = setTimeout(() => {
      setOpen(null);
      setPhase('idle');
    }, CLOSE_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  // Esc 收回：等同于按一下收回按钮。听在 document 上：面板里的按钮被点掉后焦点会落回 body，照样能收
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      closeRef.current?.click();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  // 焦点：展开后进窗口，收回后回到那张卡
  useEffect(() => {
    if (phase === 'open') {
      closeRef.current?.focus({ preventScroll: true });
      if (phone) winRef.current?.scrollIntoView({ block: 'start' });
    }
    if (phase === 'idle' && returnTo.current) {
      const id = returnTo.current;
      returnTo.current = null;
      const card = roomRef.current?.querySelector<HTMLButtonElement>(`[data-gallery-card="${id}"]`);
      card?.focus({ preventScroll: !phone });
    }
  }, [phase, phone]);

  // 极轻的视差：指针和滚动各推一点，越靠前的物件动得越多
  useEffect(() => {
    const section = sectionRef.current;
    const room = roomRef.current;
    if (!section || !room || reduced || phone) return;
    let frame = 0;
    let mx = 0;
    let my = 0;
    const paint = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const sy = Math.max(-1, Math.min(1, (rect.top + rect.height / 2 - innerHeight / 2) / innerHeight));
      room.style.setProperty('--mx', mx.toFixed(3));
      room.style.setProperty('--my', my.toFixed(3));
      room.style.setProperty('--sy', sy.toFixed(3));
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const onMove = (event: PointerEvent) => {
      const rect = room.getBoundingClientRect();
      mx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      my = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      request();
    };
    const onLeave = () => {
      mx = 0;
      my = 0;
      request();
    };
    request();
    window.addEventListener('scroll', request, { passive: true });
    room.addEventListener('pointermove', onMove);
    room.addEventListener('pointerleave', onLeave);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', request);
      room.removeEventListener('pointermove', onMove);
      room.removeEventListener('pointerleave', onLeave);
    };
  }, [reduced, phone]);

  const openIndex = galleryCards.findIndex((c) => c.id === open);
  const card = openIndex >= 0 ? galleryCards[openIndex] : null;
  const spot = openIndex >= 0 ? SPOTS[openIndex] : null;
  const view = card ? galleryViews[card.id] : null;
  const thumbW = spot ? spot.w - PAD * 2 : 0;
  const winVars: Vars | undefined = spot
    ? {
        '--gx': spot.x + PAD,
        '--gy': spot.y + PAD,
        '--gw': thumbW,
        '--gh': thumbW * 0.75,
        '--gs': 1280 / thumbW,
      }
    : undefined;

  return (
    <section
      ref={sectionRef}
      className="m-ws-chapter m-wsg"
      id="hw-gallery"
      data-chapter="gallery"
      data-phase={phase}
      data-open={open ?? undefined}
    >
      <div className="m-ws-wrap">
        <FitStage className="m-wsg-stage">
          <div className="m-wsg-room" ref={roomRef} inert={open !== null}>
            {/* 章首像展墙上的题字，和物件在同一个画面里 */}
            <ChapterHead id="gallery" />
            <div className="m-wsg-sun" aria-hidden="true">
              <i />
              <i />
              <b />
              <b />
              <b />
              <b />
            </div>
            <div className="m-wsg-floor" aria-hidden="true" />
            <div className="m-wsg-ledge" aria-hidden="true" />
            {galleryCards.map((c, i) => {
              const s = SPOTS[i % SPOTS.length];
              const Thumb = galleryViews[c.id].Thumb;
              const vars: Vars = {
                '--x': s.x,
                '--y': s.y,
                '--w': s.w,
                '--cap': CAPTION[s.tier],
                '--tilt': `${s.tilt}deg`,
                '--d': DEPTH[s.tier],
              };
              return (
                <div
                  key={c.id}
                  className="m-wsg-card"
                  data-tier={s.tier}
                  data-picked={c.id === open || undefined}
                  style={vars}
                >
                  <div className="m-wsg-plate">
                    <div className="m-wsg-thumb" aria-hidden="true">
                      <div className="m-wsg-thumb-fit">
                        <Thumb />
                      </div>
                    </div>
                    <p className="m-wsg-prompt" id={`m-wsg-prompt-${c.id}`}>
                      {c.prompt}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-gallery-card={c.id}
                    aria-describedby={`m-wsg-prompt-${c.id}`}
                    onClick={() => show(c.id)}
                  >
                    <b>{c.name}</b>
                    <i>{c.tag}</i>
                  </button>
                </div>
              );
            })}
          </div>

          {card && view && (
            <div
              ref={winRef}
              className="m-wsg-win"
              data-gallery-open={card.id}
              style={winVars}
            >
              <div className="m-wsg-win-shadow" aria-hidden="true" />
              <button
                ref={closeRef}
                type="button"
                className="m-wsg-close"
                data-gallery-close=""
                onClick={hide}
              >
                收回
                <Glyph name="x" size={13} />
              </button>
              <div className="m-wsg-win-clip">
                <Workbench
                  tabs={[{ id: card.id, label: card.name, icon: 'spark' }]}
                  active={card.id}
                  label={card.name}
                  prompt={card.prompt}
                >
                  <view.Panel />
                </Workbench>
                <div className="m-wsg-ghost" aria-hidden="true">
                  <div className="m-wsg-thumb-fit">
                    <view.Thumb />
                  </div>
                </div>
              </div>
            </div>
          )}
        </FitStage>
        <DemoNote />
      </div>
    </section>
  );
}
