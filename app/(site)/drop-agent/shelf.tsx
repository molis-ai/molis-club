'use client';

import { useState, type ReactNode } from 'react';
import {
  AlignLeft,
  ArrowDownToLine,
  ArrowRight,
  ChevronRight,
  Clipboard,
  Columns2,
  FileText,
  Folder,
  Image as Picture,
  Inbox,
  SquareTerminal,
  Sun,
} from 'lucide-react';
import {
  actions,
  choices,
  example,
  flyer,
  notice,
  ride,
  type Material,
  type Petal,
  type Recipe,
  type Result,
} from './samples';
import { Programme, Wheel } from './wheel';
import './shelf.css';

function DocumentText({ text }: { text: string }) {
  const [title, ...body] = text.split('\n\n');
  return title.startsWith('# ') ? (
    <>
      <b className="m-da-heading">{title.slice(2)}</b>
      <p>{body.join('\n\n')}</p>
    </>
  ) : (
    <p>{text}</p>
  );
}

function SourceView({ item, cover }: { item: Material; cover: ReactNode }) {
  if (item === flyer)
    return (
      <div className="m-da-print">
        <Programme cover={cover} />
      </div>
    );
  if (item === notice)
    return (
      <div className="m-da-message">
        <span>
          <Sun />
          现场组
        </span>
        <p>{item.text}</p>
      </div>
    );
  return (
    <div className="m-da-text">
      <DocumentText text={item.text} />
    </div>
  );
}

function Scope({
  job,
  onCancel,
  onStart,
}: {
  job: Result;
  onCancel: () => void;
  onStart: () => void;
}) {
  const local = job.action === 'local';
  return (
    <div className="m-da-scope m-matrix-enter">
      <strong>
        {actions[job.action].label}
        {job.action === 'translate' ? '为中文' : ''}
      </strong>
      <p>
        {local ? '本机处理' : '终端 Agent'} · 将生成 {job.file}，原件保留。
      </p>
      <dl>
        <div>
          <dt>读取</dt>
          <dd>{job.inputs.length} 份材料的副本</dd>
        </div>
        <div>
          <dt>写入位置</dt>
          <dd>任务目录</dd>
        </div>
        <div>
          <dt>网络</dt>
          <dd>{local ? '无需联网' : '可能调用云服务'}</dd>
        </div>
        <div>
          <dt>隔离</dt>
          <dd>{local ? '本机提取，不外发' : '在副本上执行，未确认沙箱限制'}</dd>
        </div>
      </dl>
      <div className="m-da-scope-buttons">
        <button type="button" className="m-da-primary" onClick={onStart}>
          {local ? '开始提取' : '开始处理'}
          <ArrowRight />
        </button>
        <button type="button" onClick={onCancel}>
          返回
        </button>
      </div>
    </div>
  );
}

function TakeFile({ result }: { result: Result }) {
  const mime =
    result.action === 'extract' ? 'application/json' : 'text/markdown';
  const url =
    'data:' + mime + ';charset=utf-8,' + encodeURIComponent(result.text);
  return (
    <a
      className="m-da-primary"
      href={url}
      download={result.file}
      onDragStart={(e) =>
        e.dataTransfer.setData(
          'DownloadURL',
          mime + ':' + result.file + ':' + url,
        )
      }
    >
      <ArrowDownToLine />
      取走示例文件
    </a>
  );
}

type ShelfProps = { cover: ReactNode; background: ReactNode };
type Focus = 'input' | 'clipboard' | Result;
export function Shelf({ cover, background }: ShelfProps) {
  const [materials, setMaterials] = useState([flyer, notice]);
  const [selected, setSelected] = useState([flyer, notice]);
  const [focus, setFocus] = useState<Focus>('input');
  const [history, setHistory] = useState<Result[]>([]);
  const [confirm, setConfirm] = useState<Result | null>(null);
  const [compare, setCompare] = useState(false);
  const result = typeof focus === 'object' ? focus : null;
  const clipboard = focus === 'clipboard';
  const sources = result?.inputs ?? (clipboard ? [ride] : selected);
  const title =
    result?.file ??
    (clipboard
      ? '返程提醒'
      : selected.length === 1
        ? selected[0].file
        : selected.length + ' 份材料');

  function show(target: Focus) {
    setFocus(target);
    setCompare(false);
    setConfirm(null);
  }
  function pick(items: Material[]) {
    setSelected(items);
    show('input');
  }
  function toggle(item: Material) {
    if (focus !== 'input') return pick([item]);
    const next = selected.includes(item)
      ? selected.filter((x) => x !== item)
      : [...selected, item];
    if (next.length) pick(next);
  }
  function admit(item: Material) {
    const existing = materials.find((m) => m.file === item.file);
    if (!existing) setMaterials([...materials, item]);
    pick([existing ?? item]);
  }
  function finish(job: Result) {
    // 演示只留同一份输出的一条记录，切换输入不会把早先的对照改掉。
    setHistory((prev) => [job, ...prev.filter((x) => x !== job)]);
    show(job);
  }
  function preview(id: Recipe) {
    setConfirm(example(id, selected, history));
  }
  function drop(target: Petal) {
    if (target === 'shelf' || target === 'send') {
      if (target === 'shelf') pick([flyer]);
      return null;
    }
    const job = example(target, [flyer], history);
    finish(job);
    return job;
  }
  return (
    <>
      <Wheel cover={cover} background={background} onDrop={drop} />
      <p className="m-pocket-description">
        拖起文件，轮盘就在指针旁展开。松在「翻译」上，Mac 上的 Agent
        就开始处理副本。
        <br />
        只想暂存就选「加入材料」。拖出外圈，轮盘就让开了。
      </p>
      <section
        className="m-pocket-section"
        id="drop-shelf"
        aria-label="Drop Agent 文件架"
      >
        <header className="m-pocket-heading">
          <h2>材料到齐了，再一起处理。</h2>
          <p>
            放映单写着在草坪集合，群里却发来一张换场地的截图。
            <br />
            一起选中，先看处理范围，再整合成一份新通知。
          </p>
        </header>
        <figure className="m-da-workspace m-instrument" aria-label="文件架示意">
          <div className="m-da-head">
            <div>
              <i className="m-da-app-icon">D</i>DropAgent
            </div>
            <span>
              {result ? '生成结果' : clipboard ? '剪贴板历史' : '材料'}{' '}
              <ChevronRight />
              {title}
            </span>
            <span>
              {confirm?.action === 'local' || result?.action === 'local' ? (
                <>
                  <FileText />
                  本机处理
                </>
              ) : (
                <>
                  <SquareTerminal />
                  终端 Agent
                </>
              )}
            </span>
          </div>
          <aside className="m-da-nav">
            <div className="m-da-group">
              <div>
                <Folder />
                材料
                <button type="button" onClick={() => pick(materials)}>
                  全选
                </button>
              </div>
              {materials.map((item) => {
                const active = focus === 'input' && selected.includes(item);
                const Icon =
                  item === flyer
                    ? FileText
                    : item === notice
                      ? Picture
                      : AlignLeft;
                return (
                  <div
                    className="m-da-row"
                    key={item.file}
                    data-active={active}
                  >
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => pick([item])}
                    >
                      <Icon />
                      <span>{item.file}</span>
                    </button>
                    <label>
                      <input
                        type="checkbox"
                        checked={active}
                        aria-label={'多选 ' + item.file}
                        disabled={active && selected.length === 1}
                        onChange={() => toggle(item)}
                      />
                    </label>
                  </div>
                );
              })}
            </div>
            {history.length > 0 && (
              <div className="m-da-group m-da-results">
                <div>
                  <FileText />
                  生成结果
                </div>
                <select
                  aria-label="查看生成结果"
                  value={result ? history.indexOf(result) : ''}
                  onChange={(event) =>
                    show(history[Number(event.target.value)])
                  }
                >
                  <option value="" disabled>
                    {history.length} 个文件
                  </option>
                  {history.map((item, i) => (
                    <option key={item.file + i} value={i}>
                      {item.file} · {item.inputs.map((x) => x.file).join('、')}
                    </option>
                  ))}
                </select>
                {history.map((item) => (
                  <button
                    key={item.file}
                    type="button"
                    aria-pressed={item === result}
                    onClick={() => show(item)}
                  >
                    <AlignLeft />
                    <span>{item.file}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="m-da-group">
              <div>
                <Clipboard />
                剪贴板历史
              </div>
              <button
                type="button"
                aria-pressed={clipboard}
                onClick={() => show('clipboard')}
              >
                <AlignLeft />
                返程提醒
              </button>
            </div>
            <p>副本工作区</p>
          </aside>
          <div className="m-da-stage-area">
            <div className="m-da-file-title">
              <strong>{title}</strong>
              {result ? (
                <button
                  type="button"
                  aria-pressed={compare}
                  onClick={() => setCompare(!compare)}
                >
                  <Columns2 />
                  {compare ? '收起原文' : '对照原文'}
                </button>
              ) : (
                <span>
                  {clipboard
                    ? '仅预览'
                    : selected.length > 1
                      ? '已多选'
                      : '副本'}
                </span>
              )}
            </div>
            <div className="m-da-view" aria-live="polite">
              {result ? (
                <div
                  className="m-da-comparison m-matrix-enter"
                  data-compare={compare}
                  key={result.file}
                >
                  {compare && (
                    <div>
                      {result.inputs.map((item) => (
                        <div key={item.file}>
                          <strong>{item.file}</strong>
                          <DocumentText text={item.text} />
                        </div>
                      ))}
                    </div>
                  )}
                  <div>
                    <strong>
                      {result.action === 'local'
                        ? '本机提取'
                        : actions[result.action].label + '结果'}{' '}
                      · {result.inputs.length} 份材料
                    </strong>
                    <DocumentText text={result.text} />
                  </div>
                </div>
              ) : (
                <div
                  className="m-da-sources"
                  data-many={sources.length > 1}
                  data-confirm={!!confirm}
                >
                  {sources.map((item) => (
                    <div className="m-matrix-enter" key={item.file}>
                      {confirm ? (
                        <p className="m-da-snippet">{item.text}</p>
                      ) : (
                        <SourceView item={item} cover={cover} />
                      )}
                      {sources.length > 1 && <span>{item.file}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
            {confirm ? (
              <Scope
                job={confirm}
                onCancel={() => setConfirm(null)}
                onStart={() => finish(confirm)}
              />
            ) : (
              <div className="m-da-actions">
                {result ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        admit({
                          origins: result.origins,
                          file: result.file,
                          text: result.text,
                        })
                      }
                    >
                      <Inbox />
                      用作材料
                    </button>
                    <TakeFile result={result} />
                  </>
                ) : clipboard ? (
                  <button type="button" onClick={() => admit(ride)}>
                    <Inbox />
                    {materials.includes(ride) ? '查看材料' : '加入材料'}
                  </button>
                ) : (
                  choices(selected).map((id) => {
                    const { icon: Icon, label } = actions[id];
                    return (
                      <button
                        key={id}
                        type="button"
                        className={
                          id === 'brief' || id === 'local'
                            ? 'm-da-primary'
                            : undefined
                        }
                        onClick={() => preview(id)}
                      >
                        <Icon />
                        {label}
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>
          <figcaption>界面示意</figcaption>
        </figure>
        <p className="m-pocket-description">
          单选 PDF 或截图，点「提取文字」，Mac 离线就能完成。
          <br />
          对照原文，把新文件拖进邮件，或用作下一轮的材料。
        </p>
      </section>
    </>
  );
}
