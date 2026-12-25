import type { CSSProperties, ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Calendar,
  House,
  Inbox,
  ListTodo,
  type LucideIcon,
  Plus,
  SendHorizontal,
  Waves,
  X,
} from 'lucide-react';

export function Lights() {
  return (
    <span className="cl-lights" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

/* ---------- 终端 ---------- */

const PART =
  /("(?:[^"\\]|\\.)*")(\s*:)?|\b(true|false)\b|[{}[\],:…]+|[^"{}[\],:…]+/g;

/** 给一行 JSON 上色。输出是节选，省略的地方写成 … */
export function Json({ children }: { children: string }) {
  return [...children.matchAll(PART)].map(([all, text, colon, flag], i) => {
    const kind = text
      ? colon
        ? 'k'
        : 's'
      : flag
        ? 'b'
        : /^[{}[\],:…]/.test(all)
          ? 'p'
          : 'n';
    return (
      <i key={i} className={'cl-' + kind}>
        {all}
      </i>
    );
  });
}

export function Cmd({
  cwd = '~/plugins',
  group,
  verb,
  rest = '',
  time,
  caret,
  children,
}: {
  cwd?: string;
  /** molis-work 后面的那一组，比如 plugin。卸载这种单独一条的没有 */
  group?: string;
  verb: string;
  rest?: string;
  time?: string;
  caret?: boolean;
  children?: ReactNode;
}) {
  return (
    <p className="cl-cmd">
      {cwd && <b>{cwd} </b>}
      <em>❯</em>{' '}
      <span className="cl-typed">
        molis-work {group && group + ' '}
        <strong>{verb}</strong>
        {rest && ' ' + rest}
      </span>
      {children}
      {caret && <i className="cl-caret" />}
      {time && <small>{time}</small>}
    </p>
  );
}

export function Term({
  title,
  className = '',
  style,
  children,
}: {
  title: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <div className={'cl-win cl-term ' + className} style={style}>
      <div className="cl-tbar">
        <Lights />
        <span>{title}</span>
      </div>
      <div className="cl-tb">{children}</div>
    </div>
  );
}

/* ---------- 工作台：照真界面的结构画 ---------- */

const dock = {
  house: House,
  waves: Waves,
  todo: ListTodo,
  calendar: Calendar,
  inbox: Inbox,
};
type Tool = keyof typeof dock;

export function Bench({
  className = '',
  tabs,
  active,
  tools,
  children,
}: {
  className?: string;
  tabs: { icon: LucideIcon; name: string }[];
  /** 第几个标签开着 */
  active: number;
  /** 底栏里的工具，从左到右 */
  tools: { id: Tool; on?: boolean }[];
  children: ReactNode;
}) {
  return (
    <div className={'cl-win cl-bench ' + className}>
      <div className="cl-wbar" aria-hidden="true">
        <Lights />
        <span className="cl-nav">
          <ArrowLeft />
          <ArrowRight />
        </span>
        {tabs.map(({ icon: Icon, name }, i) => (
          <span key={name} className="cl-tab" data-on={i === active}>
            <Icon />
            {name}
            {i === active && i > 0 && <X />}
          </span>
        ))}
        <Plus />
      </div>
      <div className="cl-sheet">{children}</div>
      <div className="cl-dock" aria-hidden="true">
        <span>
          <Box />
        </span>
        <u />
        {tools.map(({ id, on }) => {
          const Icon = dock[id];
          return (
            <span key={id} data-on={!!on}>
              <Icon />
            </span>
          );
        })}
        <div className="cl-say">
          <House />
          <b>西岸放映</b>
          <u />
          <em>让助理做点什么…</em>
          <kbd>⌘K</kbd>
          <span>
            <SendHorizontal />
          </span>
        </div>
      </div>
    </div>
  );
}

export type Item = { text: string; when: string; done?: boolean };

export const plan: Item[] = [
  { text: '确认西岸灯塔的场地', when: '周二', done: true },
  { text: '印好二十份放映单', when: '周四', done: true },
  { text: '查周六傍晚几点涨潮', when: '今天' },
  { text: '约好投影师傅', when: '周六 16:00' },
  { text: '给邻居留六个座位', when: '周六' },
];

export const Tick = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 12.5l5 5L20 6.5" />
  </svg>
);

export function Todo({
  title = '夏日放映',
  sub = '周六，7 月 18 日 · 还有 3 件事',
  items = plan,
}: {
  title?: string;
  sub?: string;
  items?: Item[];
}) {
  return (
    <div className="cl-todo">
      <h3>{title}</h3>
      <p>{sub}</p>
      <ul>
        {items.map(({ text, when, done }, i) => (
          <li key={i} data-done={!!done} data-nil={!text}>
            <i>{done && <Tick />}</i>
            <span>{text || '未命名'}</span>
            <time>{when}</time>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const todoTabs = [
  { icon: House, name: '项目首页' },
  { icon: ListTodo, name: '待办' },
];
export const tideTabs = [
  { icon: House, name: '项目首页' },
  { icon: Waves, name: '潮汐笔记' },
];
export const todoTools: { id: Tool; on?: boolean }[] = [
  { id: 'house' },
  { id: 'todo', on: true },
  { id: 'calendar' },
  { id: 'inbox' },
];
export const tideTools: { id: Tool; on?: boolean }[] = [
  { id: 'house' },
  { id: 'waves', on: true },
  { id: 'todo' },
  { id: 'calendar' },
  { id: 'inbox' },
];
