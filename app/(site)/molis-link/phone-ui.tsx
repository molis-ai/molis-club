import type { ReactNode } from 'react';
import {
  AppWindow,
  BatteryFull,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Command,
  FileText,
  Folder,
  FolderClosed,
  Keyboard,
  Monitor,
  Signal,
  ToggleLeft,
  Wifi,
  X,
} from 'lucide-react';
import { chair, chairPen, chores, day, SHOTS, type Desk } from './day';

export type Path = 'near' | 'resume' | 'far';
const sizes = ['1.8 MB', '1.9 MB', '1.6 MB', '1.7 MB', '1.9 MB'];
const says = { near: '近控 · 4K', resume: '恢复中', far: '远控 · 1080p' };
const speeds = ['1.2 MB/s', '980 KB/s', '640 KB/s', '1.1 MB/s', '310 KB/s'];
const windows = ['备忘录', '访达', '终端', '预览', '整屏'];
const tools = [
  [AppWindow, '窗口'],
  [Monitor, '桌面'],
  [Keyboard, '键盘'],
  [Command, '按键'],
  [Folder, '文件'],
  [ToggleLeft, '操作'],
] as const;

type Props = {
  place: number;
  path: Path;
  desk: Desk;
  /** 正在往回取的进度，0 没开始，1 取好了 */
  fetched: number;
  onTick: (i: number) => void;
  onFetch: () => void;
  onAnswer: (answer: 1 | 2) => void;
  onSend: () => void;
  onRest: (resting: boolean) => void;
};

function Plan() {
  return (
    <svg viewBox="0 0 200 250" className="lk-plan" aria-hidden="true">
      <rect x="14" y="14" width="172" height="222" />
      <path d="M14 92h64M110 92h76M78 14v44M14 160h92M106 160v30M106 212v24M140 92v60" />
      <path d="M78 58a34 34 0 0 1 32 34M106 190a22 22 0 0 0 22 22" data-thin />
      <circle cx="152" cy="196" r="13" data-thin />
      <rect x="30" y="112" width="44" height="26" data-thin />
      <text x="30" y="52">
        幕布
      </text>
      <text x="126" y="60">
        入口
      </text>
      <text x="34" y="204">
        坐垫 40
      </text>
    </svg>
  );
}
function Chair() {
  return (
    <svg viewBox="0 0 200 250" className="lk-chair" aria-hidden="true">
      <path d={chair} />
      <path d={chairPen} data-pen />
      <text x="158" y="94" data-pen>
        22 → 18
      </text>
      <text x="22" y="22">
        扶手再低一点
      </text>
    </svg>
  );
}

/** 手机里的 Molis Link。界面照着 0.5.7 的手机控制页画。 */
export function PhoneUi({
  place,
  path,
  desk,
  fetched,
  onTick,
  onFetch,
  onAnswer,
  onSend,
  onRest,
}: Props) {
  const held = path === 'resume';
  const near = path === 'near';
  if (place === 4 && desk.resting)
    return (
      <div className="lk-ui lk-ui-devices">
        <Clock at={day[4].clock} near={false} />
        <strong>设备</strong>
        <button type="button" onClick={() => onRest(false)}>
          <Monitor aria-hidden="true" />
          <span>
            工作室 Mac
            <small>
              <i />
              在线
            </small>
          </span>
          <b>连接</b>
        </button>
      </div>
    );
  return (
    <div className="lk-ui" data-path={path}>
      <Clock at={day[place].clock} near={near} />
      <Bar
        path={path}
        window={windows[place]}
        speed={speeds[place]}
        action={place === 4 ? '只看窗口' : '返回整屏'}
      />
      <div className="lk-view" key={place}>
        {place === 0 && (
          <div className="lk-memo">
            <span aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <strong>放映前的清单</strong>
            {chores.map((chore, i) => (
              <button
                key={chore}
                type="button"
                aria-pressed={desk.done[i]}
                aria-disabled={held}
                onClick={() => onTick(i)}
              >
                <i>{desk.done[i] && <Check />}</i>
                {chore}
              </button>
            ))}
          </div>
        )}

        {place === 1 &&
          (desk.plan ? (
            <div className="lk-paper-view">
              <Plan />
              <p>
                <Check aria-hidden="true" />
                场地平面图.pdf 已保存到手机
              </p>
            </div>
          ) : (
            <div className="lk-sheet-files">
              <header>
                <strong>文件</strong>
                <X aria-hidden="true" />
              </header>
              <div className="lk-tabs" aria-hidden="true">
                <span data-on>Mac 文件</span>
                <span>上传到 Mac</span>
                <span>传输记录</span>
              </div>
              <div className="lk-chips" aria-hidden="true">
                <span>个人目录</span>
                <span data-on>桌面</span>
                <span>下载</span>
              </div>
              <p>
                <FolderClosed aria-hidden="true" />
                <span>
                  海边放映<small>文件夹</small>
                </span>
              </p>
              <button
                type="button"
                aria-disabled={held || fetched > 0}
                onClick={onFetch}
              >
                <FileText aria-hidden="true" />
                <span>
                  场地平面图.pdf
                  <small>
                    {fetched > 0
                      ? `${Math.round(fetched * 100)}% · 1.41 MB/s`
                      : '2.1 MB'}
                  </small>
                </span>
                <em>下载</em>
                <i style={{ transform: `scaleX(${fetched})` }} />
              </button>
              <p>
                <FileText aria-hidden="true" />
                <span>
                  放映单.pdf<small>860 KB</small>
                </span>
              </p>
            </div>
          ))}

        {place === 2 && (
          <div className="lk-term" aria-live="polite">
            <p>
              <b>›</b> 把 48 张海报压到 2 MB 以内
            </p>
            {[-2, -1, 0].map((n) => (
              <p key={n} data-soft>
                海报 {desk.shots + n}.png{' '}
                <span>{sizes[(desk.shots + n) % sizes.length]}</span>
              </p>
            ))}
            <p>
              {desk.shots} / {SHOTS}
            </p>
            <div aria-hidden="true">
              <i style={{ width: `${(desk.shots / SHOTS) * 100}%` }} />
            </div>
            {desk.answer === 0 ? (
              <>
                <p>最后几张会糊，怎么办？</p>
                <button
                  type="button"
                  aria-disabled={held}
                  onClick={() => onAnswer(1)}
                >
                  1. 宁可大一点，保住清楚
                </button>
                <button
                  type="button"
                  aria-disabled={held}
                  onClick={() => onAnswer(2)}
                >
                  2. 照 2 MB 压
                </button>
              </>
            ) : (
              <>
                <p>
                  <b>›</b> {desk.answer === 1 ? '保住清楚' : '照 2 MB 压'}
                </p>
                {desk.shots === SHOTS && (
                  <p data-ok>
                    ✓{' '}
                    {desk.answer === 1
                      ? '都好了，最大 3.1 MB'
                      : '都好了，最大 2.0 MB'}
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {place === 3 && (
          <div className="lk-scan-view">
            <strong>扫描文档</strong>
            <div data-sent={desk.drawing}>
              <span>
                <Chair />
                <i />
                <i />
                <i />
                <i />
              </span>
            </div>
            <button
              type="button"
              aria-disabled={held || desk.drawing}
              onClick={onSend}
            >
              {desk.drawing ? (
                <>
                  <Check aria-hidden="true" />
                  已添加到 Mac
                </>
              ) : (
                '添加到 Mac 当前窗口'
              )}
            </button>
          </div>
        )}

        {place === 4 && (
          <div className="lk-whole">
            <div aria-hidden="true">
              <span>
                <b>放映前的清单</b>
                {chores.map((c, i) => (
                  <i key={c} data-on={desk.done[i]} />
                ))}
              </span>
              <span>
                <b>海报</b>
                {desk.shots} / {SHOTS}
              </span>
            </div>
            <button type="button" onClick={() => onRest(true)}>
              断开控制
            </button>
          </div>
        )}
      </div>

      <Tools />
    </div>
  );
}

export function Clock({ at, near }: { at: string; near: boolean }) {
  return (
    <div className="lk-clock" aria-hidden="true">
      {at}
      <i />
      <span>
        <Signal />
        {near ? <Wifi /> : <small>5G</small>}
        <BatteryFull />
      </span>
    </div>
  );
}

export function Bar({
  path,
  mac = '工作室 Mac',
  window,
  speed,
  action,
}: {
  path: Path;
  mac?: string;
  window: string;
  speed: string;
  action: ReactNode;
}) {
  return (
    <div className="lk-bar" data-path={path}>
      <output>
        <span>
          <i />
          {says[path]}
          <ChevronDown aria-hidden="true" />
        </span>
        <small>↓ {path === 'resume' ? '—' : speed}</small>
      </output>
      <div>
        <ChevronLeft aria-hidden="true" />
        <span>
          {mac}
          <small>{window} · 屏幕 1</small>
        </span>
        <ChevronRight aria-hidden="true" />
      </div>
      <span>{action}</span>
    </div>
  );
}

export function Tools() {
  return (
    <div className="lk-tools" aria-hidden="true">
      {tools.map(([Icon, label]) => (
        <span key={label}>
          <Icon />
          {label}
        </span>
      ))}
    </div>
  );
}
