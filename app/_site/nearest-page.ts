import {
  ABOUT,
  ACCOUNT,
  CHANGELOG,
  CONTACT,
  DOCS,
  DROP_AGENT,
  ENTERPRISE,
  HARNESS,
  HOME,
  LOGIN,
  MOLIS_LINK,
  MOLIS_READ,
  PRICING,
  PRIVACY,
  productHref,
} from './routes.ts';
import { catalog } from '../../content/site/catalog.ts';
import { footer, nav } from '../../content/site/nav.ts';

// 404 用：猜访客最可能想去的那一页。只比对字符，不联网，也不拿输入去拼地址；去处永远是下面这张表里的。

export type Page = { href: string; label: string };
const [work, read, link, drop, tool] = catalog.map(({ name }) => name);

// 社区不在候选里；文章与沿途并进「关于」，所以那两个地址都算作 /about
const pages: (Page & { also?: string[] })[] = [
  {
    href: productHref.work,
    label: work,
    also: ['/desktop', '/molis-work', '/cli', '/work-cli'],
  },
  { href: MOLIS_READ, label: read, also: ['/read', '/molisread'] },
  { href: MOLIS_LINK, label: link, also: ['/link'] },
  { href: DROP_AGENT, label: drop, also: ['/drop'] },
  { href: productHref.tool, label: tool, also: ['/molis-tool'] },
  { href: ENTERPRISE, label: nav.enterprise },
  { href: PRICING, label: nav.pricing, also: ['/price'] },
  { href: HARNESS, label: nav.harness, also: ['/harness'] },
  { href: DOCS, label: nav.docs, also: ['/doc', '/documentation'] },
  { href: CHANGELOG, label: nav.changelog },
  {
    href: ABOUT,
    label: nav.aboutUs,
    also: ['/essays', '/along-the-way', '/team'],
  },
  { href: CONTACT, label: nav.chat },
  { href: LOGIN, label: nav.login },
  { href: ACCOUNT, label: nav.account },
  { href: PRIVACY, label: footer.privacy },
];
const page = (href: string): Page => {
  const { label } = pages.find((item) => item.href === href)!;
  return { href, label };
};
export const fixedPages: Page[] = [
  page(DOCS),
  page(CHANGELOG),
  { href: HOME, label: '回到首页' },
];

export type Mark = { text: string; odd: boolean };

/** 编辑距离，外加两边各有哪些字符对不上 */
function compare(from: string[], to: string[]) {
  const d = Array.from({ length: from.length + 1 }, () =>
    Array.from({ length: to.length + 1 }, () => 0),
  );
  for (let i = 0; i <= from.length; i++)
    for (let j = 0; j <= to.length; j++)
      d[i][j] =
        !i || !j
          ? i + j
          : Math.min(
              d[i - 1][j] + 1,
              d[i][j - 1] + 1,
              d[i - 1][j - 1] + (from[i - 1] === to[j - 1] ? 0 : 1),
            );
  const oddFrom = new Set<number>();
  const oddTo = new Set<number>();
  let i = from.length;
  let j = to.length;
  while (i || j) {
    const same = i && j && from[i - 1] === to[j - 1];
    if (i && j && d[i][j] === d[i - 1][j - 1] + (same ? 0 : 1)) {
      i--;
      j--;
      if (!same) {
        oddFrom.add(i);
        oddTo.add(j);
      }
    } else if (j && d[i][j] === d[i][j - 1] + 1) {
      // 少打了一个：标出漏掉的字，也标出漏在哪个字前面
      j--;
      oddTo.add(j);
      if (from.length) oddFrom.add(Math.min(i, from.length - 1));
    } else {
      i--;
      oddFrom.add(i);
    }
  }
  return { distance: d[from.length][to.length], oddFrom, oddTo };
}

const mark = (chars: string[], odd: Set<number>): Mark[] =>
  chars.reduce<Mark[]>((all, text, index) => {
    const last = all.at(-1);
    if (last && last.odd === odd.has(index)) last.text += text;
    else all.push({ text, odd: odd.has(index) });
    return all;
  }, []);

const LONGEST = 40;

/** 地址是访客输入的，不可信：解码失败就原样，去掉看不见和会改变文字方向的字符，过长截断。只当文字显示 */
export function shownAddress(pathname: string): string {
  let text = pathname;
  try {
    text = decodeURIComponent(pathname);
  } catch {
    // 不是合法的百分号编码：照原样显示
  }
  const chars = Array.from(
    text.replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Zl}\p{Zp}]/gu, ''),
  );
  return chars.length > LONGEST
    ? `${chars.slice(0, LONGEST - 1).join('')}…`
    : chars.join('');
}

export type Lost = {
  /** 你输入的是…，对不上的字标出来 */
  typed: Mark[];
  /** 最像的一页；离得都远时没有 */
  best: (Page & { marks: Mark[] }) | null;
  /** 三行去处，第一行是最像的那一页 */
  rows: Page[];
};

export function nearestPage(pathname: string): Lost {
  const shown = shownAddress(pathname);
  const plain = { typed: [{ text: shown, odd: false }], best: null, rows: fixedPages };
  // 只比第一段：/docs/xxx 想去的多半还是 /docs
  const first = `/${shown.split('/').filter(Boolean)[0] ?? ''}`
    .toLowerCase()
    .replace(/\.(html?|php|aspx?)$/, '');
  if (first === '/') return plain;
  const chars = Array.from(first);
  let best: { page: Page; distance: number; alias: boolean } | null = null;
  for (const { href, label, also = [] } of pages)
    for (const name of [href, ...also]) {
      const { distance } = compare(chars, Array.from(name));
      // 短地址只容一处不同，长地址最多三处
      const allowed = Math.min(3, Math.max(1, Math.floor((name.length - 1) / 3)));
      if (distance > allowed || (best && distance >= best.distance)) continue;
      best = { page: { href, label }, distance, alias: name !== href };
    }
  if (!best) return plain;
  const { page: found, alias } = best;
  const target = Array.from(found.href);
  // 别名（/link → /molis-link）整段都不一样，逐字标出来没有意义
  const { oddFrom, oddTo } = alias
    ? { oddFrom: new Set<number>(), oddTo: new Set<number>() }
    : compare(chars, target);
  const all = Array.from(shown);
  // 后面多出来的几段也不在：一起标上
  for (let i = chars.length; !alias && i < all.length; i++) oddFrom.add(i);
  return {
    typed: mark(all, oddFrom),
    best: { ...found, marks: mark(target, oddTo) },
    rows: [
      found,
      ...fixedPages.filter(
        ({ href }) =>
          href !== found.href && (href !== CHANGELOG || found.href === DOCS),
      ),
    ],
  };
}
