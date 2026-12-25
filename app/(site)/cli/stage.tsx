'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Check,
  Copy,
  CornerDownLeft,
  History,
  House,
  LayoutGrid,
  PanelLeft,
  Plus,
  Timer,
  Waves,
} from 'lucide-react';
import { still } from '../../_site/matrix/spring';
import { clean, createCommand, FALLBACK, quote, steps } from './session';
import { Tide } from './tide';
import { Words } from './words';

type Seat = 'empty' | 'fly' | 'seated' | 'open';
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

export function Stage() {
  const [draft, setDraft] = useState(FALLBACK);
  const [name, setName] = useState(FALLBACK);
  // line：正在输入第几条；typed：已经敲出几个字；shown：已经有几条输出。
  const [line, setLine] = useState(0);
  const [typed, setTyped] = useState(0);
  const [shown, setShown] = useState(0);
  const [seat, setSeat] = useState<Seat>('empty');
  const [copied, setCopied] = useState(false);
  const job = useRef({ id: 0 });
  const touched = useRef(false);
  const stage = useRef<HTMLElement>(null);
  const term = useRef<HTMLFormElement>(null);
  const parcel = useRef<HTMLSpanElement>(null);
  const slot = useRef<HTMLSpanElement>(null);
  const flyer = useRef<HTMLDivElement>(null);
  const mark = quote(draft)[0];

  /** 插件包从终端那一行抬起来，越过窗口，落进工作台的插件栏。 */
  async function fly() {
    const [box, from, to] = [stage, parcel, slot].map((ref) =>
      ref.current?.getBoundingClientRect(),
    );
    if (!box || !from || !to || !flyer.current) return;
    const point = (r: DOMRect) => [
      r.x + r.width / 2 - box.x,
      r.y + r.height / 2 - box.y,
    ];
    const [fx, ay] = point(from);
    // 窄屏上那一行会截断，起点收回到终端里面。
    const ax = Math.min(fx, box.width - 60);
    const [bx, by] = point(to);
    const lift = Math.min(ay, by) - 210;
    const frames = Array.from({ length: 31 }, (_, i) => {
      const p = i / 30;
      const t = p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;
      const u = 1 - t;
      const cx = (ax + bx) / 2;
      const px = u * u * ax + 2 * u * t * cx + t * t * bx;
      const py = u * u * ay + 2 * u * t * lift + t * t * by;
      const scale = 0.42 + 1.05 * Math.sin(Math.PI * Math.min(1, t * 0.72));
      return {
        transform: `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-50%) scale(${scale.toFixed(3)})`,
        opacity: i === 0 ? 0 : 1,
      };
    });
    await flyer.current
      .animate(frames, { duration: 980, fill: 'both' })
      .finished.catch(() => {});
    flyer.current?.getAnimations().forEach((a) => a.cancel());
  }

  async function run(next: string) {
    const token = ++job.current.id;
    const live = () => token === job.current.id;
    const label = clean(next);
    flyer.current?.getAnimations().forEach((a) => a.cancel());
    setDraft(label);
    setName(label);
    if (still()) {
      setLine(steps.length);
      setShown(4);
      setSeat('open');
      return;
    }
    setLine(0);
    setShown(0);
    setSeat('empty');
    await wait(260);
    if (!live()) return;
    setShown(1);
    for (let i = 1; i < steps.length; i++) {
      await wait(i === 1 ? 560 : 420);
      if (!live()) return;
      setTyped(0);
      setLine(i);
      const { length } = steps[i].command;
      for (let n = 3; n < length + 3; n += 3) {
        await wait(22);
        if (!live()) return;
        setTyped(n);
      }
      await wait(240);
      if (!live()) return;
      if (i < 3) setShown(i + 1);
    }
    setSeat('fly');
    await wait(60);
    if (!live()) return;
    await fly();
    if (!live()) return;
    setShown(4);
    setSeat('seated');
    await wait(620);
    if (live()) setSeat('open');
  }

  const autoplay = useEffectEvent(() => {
    if (!touched.current) void run(FALLBACK);
  });
  useEffect(() => {
    let timer = 0;
    const jobs = job.current;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        timer = window.setTimeout(() => autoplay(), still() ? 0 : 1900);
      },
      { threshold: 0.35 },
    );
    if (term.current) seen.observe(term.current);
    return () => {
      seen.disconnect();
      clearTimeout(timer);
      jobs.id++;
    };
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(createCommand(clean(draft)));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // 浏览器不给剪贴板权限时，命令本身仍可选中。
    }
  }

  return (
    <section
      className="cl-stage"
      ref={stage}
      data-seat={seat}
      aria-label="在终端里做一个插件，装进工作台"
    >
      <div className="cl-bench">
        <div className="cl-tabs">
          <span className="cl-tabs-tools" aria-hidden="true">
            <PanelLeft />
            <ArrowLeft />
            <ArrowRight />
          </span>
          <span className="cl-tab" data-on={seat !== 'open'}>
            <House aria-hidden="true" />
            项目主页
          </span>
          <span className="cl-tab cl-tab-new" data-on>
            <Waves aria-hidden="true" />
            <span>{name}</span>
          </span>
          <Plus aria-hidden="true" />
        </div>
        <div className="cl-sheet">
          <div className="cl-home" aria-hidden="true">
            <strong>夏日放映</strong>
            <p>
              <i data-done />
              确认西岸灯塔的场地
            </p>
            <p>
              <i data-done />
              印好二十份放映单
            </p>
            <p>
              <i />
              查周六傍晚几点涨潮
            </p>
          </div>
          <div className="cl-page">
            <Tide key={name} name={name} />
          </div>
        </div>
        <div className="cl-dock" aria-hidden="true">
          <span className="cl-me">在</span>
          <span>
            <House />
          </span>
          <span className="cl-grid">
            <LayoutGrid />
          </span>
          <span className="cl-ask">发消息，@ 引用，/ 命令</span>
        </div>
        <div className="cl-menu" aria-hidden="true">
          <p>在用的</p>
          <div>
            <span>
              <i>
                <Timer />
              </i>
              Schedule
            </span>
            <span>
              <i>
                <Box />
              </i>
              成果
            </span>
            <span>
              <i>
                <History />
              </i>
              外部会话
            </span>
            <span className="cl-slot">
              <i ref={slot}>
                <Waves />
              </i>
              <b>{name}</b>
            </span>
          </div>
        </div>
      </div>

      <form
        className="cl-term"
        ref={term}
        onSubmit={(e) => {
          e.preventDefault();
          touched.current = true;
          void run(draft);
        }}
      >
        <div className="cl-term-head">
          <span className="cl-lights" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>Studio — zsh</span>
          <button
            type="button"
            onClick={copy}
            aria-label={copied ? '命令已复制' : '复制创建命令'}
          >
            {copied ? <Check /> : <Copy />}
          </button>
        </div>
        <div className="cl-lines">
          <div className="cl-cmd cl-first">
            <b aria-hidden="true">❯</b> <Words text={steps[0].command} />{' '}
            <span className="cl-quoted">
              {mark}
              <label className="cl-name">
                <span aria-hidden="true">{draft || ' '}</span>
                <input
                  aria-label="插件名字"
                  value={draft}
                  maxLength={14}
                  size={1}
                  spellCheck={false}
                  autoComplete="off"
                  enterKeyHint="go"
                  onFocus={() => {
                    touched.current = true;
                  }}
                  onChange={(e) => setDraft(e.target.value)}
                />
              </label>
              {mark}
            </span>{' '}
            <Words text={steps[0].tail} />
            <button type="submit" aria-label="运行">
              <CornerDownLeft />
            </button>
          </div>
          {steps.map((step, i) => (
            <div key={step.command} data-step={i}>
              {i > 0 && (
                <p className="cl-cmd" data-on={line >= i}>
                  <b aria-hidden="true">❯</b>{' '}
                  <Words
                    text={
                      line === i ? step.command.slice(0, typed) : step.command
                    }
                  />
                </p>
              )}
              <p className="cl-out" data-on={shown > i}>
                {step.output}
                {'parcel' in step && (
                  <>
                    <span className="cl-parcel" ref={parcel}>
                      {step.parcel}
                    </span>
                    {step.rest}
                  </>
                )}
              </p>
              {i === 0 && (
                <p className="cl-out" data-on={shown > 0}>
                  # 按手册装好 SDK，再试跑
                </p>
              )}
            </div>
          ))}
        </div>
      </form>

      <div className="cl-flyer" ref={flyer} aria-hidden="true">
        <Waves />
      </div>
      <output className="sr-only">
        {seat === 'open' ? `「${name}」已装进工作台` : ''}
      </output>
      <span className="mx-sample">示意</span>
      <noscript>
        <style>{`.cl-stage [data-on=false]{visibility:visible!important}.cl-stage .cl-page,.cl-stage .cl-tab-new{opacity:1!important;visibility:visible!important}.cl-stage .cl-home{display:none}`}</style>
      </noscript>
    </section>
  );
}
