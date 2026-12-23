'use client';

import { useState, type ReactNode } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Link2,
  Monitor,
  MousePointer2,
  PanelsTopLeft,
  RotateCcw,
  Scan,
  Search,
  Wifi,
} from 'lucide-react';
import { edges, ScanFrame } from './scan-frame';
import './moments.css';

const notes = [
  [
    '西岸灯塔',
    '放映准备',
    '18:30　开门入场',
    '19:00　露天放映',
    '草地上摆好坐垫，天黑前试一次投影。',
  ],
  [
    '散场安排',
    '最后一班车',
    '20:40　收起幕布',
    '21:10　北门发车',
    '请沿灯塔旁的小路，步行前往北门。',
  ],
];

export function Scanner({ desk }: { desk: ReactNode }) {
  const [step, setStep] = useState(0);
  const [page, setPage] = useState(0);
  const [term, setTerm] = useState('灯塔');
  const [frames, setFrames] = useState([edges, edges]);
  const paper = notes[page];
  const query = term.trim();
  const hits = query
    ? paper.reduce((total, line) => total + line.split(query).length - 1, 0)
    : 0;
  function highlight(text: string) {
    if (step !== 2 || !query) return text;
    return text.split(query).map((part, i) => (
      <span key={i}>
        {i > 0 && <mark>{query}</mark>}
        {part}
      </span>
    ));
  }
  return (
    <figure
      className="m-instrument m-pocket-plate m-ml-scan"
      data-step={step}
      aria-label="手机扫描成可搜索 PDF 示意"
    >
      {desk}
      <ScanFrame
        points={frames[page]}
        editing={step === 0}
        onMove={(next) =>
          setFrames(frames.map((f, i) => (i === page ? next : f)))
        }
      >
        <article key={page} className="m-matrix-enter">
          <span>在野　/　夏日放映</span>
          <strong>{highlight(paper[0])}</strong>
          <b>{highlight(paper[1])}</b>
          {paper.slice(2).map((line) => (
            <p key={line}>{highlight(line)}</p>
          ))}
        </article>
      </ScanFrame>
      {step === 2 && (
        <label className="m-ml-search">
          <Search size={16} />
          <input
            aria-label="搜索扫描件"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            maxLength={12}
            placeholder="搜索 PDF"
          />
          <span aria-live="polite">本页 {hits} 处</span>
        </label>
      )}
      <div className="m-ml-scan-tools">
        {step === 1 && (
          <button
            type="button"
            aria-label="返回调整"
            title="返回调整"
            onClick={() => setStep(0)}
          >
            <RotateCcw />
          </button>
        )}
        <button
          type="button"
          aria-label={page === 0 ? '查看第二页' : '查看第一页'}
          onClick={() => setPage(1 - page)}
        >
          {page === 0 ? '1 / 2' : <ChevronLeft />}
          {page === 0 ? <ChevronRight /> : '2 / 2'}
        </button>
        <button
          type="button"
          onClick={() => {
            setStep((step + 1) % 3);
            if (step === 2) {
              setTerm('灯塔');
              setPage(0);
              setFrames([edges, edges]);
            }
          }}
        >
          {step === 0 ? (
            <>
              <Scan />
              校正预览
            </>
          ) : step === 1 ? (
            <>
              <FileText />
              生成可搜索 PDF
            </>
          ) : (
            <>
              <RotateCcw />
              重新扫描
            </>
          )}
        </button>
      </div>
      <figcaption>示意</figcaption>
    </figure>
  );
}

const computers = [
  {
    name: '工作室 Mac',
    scene: '夏日放映',
    title: '放映日程',
    body: ['西岸灯塔　18:30', '架起银幕，检查投影。', '19:00 开始放映。'],
    file: '海边放映会.jpg',
  },
  {
    name: '家里的 Mac',
    scene: '周末出行',
    title: '海边散步',
    body: ['周六　15:00', '沿海岸走到灯塔。', '带上外套和小坐垫。'],
    file: '周末路线.jpg',
  },
];

export function Desk({
  walls,
  photo,
}: {
  walls: ReactNode[];
  photo: ReactNode;
}) {
  const [mac, setMac] = useState(0);
  const [layouts, setLayouts] = useState([false, false]);
  const [quality, setQuality] = useState(['4K', '1080p']);
  const saved = layouts[mac];
  const { name, title, body, file, scene } = computers[mac];
  return (
    <figure
      className="m-instrument m-ml-desk"
      aria-label="切换 Mac 和恢复工作现场示意"
    >
      <aside>
        <strong>
          <Link2 size={18} /> Molis Link
        </strong>
        <div>我的设备</div>
        {computers.map((c, i) => (
          <button
            key={c.name}
            type="button"
            aria-pressed={mac === i}
            onClick={() => setMac(i)}
          >
            <Monitor />
            <span>
              {c.name}
              <small>已连接</small>
            </span>
          </button>
        ))}
      </aside>
      <div className="m-ml-display" key={name} data-restored={saved}>
        {walls[mac]}
        <div className="m-ml-desk-bar">
          <span>
            <Wifi size={14} />
            {mac === 0 ? '近控' : '远控'}
          </span>
          {name}
          <select
            aria-label={name + '的画质'}
            value={quality[mac]}
            onChange={(e) =>
              setQuality(
                quality.map((q, i) => (i === mac ? e.target.value : q)),
              )
            }
          >
            {['4K', '2K', '1080p', '900p', '720p', '540p'].map((q) => (
              <option key={q}>{q}</option>
            ))}
          </select>
        </div>
        <div className="m-ml-desk-notes">
          <span className="m-matrix-traffic" aria-hidden="true">
            <i />
          </span>
          <strong>{title}</strong>
          {body.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <div className="m-ml-desk-photo">
          <div>
            <span className="m-matrix-traffic" aria-hidden="true">
              <i />
            </span>
            {file}
          </div>
          {photo}
        </div>
        <button
          type="button"
          aria-pressed={saved}
          onClick={() =>
            setLayouts(layouts.map((v, i) => (i === mac ? !v : v)))
          }
        >
          {saved ? (
            <>
              <RotateCcw size={16} />
              回到原布局
            </>
          ) : (
            <>
              <PanelsTopLeft size={16} />
              恢复「{scene}」
            </>
          )}
        </button>
        <output className="sr-only">
          {name} {saved ? '已恢复工作现场' : '原布局'}
        </output>
      </div>
      <figcaption>示意</figcaption>
    </figure>
  );
}

type Visit = 'create' | 'request' | 'active' | 'denied' | 'ended';

export function Guest({ background }: { background: ReactNode }) {
  const [state, setState] = useState<Visit>('create');
  const [control, setControl] = useState(false);
  const [code, setCode] = useState(6382);
  const [valid, setValid] = useState('30 分钟');
  const [duration, setDuration] = useState('30 分钟');
  const permission = control ? '允许操作' : '仅观看';
  return (
    <figure
      className="m-instrument m-pocket-plate m-ml-guest"
      aria-label="一次性访客链接示意"
    >
      {background}
      <div
        className="m-ml-request m-matrix-enter"
        key={state}
        aria-live="polite"
      >
        {state === 'create' ? (
          <>
            <strong>一次性访客链接</strong>
            <div className="m-ml-grant">
              <button
                type="button"
                aria-pressed={!control}
                onClick={() => setControl(false)}
              >
                <Eye />
                仅观看
              </button>
              <button
                type="button"
                aria-pressed={control}
                onClick={() => setControl(true)}
              >
                <MousePointer2 />
                允许操作
              </button>
            </div>
            <p>
              {control
                ? '对方能操作整台 Mac，只向可信的人开放。'
                : '对方可以看屏幕，不能动鼠标和键盘。'}
            </p>
            <label className="m-ml-time">
              多久内可连接
              <select value={valid} onChange={(e) => setValid(e.target.value)}>
                <option>15 分钟</option>
                <option>30 分钟</option>
                <option>1 小时</option>
                <option>24 小时</option>
              </select>
            </label>
            <label className="m-ml-time">
              接入后可使用
              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              >
                <option>15 分钟</option>
                <option>30 分钟</option>
                <option>1 小时</option>
                <option>2 小时</option>
              </select>
            </label>
            <button type="button" onClick={() => setState('request')}>
              模拟访客打开链接 <ChevronRight />
            </button>
          </>
        ) : state === 'request' ? (
          <>
            <strong>访客请求连接</strong>
            <p>
              {control ? '可操作这台 Mac' : '仅观看你的屏幕'} · {duration}
            </p>
            <div className="m-ml-code">
              核对码 <b>{code}</b>
            </div>
            <div className="m-ml-decision">
              <button type="button" onClick={() => setState('denied')}>
                拒绝
              </button>
              <button type="button" onClick={() => setState('active')}>
                {control ? '允许操作' : '允许观看'}
              </button>
            </div>
          </>
        ) : (
          <>
            <span className="m-ml-visit-icon">
              {state === 'active' ? <Monitor /> : <Check />}
            </span>
            <strong>
              {state === 'active'
                ? '访客已接入'
                : state === 'denied'
                  ? '已拒绝这次请求'
                  : '本次访问已结束'}
            </strong>
            <p>
              {state === 'active'
                ? permission + ' · ' + duration
                : '链接已失效，无法再次使用。'}
            </p>
            {state === 'active' ? (
              <button type="button" onClick={() => setState('ended')}>
                结束访问
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setControl(false);
                  setValid('30 分钟');
                  setDuration('30 分钟');
                  setCode(code === 6382 ? 4256 : 6382);
                  setState('create');
                }}
              >
                重新创建
              </button>
            )}
          </>
        )}
      </div>
      <figcaption>示意</figcaption>
    </figure>
  );
}
