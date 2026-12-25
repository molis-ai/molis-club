import { nav } from '../../../content/site/nav';
import { catalog } from '../../../content/site/catalog';
import {
  ABOUT,
  CHANGELOG,
  DOCS,
  ENTERPRISE,
  HARNESS,
  PRICING,
  catalogHref,
} from '../routes';

// 顶栏、手机菜单、页尾共用的目录。社区只从导航里收起，页面和地址都还在。
export const productLinks = catalog.map(({ id, name }) => ({
  id,
  label: name,
  href: catalogHref[id],
}));
export const pageLinks = [
  { label: nav.enterprise, href: ENTERPRISE },
  { label: nav.pricing, href: PRICING },
  { label: nav.harness, href: HARNESS },
];
export const resourceLinks = [
  { label: nav.changelog, href: CHANGELOG },
  { label: nav.docs, href: DOCS },
  { label: nav.aboutUs, href: ABOUT },
];

export const isUnder = (path: string, href: string) =>
  href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`);
export const currentIf = (path: string, href: string) =>
  isUnder(path, href) ? 'page' : undefined;
