'use client';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  letter,
  toolBar,
  toolErrand,
  toolGoods,
  toolMark,
  translationOf,
} from '../../../content/site/tool';
import { contactHref } from '../../_site/routes';
import { easels, type Box } from './easel';
import { advance, enough, jump, setCorners, spring } from './frame';
import { Glyph, type GlyphName } from './glyph';
import { Goods, localPath, sketched, type GoodsAct } from './goods';
import { pickedOf, pieceOf, targetAt, type Target } from './reach';
import { csv, evaluate, fileSize, sheet, tally, tidy } from './sense';
import { remember, useStore } from './store';

// 整页只有一个 Molis Tool。停在标题、信、表格、画里的东西上，取景框扣住它，动作条长在旁边。
// 先判断不出现：划得快、正在打字、正在拖选、停在没有东西的地方，都不出来。Esc 或 × 收起。
// 访客选中的内容只在这一页的内存里，不发出去。

type Act =
  | GoodsAct
  | Extract<GlyphName, 'translate' | 'tally' | 'tidy' | 'calc'>;
type Card = {
  act: Act;
  path: string;
  text?: string;
  rows?: [string, string | number][];
  image?: { url: string; note: string };
  file?: { name: string; url: string };
  sketch?: boolean;
  /** 桌上那几样东西：卡片里是能动手的 */
  goods?: GoodsAct;
  next?: Act[];
};
type View = { target: Target; cards: Card[]; at: number };

/** 换一样东西，换一组动作 */
const goodsActs: Record<keyof typeof toolGoods, Act[]> = {
  4: ['decide', 'translate', 'tally'],
  5: ['crop', 'convert', 'compress'],
  6: ['sum', 'chart', 'csv'],
  7: ['clip'],
  12: ['watch'],
};
/** 桌上那封信里写的，就是全页那封 */
const letterText = [
  letter.hello[0],
  ...letter.paragraphs.flatMap((lines) => lines.map(([en]) => en)),
  ...letter.rows.map((row) => `${row.en} ${row.pots}`),
  letter.closing[0],
].join(' ');
const isWords = (act: Act) =>
  act === 'translate' || act === 'tally' || act === 'tidy';

const actsFor = (target: Target, calc: boolean): Act[] => {
  if (target.kind === 'piece')
    return target.goods
      ? goodsActs[target.id as keyof typeof toolGoods]
      : ['crop', 'compress'];
  if (target.kind === 'table') return ['sum'];
  if (target.follow) return ['watch'];
  const acts: Act[] = [];
  if (calc && target.sum) acts.push('calc');
  if (tidy(target.text) !== target.text) acts.push('tidy');
  if (translationOf(target.text)) acts.push('translate');
  return [...acts, 'tally'];
};

async function perform(act: Act, target: Target): Promise<Card> {
  const { actions } = toolBar;
  const path = `${target.kind === 'piece' && !target.goods ? `${toolBar.original} › ${target.name}` : target.label} › ${actions[act]}`;
  if (target.kind === 'piece' && target.goods && !isWords(act)) {
    const goods = act as GoodsAct;
    return {
      act,
      path: path + localPath(goods),
      goods,
      sketch: sketched.includes(goods),
    };
  }
  if (target.kind === 'piece' && !target.goods) {
    await target.easel.ripen(target.id);
    const png = await target.easel.take(target.box);
    if (act === 'crop')
      return {
        act,
        path,
        image: {
          url: png.url,
          note: `${png.width} × ${png.height} · ${fileSize(png.blob.size)}`,
        },
        file: { name: `${target.name}.png`, url: png.url },
        next: ['compress'],
      };
    const jpg = await target.easel.take(target.box, 'image/jpeg', 0.72);
    URL.revokeObjectURL(png.url);
    return {
      act,
      path,
      image: {
        url: jpg.url,
        note: `${jpg.width} × ${jpg.height} · ${fileSize(png.blob.size)} → ${fileSize(jpg.blob.size)}`,
      },
      file: { name: `${target.name}.jpg`, url: jpg.url },
    };
  }
  if (target.kind === 'table') {
    // 信是英文的，表里的名字也照原样
    const { lines, pots, sum } = sheet(
      letter.rows.map((row) => ({ ...row, zh: row.en })),
    );
    const table = [
      toolErrand.columns,
      ...lines.map((line) => [line.name, line.pots, line.price, line.sum]),
      [toolErrand.total, pots, '', sum],
    ];
    const url = URL.createObjectURL(
      new Blob(['﻿', csv(table)], { type: 'text/csv' }),
    );
    return {
      act,
      path: `${path} · ${toolMark.local}`,
      rows: [
        ...lines.map((line): [string, string] => [
          `${line.name} · ${line.pots} × ${line.price}`,
          line.sum,
        ]),
        [`${toolErrand.total} · ${pots}`, sum],
      ],
      file: { name: toolErrand.csvName, url },
    };
  }
  const text = target.kind === 'text' ? target.text : letterText;
  if (act === 'calc' && target.kind === 'text')
    return {
      act,
      path: `${path} · ${toolMark.local}`,
      rows: [[target.sum, evaluate(target.sum)]],
    };
  if (act === 'tally')
    return {
      act,
      path: `${path} · ${toolMark.local}`,
      rows: tally(text).map((n, i) => [toolBar.tally[i]!, n]),
    };
  if (act === 'tidy')
    return {
      act,
      path: `${path} · ${toolMark.local}`,
      text: tidy(text),
    };
  return {
    act,
    path,
    text: translationOf(text) ?? '',
    sketch: true,
  };
}

/** 指给镜头看画里的一样东西（键盘走到时用） */
export const LOOK = 'tl-look';
export function Lens({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const place = useRef<() => void>(() => {});
  const bring = useRef<(target: Target, cards: Card[]) => void>(() => {});
  const drop = useRef<() => void>(() => {});
  const [view, setView] = useState<View | null>(null);
  const [swapped, setSwapped] = useState<{ node: Text; was: string } | null>(
    null,
  );
  const [copied, setCopied] = useState('');

  useEffect(() => {
    const host = root.current;
    const corners = frame.current;
    const bar = stack.current;
    if (!host || !corners || !bar) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const s = spring([0, 0, 0, 0]);
    let target: Target | null = null;
    let raf = 0;
    let dwell = 0;
    let later = 0;
    let leaving = 0;
    let lastFrame = 0;
    let hand = { x: 0, y: 0, at: 0, speed: 0 };
    let typed = -1e4;
    let closed = -1e4;
    let back: HTMLElement | null = null;
    let canvas: Element | null = null;
    let returning = false;
    // 有的台面上，框不收走，歇在最后看过的那样东西上
    let perch: { stage: HTMLElement; id: number; quiet: boolean } | null = null;
    // 没人动手时，框自己在桌上走一圈，动作跟着换；手一动就停
    let touring = 0;
    let settling = 0;
    let coming = 0;
    let open = false;

    const local = ([l, t, r, b]: Box): Box => {
      const o = host.getBoundingClientRect();
      return [l - o.left, t - o.top, r - o.left, b - o.top];
    };
    const tick = (now: number) => {
      raf = 0;
      const moving = advance(s, lastFrame ? now - lastFrame : 16);
      lastFrame = moving ? now : 0;
      setCorners(corners, s.now as Box);
      if (moving) raf = requestAnimationFrame(tick);
    };
    const run = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const paint = (id: number) => {
      if (target?.kind === 'piece') target.easel.look(id);
    };
    const settle = () => {
      if (!target) return;
      const at = target.rect();
      const [l, t, r, b] = local(at);
      s.to = [l, t, r, b];
      run();
      const w = bar.offsetWidth;
      const h = bar.offsetHeight;
      const wide = host.clientWidth;
      // 先放下方；下面放不下就放上方；都放不下，贴着视口底边
      const below = at[3] + 10 + h < window.innerHeight - 10;
      const above = at[1] - 10 - h > 74;
      const y = below
        ? b + 10
        : above
          ? t - 10 - h
          : b - (at[3] - window.innerHeight) - h - 14;
      bar.style.transform = `translate(${Math.round(Math.max(12, Math.min(l, wide - w - 12)))}px, ${Math.round(y)}px)`;
    };
    place.current = settle;

    const release = () => {
      open = false;
      window.clearTimeout(later);
      window.clearTimeout(leaving);
      paint(0);
      target = null;
      corners.hidden = true;
      host.removeAttribute('data-lens');
      setView(null);
    };
    const lock = (next: Target, keyboard = false, cards: Card[] = []) => {
      if (next.key === target?.key && !cards.length) return;
      const fresh = corners.hidden;
      open = cards.length > 0;
      if (next.kind === 'piece' && perch?.stage.contains(next.canvas)) {
        perch.id = next.id;
        perch.quiet = false;
      }
      window.clearTimeout(leaving);
      paint(0);
      target = next;
      const to = local(next.rect());
      if (calm) jump(s, to);
      else {
        if (fresh) {
          const o = host.getBoundingClientRect();
          // 还没动过鼠标时，从这样东西的正中间张开
          const middle = keyboard || !hand.at;
          const x = middle ? (to[0] + to[2]) / 2 : hand.x - o.left;
          const y = middle ? (to[1] + to[3]) / 2 : hand.y - o.top;
          jump(s, [x - 16, y - 16, x + 16, y + 16]);
        }
        s.to = [...to];
      }
      setCorners(corners, s.now as Box);
      corners.hidden = false;
      corners.dataset.on = next.kind;
      host.setAttribute('data-lens', '');
      run();
      paint(next.kind === 'piece' ? next.id : 0);
      setView(null);
      window.clearTimeout(later);
      later = window.setTimeout(
        () => {
          if (target === next)
            setView({ target: next, cards, at: cards.length - 1 });
        },
        calm || keyboard ? 0 : 260,
      );
    };
    /** 台面能横着推的时候，正中间是哪样东西；推不动就不管 */
    const nearest = (stage: HTMLElement) => {
      const clip = stage.querySelector('.tl-clip');
      const easel = easels.get(stage.querySelector('canvas')!);
      if (!clip || !easel || clip.scrollWidth <= clip.clientWidth + 2) return 0;
      const middle = clip.scrollLeft + clip.clientWidth / 2;
      const off = (id: string) => {
        const [l, , r] = easel.box[Number(id)] ?? [1e6, 0, 1e6];
        return Math.abs((l + r) / 2 - middle);
      };
      return Number(
        Object.keys(toolGoods).reduce((a, b) => (off(b) < off(a) ? b : a)),
      );
    };
    const rest = () => {
      window.clearTimeout(settling);
      if (!perch || perch.quiet) return;
      const canvas = perch.stage.querySelector('canvas');
      const middle = canvas && easels.has(canvas) && nearest(perch.stage);
      if (middle) perch.id = middle;
      const next = canvas && pieceOf(canvas, perch.id);
      if (next) lock(next);
      // 画还没搬上画架，等一等
      else settling = window.setTimeout(rest, 200);
    };
    const tour = () => {
      window.clearTimeout(touring);
      const round = perch?.stage.dataset.tour?.split(' ').map(Number);
      if (!round || calm) return;
      touring = window.setTimeout(() => {
        if (!perch || perch.quiet || open || nearest(perch.stage)) return;
        perch.id = round[(round.indexOf(perch.id) + 1) % round.length]!;
        rest();
        tour();
      }, 2300);
    };
    const stay = () => {
      window.clearTimeout(touring);
      if (perch) delete perch.stage.dataset.tour;
    };
    /** 手离开了：能歇着就歇着，不能就收起来 */
    const leave = () => {
      if (!perch || perch.quiet) return release();
      if (target?.kind === 'piece' && perch.stage.contains(target.canvas))
        return;
      rest();
    };
    bring.current = (kept, cards) => {
      release();
      window.clearInterval(coming);
      const [, t, , b] = kept.rect();
      window.scrollBy({
        top: (t + b) / 2 - window.innerHeight * 0.45,
        behavior: calm ? 'instant' : 'smooth',
      });
      let was = NaN;
      let tries = 0;
      // 等页面停稳、画重新搬上画架，再扣上去
      coming = window.setInterval(() => {
        const still = Math.abs(window.scrollY - was) < 1;
        was = window.scrollY;
        if (++tries > 40) window.clearInterval(coming);
        if (!still) return;
        const next =
          kept.kind === 'piece' ? pieceOf(kept.canvas, kept.id) : kept;
        if (!next) return;
        window.clearInterval(coming);
        lock(next, true, cards);
      }, 90);
    };
    const leavePaint = () => {
      if (canvas) easels.get(canvas)?.leave();
      canvas = null;
    };
    /** 还在这块东西、动作条，或者两者之间 */
    const holding = (x: number, y: number) => {
      if (!target) return false;
      let [l, t, r, b] = target.rect();
      if (bar.childElementCount) {
        const q = bar.getBoundingClientRect();
        l = Math.min(l, q.left);
        t = Math.min(t, q.top);
        r = Math.max(r, q.right);
        b = Math.max(b, q.bottom);
      }
      return x > l - 14 && x < r + 14 && y > t - 14 && y < b + 14;
    };
    const look = () => {
      const now = performance.now();
      // 刚收起、刚打过字，先不出来；手还停在那儿，过一会儿再看
      const hold = Math.max(typed + 900, closed + 700) - now;
      if (hold > 0) {
        dwell = window.setTimeout(look, hold + 20);
        return;
      }
      if (!document.getSelection()?.isCollapsed) return;
      const next = targetAt(hand.x, hand.y);
      if (next) lock(next);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const now = performance.now();
      const { clientX: x, clientY: y } = event;
      const gone = Math.hypot(x - hand.x, y - hand.y);
      hand = {
        x,
        y,
        at: now,
        speed: hand.speed * 0.6 + (0.4 * gone) / Math.max(1, now - hand.at),
      };
      const over = event.target instanceof Element ? event.target : null;
      if (gone > 2 && over && perch?.stage.contains(over)) stay();
      const easel = over && !over.closest('[data-own]') && easels.get(over);
      if (easel) {
        const r = over.getBoundingClientRect();
        canvas = over;
        easel.point(x - r.left, y - r.top);
      } else leavePaint();
      window.clearTimeout(dwell);
      if (event.buttons || over?.closest('.tl-stack')) {
        window.clearTimeout(leaving);
        return;
      }
      if (target && !holding(x, y)) {
        // 手只是路过一下，不急着收
        window.clearTimeout(leaving);
        leaving = window.setTimeout(leave, 160);
      } else window.clearTimeout(leaving);
      // 卡片开着的时候，路过别的东西不急着换
      dwell = window.setTimeout(
        look,
        open ? 420 : hand.speed > 0.9 ? 260 : 170,
      );
    };
    const onLeave = () => {
      window.clearTimeout(dwell);
      leavePaint();
    };

    // 自己选中的一段：鼠标、键盘、触屏都算
    let picking = 0;
    let byKeys = false;
    const onSelect = () => {
      window.clearTimeout(picking);
      picking = window.setTimeout(() => {
        const chosen = document.getSelection();
        if (!chosen?.rangeCount || chosen.isCollapsed) {
          if (target?.key.startsWith('picked-')) release();
          return;
        }
        const range = chosen.getRangeAt(0);
        if (!host.contains(range.commonAncestorContainer)) return;
        const next = pickedOf(range);
        if (next) lock(next, byKeys);
      }, 220);
    };
    const onKey = (event: KeyboardEvent) => {
      stay();
      const inside = bar.contains(document.activeElement);
      byKeys = event.shiftKey;
      if (event.key === 'Escape' && target) {
        if (perch) perch.quiet = true;
        release();
        closed = performance.now();
        // 焦点回到原来的地方，但不再把刚收起的又叫出来
        returning = true;
        if (inside) back?.focus();
        returning = false;
        return;
      }
      if (event.key === 'Tab' && target && !inside && !event.shiftKey) {
        const first = bar.querySelector('button');
        if (first && target.key.startsWith('picked-')) {
          event.preventDefault();
          back ??= document.activeElement as HTMLElement | null;
          first.focus();
        }
        return;
      }
      if (inside && /^Arrow(Left|Right)$/.test(event.key)) {
        const all = [...bar.querySelectorAll<HTMLElement>('button, a')];
        const i = all.indexOf(document.activeElement as HTMLElement);
        const step = event.key === 'ArrowRight' ? 1 : -1;
        all[(i + step + all.length) % all.length]?.focus();
        event.preventDefault();
        return;
      }
      const field = event.target instanceof Element && event.target;
      if (field && field.closest('input, textarea, [contenteditable]'))
        typed = performance.now();
    };

    // 触屏：按住代替停下
    let press = 0;
    const onTouch = (event: TouchEvent) => {
      stay();
      const touch = event.touches[0];
      const over = event.target;
      if (!touch || !(over instanceof HTMLCanvasElement)) return;
      if (over.closest('[data-own]')) return;
      const { clientX: x, clientY: y } = touch;
      window.clearTimeout(press);
      press = window.setTimeout(() => {
        const r = over.getBoundingClientRect();
        canvas = over;
        easels.get(over)?.point(x - r.left, y - r.top);
        hand = { x, y, at: performance.now(), speed: 0 };
        const next = targetAt(x, y);
        if (next) lock(next);
        else release();
      }, 170);
    };
    const onLift = () => {
      window.clearTimeout(press);
      leavePaint();
    };
    const onTap = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' || !target) return;
      if (!holding(event.clientX, event.clientY)) leave();
    };

    const onLook = (event: Event) => {
      const {
        canvas: on,
        id,
        enter,
      } = (event as CustomEvent).detail as {
        canvas: Element;
        id: number;
        enter: boolean;
      };
      const next = returning ? null : pieceOf(on, id);
      if (!next) return;
      const spill = next.rect()[3] + 24 - window.innerHeight;
      if (spill > 0) window.scrollBy({ top: spill, behavior: 'smooth' });
      back = document.activeElement as HTMLElement | null;
      lock(next, true);
      // 动作条要等一下才画出来，回车时等它出来再把焦点送进去
      if (enter)
        window.setTimeout(() => bar.querySelector('button')?.focus(), 40);
    };
    const onFocus = (event: FocusEvent) => {
      const to = event.target as Element;
      if (bar.contains(to) || to === back) return;
      if (back && target) release();
      back = null;
    };
    const onResize = () => release();
    // 滑走了就收起来，不留一个框在看不见的地方
    const onScroll = () => {
      if (!target) return;
      const [, top, , bottom] = target.rect();
      if (bottom < 40 || top > window.innerHeight - 10) release();
    };
    // 窄屏上桌子比舞台宽，横着推；停下来时，正中间那样东西被扣住
    let panning = 0;
    const onPan = (event: Event) => {
      const clip = event.target;
      if (!(clip instanceof HTMLElement) || !perch?.stage.contains(clip))
        return;
      if (target) release();
      window.clearTimeout(panning);
      panning = window.setTimeout(() => {
        if (perch) perch.quiet = false;
        rest();
      }, 150);
    };
    const stages = new IntersectionObserver(
      (entries) => {
        for (const { target: stage, intersectionRatio: seen } of entries) {
          if (!(stage instanceof HTMLElement)) continue;
          if (seen >= enough(stage, 0.6)) {
            if (perch?.stage === stage) continue;
            perch = { stage, id: Number(stage.dataset.rest), quiet: false };
            if (!target) rest();
            tour();
          } else if (perch?.stage === stage && seen < 0.2) {
            stage.dataset.rest = String(perch.id);
            perch = null;
            window.clearTimeout(settling);
            window.clearTimeout(touring);
            if (target?.kind === 'piece' && stage.contains(target.canvas))
              release();
          }
        }
      },
      { threshold: [0.2, 0.3, 0.4, 0.5, 0.6] },
    );
    for (const stage of host.querySelectorAll('[data-rest]'))
      stages.observe(stage);
    // 卡片里的东西长高长矮，位置跟着算
    const sizes = new ResizeObserver(settle);
    sizes.observe(bar);
    const onOpen = () => {
      open = true;
    };
    // 直接点框住的那样东西，就是点第一个动作
    const onClick = (event: MouseEvent) => {
      if (target?.kind !== 'piece' || event.target !== target.canvas) return;
      const [l, t, r, b] = target.rect();
      const { clientX: x, clientY: y } = event;
      if (x > l && x < r && y > t && y < b)
        bar.querySelector<HTMLElement>('.tl-acts button')?.click();
    };
    host.addEventListener('click', onClick);
    bar.addEventListener('click', onOpen);

    drop.current = () => {
      if (perch) perch.quiet = true;
      release();
      closed = performance.now();
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerdown', onTap, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    document.addEventListener('selectionchange', onSelect);
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocus);
    host.addEventListener('touchstart', onTouch, { passive: true });
    for (const name of ['touchmove', 'touchend', 'touchcancel'] as const)
      host.addEventListener(name, onLift, { passive: true });
    host.addEventListener(LOOK, onLook);
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { passive: true });
    host.addEventListener('scroll', onPan, { passive: true, capture: true });
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(coming);
      for (const timer of [
        dwell,
        later,
        leaving,
        picking,
        press,
        settling,
        touring,
        panning,
      ])
        window.clearTimeout(timer);
      stages.disconnect();
      sizes.disconnect();
      bar.removeEventListener('click', onOpen);
      host.removeEventListener('click', onClick);
      host.removeEventListener('scroll', onPan, { capture: true });
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerdown', onTap);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('selectionchange', onSelect);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocus);
      host.removeEventListener('touchstart', onTouch);
      for (const name of ['touchmove', 'touchend', 'touchcancel'] as const)
        host.removeEventListener(name, onLift);
      host.removeEventListener(LOOK, onLook);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useLayoutEffect(() => place.current(), [view, swapped]);

  const act = useCallback(async (name: Act, now: View) => {
    const { target } = now;
    // 停在「还没有公开提供安装包」上，关注的就是这款产品
    if (name === 'watch' && target.kind === 'text') {
      window.location.assign(contactHref('tool'));
      return;
    }
    // 同一个动作不摞第二张，翻回那一张
    const had = now.cards.findIndex((old) => old.act === name);
    if (had >= 0) {
      setView((old) => old && { ...old, at: had });
      return;
    }
    const card = await perform(name, target);
    const cards = [...now.cards, card];
    setCopied('');
    setView((old) =>
      old?.target.key === target.key
        ? { ...old, cards, at: cards.length - 1 }
        : old,
    );
    remember({
      key: `${name}-${target.key}`,
      act: name,
      title: toolBar.actions[name],
      from: target.label,
      image: card.image?.url,
      back: () => bring.current(target, cards),
    });
  }, []);
  const copy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(toolBar.copied);
    } catch {
      setCopied(toolBar.copyFailed);
    }
  }, []);
  const putBack = useCallback((target: Target, text: string) => {
    if (target.kind !== 'text' || !target.node) return;
    setSwapped({ node: target.node, was: target.node.data });
    target.node.data = text;
  }, []);
  const undo = useCallback((kept: { node: Text; was: string }) => {
    kept.node.data = kept.was;
    setSwapped(null);
  }, []);

  const { calc } = useStore();
  const card = view && view.at >= 0 ? view.cards[view.at] : undefined;
  return (
    <div ref={root} className="tl">
      {children}
      <div ref={frame} className="tl-frame" aria-hidden="true" hidden>
        <i />
        <i />
        <i />
        <i />
      </div>
      <div ref={stack} className="tl-stack">
        {view ? (
          <>
            {card ? (
              <section
                className="tl-card"
                data-act={card.act}
                aria-live="polite"
              >
                <header>
                  {view.cards.length > 1 ? (
                    <span className="tl-nav">
                      <button
                        type="button"
                        aria-label={toolBar.back}
                        disabled={!view.at}
                        onClick={() => setView({ ...view, at: view.at - 1 })}
                      >
                        <Glyph name="left" />
                      </button>
                      <button
                        type="button"
                        aria-label={toolBar.forward}
                        disabled={view.at === view.cards.length - 1}
                        onClick={() => setView({ ...view, at: view.at + 1 })}
                      >
                        <Glyph name="right" />
                      </button>
                    </span>
                  ) : null}
                  <div>
                    <b>{toolBar.actions[card.act]}</b>
                    <span className="tl-path">{card.path}</span>
                  </div>
                  {card.sketch ? <small>{toolMark.sketch}</small> : null}
                </header>
                {card.goods ? <Goods key={card.act} act={card.goods} /> : null}
                <div className="tl-body" hidden={!!card.goods}>
                  {card.text ? <p>{card.text}</p> : null}
                  {card.rows ? (
                    <table className="tl-sheet">
                      <tbody>
                        {card.rows.map(([name, value]) => (
                          <tr key={name}>
                            <th scope="row">{name}</th>
                            <td>{value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : null}
                  {card.image ? (
                    <figure>
                      <img src={card.image.url} alt={view.target.label} />
                      <figcaption>{card.image.note}</figcaption>
                    </figure>
                  ) : null}
                </div>
                {card.text || card.file || card.next ? (
                  <footer>
                    {card.next?.map((name) => (
                      <button
                        key={name}
                        type="button"
                        className="tl-next"
                        data-rec
                        onClick={() => void act(name, view)}
                      >
                        <Glyph name={name} />
                        {toolBar.actions[name]}
                      </button>
                    ))}
                    {card.text &&
                    view.target.kind === 'text' &&
                    view.target.own &&
                    view.target.node ? (
                      swapped?.node === view.target.node ? (
                        <button
                          type="button"
                          className="tl-next"
                          onClick={() => undo(swapped)}
                        >
                          <Glyph name="undo" />
                          {toolBar.undo}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="tl-next"
                          data-rec
                          onClick={() => putBack(view.target, card.text!)}
                        >
                          <Glyph name="put" />
                          {toolBar.put}
                        </button>
                      )
                    ) : null}
                    {card.text ? (
                      <button
                        type="button"
                        className="tl-take"
                        onClick={() => void copy(card.text!)}
                      >
                        {copied || toolBar.copy}
                      </button>
                    ) : null}
                    {card.file ? (
                      <a
                        className="tl-take"
                        href={card.file.url}
                        download={card.file.name}
                      >
                        {toolBar.save}
                      </a>
                    ) : null}
                  </footer>
                ) : null}
              </section>
            ) : null}
            <div className="tl-bar" role="toolbar" aria-label={toolBar.region}>
              <span className="tl-chip">
                <Glyph name="frame" />
                {view.target.label}
              </span>
              <span className="tl-acts">
                {actsFor(view.target, calc).map((name, i) => (
                  <button
                    key={name}
                    type="button"
                    data-rec={i === 0 || undefined}
                    aria-pressed={card?.act === name}
                    onClick={() => void act(name, view)}
                  >
                    <Glyph name={name} />
                    {toolBar.actions[name]}
                  </button>
                ))}
              </span>
              <button
                type="button"
                className="tl-x"
                aria-label={toolBar.close}
                onClick={() => drop.current()}
              >
                <Glyph name="close" />
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
