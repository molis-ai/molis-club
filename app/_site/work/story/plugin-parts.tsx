'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { agents, people } from '../../../../content/site/work-story/home-work';
import { homeCopy, type Owner } from '../../../../content/site/work-story/home-project';
import { AgentMark, Avatar, Glyph } from './kit';
import './plugins.css';

// 项目主页和三个插件共用的小部件：负责人、面包屑、AI 的一句话、定下之后逐条打勾的接续动作。

/** 是否减少动态。由 ProjectHome 读一次往下传，子部件挂载时就拿到真实值，不会先闪一帧结果 */
export const ReducedMotion = createContext(true);

/** 这件事是谁备好的：同事用人像，Agent 用 AI 标记 */
export function OwnerChip({ owner }: { owner: Owner }) {
  return 'agent' in owner ? (
    <span className="m-wsp-owner">
      <AgentMark size={20} />
      {agents[owner.agent].name}
    </span>
  ) : (
    <span className="m-wsp-owner">
      <Avatar id={owner.person} size={20} />
      {people[owner.person].name}
    </span>
  );
}

/** 插件顶上的一行：回项目主页、插件名、AI 已经备好的来源 */
export function Crumb({
  name,
  source,
  onHome,
}: {
  name: string;
  source: string;
  onHome: () => void;
}) {
  return (
    <div className="m-wsp-crumb">
      <button type="button" className="m-wsp-back" onClick={onHome}>
        <Glyph name="arrow-left" size={15} />
        {homeCopy.back}
      </button>
      <span className="m-wsp-slash" aria-hidden="true">
        /
      </span>
      <span className="m-wsp-here">{name}</span>
      <span className="m-wsp-src">{source}</span>
    </div>
  );
}

/** AI 的一句话，随操作变化 */
export function AiLine({ children }: { children: ReactNode }) {
  return (
    <p className="m-wsp-ai" aria-live="polite">
      <AgentMark size={20} />
      <span>{children}</span>
    </p>
  );
}

export function Settled({ children }: { children: ReactNode }) {
  return (
    <span className="m-wsp-settled">
      <Glyph name="check" size={15} />
      {children}
    </span>
  );
}

/**
 * 定下之后接着发生的几件事。play 为真时逐条打勾（刚刚定下），否则直接全是结果（回头再看）。
 * 减少动态时不等。
 */
export function Steps({ items, play }: { items: readonly string[]; play: boolean }) {
  const reduced = useContext(ReducedMotion);
  const [done, setDone] = useState(play ? 0 : items.length);
  const shown = reduced ? items.length : done;
  useEffect(() => {
    if (reduced || done >= items.length) return;
    const timer = setTimeout(() => setDone((n) => n + 1), 460);
    return () => clearTimeout(timer);
  }, [done, items.length, reduced]);
  return (
    <div className="m-wsp-next">
      {items.map((text, i) => (
        <span key={text} className="m-wsp-step" data-ok={i < shown || undefined}>
          {i < shown ? <Glyph name="check" size={13} /> : <i className="m-wsp-spin" />}
          {text}
        </span>
      ))}
    </div>
  );
}

export function HomeButton({ onHome }: { onHome: () => void }) {
  return (
    <button type="button" className="m-ws-btn" onClick={onHome}>
      {homeCopy.backHome}
    </button>
  );
}

export function RedoButton({ onRedo }: { onRedo: () => void }) {
  return (
    <button type="button" className="m-wsp-redo" onClick={onRedo}>
      {homeCopy.redo}
    </button>
  );
}

export function SuggestedPill({ children }: { children: ReactNode }) {
  return <span className="m-wsp-pill m-wsp-pill-sug">{children}</span>;
}
