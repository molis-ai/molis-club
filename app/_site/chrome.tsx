'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  FileClock,
  Menu,
  MessagesSquare,
  Monitor,
  PanelsTopLeft,
  ScanLine,
  Terminal,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { footer, nav } from '../../content/site/nav';
import { catalog, type CatalogId } from '../../content/site/catalog';
import { HeaderAccount } from './header-account';
import { BrandLogo } from './brand-icons';
import pageDates from '../../content/site/page-dates.json';
import {
  ABOUT,
  ACCOUNT,
  ALONG,
  CHANGELOG,
  COMMUNITY,
  CONTACT,
  DOCS,
  ENTERPRISE,
  ESSAYS,
  GITHUB,
  HARNESS,
  HOME,
  METHODS,
  PRICING,
  PRIVACY,
  catalogHref,
} from './routes';

const productIcons: Record<CatalogId, LucideIcon> = {
  work: Monitor,
  cli: Terminal,
  'molis-link': PanelsTopLeft,
  'drop-agent': ScanLine,
};

const productLinks = catalog.map(({ id, name }) => ({
  label: name,
  href: catalogHref[id],
  icon: productIcons[id],
}));
const resourceLinks = [
  { label: nav.changelog, href: CHANGELOG, icon: FileClock },
  { label: nav.docs, href: DOCS, icon: BookOpen },
  { label: nav.aboutUs, href: ABOUT, icon: Users },
  { label: nav.community, href: COMMUNITY, icon: MessagesSquare },
];
const studioLinks = [
  { label: nav.enterprise, href: ENTERPRISE },
  { label: nav.pricing, href: PRICING },
  { label: nav.harness, href: HARNESS },
  { label: nav.aboutItems.essays, href: ESSAYS },
  { label: nav.aboutItems.along, href: ALONG },
];

const isUnder = (path: string, href: string) =>
  href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`);

// 两个入口和窄屏都使用原生 details，脚本加载之前也能选择页面。
function Dropdown({
  label,
  links,
  path,
}: {
  label: string;
  links: { href: string; label: string; icon: LucideIcon }[];
  path: string;
}) {
  return (
    <details
      className="m-drop"
      name="site-menu"
      data-current={links.some(({ href }) => isUnder(path, href)) || undefined}
    >
      <summary>
        {label}
        <ChevronDown size={14} aria-hidden="true" />
      </summary>
      <div className="m-drop-panel">
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isUnder(path, href) ? 'page' : undefined}
          >
            <Icon size={17} strokeWidth={1.55} aria-hidden="true" />
            {label}
          </Link>
        ))}
      </div>
    </details>
  );
}

function useCloseDetails(path: string) {
  const ref = useRef<HTMLElement>(null);
  // 换页时收起
  useEffect(() => {
    ref.current
      ?.querySelectorAll('details[open]')
      .forEach((node) => node.removeAttribute('open'));
  }, [path]);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const close = (except?: Element | null) =>
      root.querySelectorAll('details[open]').forEach((node) => {
        if (node !== except) node.removeAttribute('open');
      });
    const onPointer = (event: PointerEvent) => {
      const inside = (event.target as Element | null)?.closest('details');
      close(inside && root.contains(inside) ? inside : null);
    };
    const onFollow = (event: MouseEvent) => {
      if ((event.target as Element)?.closest('a')) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const open = root.querySelector<HTMLDetailsElement>('details[open]');
      if (!open) return;
      open.removeAttribute('open');
      open.querySelector('summary')?.focus();
    };
    // 键盘焦点离开下拉时收起
    const onFocus = (event: FocusEvent) => {
      const inside = (event.target as Element | null)?.closest('details');
      close(inside);
    };
    root.addEventListener('click', onFollow);
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocus);
    return () => {
      root.removeEventListener('click', onFollow);
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocus);
    };
  }, []);
  return ref;
}

// Vinext 换页时可能沿用原滚动位置，长页跳到 /work 就会直接落到后面的场景。
// 只处理新路径。浏览器前进、后退以及带锚点的链接保留各自的位置。
function usePageStart(path: string) {
  const destination = useRef<string | null>(null);
  useEffect(() => {
    const follow = (event: MouseEvent) => {
      if (
        event.button ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const a = (event.target as Element)?.closest<HTMLAnchorElement>(
        'a[href]',
      );
      destination.current =
        a &&
        a.origin === location.origin &&
        a.pathname !== location.pathname &&
        !a.hash &&
        !a.target &&
        !a.hasAttribute('download')
          ? a.pathname
          : null;
    };
    const clear = () => {
      destination.current = null;
    };
    document.addEventListener('click', follow, true);
    window.addEventListener('popstate', clear);
    return () => {
      document.removeEventListener('click', follow, true);
      window.removeEventListener('popstate', clear);
    };
  }, []);
  useLayoutEffect(() => {
    if (destination.current === path) {
      destination.current = null;
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [path]);
}

type Tone = 'film' | 'light' | 'paper';
/** 首屏是满幅照片的页：服务端渲染时就按压在照片上画（没有 JS 时也是这个样子） */
const topTone: Record<string, Tone> = {
  '/': 'film',
  '/login': 'film',
  // 「关于」第二版首屏是压暗的白展厅，白字（负责人 2026-10-19）
  [ABOUT]: 'film',
};

/** 顶栏下面压着的是画面还是纸：读顶栏中线下方最近的 [data-tone] */
function useTone(path: string) {
  const [tone, setTone] = useState<Tone>(topTone[path] ?? 'paper');
  const [scrolled, setScrolled] = useState(false);
  useLayoutEffect(() => {
    let frame = 0;
    let trail = 0;
    let lastHitAt = 0;
    const read = (force = false) => {
      frame = 0;
      const y = window.scrollY;
      setScrolled(y > 8);
      const now = performance.now();
      if (!force && now - lastHitAt < 96) {
        if (!trail) {
          trail = window.setTimeout(() => {
            trail = 0;
            read(true);
          }, 110);
        }
        return;
      }
      lastHitAt = now;
      const under = document
        .elementsFromPoint(window.innerWidth / 2, 40)
        .map((node) => node.closest('[data-tone]'))
        .find(Boolean);
      const next = under?.getAttribute('data-tone');
      setTone(next === 'film' || next === 'light' ? next : 'paper');
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(() => read(false));
    };
    const refreshNow = () => {
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      read(true);
    };
    read(true);
    // 刷新后浏览器会恢复滚动位置，稍后再读一次
    const again = window.setTimeout(refreshNow, 150);
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', refreshNow);
    window.addEventListener('m-tone-refresh', refreshNow);
    return () => {
      window.clearTimeout(again);
      if (trail) window.clearTimeout(trail);
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', refreshNow);
      window.removeEventListener('m-tone-refresh', refreshNow);
    };
  }, [path]);
  return { tone, scrolled };
}

export function Header() {
  const path = usePathname() ?? '/';
  const router = useRouter();
  const accountHref =
    path === ACCOUNT
      ? ACCOUNT
      : `${ACCOUNT}?returnTo=${encodeURIComponent(path)}`;
  const openAccount = (event: { preventDefault(): void }) => {
    if (path === ACCOUNT) return;
    event.preventDefault();
    const { pathname, search, hash } = window.location;
    router.push(
      `${ACCOUNT}?returnTo=${encodeURIComponent(pathname + search + hash)}`,
    );
  };
  usePageStart(path);
  const ref = useCloseDetails(path);
  const { tone, scrolled } = useTone(path);
  const pageLink = (href: string, label: string) => (
    <Link
      key={href}
      href={href}
      aria-current={isUnder(path, href) ? 'page' : undefined}
    >
      {label}
    </Link>
  );
  return (
    <header
      ref={ref}
      className={`m-header${scrolled ? ' is-scrolled' : ''}`}
      data-over={tone}
    >
      <Link href="/" className="m-logo" aria-label={nav.home}>
        <BrandLogo size={30} />
        <span lang="en">Molis AI</span>
      </Link>
      <nav className="m-nav" aria-label="主导航">
        {pageLink(HOME, nav.index)}
        <Dropdown label={nav.products} links={productLinks} path={path} />
        {pageLink(ENTERPRISE, nav.enterprise)}
        {pageLink(PRICING, nav.pricing)}
        <Dropdown label={nav.resources} links={resourceLinks} path={path} />
        {pageLink(HARNESS, nav.harness)}
      </nav>
      <div className="m-head-end">
        <HeaderAccount path={path} />
        <Link
          className="m-btn m-chat"
          href={CONTACT}
          aria-current={isUnder(path, CONTACT) ? 'page' : undefined}
        >
          {nav.chat}
        </Link>
        <details className="m-menu">
          <summary aria-label={nav.menu}>
            <Menu size={20} aria-hidden="true" />
            <X size={20} aria-hidden="true" />
          </summary>
          <nav className="m-menu-sheet" aria-label="移动导航">
            {pageLink(HOME, nav.index)}
            <div className="m-menu-group">
              <h2>{nav.products}</h2>
              <div>
                {productLinks.map(({ href, label }) => pageLink(href, label))}
              </div>
            </div>
            {pageLink(ENTERPRISE, nav.enterprise)}
            {pageLink(PRICING, nav.pricing)}
            <div className="m-menu-group">
              <h2>{nav.resources}</h2>
              <div>
                {resourceLinks.map(({ href, label }) => pageLink(href, label))}
              </div>
            </div>
            {pageLink(HARNESS, nav.harness)}
            <Link href={accountHref} onNavigate={openAccount}>
              {nav.account}
            </Link>
          </nav>
        </details>
      </div>
    </header>
  );
}

/** 本页最近修改：取 content/site/page-dates.json（npm run dates 按 Git 记录生成） */
function lastModified(path: string) {
  const dates = pageDates as Record<string, string>;
  if (dates[path]) return dates[path];
  const parent = Object.keys(dates)
    .filter((key) => key.endsWith('/*') && path.startsWith(key.slice(0, -1)))
    .sort((a, b) => b.length - a.length)[0];
  return parent ? dates[parent] : dates['*'];
}

export function Footer() {
  const path = usePathname() ?? '/';
  const date = lastModified(path);
  return (
    <footer className="m-footer" data-home={path === '/' || undefined}>
      <div className="m-wrap">
        <div className="m-footer-top">
          <div className="m-footer-lead">
            <Link href="/" className="m-footer-brand" aria-label={nav.home}>
              <span className="m-footer-mark" lang="en">
                Molis AI
              </span>
            </Link>
            <p>
              <span className="m-phrase">技术，回到人的尺度。</span>
            </p>
          </div>
          <nav className="m-footer-cols" aria-label="页尾导航">
            {[
              { title: nav.products, links: productLinks },
              {
                title: nav.resources,
                links: [
                  ...resourceLinks,
                  { label: footer.methods, href: METHODS },
                ],
              },
              { title: footer.columns.studio, links: studioLinks },
            ].map(({ title, links }) => (
              <div key={title}>
                <h2>{title}</h2>
                <ul>
                  {links.map(({ href, label }) => (
                    <li key={href}>
                      <Link href={href}>{label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div>
              <h2>{footer.columns.elsewhere}</h2>
              <ul>
                <li>
                  <Link href={CONTACT}>{nav.chat}</Link>
                </li>
                <li>
                  <Link href={ACCOUNT}>{nav.account}</Link>
                </li>
                <li>
                  <Link href={PRIVACY}>{footer.privacy}</Link>
                </li>
                <li>
                  <a href={GITHUB} target="_blank" rel="noreferrer">
                    {footer.github}
                    <ArrowUpRight size={12} aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </div>
          </nav>
        </div>
        <div className="m-footer-base">
          {date ? (
            <p>
              {footer.updated}：<time dateTime={date}>{date}</time>
            </p>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
