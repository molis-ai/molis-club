'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Glyph, WorkbenchSideGlyph, type GlyphName } from '../../brand-icons';
import {
  shellWords as W,
  sideTools,
  type ShellWorld,
  type SidePage,
} from '../../../../content/site/work-story/shell';
import './shell.css';

/**
 * 工作台窗口外壳，照真实产品（molis-ai/molis-work main a59944258a）的第七版外壳画：
 * 整个窗口一片底，没有内框；顶栏只管页面怎么摆（目录、前后、页签、＋、布局），
 * 底栏是一直在手边的东西（你和设置、项目、插件三个圆，一条输入，右侧一排「在旁边打开」的工具）；
 * 只有右侧打开的块是浮卡。叫法和状态见 content/site/work-story/shell.ts。
 *
 * 画出来的控件都能用：各章自己管的页签走 onTab，其余页签和面板由外壳自己接住，换成外壳自带的页面。
 * 页签带 data-slot="tab-<id>"，输入条带 data-slot="composer"，出场动画用它们找落点。
 * 外层可以用 CSS 变量调显隐：--hw-win-a（窗口底色与阴影）、--hw-chrome（顶栏与底栏）、--hw-body-a（正文底色）。
 */

export interface WorkbenchTab {
  id: string;
  label: string;
  icon?: GlyphName;
}

type Menu = 'you' | 'projects' | 'plugins' | 'plus' | 'layout' | 'state' | null;

const pageInfo: Record<string, { title: string; icon: GlyphName }> = {
  home: { title: W.home, icon: 'home' },
  chat: { title: '团队群', icon: 'chat' },
  market: { title: W.allPlugins, icon: 'store' },
  studio: { title: '插件创作台', icon: 'wand' },
  settings: { title: W.settings, icon: 'settings' },
  memory: { title: W.memory, icon: 'brain' },
};

/** 外壳自带的页面：各章没有接管的页签、从插件面板或「＋」打开的东西，都落在这里 */
function ShellPage({
  P,
  id,
  title,
  space,
  added,
  toggle,
}: {
  P: ShellWorld;
  id: string;
  title: string;
  space: string;
  added: readonly string[];
  toggle: (id: string) => void;
}) {
  const head = (
    <header>
      <small>{space}</small>
      <h4>{title}</h4>
    </header>
  );
  const rows = (items: readonly (readonly [string, string])[]) => (
    <dl>
      {items.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
  let body: ReactNode;
  if (id === 'home' && space !== P.name) body = <p>还没有内容</p>;
  else if (id === 'home')
    body = (
      <>
        <h5>{W.lists.turn}</h5>
        <ul>
          {P.matters.turn.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <h5>{W.lists.now}</h5>
        <ul>
          {P.matters.now.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </>
    );
  else if (id === 'chat')
    body = (
      <ul>
        {P.talk.map((line) => (
          <li key={line.text}>
            <b>{line.who}</b>
            {line.text}
          </li>
        ))}
      </ul>
    );
  else if (id === 'docs') body = rows(P.docs.map((doc) => [doc.name, doc.note] as const));
  else if (id === 'sheet')
    body = (
      <table>
        <tbody>
          {P.sheet.map(([name, price, weight]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{price}</td>
              <td>{weight}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  else if (id === 'cal')
    body = rows(P.calendar);
  else if (id === 'settings') body = rows(P.settings);
  else if (id === 'memory')
    body = (
      <ul>
        {P.memory.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    );
  else if (id === 'market')
    body = (
      <ul className="m-ws-market">
        {P.plugins.map((plugin) => (
          <li key={plugin.id}>
            <Glyph name={plugin.icon as GlyphName} size={15} />
            <span>
              <b>{plugin.name}</b>
              {plugin.hint}
            </span>
            <button type="button" onClick={() => toggle(plugin.id)}>
              {added.includes(plugin.id) ? W.remove : W.add}
            </button>
          </li>
        ))}
      </ul>
    );
  else if (id === 'studio') body = <p>说出你缺的工具，它在这里做出来，装进项目就和别的插件一样用。</p>;
  else body = <p>这里还没有事</p>;
  return (
    <div className="m-ws-page">
      {head}
      {body}
    </div>
  );
}

export function Workbench({
  tabs,
  active,
  onTab,
  setDressing = [],
  decorative = false,
  children,
  label,
  prompt,
  world: P,
  className = '',
}: {
  tabs: readonly WorkbenchTab[];
  active: string;
  onTab?: (id: string) => void;
  /** 各章不接管的页签：点开时由外壳换成自带的页面 */
  setDressing?: readonly string[];
  /** 纯展示外壳：顶栏和底栏仅作视觉承托、不抢交互；正文区域照常可点 */
  decorative?: boolean;
  children: ReactNode;
  label: string;
  /** 输入条里已经写着的一句话 */
  prompt?: string;
  /** 窗口里的示例内容；不给就是「秋季礼盒上市」 */
  world: ShellWorld;
  className?: string;
}) {
  const root = useRef<HTMLElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [menu, setMenu] = useState<Menu>(null);
  const [dir, setDir] = useState(false);
  /** 外壳自己接住的那一页；null 表示正文交给这一章 */
  const [own, setOwn] = useState<string | null>(null);
  const [extra, setExtra] = useState<string[]>([]);
  const [closed, setClosed] = useState<string[]>([]);
  const [past, setPast] = useState<string[]>([]);
  const [future, setFuture] = useState<string[]>([]);
  const [beside, setBeside] = useState<string | null>(null);
  const [blocks, setBlocks] = useState<SidePage[]>([]);
  const [added, setAdded] = useState<string[]>(() =>
    P.plugins.filter((plugin) => plugin.added).map((plugin) => plugin.id),
  );
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState(prompt ?? '');
  const [talk, setTalk] = useState<{ me: boolean; text: string }[]>([]);
  const [open, setOpen] = useState(false);
  const [big, setBig] = useState(false);
  const [space, setSpace] = useState<string>(P.name);
  const [notes, setNotes] = useState<Record<'jot' | 'idea' | 'chat' | 'file' | 'web', string[]>>({
    jot: [],
    idea: [],
    chat: [],
    file: [],
    web: [],
  });

  // 这一章换了一句话，输入条里跟着换
  const [given, setGiven] = useState(prompt);
  if (given !== prompt) {
    setGiven(prompt);
    setDraft(prompt ?? '');
  }
  // 点到外面或按 Esc，收起打开的面板
  useEffect(() => {
    if (!menu) return;
    const away = (event: PointerEvent) => {
      if (!(event.target as Element).closest('[data-shell-menu], [data-shell-key]')) setMenu(null);
    };
    const key = (event: KeyboardEvent) => event.key === 'Escape' && setMenu(null);
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', key);
    };
  }, [menu]);

  const current = own ?? active;
  const led = (id: string) => Boolean(onTab) && !setDressing.includes(id) && tabs.some((tab) => tab.id === id);
  const titleOf = (id: string) =>
    id === 'home'
      ? W.home
      : (tabs.find((tab) => tab.id === id)?.label ?? P.plugins.find((plugin) => plugin.id === id)?.name ?? pageInfo[id]?.title ?? id);
  const iconOf = (id: string): GlyphName =>
    tabs.find((tab) => tab.id === id)?.icon ??
    (P.plugins.find((plugin) => plugin.id === id)?.icon as GlyphName | undefined) ??
    pageInfo[id]?.icon ??
    'file';
  const toggle = (name: Menu) => setMenu((old) => (old === name ? null : name));
  const add = (kind: keyof typeof notes, text: string) =>
    text.trim() && setNotes((old) => ({ ...old, [kind]: [...old[kind], text.trim()] }));

  /** 去某一页。record 为 false 时不记进前后历史（前后键自己走的那一步） */
  function show(id: string, record = true) {
    if (record && id !== current) {
      setPast((old) => [...old, current]);
      setFuture([]);
    }
    setMenu(null);
    setDir(false);
    if (id === active) return setOwn(null);
    if (led(id)) {
      setOwn(null);
      return onTab?.(id);
    }
    if (!tabs.some((tab) => tab.id === id)) setExtra((old) => (old.includes(id) ? old : [...old, id]));
    setOwn(id);
  }
  function step(back: boolean) {
    const from = back ? past : future;
    const id = from.at(-1);
    if (!id) return;
    (back ? setPast : setFuture)(from.slice(0, -1));
    (back ? setFuture : setPast)((old) => [...old, current]);
    show(id, false);
  }
  function close(id: string) {
    setExtra((old) => old.filter((item) => item !== id));
    setClosed((old) => [id, ...old.filter((item) => item !== id)].slice(0, 3));
    if (own === id) setOwn(null);
    if (beside === id) setBeside(null);
  }
  const switchPlugin = (id: string) =>
    setAdded((old) => (old.includes(id) ? old.filter((item) => item !== id) : [...old, id]));
  const tool = (id: SidePage) =>
    setBlocks((old) => (old.includes(id) ? old.filter((item) => item !== id) : [...old, id]));
  function send() {
    const text = draft.trim();
    if (!text) return;
    setTalk((old) => [...old, { me: true, text }, { me: false, text: P.reply }]);
    setDraft('');
    setOpen(true);
    setMenu(null);
  }

  const waiting = space === P.name ? P.matters.turn.length : 0;
  const running = space === P.name ? P.matters.now.length : 0;
  const stateWord = waiting ? W.yourTurn(waiting) : running ? W.running(running) : W.idle;
  const shown = P.plugins.filter((plugin) => plugin.name.includes(query.trim()));
  const mention = draft.endsWith('@');
  const command = draft === '/';
  const page = (id: string) => (
    <ShellPage P={P} id={id} title={titleOf(id)} space={space} added={added} toggle={switchPlugin} />
  );
  const key = (name: Menu, label: string, glyph: GlyphName) => (
    <button
      type="button"
      className="m-ws-key"
      data-shell-key=""
      aria-label={label}
      title={label}
      aria-expanded={menu === name}
      onClick={() => toggle(name)}
    >
      <Glyph name={glyph} size={15} />
    </button>
  );
  const field = (kind: keyof typeof notes, placeholder: string) => (
    <input
      className="m-ws-field"
      placeholder={placeholder}
      aria-label={placeholder}
      enterKeyHint="done"
      onKeyDown={(event) => {
        if (event.key !== 'Enter') return;
        add(kind, event.currentTarget.value);
        event.currentTarget.value = '';
      }}
    />
  );

  const blockBody: Record<SidePage, ReactNode> = {
    shelf: (
      <ul>
        {P.shelf.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    ),
    idea: (
      <>
        {field('idea', '记一句，回车就存')}
        <ul>
          {notes.idea.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </>
    ),
    things: (
      <>
        {P.materials.map((group) => (
          <section key={group.group}>
            <h5>{group.group}</h5>
            <ul>
              {group.items.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </section>
        ))}
      </>
    ),
    web: (
      <>
        {field('web', '输入网址或搜索')}
        <p>{notes.web.length ? '界面示意不联网：「' + notes.web.at(-1) + '」没有打开。' : '还没有打开网页。'}</p>
      </>
    ),
    pc: <p>没有正在操作电脑的任务。</p>,
    talk: (
      <>
        <ul>
          {P.talk.map((line) => (
            <li key={line.text}>
              <b>{line.who}</b>
              {line.text}
            </li>
          ))}
          {notes.chat.map((line, i) => (
            <li key={i}>
              <b>我</b>
              {line}
            </li>
          ))}
        </ul>
        {field('chat', '说一句，回车发到讨论')}
        <p>
          {W.members}：{P.members.join('、')}
        </p>
      </>
    ),
  };

  return (
    <figure
      className={`m-ws-win ${className}`}
      data-decorative={decorative ? '' : undefined}
      aria-label={label}
      ref={root}
    >
      <div
        className="m-ws-win-top"
        inert={decorative || undefined}
        aria-hidden={decorative || undefined}
      >
        <button
          type="button"
          className="m-ws-key"
          aria-label={W.directory}
          title={W.directory}
          aria-expanded={dir}
          onClick={() => setDir(!dir)}
        >
          <Glyph name="panel" size={15} />
        </button>
        <button type="button" className="m-ws-key" aria-label={W.previous} title={W.previous} disabled={!past.length} onClick={() => step(true)}>
          <Glyph name="arrow-left" size={15} />
        </button>
        <button type="button" className="m-ws-key" aria-label={W.next} title={W.next} disabled={!future.length} onClick={() => step(false)}>
          <Glyph name="arrow-right" size={15} />
        </button>
        <div className="m-ws-win-tabs" role="tablist" aria-label={W.tabs}>
          {[...tabs.map((tab) => tab.id), ...extra].map((id) => (
            <span className="m-ws-win-tab" key={id} data-on={id === current || undefined} data-slot={`tab-${id}`}>
              <button type="button" role="tab" aria-selected={id === current} onClick={() => show(id)}>
                <Glyph name={iconOf(id)} size={13} />
                {titleOf(id)}
              </button>
              {extra.includes(id) && (
                <button type="button" className="m-ws-tab-x" aria-label={W.closeTab + ' · ' + titleOf(id)} onClick={() => close(id)}>
                  <Glyph name="x" size={11} />
                </button>
              )}
            </span>
          ))}
          {key('plus', W.open, 'plus')}
        </div>
        {key('layout', W.layout, 'columns')}
        {menu === 'plus' && (
          <div className="m-ws-menu" data-shell-menu="" data-at="plus" aria-label={W.find}>
            <input
              className="m-ws-field"
              value={query}
              placeholder={W.find}
              aria-label={W.find}
              onChange={(event) => setQuery(event.target.value)}
            />
            {shown
              .filter((plugin) => added.includes(plugin.id))
              .map((plugin) => (
                <button type="button" key={plugin.id} onClick={() => show(plugin.id)}>
                  <Glyph name={plugin.icon as GlyphName} size={14} />
                  {plugin.name}
                </button>
              ))}
            {closed.map((id) => (
              <button type="button" key={'closed-' + id} onClick={() => show(id)}>
                <Glyph name="undo" size={14} />
                {titleOf(id)}
              </button>
            ))}
          </div>
        )}
        {menu === 'layout' && (
          <div className="m-ws-menu" data-shell-menu="" data-at="layout" role="menu" aria-label={W.layout}>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setBeside(current === 'home' ? (added[0] ?? 'docs') : 'home');
                setMenu(null);
              }}
            >
              <Glyph name="columns" size={14} />
              {W.beside}
            </button>
            <button type="button" role="menuitem" disabled={!beside} onClick={() => (setBeside(null), setMenu(null))}>
              <Glyph name="minimize" size={14} />
              {W.merge}
            </button>
          </div>
        )}
      </div>

      <div className="m-ws-win-body" data-split={beside ? '' : undefined}>
        <div className="m-ws-pane" data-main="">
          {own ? page(own) : children}
        </div>
        {beside && (
          <div className="m-ws-pane" data-beside="">
            {page(beside)}
          </div>
        )}
        {dir && (
          <nav className="m-ws-dir" aria-label={W.directory}>
            {[...tabs.map((tab) => tab.id), ...extra].map((id) => (
              <button type="button" key={id} aria-current={id === current || undefined} onClick={() => show(id)}>
                <Glyph name={iconOf(id)} size={14} />
                {titleOf(id)}
              </button>
            ))}
          </nav>
        )}
        {blocks.length > 0 && (
          <aside className="m-ws-blocks">
            {blocks.map((id, i) => {
              const name = sideTools.find((item) => item.id === id)!.name;
              const folded = blocks.length > 2 && i < blocks.length - 2;
              return (
                <section key={id} className="m-ws-block" data-fold={folded || undefined} aria-label={name}>
                  <header>
                    <button type="button" onClick={() => setBlocks((old) => [...old.filter((item) => item !== id), id])}>
                      {name}
                    </button>
                    <button type="button" className="m-ws-key" aria-label={W.close + ' · ' + name} onClick={() => tool(id)}>
                      <Glyph name="x" size={13} />
                    </button>
                  </header>
                  {!folded && <div className="m-ws-block-body">{blockBody[id]}</div>}
                </section>
              );
            })}
          </aside>
        )}
        {open && (
          <section className="m-ws-talk" data-big={big || undefined} aria-label={W.assistant}>
            <header>
              <b>{W.assistant}</b>
              <button type="button" className="m-ws-key" aria-label={big ? W.restore : W.maximize} title={big ? W.restore : W.maximize} onClick={() => setBig(!big)}>
                <Glyph name={big ? 'minimize' : 'maximize'} size={13} />
              </button>
              <button type="button" className="m-ws-key" aria-label={W.minimize} title={W.minimize} onClick={() => setOpen(false)}>
                <Glyph name="chevron-down" size={14} />
              </button>
            </header>
            <ol role="log" aria-live="polite">
              {talk.map((line, i) => (
                <li key={i} data-me={line.me || undefined}>
                  {line.text}
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>

      <div
        className="m-ws-win-dock"
        inert={decorative || undefined}
        aria-hidden={decorative || undefined}
      >
        <span className="m-ws-rings" aria-label="你、项目和插件">
          {key('you', W.you, 'user')}
          {key('projects', W.project, 'folder')}
          {key('plugins', W.plugins, 'grid')}
        </span>
        <div className="m-ws-win-composer" data-slot="composer">
          <button
            type="button"
            className="m-ws-state"
            data-shell-key=""
            data-state={waiting ? 'wait' : running ? 'run' : 'idle'}
            aria-label={stateWord}
            title={stateWord}
            aria-expanded={menu === 'state'}
            onClick={() => toggle('state')}
          >
            <Glyph name={waiting ? 'clipboard' : 'clock'} size={15} />
          </button>
          <input
            value={draft}
            readOnly={decorative}
            placeholder={W.say}
            aria-label={W.say}
            enterKeyHint="send"
            onChange={(event) => !decorative && setDraft(event.target.value)}
            onKeyDown={(event) => !decorative && event.key === 'Enter' && send()}
          />
          {notes.file.length > 0 && <small>{notes.file.at(-1)}</small>}
          <button type="button" className="m-ws-key" aria-label={W.addFile} title={W.addFile} onClick={() => file.current?.click()}>
            <Glyph name="plus" size={15} />
          </button>
          <input ref={file} type="file" hidden tabIndex={-1} onChange={(event) => add('file', event.target.files?.[0]?.name ?? '')} />
          <button type="button" className="m-ws-send" disabled={!draft.trim()} onClick={send}>
            {W.send}
          </button>
          {(mention || command) && (
            <div className="m-ws-menu" data-at="composer" aria-label={mention ? '引用' : '命令'}>
              {mention
                ? P.mentions.map((name) => (
                    <button type="button" key={name} onClick={() => setDraft(draft.slice(0, -1) + name + ' ')}>
                      {name}
                    </button>
                  ))
                : [W.newWork, W.allWork].map((name, i) => (
                    <button
                      type="button"
                      key={name}
                      onClick={() => {
                        setDraft('');
                        if (i) setMenu('state');
                        else setTalk([]);
                      }}
                    >
                      {name}
                    </button>
                  ))}
            </div>
          )}
        </div>
        <span className="m-ws-tools" role="toolbar" aria-label={W.besideTools}>
          {sideTools.map((item) => (
            <button type="button" key={item.id} aria-label={item.name} title={item.name} aria-pressed={blocks.includes(item.id)} onClick={() => tool(item.id)}>
              <WorkbenchSideGlyph id={item.id} size={15} />
            </button>
          ))}
        </span>

        {menu === 'you' && (
          <div className="m-ws-menu" data-shell-menu="" data-at="you" role="menu" aria-label={W.you}>
            <button type="button" role="menuitem" onClick={() => show('settings')}>
              <Glyph name="settings" size={14} />
              {W.settings}
            </button>
            <button type="button" role="menuitem" onClick={() => show('memory')}>
              <Glyph name="brain" size={14} />
              {W.memory}
            </button>
          </div>
        )}
        {menu === 'projects' && (
          <div className="m-ws-menu" data-shell-menu="" data-at="projects" aria-label={W.switchProject}>
            <h5>{W.switchProject}</h5>
            {[W.personal, P.name, ...P.others].map((name) => (
              <button
                type="button"
                key={name}
                aria-current={name === space || undefined}
                onClick={() => {
                  setSpace(name);
                  show('home');
                }}
              >
                <Glyph name={name === W.personal ? 'home' : 'folder'} size={14} />
                {name}
                {name === space && <Glyph name="check" size={13} />}
              </button>
            ))}
            <h5>{W.jotTitle}</h5>
            {field('jot', W.jotPlaceholder)}
            <p>{notes.jot.length ? '已存 ' + notes.jot.length + ' 条。' : W.jotHint}</p>
          </div>
        )}
        {menu === 'plugins' && (
          <div className="m-ws-menu" data-shell-menu="" data-at="plugins" aria-label={W.plugins}>
            <input className="m-ws-field" value={query} placeholder={W.findPlugin} aria-label={W.findPlugin} onChange={(event) => setQuery(event.target.value)} />
            <h5>{W.inUse}</h5>
            {shown.map((plugin) => {
              const has = added.includes(plugin.id);
              return (
                <span className="m-ws-tile" key={plugin.id} data-off={!has || undefined}>
                  <button type="button" disabled={!has} onClick={() => show(plugin.id)}>
                    <Glyph name={plugin.icon as GlyphName} size={14} />
                    {plugin.name}
                  </button>
                  <button type="button" className="m-ws-key" disabled={!has} aria-label={W.openBeside + '：' + plugin.name} title={W.openBeside} onClick={() => (setBeside(plugin.id), setMenu(null))}>
                    <Glyph name="columns" size={13} />
                  </button>
                  <button type="button" className="m-ws-key" aria-label={(has ? W.remove : W.add) + '：' + plugin.name} title={has ? W.remove : W.add} onClick={() => switchPlugin(plugin.id)}>
                    <Glyph name={has ? 'trash' : 'plus'} size={13} />
                  </button>
                </span>
              );
            })}
            {!shown.length && <p>{W.noPlugins}</p>}
            <button type="button" onClick={() => show('market')}>
              <Glyph name="grid" size={14} />
              {W.allPlugins}
            </button>
            <button type="button" onClick={() => show(tabs.some((tab) => tab.id === 'builder') ? 'builder' : 'studio')}>
              <Glyph name="wand" size={14} />
              {W.makeOne}
            </button>
          </div>
        )}
        {menu === 'state' && (
          <div className="m-ws-menu" data-shell-menu="" data-at="state" aria-label={stateWord}>
            {space !== P.name ? (
              <p>现在没有在办的事。</p>
            ) : (
              (['turn', 'now', 'done'] as const).map((group) => (
                <section key={group}>
                  <h5>
                    {W.lists[group]} · {P.matters[group].length} 件
                  </h5>
                  {P.matters[group].map((line) => (
                    <button type="button" key={line} onClick={() => show('home')}>
                      {line}
                    </button>
                  ))}
                </section>
              ))
            )}
          </div>
        )}
      </div>
    </figure>
  );
}
