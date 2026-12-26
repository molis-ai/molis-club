import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Maximize2,
  Minimize2,
  ZoomIn,
} from 'lucide-react';
import screens from '../../../content/site/handbooks/screens.json';
import { plain, type Screen } from '../../../content/site/handbooks/types';
import {
  around,
  boxStyle,
  clearCorner,
  isNarrow,
  isWindow,
  lookOnDesktop,
  lookOnPhone,
  placing,
  sizeOf,
  srcOf,
} from './focus';
import { AimIcon } from './glyphs';
import { Rich } from './rich';
import { Dismiss, Overlay } from './tools';

const onPhone = () => window.matchMedia('(max-width: 810px)').matches;

function Marks({ screen, current }: { screen: Screen; current?: number }) {
  return screen.focus.map((stop, i) =>
    stop.boxes.map((box, j) => (
      <i
        key={i + '-' + j}
        className="hb-mark"
        data-stop={i}
        data-current={current === i || undefined}
        style={boxStyle(box)}
      />
    )),
  );
}

/** 正文里的截图。图注说的位置有一圈橙框，点一下在原地放大到那里。 */
export function Picture({
  screen,
  enlarge,
}: {
  screen: Screen;
  enlarge: (screen: Screen) => void;
}) {
  // auto 由样式决定：电脑上是全图，手机上已经放大到第一处。
  const [view, setView] = useState<'auto' | 'whole' | 'close'>('auto');
  const [at, setAt] = useState(0);
  const src = srcOf(screen);
  const [width, height] = sizeOf(screen);
  const still = isNarrow(screen) || !screen.focus.length;
  const stop = screen.focus[at];
  const close = stop && lookOnDesktop(screen, stop);
  const text = plain(screen.description);

  useEffect(() => {
    if (view !== 'close') return;
    const restore = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('dialog[open]'))
        setView('whole');
    };
    window.addEventListener('keydown', restore);
    return () => window.removeEventListener('keydown', restore);
  }, [view]);

  const isClose = () => view === 'close' || (view === 'auto' && onPhone());
  function look(to: number) {
    setAt(to);
    setView('close');
  }
  function press(e: MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (still || onPhone()) return enlarge(screen);
    const mark = (e.target as HTMLElement).dataset.stop;
    if (mark && !(isClose() && Number(mark) === at)) return look(Number(mark));
    if (isClose()) setView('whole');
    else look(0);
  }

  return (
    <figure
      className="hb-figure"
      data-narrow={isNarrow(screen) || undefined}
      data-terminal={screen.terminal}
    >
      <div className="hb-mat">
        <a
          href={src}
          className="hb-frame"
          data-view={still ? 'whole' : view}
          data-window={isWindow(screen) || undefined}
          aria-label={
            (view === 'close' ? '还原整张截图。' : '放大查看。') + text
          }
          onClick={press}
          style={
            {
              '--r': width / height,
              ...(close && {
                ...placing(screen, close, 'd'),
                ...placing(screen, lookOnPhone(screen, stop), 'm'),
              }),
            } as CSSProperties
          }
        >
          <span className="hb-plane">
            <img
              src={src}
              width={width}
              height={height}
              loading="lazy"
              decoding="async"
              alt={text}
            />
            <Marks screen={screen} current={at} />
          </span>
          {!still && (
            <span
              className="hb-mini"
              data-corner={clearCorner(screen, stop, close)}
              aria-hidden
            >
              <img
                src={src}
                width={width}
                height={height}
                loading="lazy"
                decoding="async"
                alt=""
              />
              <Marks screen={screen} current={at} />
            </span>
          )}
        </a>
      </div>
      <figcaption>
        <span>
          <Rich text={screen.description} />
        </span>
        <span className="hb-tools">
          {!still && (
            <>
              {screen.focus.length > 1 && (
                <button
                  type="button"
                  className="hb-tool hb-tool-next"
                  data-view={view}
                  onClick={() => look((at + 1) % screen.focus.length)}
                >
                  看另一处
                </button>
              )}
              <button
                type="button"
                className="hb-tool hb-tool-aim"
                data-view={view}
                onClick={() => (isClose() ? setView('whole') : look(at))}
              >
                <AimIcon />
                <span className="hb-when-whole">看这一块</span>
                <span className="hb-when-close">看全图</span>
              </button>
            </>
          )}
          <button
            type="button"
            className="hb-tool"
            aria-label="打开大图"
            title="打开大图"
            onClick={() => enlarge(screen)}
          >
            <ZoomIn size={15} aria-hidden />
          </button>
        </span>
      </figcaption>
    </figure>
  );
}

type Point = { x: number; y: number };

/** 大图。同一课的截图可以左右切换，放到原始大小后能拖着看。 */
export function Lightbox({
  screens: pictures,
  first,
  close,
}: {
  screens: Screen[];
  first: Screen;
  close: () => void;
}) {
  const [index, setIndex] = useState(() => pictures.indexOf(first));
  const screen = pictures[index];
  const [width, height] = screens[screen.image];
  /** 放到原始大小时先看标记那里。标记比屏幕还宽就从它的左端看起。 */
  const start = (): Point => {
    const mark = around(screen.focus[0].boxes, [width, height]);
    const shown = onPhone()
      ? Math.min(1260, window.innerWidth * 3.5, width)
      : width;
    const room = window.innerWidth / 2 - 16;
    const half = Math.min((mark.w / 2 / width) * shown, room);
    return {
      x: mark.x / width + half / shown,
      y: (mark.y + mark.h / 2) / height,
    };
  };
  const [zoom, setZoom] = useState<Point | null>(() =>
    onPhone() && width > window.innerWidth * 1.2 ? start() : null,
  );
  const canvas = useRef<HTMLDivElement>(null);
  const drag = useRef<(Point & { left: number; top: number }) | null>(null);
  const moved = useRef(false);
  const text = plain(screen.description);
  const toggle = zoom ? '适应窗口' : '原始大小';

  function centerImage() {
    const el = canvas.current;
    if (!el || !zoom) return;
    el.scrollLeft = el.scrollWidth * zoom.x - el.clientWidth / 2;
    el.scrollTop = el.scrollHeight * zoom.y - el.clientHeight / 2;
  }
  useLayoutEffect(centerImage, [zoom, index]);

  function go(by: number) {
    const to = index + by;
    if (!pictures[to]) return;
    setIndex(to);
    setZoom(null);
  }
  function grab(e: PointerEvent<HTMLDivElement>) {
    moved.current = false;
    if (!zoom || e.pointerType !== 'mouse' || e.button) return;
    const el = e.currentTarget;
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      left: el.scrollLeft,
      top: el.scrollTop,
    };
  }
  function pull(e: PointerEvent<HTMLDivElement>) {
    const from = drag.current;
    if (!from) return;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    if (Math.hypot(dx, dy) > 4) moved.current = true;
    e.currentTarget.scrollTo({
      left: from.left - dx,
      top: from.top - dy,
      behavior: 'instant',
    });
  }
  const release = () => {
    drag.current = null;
  };
  function press(e: MouseEvent<HTMLElement>) {
    if (moved.current) return;
    if (zoom || !e.detail) return setZoom(zoom ? null : start());
    const box = e.currentTarget.getBoundingClientRect();
    setZoom({
      x: (e.clientX - box.left) / box.width,
      y: (e.clientY - box.top) / box.height,
    });
  }

  return (
    <Overlay
      variant="picture"
      label="查看界面截图"
      onDismiss={close}
      onKeyDown={(e) => {
        if (zoom) return;
        if (e.key === 'ArrowLeft') go(-1);
        if (e.key === 'ArrowRight') go(1);
      }}
    >
      <div className="hb-picture-head">
        <p aria-live="polite">
          <Rich text={screen.description} />
        </p>
        {pictures.length > 1 && (
          <>
            <button
              type="button"
              className="hb-round"
              aria-label="上一张"
              title="上一张 ←"
              disabled={!index}
              onClick={() => go(-1)}
            >
              <ArrowLeft size={18} />
            </button>
            <button
              type="button"
              className="hb-round"
              aria-label="下一张"
              title="下一张 →"
              disabled={index === pictures.length - 1}
              onClick={() => go(1)}
            >
              <ArrowRight size={18} />
            </button>
          </>
        )}
        <button
          type="button"
          className="hb-round"
          title={toggle}
          aria-label={toggle}
          onClick={() => setZoom(zoom ? null : start())}
        >
          {zoom ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
        <Dismiss close={close} />
      </div>
      <div
        ref={canvas}
        className="hb-canvas"
        data-zoom={zoom ? true : undefined}
        data-terminal={screen.terminal}
        data-window={isWindow(screen) || undefined}
        onPointerDown={grab}
        onPointerMove={pull}
        onPointerUp={release}
        onPointerLeave={release}
        style={{ '--r': width / height, '--w': width + 'px' } as CSSProperties}
      >
        <button type="button" aria-label={toggle} onClick={press}>
          <span className="hb-plane">
            <img
              key={screen.image}
              width={width}
              height={height}
              src={srcOf(screen)}
              alt={text}
              draggable={false}
              onLoad={centerImage}
            />
            <Marks screen={screen} />
          </span>
        </button>
      </div>
    </Overlay>
  );
}
