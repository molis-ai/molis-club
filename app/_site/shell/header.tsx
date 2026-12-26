'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import {
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { aboutPhoto, nav, showcase } from '../../../content/site/nav';
import type { CatalogId } from '../../../content/site/catalog';
import { BrandLogo } from '../brand-icons';
import { HeaderAccount, useHeaderAccount } from '../header-account';
import { ABOUT, ACCOUNT, CHANGELOG, CONTACT, DOCS, HOME, LOGIN } from '../routes';
import { ProductGlyph } from './glyphs';
import {
  currentIf,
  isUnder,
  pageLinks,
  productLinks,
  resourceLinks,
} from './links';
import { useMenus } from './use-menus';
import { usePageStart } from './use-page-start';
import { useTone } from './use-tone';
import './shell.css';

export type Latest = { date: string; title: string };

/** 产品截图：取景框由外层给，裁切来自 content/site/nav.ts 的 showcase。菜单打开时才请求 */
function Shot({
  id,
  view,
  on,
}: {
  id: CatalogId;
  view: 'panel' | 'tile';
  on?: boolean;
}) {
  const { src, width, height, panel, tile } = showcase[id];
  const crop = view === 'panel' ? panel : tile;
  return (
    <img
      src={src}
      width={width}
      height={height}
      alt=""
      loading="lazy"
      decoding="async"
      data-on={on || undefined}
      style={
        {
          '--zoom': `${crop.zoom * 100}%`,
          '--crop': `${-(crop.x ?? 0) * 100}% ${-(crop.y ?? 0) * 100}%`,
        } as CSSProperties
      }
    />
  );
}

/** 左边五件产品，右边真机截图：指到哪件换哪件 */
function Products({ path }: { path: string }) {
  const here = productLinks.find(({ href }) => isUnder(path, href))?.id;
  const [pointed, setPointed] = useState<{ path: string; id: CatalogId }>();
  const shown = pointed?.path === path ? pointed.id : (here ?? 'work');
  return (
    <div className="m-drop-panel m-nav-products" data-anchor="0.3">
      <div>
        {productLinks.map(({ id, label, href }) => {
          const point = () => setPointed({ path, id });
          return (
            <Link
              key={id}
              href={href}
              className="m-nav-row"
              data-row
              data-on={id === shown || undefined}
              aria-current={currentIf(path, href)}
              aria-describedby={`nav-say-${id}`}
              onPointerEnter={point}
              onFocus={point}
            >
              <span className="m-nav-glyph">
                <ProductGlyph id={id} />
              </span>
              <span className="m-nav-name">{label}</span>
            </Link>
          );
        })}
      </div>
      <div className="m-nav-stage" aria-hidden="true">
        <div
          className="m-nav-shot"
          data-dark={showcase[shown].dark || undefined}
        >
          {productLinks.map(({ id }) => (
            <Shot key={id} id={id} view="panel" on={id === shown} />
          ))}
        </div>
        <p className="m-nav-say">
          {productLinks.map(({ id }) => (
            <span
              key={id}
              id={`nav-say-${id}`}
              data-on={id === shown || undefined}
            >
              {showcase[id].say}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}

function Resources({ path, latest }: { path: string; latest: Latest }) {
  // 人已经在文档页时用原生锚点，手册靠 hashchange 换章
  const Jump = path === DOCS ? 'a' : Link;
  return (
    <div className="m-drop-panel m-nav-resources">
      <Link
        href={CHANGELOG}
        className="m-nav-item"
        data-row
        aria-current={currentIf(path, CHANGELOG)}
      >
        <span className="m-nav-name">{nav.changelog}</span>
        <span className="m-nav-news">
          <time dateTime={latest.date}>
            {latest.date.slice(5).replace('-', '.')}
          </time>
          <span>{latest.title}</span>
        </span>
      </Link>
      <div className="m-nav-item" data-row>
        <Link
          href={DOCS}
          className="m-nav-name m-nav-cover"
          aria-current={currentIf(path, DOCS)}
        >
          {nav.docs}
        </Link>
        <span className="m-nav-chips" data-chips>
          {productLinks
            .filter(({ id }) => showcase[id].chip)
            .map(({ id, label }) => (
              <Jump
                key={id}
                href={`${DOCS}#${id}`}
                aria-label={`${label} ${nav.docs}`}
              >
                {showcase[id].chip}
              </Jump>
            ))}
        </span>
      </div>
      <Link
        href={ABOUT}
        className="m-nav-item m-nav-about"
        data-row
        aria-current={currentIf(path, ABOUT)}
      >
        <span className="m-nav-name">{nav.aboutUs}</span>
        <img {...aboutPhoto} alt="" loading="lazy" decoding="async" />
      </Link>
    </div>
  );
}

/** 原生 details：脚本来之前也能点开，同名的同时只开一个；接管以后见 use-menus.ts */
function Drop({
  label,
  links,
  path,
  children,
}: {
  label: string;
  links: { href: string }[];
  path: string;
  children: ReactNode;
}) {
  return (
    <details
      className="m-drop"
      name="site-menu"
      data-current={links.some(({ href }) => isUnder(path, href)) || undefined}
      suppressHydrationWarning
    >
      <summary>
        {label}
        <ChevronDown size={13} strokeWidth={1.8} aria-hidden="true" />
      </summary>
      {children}
    </details>
  );
}

export function SiteHeader({ latest }: { latest: Latest }) {
  const path = usePathname() ?? '/';
  const router = useRouter();
  const account = useHeaderAccount(path);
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
  const ref = useRef<HTMLElement>(null);
  usePageStart(path);
  useMenus(ref, path);
  const { tone, scrolled } = useTone(path);
  const link = (href: string, label: string, className?: string) => (
    <Link
      key={href}
      href={href}
      className={className}
      aria-current={currentIf(path, href)}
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
      <Link href={HOME} className="m-logo" aria-label={nav.home}>
        <BrandLogo size={30} />
        <span lang="en">Molis AI</span>
      </Link>
      <nav className="m-nav" aria-label="主导航">
        <span className="m-nav-glide" aria-hidden="true" />
        <span className="m-nav-surface" aria-hidden="true" />
        {link(HOME, nav.index)}
        <Drop label={nav.products} links={productLinks} path={path}>
          <Products path={path} />
        </Drop>
        {pageLinks.map(({ href, label }) => link(href, label))}
        <Drop label={nav.resources} links={resourceLinks} path={path}>
          <Resources path={path} latest={latest} />
        </Drop>
      </nav>
      <div className="m-head-end">
        <HeaderAccount path={path} account={account} />
        {link(CONTACT, nav.chat, 'm-btn m-chat')}
        <details className="m-menu" suppressHydrationWarning>
          <summary aria-label={nav.menu}>
            <i aria-hidden="true" />
            <i aria-hidden="true" />
          </summary>
          <nav className="m-menu-sheet" aria-label="移动导航">
            <div className="m-menu-scroll">
              {link(HOME, nav.index, 'm-menu-line')}
              <h2 className="m-menu-label">{nav.products}</h2>
              <div className="m-menu-tiles">
                {productLinks.map(({ id, label, href }) => (
                  <Link
                    key={id}
                    href={href}
                    className="m-menu-tile"
                    aria-label={label}
                    aria-current={currentIf(path, href)}
                  >
                    <span
                      className="m-menu-shot"
                      data-dark={showcase[id].dark || undefined}
                    >
                      <span>
                        <Shot id={id} view="tile" />
                      </span>
                    </span>
                    <b>
                      <ProductGlyph id={id} />
                      {showcase[id].short}
                    </b>
                  </Link>
                ))}
              </div>
              {[...pageLinks, ...resourceLinks].map(({ href, label }) =>
                link(href, label, 'm-menu-line'),
              )}
            </div>
            <div className="m-menu-dock">
              {/* 没登录时就地打开登录弹窗；已经在登录页就只收起菜单 */}
              <Link
                className="m-btn m-btn-line"
                href={accountHref}
                onClick={(event) => {
                  if (account.user || event.metaKey || event.ctrlKey) return;
                  event.preventDefault();
                  if (path !== LOGIN) account.openLogin();
                }}
                onNavigate={openAccount}
              >
                {account.user ? nav.account : nav.login}
              </Link>
              {link(CONTACT, nav.chat, 'm-btn')}
            </div>
          </nav>
        </details>
      </div>
    </header>
  );
}
