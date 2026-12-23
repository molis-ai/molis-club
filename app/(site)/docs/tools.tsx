import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Maximize2,
  Minimize2,
  Search,
  X,
  ZoomIn,
} from 'lucide-react';
import screens from '../../../content/site/handbooks/screens.json';
import type { Example, Screen } from '../../../content/site/handbooks/types';
import { lookup } from './outline';

export function Overlay({
  label,
  children,
  onDismiss,
  variant,
}: {
  label: string;
  children: ReactNode;
  onDismiss: () => void;
  variant: 'find' | 'picture' | 'contents';
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    el.querySelector('input')?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={'hb-dialog hb-' + variant}
      aria-label={label}
      closedby="any"
      onClose={(e) => {
        if (!e.currentTarget.open) onDismiss();
      }}
    >
      <div className="hb-dialog-inner">{children}</div>
    </dialog>
  );
}

export function Dismiss({ close }: { close: () => void }) {
  return (
    <button
      type="button"
      className="hb-round"
      aria-label="关闭"
      onClick={close}
    >
      <X size={19} />
    </button>
  );
}

export function SearchBox({ close }: { close: () => void }) {
  const [term, setTerm] = useState('');
  const found = lookup(term);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLElement>(null);
  const id = useId();
  const result = (i: number) => list.current?.querySelectorAll('a')[i];
  function move(e: KeyboardEvent, index = -1) {
    if (e.nativeEvent.isComposing || !found.length) return;
    if (e.key === 'Enter' && index === -1) {
      e.preventDefault();
      result(0)?.click();
    }
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const next = index + (e.key === 'ArrowDown' ? 1 : -1);
    if (next === -1 || next === found.length) input.current?.focus();
    else result(next < 0 ? found.length - 1 : next)?.focus();
  }
  return (
    <Overlay label="搜索产品文档" onDismiss={close} variant="find">
      <div className="hb-find-box">
        <Search size={20} aria-hidden />
        <input
          type="search"
          placeholder="搜索四本手册、步骤或命令"
          aria-label="搜索产品文档"
          ref={input}
          aria-controls={id}
          value={term}
          onChange={(e) => {
            setTerm(e.target.value);
            if (list.current) list.current.scrollTop = 0;
          }}
          onKeyDown={move}
        />
        <Dismiss close={close} />
      </div>
      <output className="hb-search-heading">
        {!term.trim()
          ? '全部章节'
          : found.length
            ? '找到 ' + found.length + ' 个章节'
            : '没有匹配的章节'}
      </output>
      <nav
        className="hb-options"
        aria-label="匹配的文档章节"
        id={id}
        ref={list}
      >
        {found.map(({ product, title, section, id: hash }, i) => (
          <a
            key={hash}
            href={'#' + hash}
            onClick={close}
            onKeyDown={(e) => move(e, i)}
          >
            <span>
              <small>{product}</small>
              {title}
              {section && <span> · {section}</span>}
            </span>
            <ArrowUpRight size={16} aria-hidden />
          </a>
        ))}
      </nav>
      {!found.length && (
        <p>试试「回访」「plugin dev」「扫码」或「提取文字」。</p>
      )}
    </Overlay>
  );
}

export function CopyBlock({ example }: { example: Example }) {
  const [label, setLabel] = useState('复制');
  const code = useRef<HTMLElement>(null);
  useEffect(() => {
    if (label === '复制') return;
    const timer = window.setTimeout(() => setLabel('复制'), 2500);
    return () => window.clearTimeout(timer);
  }, [label]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(example.copy);
      setLabel('已复制');
    } catch {
      const selection = window.getSelection();
      if (selection && code.current) {
        selection.selectAllChildren(code.current);
        setLabel('请手动复制');
      }
    }
  }
  return (
    <div className={example.shell ? 'hb-copy hb-command' : 'hb-copy hb-sample'}>
      <button type="button" onClick={copy} aria-live="polite">
        {label === '已复制' ? <Check size={15} /> : <Copy size={15} />}
        {label}
      </button>
      <code ref={code}>{example.copy}</code>
    </div>
  );
}

function point(e: MouseEvent<HTMLElement>) {
  const box = e.currentTarget.getBoundingClientRect();
  if (!e.detail) return { x: 0.5, y: 0.5 };
  return {
    x: (e.clientX - box.left) / box.width,
    y: (e.clientY - box.top) / box.height,
  };
}

export function Picture({ screen }: { screen: Screen }) {
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [width, height] = screens[screen.image];
  const src = '/site/handbooks/' + screen.image + '.webp';
  const compact = width < 500;
  const close = () => {
    setOpen(false);
    setZoom(null);
  };
  function centerImage() {
    const el = canvas.current;
    if (!el || !zoom) return;
    el.scrollLeft = el.scrollWidth * zoom.x - el.clientWidth / 2;
    el.scrollTop = el.scrollHeight * zoom.y - el.clientHeight / 2;
  }
  useLayoutEffect(centerImage, [zoom]);
  const toggle = zoom ? '适应窗口' : '放大查看';
  return (
    <figure className="hb-figure" data-small={compact || undefined}>
      <a
        href={src}
        className="hb-zoom"
        aria-haspopup="dialog"
        aria-label={'放大查看。' + screen.description}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          if (window.innerWidth <= 810 && width > window.innerWidth * 1.2)
            setZoom(point(e));
          setOpen(true);
        }}
      >
        <img
          src={src}
          width={width}
          height={height}
          loading="lazy"
          decoding="async"
          alt={screen.description}
        />
        <span>
          <ZoomIn size={16} aria-hidden />
        </span>
      </a>
      <figcaption>
        <ZoomIn size={14} aria-hidden />
        {screen.description}
      </figcaption>
      {open && (
        <Overlay variant="picture" label="查看界面截图" onDismiss={close}>
          <div className="hb-picture-head">
            <p>{screen.description}</p>
            <button
              type="button"
              className="hb-round"
              title={toggle}
              aria-label={toggle}
              onClick={() => setZoom(zoom ? null : { x: 0.5, y: 0.5 })}
            >
              {zoom ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
            </button>
            <Dismiss close={close} />
          </div>
          <div
            ref={canvas}
            className="hb-canvas"
            data-zoom={zoom ? true : undefined}
          >
            <button
              type="button"
              aria-label={toggle}
              onClick={(e) => setZoom(zoom ? null : point(e))}
            >
              <img
                width={width}
                height={height}
                src={src}
                alt={screen.description}
                onLoad={centerImage}
              />
            </button>
          </div>
        </Overlay>
      )}
    </figure>
  );
}
