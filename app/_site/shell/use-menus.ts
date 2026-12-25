import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

// 顶栏的开合手感：一颗滑块、一块会移动变形的面板、手机菜单与账号菜单的收起。
// 结构仍是原生 details，脚本没来也能点开；脚本来了以后接管「只开一个」和收起前的淡出。
// 位置只写进 CSS 变量，时长和曲线都在 shell.css，这里只有下面几个延迟（毫秒）。
const HOVER_OPEN = 90; // 指针停在触发项上多久才打开
const LEAVE_CLOSE = 180; // 离开触发项和面板多久才收起
const GLIDE_REST = 120; // 离开导航多久滑块才归位
const JUST_OPENED = 400; // 悬停刚打开就点了一下：这一下不算关闭
const PANEL_FADE = 160; // 面板淡出以后再真正收起 details
const SHEET_FADE = 200;
const EDGE = 24; // 面板离屏幕两边至少留多少

type Via = 'hover' | 'press' | 'key';

const summaryOf = (node: Element) => node.querySelector('summary')!;
const plain = (event: MouseEvent) =>
  !event.button &&
  !event.metaKey &&
  !event.ctrlKey &&
  !event.shiftKey &&
  !event.altKey;

function attach(header: HTMLElement) {
  const nav = header.querySelector<HTMLElement>('.m-nav')!;
  const glide = nav.querySelector<HTMLElement>('.m-nav-glide')!;
  const surface = nav.querySelector<HTMLElement>('.m-nav-surface')!;
  const sheet = header.querySelector<HTMLDetailsElement>('.m-menu')!;
  const drops = Array.from(
    nav.querySelectorAll<HTMLDetailsElement>('.m-drop'),
  );
  const stops = Array.from(
    nav.querySelectorAll<HTMLElement>(':scope > a, .m-drop > summary'),
  );
  const panelOf = (drop: Element) =>
    drop.querySelector<HTMLElement>('.m-drop-panel')!;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 961px)');

  const abort = new AbortController();
  const { signal } = abort;
  const timers = new Map<unknown, number>();
  const cancel = (key: unknown) => {
    window.clearTimeout(timers.get(key));
    timers.delete(key);
  };
  const later = (key: unknown, ms: number, run: () => void) => {
    cancel(key);
    timers.set(
      key,
      window.setTimeout(() => {
        timers.delete(key);
        run();
      }, ms),
    );
  };

  let open: HTMLDetailsElement | null = null;
  let openedAt = 0;
  let openedVia: Via = 'press';

  /* ---------- 滑块 ---------- */
  function glideTo(stop: HTMLElement) {
    cancel('rest');
    const from = nav.getBoundingClientRect();
    const box = stop.getBoundingClientRect();
    // 从隐藏里出现：直接落在这一项上，只淡入，不从上次的位置飞过来
    const fresh = !glide.hasAttribute('data-on');
    if (fresh) glide.setAttribute('data-jump', '');
    glide.style.setProperty('--gx', `${box.left - from.left}px`);
    glide.style.setProperty('--gw', `${box.width}px`);
    if (fresh) {
      void glide.offsetWidth;
      glide.removeAttribute('data-jump');
    }
    glide.setAttribute('data-on', '');
  }
  /** 归位：有面板开着就停在它的触发项上，其次键盘焦点，其次指针底下那一项，都没有就淡出 */
  function rest() {
    later('rest', GLIDE_REST, () => {
      const stop = open
        ? summaryOf(open)
        : (stops.find((item) => item.matches(':focus-visible')) ??
          stops.find((item) => item.matches(':hover')));
      if (stop) glideTo(stop);
      else glide.removeAttribute('data-on');
    });
  }

  /* ---------- 共用的面板 ---------- */
  function place(drop: HTMLDetailsElement) {
    const panel = panelOf(drop);
    const from = nav.getBoundingClientRect();
    const box = drop.getBoundingClientRect();
    const center = box.left + box.width / 2;
    const width = panel.offsetWidth;
    const anchor = Number(panel.dataset.anchor ?? 0.5);
    const room = document.documentElement.clientWidth - width - EDGE;
    const left = Math.max(EDGE, Math.min(room, center - width * anchor));
    const vars = {
      '--sx': left - from.left,
      '--sy': box.top - from.top + panel.offsetTop,
      '--sw': width,
      '--sh': panel.offsetHeight,
      '--nx': center - left,
    };
    panel.style.left = `${left - box.left}px`;
    for (const [name, value] of Object.entries(vars))
      surface.style.setProperty(name, `${value}px`);
  }
  function show(drop: HTMLDetailsElement, via: Via) {
    cancel('open');
    cancel('close');
    if (open === drop) return;
    const last = open;
    const panel = panelOf(drop);
    const onward = last ? drops.indexOf(drop) > drops.indexOf(last) : false;
    open = drop;
    openedAt = performance.now();
    openedVia = via;
    cancel(drop);
    drop.open = true;
    drop.removeAttribute('data-away');
    panel.dataset.from = last ? (onward ? 'right' : 'left') : '';
    place(drop);
    if (last) {
      panelOf(last).dataset.from = onward ? 'left' : 'right';
      leave(last);
    }
    // 先让起点落定，再开始过渡
    void surface.offsetWidth;
    surface.setAttribute('data-open', '');
    panel.setAttribute('data-active', '');
    panel.dataset.from = '';
    glideTo(summaryOf(drop));
  }
  /** 旧内容先淡出，再收起 details */
  function leave(drop: HTMLDetailsElement) {
    panelOf(drop).removeAttribute('data-active');
    drop.setAttribute('data-away', '');
    later(drop, still.matches ? 0 : PANEL_FADE, () => {
      if (open !== drop) drop.open = false;
      drop.removeAttribute('data-away');
    });
  }
  function hide(giveBack = false) {
    cancel('open');
    cancel('close');
    if (!open) return;
    const drop = open;
    open = null;
    surface.removeAttribute('data-open');
    if (giveBack) summaryOf(drop).focus();
    leave(drop);
    rest();
  }

  /* ---------- 手机菜单、账号菜单：各自收起，也先淡出 ---------- */
  function shut(details: HTMLDetailsElement, now = false) {
    if (!details.open) return;
    const finish = () => {
      details.open = false;
      details.removeAttribute('data-away');
    };
    // 菜单收起以后焦点不能留在看不见的链接上
    const focused = document.activeElement;
    if (focused !== summaryOf(details) && details.contains(focused))
      summaryOf(details).focus({ preventScroll: true });
    if (now || still.matches) {
      cancel(details);
      finish();
      return;
    }
    details.setAttribute('data-away', '');
    later(details, details === sheet ? SHEET_FADE : PANEL_FADE, finish);
  }
  const account = () =>
    header.querySelector<HTMLDetailsElement>('.m-header-account-menu[open]');

  /* ---------- 接线 ---------- */
  for (const stop of stops) {
    stop.addEventListener(
      'pointerenter',
      (event) => {
        if (event.pointerType !== 'touch') glideTo(stop);
      },
      { signal },
    );
    stop.addEventListener(
      'focus',
      () => {
        if (stop.matches(':focus-visible')) glideTo(stop);
      },
      { signal },
    );
    stop.addEventListener('blur', rest, { signal });
  }
  nav.addEventListener('pointerleave', rest, { signal });

  for (const drop of drops) {
    const summary = summaryOf(drop);
    summary.addEventListener(
      'click',
      (event) => {
        event.preventDefault();
        if (open !== drop) {
          show(drop, event.detail ? 'press' : 'key');
          return;
        }
        const settling =
          openedVia === 'hover' && performance.now() - openedAt < JUST_OPENED;
        if (!settling) hide();
      },
      { signal },
    );
    summary.addEventListener(
      'pointerenter',
      (event) => {
        if (event.pointerType !== 'mouse') return;
        cancel('close');
        later('open', open ? 0 : HOVER_OPEN, () => show(drop, 'hover'));
      },
      { signal },
    );
    drop.addEventListener(
      'pointerenter',
      () => {
        if (open === drop) cancel('close');
      },
      { signal },
    );
    drop.addEventListener(
      'pointerleave',
      (event) => {
        if (event.pointerType !== 'mouse') return;
        cancel('open');
        if (open) later('close', LEAVE_CLOSE, () => hide());
      },
      { signal },
    );
    drop.addEventListener(
      'keydown',
      (event) => {
        const focused = document.activeElement as HTMLElement;
        const rows = Array.from(
          panelOf(drop).querySelectorAll<HTMLElement>('[data-row]'),
        );
        const at = rows.findIndex((row) => row.contains(focused));
        const chips = Array.from(
          focused
            .closest('[data-chips]')
            ?.querySelectorAll<HTMLElement>('a') ?? [],
        );
        const go = (index: number) => {
          const row = rows[(index + rows.length) % rows.length];
          (row.matches('a') ? row : row.querySelector('a'))?.focus();
        };
        const side = event.key === 'ArrowRight' ? 1 : -1;
        if (event.key === 'ArrowDown') {
          show(drop, 'key');
          go(at + 1);
        } else if (event.key === 'ArrowUp' && open === drop) {
          if (at > 0) go(at - 1);
          else if (at === 0) summary.focus();
          else go(-1);
        } else if (event.key === 'Home' && at >= 0) go(0);
        else if (event.key === 'End' && at >= 0) go(-1);
        else if (
          (event.key === 'ArrowRight' || event.key === 'ArrowLeft') &&
          open === drop
        ) {
          if (chips.length) {
            const next = chips.indexOf(focused) + side;
            chips[(next + chips.length) % chips.length].focus();
          } else {
            const next =
              drops[
                (drops.indexOf(drop) + side + drops.length) % drops.length
              ];
            show(next, 'key');
            (at >= 0
              ? panelOf(next).querySelector<HTMLElement>('a')
              : summaryOf(next)
            )?.focus();
          }
        } else return;
        event.preventDefault();
      },
      { signal },
    );
  }

  sheet.querySelector('summary')!.addEventListener(
    'click',
    (event) => {
      if (!sheet.open) return;
      event.preventDefault();
      // 正在收回时又点了一下：改成留下
      if (sheet.hasAttribute('data-away')) {
        cancel(sheet);
        sheet.removeAttribute('data-away');
      } else shut(sheet);
    },
    { signal },
  );
  header.addEventListener(
    'click',
    (event) => {
      const link = (event.target as Element).closest('a');
      if (!link || !plain(event)) return;
      hide();
      const menu = account();
      if (menu) shut(menu);
      if (sheet.contains(link)) shut(sheet, true);
    },
    { signal },
  );
  document.addEventListener(
    'pointerdown',
    (event) => {
      const target = event.target as Element;
      if (open && !target.closest('.m-drop')) hide();
      const menu = account();
      if (menu && !menu.contains(target)) shut(menu);
    },
    { signal },
  );
  document.addEventListener(
    'focusin',
    (event) => {
      const target = event.target as Element;
      if (open && !target.closest('.m-drop')) hide();
      const menu = account();
      if (menu && !menu.contains(target)) shut(menu);
      if (sheet.open && !header.contains(target)) shut(sheet, true);
    },
    { signal },
  );
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape' || header.querySelector('dialog[open]'))
        return;
      const menu = account();
      if (open) hide(true);
      else if (menu) {
        shut(menu);
        summaryOf(menu).focus();
      } else if (sheet.open) {
        shut(sheet);
        summaryOf(sheet).focus();
      }
    },
    { signal },
  );
  // 窗口变宽变窄、字体晚到，触发项都会挪动，开着的面板跟过去
  const follow = () => {
    if (!open) return;
    place(open);
    glideTo(summaryOf(open));
  };
  window.addEventListener('resize', follow, { signal });
  document.fonts.addEventListener('loadingdone', follow, { signal });
  wide.addEventListener(
    'change',
    () => {
      hide();
      shut(sheet, true);
    },
    { signal },
  );

  // 接管「只开一个」。脚本到之前就被点开的那个留着，连一下闪动也不要
  const early = drops.find((drop) => drop.open);
  for (const drop of drops) drop.removeAttribute('name');
  nav.setAttribute('data-ready', '');
  if (early) {
    nav.setAttribute('data-still', '');
    show(early, 'press');
    void surface.offsetWidth;
    nav.removeAttribute('data-still');
  }

  return {
    /** 换页以后：全部收起，滑块归位 */
    settle() {
      hide();
      const menu = account();
      if (menu) shut(menu);
      shut(sheet, true);
      rest();
    },
    detach() {
      abort.abort();
      for (const timer of timers.values()) window.clearTimeout(timer);
      timers.clear();
      for (const drop of drops) drop.setAttribute('name', 'site-menu');
      nav.removeAttribute('data-ready');
    },
  };
}

export function useMenus(root: RefObject<HTMLElement | null>, path: string) {
  const menus = useRef<ReturnType<typeof attach> | null>(null);
  const shown = useRef(path);
  useLayoutEffect(() => {
    if (!root.current) return;
    const attached = attach(root.current);
    menus.current = attached;
    return () => {
      menus.current = null;
      attached.detach();
    };
  }, [root]);
  // 只在真的换了页时收起；首次挂载不动，页面刚加载时点开的下拉不会自己合上
  useEffect(() => {
    if (shown.current === path) return;
    shown.current = path;
    menus.current?.settle();
  }, [path]);
}
