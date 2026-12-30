// 「本页最近修改」的日期：按 Git 记录取每个页面相关文件最近一次提交的日期，写进 content/site/page-dates.json。
// 还没提交的改动算今天。改了页面以后运行：npm run dates
// 键是路由；以 /* 结尾的键覆盖它下面的所有子页（例如文章、方法详情）；'*' 是兜底。

import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const site = 'app/(site)';
// 旧产品页共用的模板与阶段说明
const product = ['app/_site/product', 'content/site/products.ts'];
const workWindow = ['app/_site/work-window.tsx', 'app/_site/work-window.css'];
const matrix = [
  'app/_site/matrix',
  'content/site/matrix.ts',
  'content/site/catalog.ts',
];
const pages = {
  '/': [
    `${site}/page.tsx`,
    'app/_site/home',
    'content/site/home-film.ts',
    'content/site/home.ts',
    'content/site/home-work.ts',
    'content/site/studio.ts',
    ...workWindow,
  ],
  '/work': [
    `${site}/work`,
    'content/site/work.ts',
    'content/site/work-season.ts',
    'content/site/products.ts',
    'content/site/work-cases',
    'app/_site/work/cases',
    'content/site/work-trust.ts',
    'content/site/work-assistant.ts',
    'content/site/work-break.ts',
    'content/site/work-story',
    'app/_site/work/story',
    'app/_site/brand-icons.tsx',
    'app/_site/matrix/title.css',
  ],
  '/cli': [`${site}/cli`, ...matrix],
  '/molis-link': [`${site}/molis-link`, ...matrix],
  '/molis-read': [
    `${site}/molis-read`,
    'content/site/molis-read.ts',
    'app/_site/matrix/title.css',
  ],
  '/drop-agent': [`${site}/drop-agent`, ...matrix],
  '/tool': [`${site}/tool`, 'content/site/tool.ts', 'content/site/products.ts'],
  '/life': [
    `${site}/life`,
    'content/site/life.ts',
    'app/_site/scenes/life.tsx',
    'app/_site/scenes/life.css',
    ...product,
  ],
  '/story': [
    `${site}/story`,
    'content/site/story.ts',
    'app/_site/scenes/story.tsx',
    'app/_site/scenes/story.css',
    ...product,
  ],
  '/world': [
    `${site}/world`,
    'content/site/world.ts',
    'app/_site/scenes/world.tsx',
    'app/_site/scenes/world.css',
    ...product,
  ],
  '/enterprise': [
    `${site}/enterprise`,
    'content/site/enterprise.ts',
    'content/site/enterprise-studio.ts',
    'public/site/enterprise',
    'content/site/pricing.ts',
    'app/_site/brand-icons.tsx',
  ],
  '/pricing': [`${site}/pricing`, 'content/site/pricing.ts'],
  '/work-harness': [
    `${site}/work-harness`,
    'content/site/work-harness.ts',
    'content/site/work-harness-run.ts',
    'content/site/work-harness-tracks.ts',
    'content/site/work-harness-pack.ts',
  ],
  '/docs': [
    `${site}/docs`,
    'content/site/handbooks',
    'public/site/handbooks',
    'content/site/catalog.ts',
    'content/site/matrix.ts',
  ],
  '/changelog': [
    `${site}/changelog`,
    'content/site/resources.ts',
    'content/site/catalog.ts',
  ],
  '/about': [
    `${site}/about`,
    `${site}/essays/book.tsx`,
    `${site}/essays/book.css`,
    'content/site/about.ts',
    'content/site/studio.ts',
    'content/site/along.ts',
    'content/site/essays.ts',
  ],
  '/essays/*': [
    `${site}/essays`,
    'content/stories.json',
    'content/site/essays.ts',
    'content/site/hidden-work.ts',
  ],
  '/contact': [
    `${site}/contact`,
    'content/site/contact.ts',
    'content/site/catalog.ts',
    'app/_site/contact-form.tsx',
  ],
  '/privacy': [`${site}/privacy`, 'content/site/privacy.ts'],
  '/login': [
    `${site}/login`,
    'content/site/auth.ts',
    'app/_site/auth.css',
    'app/_site/login-dialog.tsx',
  ],
  '/account': [`${site}/account`, 'content/site/auth.ts'],
  '*': [
    'app/_site/site.css',
    'app/_site/chrome.tsx',
    'app/_site/shell',
    'app/not-found.tsx',
    'app/_site/lost-page.tsx',
    'content/site/nav.ts',
  ],
};

// 列的文件被删或改名时，Git 查不到它，这一页的日期会悄悄停在旧的一天：先停下来，改上面的清单
for (const file of new Set(Object.values(pages).flat()))
  if (!existsSync(path.join(root, file)))
    throw new Error(`page-dates：找不到 ${file}，请改成这一页现在实际用的文件`);

const git = (...args) =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
// 按北京时间算「今天」（Git 的提交日期也是本地时区）
const today = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai',
}).format(new Date());

const dates = {};
for (const [route, files] of Object.entries(pages)) {
  const dirty = git('status', '--porcelain', '--', ...files);
  dates[route] = dirty
    ? today
    : git('log', '-1', '--format=%cs', '--', ...files) || today;
}
writeFileSync(
  path.join(root, 'content/site/page-dates.json'),
  `${JSON.stringify(dates, null, 2)}\n`,
);
console.log(dates);
