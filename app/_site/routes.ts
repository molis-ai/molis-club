import type { CatalogId } from '../../content/site/catalog';
import type { ProductId } from '../../content/site/products';

// 新站的全部站内地址。顶栏、页尾、各页去处都读这里；旧地址的重定向在 next.config.ts。

export const HOME = '/';
export const PRODUCTS = '/#products';
export const CLI = '/cli';
export const MOLIS_LINK = '/molis-link';
export const DROP_AGENT = '/drop-agent';
export const ENTERPRISE = '/enterprise';
export const PRICING = '/pricing';
export const CHANGELOG = '/changelog';
export const DOCS = '/docs';
export const HARNESS = '/work-harness';
export const COMMUNITY = '/community';
export const METHODS = '/community/methods';
export const ABOUT = '/about';
/** 「关于」不再单列团队：/team 已退役，指到这一页 */
export const TEAM = '/about';
/** 文章列表、沿途并进了「关于」，各是一屏；文章正文仍在 /essays/<slug> */
export const ESSAYS = '/about#essays';
export const ALONG = '/about#along';
export const CONTACT = '/contact';
export const LOGIN = '/login';
export const ACCOUNT = '/account';
export const PRIVACY = '/privacy';
export const GITHUB = 'https://github.com/molis-ai';

export const productHref: Record<ProductId, string> = {
  work: '/work',
  tool: '/tool',
  life: '/life',
  story: '/story',
  world: '/world',
};

export const catalogHref: Record<CatalogId, string> = {
  work: productHref.work,
  cli: CLI,
  'molis-link': MOLIS_LINK,
  'drop-agent': DROP_AGENT,
};

export const essayHref = (slug: string) => `/essays/${slug}`;
export const methodHref = (slug: string) => `${METHODS}/${slug}`;
export const artistHref = (slug: string) => `${METHODS}/artists/${slug}`;

/** 联系页按 ?topic= 预选来意；topic 见 content/site/contact.ts */
export const contactHref = (topic?: string) =>
  topic ? `${CONTACT}?topic=${topic}` : CONTACT;
