'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { useEffect, useRef, type MouseEvent } from 'react';
import { footer, nav } from '../../../content/site/nav';
import pageDates from '../../../content/site/page-dates.json';
import { ACCOUNT, CONTACT, GITHUB, HOME, LOGIN, PRIVACY } from '../routes';
import { isUnder, pageLinks, productLinks, resourceLinks } from './links';
import './footer.css';

/** 本页最近修改：取 content/site/page-dates.json（npm run dates 按 Git 记录生成） */
function lastModified(path: string) {
  const dates = pageDates as Record<string, string>;
  if (dates[path]) return dates[path];
  const parent = Object.keys(dates)
    .filter((key) => key.endsWith('/*') && path.startsWith(key.slice(0, -1)))
    .sort((a, b) => b.length - a.length)[0];
  return parent ? dates[parent] : dates['*'];
}

/**
 * 页尾分三档，短页不放大字：默认完整；short 去掉大字；line 只留一条。
 * 地址看不出来的两种情况由 footer.css 用 :has() 认：404（.m-notfound）只留一条，
 * 账号页登录以后（.m-account-foot）从一条回到 short。都是样式，不量高度，不会跳。
 */
const sizeOf = (path: string) => {
  if (isUnder(path, CONTACT)) return 'short';
  if (isUnder(path, LOGIN) || isUnder(path, ACCOUNT)) return 'line';
  return undefined;
};

const columns = [
  { title: nav.products, links: productLinks },
  { title: nav.resources, links: resourceLinks, quick: true },
  { title: footer.columns.studio, links: pageLinks },
];

/** 大字第一次进入视口时升起一次；进来时已经看得见就不动 */
function useRise() {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const mark = ref.current;
    if (!mark || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          mark.dataset.rise = 'wait';
          return;
        }
        if (mark.dataset.rise) mark.dataset.rise = 'in';
        seen.disconnect();
      },
      { threshold: 0.3 },
    );
    seen.observe(mark);
    return () => {
      seen.disconnect();
      delete mark.dataset.rise;
    };
  }, []);
  return ref;
}

/** 平滑回到顶部，键盘焦点也交回页面开头。没有脚本时就是正文开头的锚点 */
function toTop(event: MouseEvent) {
  event.preventDefault();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: still ? 'instant' : 'smooth' });
  document
    .querySelector<HTMLElement>('.m-logo')
    ?.focus({ preventScroll: true });
}

export function Footer() {
  const path = usePathname() ?? '/';
  const date = lastModified(path);
  const mark = useRise();
  return (
    <footer
      className="m-footer"
      data-home={path === '/' || undefined}
      data-size={sizeOf(path)}
    >
      <div className="m-footer-in">
        <div className="m-footer-top">
          <div className="m-footer-lead">
            <Link
              href={HOME}
              className="m-footer-brand"
              aria-label={nav.home}
              lang="en"
            >
              Molis AI
            </Link>
            <p>{footer.vision}</p>
          </div>
          <nav className="m-footer-cols" aria-label="页尾导航">
            {columns.map(({ title, links, quick }) => (
              <div key={title}>
                <h2>{title}</h2>
                <ul>
                  {links.map(({ href, label }) => (
                    <li key={href} data-quick={quick}>
                      <Link href={href}>{label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div>
              <h2>{footer.columns.elsewhere}</h2>
              <ul>
                <li data-quick>
                  <Link href={CONTACT}>{nav.chat}</Link>
                </li>
                <li>
                  <Link href={ACCOUNT}>{nav.account}</Link>
                </li>
                <li data-quick>
                  <Link href={PRIVACY}>{footer.privacy}</Link>
                </li>
                <li data-quick>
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
          <a className="m-footer-up" href="#main" onClick={toTop}>
            {footer.top}
            <span>
              <ArrowUp size={14} strokeWidth={1.8} aria-hidden="true" />
            </span>
          </a>
        </div>
      </div>
      <Link
        ref={mark}
        href={HOME}
        className="m-footer-mark"
        aria-label={nav.home}
        lang="en"
      >
        Molis AI
      </Link>
    </footer>
  );
}
