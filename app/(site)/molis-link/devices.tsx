'use client';

import { useRef, useState, type ReactNode, type RefObject } from 'react';
import {
  AppWindow,
  ArrowDownToLine,
  BatteryFull,
  Check,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  FileCheck2,
  Files,
  Folder,
  FolderDown,
  Image as Picture,
  Link2,
  Maximize,
  MousePointer2,
  RotateCcw,
  Signal,
  SquarePen,
  Touchpad,
  Wifi,
} from 'lucide-react';
import './devices.css';

const modes = [
  {
    name: '切换窗口',
    app: '预览',
    icon: AppWindow,
    note: '用手机顶端的箭头切换窗口，试试在放映单上翻一页。Mac 也跟着翻。',
  },
  {
    name: '草稿接力',
    app: '备忘录',
    icon: Clipboard,
    note: '在手机上写好，点一下填到 Mac。试着让 Mac 切到邮件，草稿会留下，等你确认输入位置。',
  },
  {
    name: '取回文件',
    app: '访达',
    icon: FolderDown,
    note: '从 Mac 取文件到手边，也能把手机里的照片直接添到 Mac 正在写的邮件里。',
  },
  {
    name: '触控板',
    app: '预览',
    icon: Touchpad,
    note: '坐在屏幕前，手机就能当触控板。滑到左侧缩略图，轻点翻页，不必传画面。',
  },
];
const films = ['海边放映会', '追着日落骑行', '清晨起飞'];
const files = ['海边放映会.jpg', '骑行剧照.jpg', '清晨海报.jpg'];
const initialDraft = '散场后，最后一班车在北门等。';
type Art = { photos: ReactNode[]; wallpaper: ReactNode };

function Film({ index, photos }: Pick<Art, 'photos'> & { index: number }) {
  return (
    <div key={index} className="m-ml-film m-matrix-enter">
      {photos[index]}
      <div lang="en">
        FIELD NOTES <span>VOL. 08</span>
      </div>
      <strong>{films[index]}</strong>
      <div>
        在野 · 夏日特刊 <span>西岸灯塔　18:30</span>
      </div>
    </div>
  );
}

function Traffic() {
  return (
    <span className="m-matrix-traffic" aria-hidden="true">
      <i />
    </span>
  );
}

function Images({
  photos,
  index,
  onPick,
}: Pick<Art, 'photos'> & {
  index: number;
  onPick: (index: number) => void;
}) {
  return (
    <div className="m-ml-images">
      {photos.map((photo, i) => (
        <button
          type="button"
          key={files[i]}
          aria-pressed={index === i}
          onClick={() => onPick(i)}
        >
          {photo}
          <span>{files[i]}</span>
        </button>
      ))}
    </div>
  );
}

// 只在这块示例屏幕内移动。松手保留指针位置，可以分几次滑动再轻点。
function Trackpad({
  screen,
  onPick,
  onExit,
}: {
  screen: RefObject<HTMLDivElement | null>;
  onPick: (index: number) => void;
  onExit: () => void;
}) {
  const previous = useRef({ x: 0, y: 0, travel: 0 });
  function move(x: number, y: number) {
    const pointer =
      screen.current?.querySelector<SVGSVGElement>('.m-ml-pointer');
    if (!pointer) return;
    const clamp = (n: number) => Math.min(98, Math.max(1, n));
    pointer.style.left = clamp(parseFloat(pointer.style.left) + x) + '%';
    pointer.style.top = clamp(parseFloat(pointer.style.top) + y) + '%';
  }
  function tap() {
    const tip = screen.current
      ?.querySelector('.m-ml-pointer')
      ?.getBoundingClientRect();
    if (!tip) return;
    screen.current
      ?.querySelectorAll('.m-ml-thumbs button')
      .forEach((thumb, i) => {
        const r = thumb.getBoundingClientRect();
        if (
          tip.x >= r.left &&
          tip.x <= r.right &&
          tip.y >= r.top &&
          tip.y <= r.bottom
        )
          onPick(i);
      });
  }
  return (
    <>
      <button
        type="button"
        className="m-ml-pad"
        aria-label="触控板，按住滑动或使用方向键移动指针，轻点或按回车选中页面"
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          previous.current = { x: e.clientX, y: e.clientY, travel: 0 };
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const p = previous.current;
          const dx = e.clientX - p.x,
            dy = e.clientY - p.y;
          move(
            (90 * dx) / e.currentTarget.clientWidth,
            (110 * dy) / e.currentTarget.clientHeight,
          );
          previous.current = {
            x: e.clientX,
            y: e.clientY,
            travel: p.travel + Math.hypot(dx, dy),
          };
        }}
        onKeyDown={(e) => {
          if (!e.key.startsWith('Arrow')) return;
          e.preventDefault();
          move(
            e.key === 'ArrowLeft' ? -3 : e.key === 'ArrowRight' ? 3 : 0,
            e.key === 'ArrowUp' ? -3 : e.key === 'ArrowDown' ? 3 : 0,
          );
        }}
        onClick={(e) => {
          if (e.detail === 0 || previous.current.travel < 4) tap();
        }}
      >
        <Touchpad />
        滑动移动指针<small>轻点选中</small>
      </button>
      <button type="button" className="m-ml-apply" onClick={onExit}>
        <AppWindow />
        恢复桌面画面
      </button>
    </>
  );
}

// 示意只在本组件内同步。屏幕和手机共用选页、草稿与取回记录，不接触真实设备。
export function Devices({ photos, wallpaper }: Art) {
  const [scene, setScene] = useState(0);
  const screen = useRef<HTMLDivElement>(null);
  const pad = scene === 3;
  const mode = pad ? 0 : scene;
  const [page, setPage] = useState(0);
  const [whole, setWhole] = useState(false);
  const [draft, setDraft] = useState(initialDraft);
  const [inserted, setInserted] = useState('');
  const [moved, setMoved] = useState(false);
  const [file, setFile] = useState(0);
  const [received, setReceived] = useState<number[]>([]);
  const isSaved = received.includes(file);
  const pasted = !moved && inserted !== '' && inserted === draft.trim();
  const browse = (i: number) => setPage((i + films.length) % films.length);
  const current = modes[scene];
  const activeApp = moved && mode === 1 ? '邮件' : current.app;
  const changeWindow = (step: number) => setScene((mode + step + 3) % 3);
  return (
    <section className="m-ml" aria-label="用手机接着操作 Mac">
      <figure
        className="m-ml-rig m-instrument"
        aria-label="Molis Link 远程控制示意"
      >
        <div className="m-ml-laptop">
          <div className="m-ml-screen" ref={screen}>
            {wallpaper}
            <div className="m-ml-menu" aria-hidden="true">
              <span>{activeApp}</span> 文件　编辑　显示　窗口
              <span>
                <Link2 />
                <Wifi />
                <BatteryFull /> 9:41
              </span>
            </div>
            <div className="m-ml-behind" aria-hidden="true">
              <Traffic /> <Folder /> 在野编辑部
            </div>
            <div key={mode} className="m-ml-window m-matrix-enter">
              <div className="m-ml-title">
                <Traffic />
                <span>
                  {['夏日放映单.pdf', '放映前的清单', '在野编辑部'][mode]}
                </span>
                {mode === 0 ? (
                  <span>{page + 1} / 3</span>
                ) : mode === 1 ? (
                  <SquarePen />
                ) : (
                  <Files />
                )}
              </div>
              {mode === 0 ? (
                <div className="m-ml-preview">
                  <fieldset className="m-ml-thumbs" aria-label="放映单页面">
                    {photos.map((photo, i) => (
                      <button
                        key={films[i]}
                        type="button"
                        aria-label={films[i]}
                        aria-pressed={i === page}
                        onClick={() => browse(i)}
                      >
                        {photo}
                        <span>{i + 1}</span>
                      </button>
                    ))}
                  </fieldset>
                  <Film index={page} photos={photos} />
                </div>
              ) : mode === 1 ? (
                <div className="m-ml-notes">
                  <div>
                    <strong>放映前的清单</strong>
                    <p>
                      <Check />
                      调好投影和音量
                    </p>
                    <p>
                      <Check />
                      带上备用电池
                    </p>
                    <div className="m-ml-insert" aria-live="polite">
                      {inserted || ' '}
                    </div>
                  </div>
                  <button type="button" onClick={() => setMoved(!moved)}>
                    {moved ? '回到备忘录' : '切到邮件'} <ChevronRight />
                  </button>
                  {moved && (
                    <div className="m-ml-mail m-matrix-enter">
                      <span>邮件 · 新信息</span>
                      <p>收件人</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="m-ml-finder">
                  <Images photos={photos} index={file} onPick={setFile} />
                </div>
              )}
            </div>
            {pad && (
              <MousePointer2
                aria-hidden="true"
                className="m-ml-pointer"
                style={{ left: '17.5%', top: '55%' }}
              />
            )}
          </div>
        </div>
        <div className="m-ml-handset">
          <div className="m-ml-phone">
            <div className="m-ml-clock" aria-hidden="true">
              9:41 <span />
              <Signal />
              <Wifi />
              <BatteryFull />
            </div>
            <div className="m-ml-phone-top">
              <button
                type="button"
                aria-label="上个窗口"
                onClick={() => changeWindow(-1)}
              >
                <ChevronLeft />
              </button>
              <strong>
                工作室 Mac <small>{activeApp}</small>
              </strong>
              <button
                type="button"
                aria-label="下个窗口"
                onClick={() => changeWindow(1)}
              >
                <ChevronRight />
              </button>
            </div>
            <div className="m-ml-pane m-matrix-enter" key={scene}>
              {pad && (
                <Trackpad
                  screen={screen}
                  onPick={browse}
                  onExit={() => setScene(0)}
                />
              )}
              {mode === 0 && !pad && (
                <>
                  <div className="m-ml-remote" data-whole={whole}>
                    {whole && (
                      <>
                        {wallpaper}
                        <div className="m-ml-mini" aria-hidden="true">
                          {photos.map((photo, i) => (
                            <div key={films[i]} data-picked={page === i}>
                              {photo}
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                    <Film index={page} photos={photos} />
                    <MousePointer2 aria-hidden="true" />
                  </div>
                  <div className="m-ml-pager">
                    <button
                      type="button"
                      aria-label="上一页"
                      onClick={() => browse(page - 1)}
                    >
                      <ChevronLeft />
                    </button>
                    <span aria-live="polite">
                      {page + 1} / 3
                      <span className="sr-only">{films[page]}</span>
                    </span>
                    <button
                      type="button"
                      aria-label="下一页"
                      onClick={() => browse(page + 1)}
                    >
                      <ChevronRight />
                    </button>
                  </div>
                  <button
                    className="m-ml-apply"
                    type="button"
                    onClick={() => setWhole(!whole)}
                  >
                    {whole ? <AppWindow /> : <Maximize />}
                    {whole ? '只看窗口' : '返回整屏'}
                  </button>
                </>
              )}
              {mode === 1 && (
                <>
                  <label htmlFor="ml-draft">剪贴板与接力</label>
                  <textarea
                    id="ml-draft"
                    aria-label="手机草稿"
                    rows={3}
                    maxLength={40}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <output className="m-ml-hint">
                    {moved
                      ? '输入位置变了，草稿已保留。'
                      : pasted
                        ? '已填入备忘录，未按回车。'
                        : '填入到 Mac 的备忘录'}
                  </output>
                  <button
                    type="button"
                    className="m-ml-apply"
                    disabled={!moved && (pasted || !draft.trim())}
                    onClick={() =>
                      moved ? setMoved(false) : setInserted(draft.trim())
                    }
                  >
                    {moved ? <RotateCcw /> : pasted ? <Check /> : <Clipboard />}
                    {moved ? '回到备忘录' : pasted ? '已填入' : '填入 Mac'}
                  </button>
                </>
              )}
              {mode === 2 && (
                <>
                  <strong>Mac 文件</strong>
                  <div className="m-ml-files">
                    {files.map((name, i) => (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={file === i}
                        onClick={() => setFile(i)}
                      >
                        {photos[i]}
                        <span>{name}</span>
                        {received.includes(i) && <Check aria-label="已接收" />}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="m-ml-apply"
                    disabled={isSaved}
                    onClick={() => setReceived([...received, file])}
                  >
                    {isSaved ? <FileCheck2 /> : <ArrowDownToLine />}{' '}
                    {isSaved ? '已取回到手机' : '下载到手机'}
                  </button>
                </>
              )}
            </div>
            <output className="m-ml-connected">
              <i /> {pad ? '近控 · 不传画面' : '远控 · 1080p'}{' '}
              {mode === 2 && received.length > 0 && (
                <span>
                  <Picture /> {received.length}
                </span>
              )}
            </output>
          </div>
        </div>
        <figcaption>界面示意</figcaption>
      </figure>
      <fieldset className="m-pocket-switch" aria-label="手机操作">
        {modes.map(({ name, icon: Icon }, i) => (
          <button
            key={name}
            type="button"
            aria-pressed={scene === i}
            onClick={() => setScene(i)}
          >
            <Icon />
            {name}
          </button>
        ))}
      </fieldset>
      <p className="m-pocket-description" aria-live="polite">
        {current.note}
      </p>
    </section>
  );
}
