'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import type { MouseEvent } from 'react';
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
 * 页尾分三档：默认采用 main 版式（左上完整 Molis AI + 口号 + 三栏目录）；
 * short 缩小左上字标与留白；line 只留一行常用去处与日期。
 * 地址看不出来的两种情况由 footer.css 用 :has() 认：404（.m-notfound）只留一条，
 * 账号页登录以后（.m-account-foot）从一条回到 short。
 */
const sizeOf = (path: string) => {
  if (isUnder(path, CONTACT)) return 'short';
  if (isUnder(path, LOGIN) || isUnder(path, ACCOUNT)) return 'line';
  return undefined;
};

const studioLinks = [
  ...pageLinks.map((item) => ({ ...item, quick: false })),
  ...resourceLinks.map((item) => ({ ...item, quick: true })),
];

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
            <div>
              <h2>{nav.products}</h2>
              <ul>
                {productLinks.map(({ href, label }) => (
                  <li key={href}>
                    <Link href={href} lang="en">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2>{footer.columns.studio}</h2>
              <ul>
                {studioLinks.map(({ href, label, quick }) => (
                  <li key={href} data-quick={quick || undefined}>
                    <Link href={href}>{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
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
    </footer>
  );
}
