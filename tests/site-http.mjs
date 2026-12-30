// 新站的 HTTP 检查（本地服务运行时：npm run test:http）。
// 覆盖正式站、旧地址重定向、评审页下载、私有收录边界、诚实标注与 404。
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { artistSkills } from '../content/artists.ts';

const origin = process.env.TEST_ORIGIN || 'http://localhost:3000';
const canonicalOrigin = 'https://molis-club.yijunw0212.chatgpt.site';

const health = await fetch(origin + '/health');
assert.equal(health.status, 200);
assert.equal(health.headers.get('cache-control'), 'no-store');
assert.deepEqual(await health.json(), { status: 'UP' });

async function html(path) {
  const response = await fetch(`${origin}${path}`);
  assert.equal(response.status, 200, path);
  return response.text();
}
const count = (text, pattern) => (text.match(pattern) || []).length;
const mainOf = (page) =>
  page.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? '';
/** 展厅的名牌、平面图、「下一个展厅」与墙色（「关于」收成一整页后不再出现） */
const exhibit = /class="ex-(meta|plan|next)[\s"]|data-room=/;

const productPages = {
  '/work': 'Molis Work',
  '/molis-read': 'Molis Read',
  '/molis-link': 'Molis Link',
  '/drop-agent': 'Drop Agent',
};
const resources = {
  '/changelog': '更新日志',
  '/docs': '产品文档',
  '/about': '关于我们',
};
const destinations = [
  '/',
  ...Object.keys(productPages),
  '/tool',
  '/enterprise',
  '/pricing',
  '/work-harness',
  ...Object.keys(resources),
];
// 资源下拉里直达三本手册，手机菜单和页尾没有
const handbooks = ['/docs#work', '/docs#molis-link', '/docs#drop-agent'];
const pages = [
  ...destinations,
  '/essays/hidden-work',
  '/essays/human-scale',
  '/essays/idealism',
  '/contact',
  '/login',
  '/account',
  '/privacy',
];

for (const path of pages) {
  const page = await html(path);
  assert.equal(count(page, /<h1[\s>]/g), 1, `${path}: exactly one h1`);
  assert.match(page, /<meta name="robots" content="noindex, nofollow"/, path);
  assert.match(page, /<html lang="zh-CN"/, path);
  // 顶栏提供登录弹窗入口。社区与方法目录已下线，文章、沿途并进了「关于」。
  for (const href of ['/enterprise', '/about', '/contact'])
    assert(
      page.includes(`href="${href}"`),
      `${path}: header/footer link ${href}`,
    );
  if (path !== '/login') {
    const account =
      page.match(/<div class="m-header-account">([\s\S]*?)<\/div>/)?.[1] ?? '';
    assert.match(
      account,
      /<button\b[^>]*aria-haspopup="dialog"[^>]*>登录<\/button>/,
      `${path}: the header renders the dialog button before checking the session`,
    );
  }
  // 目录顺序和分组取自用户的站点结构，独立检查桌面、移动、页尾，防止一处缺失由另一处掩盖。
  for (const name of ['主导航', '移动导航', '页尾导航']) {
    const nav = page.match(
      new RegExp(`<nav[^>]*aria-label="${name}"[^>]*>([\\s\\S]*?)</nav>`),
    )?.[1];
    assert(nav, `${path} ${name}`);
    const hrefs = Array.from(
      nav.matchAll(/<a\b[^>]*href="([^"]+)"/g),
      (match) => match[1],
    );
    if (name !== '页尾导航')
      assert.deepEqual(
        hrefs.filter(
          (href) =>
            !href.startsWith('/account') &&
            !href.startsWith('/docs#') &&
            href !== '/contact',
        ),
        destinations,
        `${path}: ${name} order`,
      );
    assert.deepEqual(
      hrefs.filter((href) => href.startsWith('/docs#')),
      name === '主导航' ? handbooks : [],
      `${path}: ${name} handbooks`,
    );
    for (const href of [
      '/community',
      '/community/methods',
      '/essays',
      '/along-the-way',
    ])
      assert(!hrefs.includes(href), `${path}: ${name} keeps ${href} out`);
    for (const [href, label] of Object.entries({
      ...productPages,
      ...resources,
    })) {
      assert(
        hrefs.includes(href) && nav.includes(label),
        `${path}: ${name} ${label}`,
      );
    }
    for (const href of ['/life', '/story', '/world'])
      assert(!hrefs.includes(href), `${path}: ${name} old product ${href}`);
  }
  // 手机菜单底部固定「登录」和「聊一聊」
  const dock = page.match(/<div class="m-menu-dock">([\s\S]*?)<\/div>/)?.[1];
  assert.match(
    dock ?? '',
    /href="\/account[^"]*"[^>]*>登录<[\s\S]*href="\/contact"[^>]*>聊一聊</,
    `${path}: menu dock`,
  );
  // 「关于」是一整页：顶栏不下拉，不再链到退役的「认识我们」，也没有展厅名牌与「下一个展厅」。
  // 「关于」的《黑客与画家》把整张样式表当画面摆出来（里面有各种类名），查结构时先拿掉它和脚本
  const markup = page
    .replace(/<div class="hp-sheet"[\s\S]*?<p class="sr-only">/, '')
    .replace(/<script[\s\S]*?<\/script>/g, '');
  assert(!markup.includes('m-drop-about'), `${path}: no about dropdown`);
  assert(!markup.includes('href="/team'), `${path}: no link to /team`);
  assert(
    !exhibit.test(markup),
    `${path}: no exhibit plate, plan, wall or next room`,
  );
  // 保留旧路由重定向，正文不再链到退役地址
  assert.doesNotMatch(
    markup,
    /<(?:a|form)\b[^>]*\s(?:href|action)="\/(?:wiki|community|life|story|world)(?=[/?#"])/i,
    `${path}: link or form targets a retired page`,
  );
  for (const href of ['/life', '/story', '/world'])
    assert(!page.includes(`href="${href}"`), `${path}: no link to ${href}`);
  // 页尾：本页最近修改
  assert.match(
    page,
    /本页最近修改(<!-- -->)?：<time dateTime="\d{4}-\d{2}-\d{2}">/,
    `${path}: last modified`,
  );
  // 品牌始终是 Molis AI：看得见的文字里不出现仓库名（脚本与站点地址除外）
  const visible = page
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<[^>]+>/g, ' ');
  assert(!/molis-club/i.test(visible), `${path}: no repo name as brand`);
  assert(!page.includes('仅作评审样张'), `${path}: no review-only credit`);
}

const home = await html('/');
const homeMain = mainOf(home);
const homeText = homeMain
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/<style[\s\S]*?<\/style>/g, '')
  .replace(/<[^>]+>/g, '');
assert.match(
  homeMain,
  /<h1[^>]*>[\s\S]*?造东西，[\s\S]*?前所未有地容易。[\s\S]*?<\/h1>/,
);
assert.match(homeMain, /class="m-home m-home-film"/);
const homePlot = [
  '造东西，',
  '正在变得前所未有地容易。',
  '可人的注意力，',
  '依然只有一份。',
  '效率越容易得到，',
  '人越在意细腻的东西。',
  '人愿意为一场好电影关掉灯光，',
  '却总想尽快关掉手头的工具。',
  '敢删，敢留白，',
  '有自己的色温和脾气。',
  '把人仅有的那份注意力，',
  '去拓展一个人的创造边界。',
  '「来来来，我给你看个东西。」',
  '正在做的作品',
];
let last = -1;
for (const phrase of homePlot) {
  const at = homeText.indexOf(phrase, last + 1);
  assert(at > last, `home: ${phrase}`);
  last = at;
}
assert(
  homeMain.includes('id="products"'),
  'home: #products anchor for redirects',
);
for (const [href, name] of [
  ['/work', 'Molis Work'],
  ['/molis-read', 'Molis Read'],
  ['/molis-link', 'Molis Link'],
  ['/drop-agent', 'Drop Agent'],
  ['/tool', 'Molis Tool'],
]) {
  assert(homeMain.includes(`href="${href}"`), `home work link: ${href}`);
  assert(homeText.includes(name), `home work name: ${name}`);
}
assert(
  !homeText.includes('Molis Work CLI'),
  'home: CLI removed from homepage works',
);
assert(!homeMain.includes('让口味相近的人'), 'home: old closing title removed');
assert(
  !homeMain.includes('探索中，敬请期待'),
  'home: retired product list removed',
);
// 「我们相信」与「这些产品怎样联系」不放首页（负责人 2026-10-15）
assert(
  !home.includes('有自己的判断，也有把它做成的本事。'),
  'no beliefs on home',
);
assert(!home.includes('这些产品怎样联系'), 'no product relations on home');
assert(!home.includes('目前如何了解与体验'), 'home: removed access overview');
for (const path of ['/enterprise', '/about'])
  assert(homeMain.includes(`href="${path}"`), `home more link ${path}`);
assert(!homeMain.includes('href="/community"'), 'home: no community card');
assert(!home.includes('home-painting'), 'home: no legacy painting entry');
assert.match(home, /重造人与这个时代的相处方式。/);
assert(!home.includes('安装 Molis Work 开源版'), 'no install promise on home');
assert.match(home, new RegExp(`rel="canonical" href="${canonicalOrigin}/?"`));

// 产品页：阶段、诚实标注；没有伪装可用的下载入口
const work = await html('/work');
assert(
  count(work, /<figure class="m-ws-win/g) >= 3,
  'Work: hero and the acts draw the same workbench shell',
);
const workText = mainOf(work).replace(/<[^>]+>/g, '');
for (const text of [
  '工作，不止于 AI 对话',
  '人和 AI 共用的沉浸式工作空间',
  '预算批下来了，只有 56 万',
  '改一个数，八处跟着改',
  '中途回来，往下问一句就懂',
  '缺一件工具，长出来就用',
  '插件创作 · 预览',
  '交出去，就不用老回头看',
  '页面里的窗口与终端输出均为示意',
])
  assert(workText.includes(text), `Work scenario: ${text}`);
assert(
  work.includes('placeholder="发消息，@ 引用，/ 命令"'),
  'work: real composer',
);
for (const id of ['wo-change', 'wo-origin', 'wo-grown', 'wo-handoff'])
  assert(work.includes(`id="${id}"`), `work: act #${id}`);
for (const [path, name] of Object.entries(productPages)) {
  const main = mainOf(await html(path));
  assert(
    main.includes(name) && main.includes('示意'),
    `${name}: product name and demo label`,
  );
}
assert.match(workText, /判断归人，\s*执行可以托付/);
assert.match(work, /开发中/);
assert.match(work, /对外分发或对外商业使用，须事先取得书面授权。/);
assert(
  work.includes(
    'href="https://github.com/molis-ai/molis-work/blob/main/LICENSE"',
  ),
  'work: license terms link to the current license',
);
assert(work.includes('href="/contact?topic='), 'work: sign up via contact');
assert(!work.includes('Issue'), 'work: no internal Issue plugin');
assert(!/下载 Molis|安装包下载|立即下载/.test(work), 'work: no download entry');
const readPage = await html('/molis-read');
assert.match(readPage, /示意/, '/molis-read: honest label');
assert.match(readPage, /开发中/, '/molis-read: dev stage');
assert(
  !/下载 Molis|安装包下载|立即下载/.test(readPage),
  '/molis-read: no download entry',
);
assert(
  readPage.includes('href="/contact?topic=read"'),
  '/molis-read: contact link',
);
const tool = await html('/tool');
assert.match(tool, /示意/, '/tool: honest label');
assert(
  !/下载 Molis|安装包下载|立即下载/.test(tool),
  '/tool: no download entry',
);
assert(
  tool.includes('href="/contact?topic='),
  '/tool: follow progress via contact',
);
assert.match(tool, /计划成为 Molis Work 的基础能力/);
// 产品页标签行不再写产品名（下面就是大字产品名）
for (const page of [work, tool])
  assert(!/<p class="m-tagline[^"]*"><b/.test(page), 'tagline without name');

// 即使未加载交互脚本，演示、价格和评测主张也应写清。
const enterprise = mainOf(await html('/enterprise'));
for (const text of [
  '下一代最能打的公司',
  '5 人团队，',
  '30 人战力。',
  '二十四条线',
  '团队协作 · 开发中',
  '画面均为示意',
  '待确认',
  '拦下了。它没有付款的权限。',
  '这里还没有客户名单',
  'href="/pricing"',
  'href="#talk"',
  'id="talk"',
])
  assert(enterprise.includes(text), `enterprise: ${text}`);
const pricing = mainOf(await html('/pricing'));
for (const text of [
  '价格和权益尚未确定',
  '个人',
  '团队',
  '企业',
  'href="/contact?topic=enterprise"',
])
  assert(pricing.includes(text), `pricing: ${text}`);
const harness = mainOf(await html('/work-harness'));
assert.equal(count(harness, /先查送达记录/g), 2);
for (const text of [
  'Work Harness Benchmark',
  '只看最后那份文件',
  '评测标准',
  '评测体系建设中',
  '我们想推出',
  '成品检查',
  '一票否决',
  '接待组共享名单',
  '晚班接手时',
  'Track A',
  'Track B',
  '留题',
  '合格件数',
  '尚未开放',
  '待获准披露',
  '场景示意',
  '交互示意',
  '空表位',
  '无数据',
  '不代表实际工具接口',
  'href="/contact?topic=harness"',
])
  assert(harness.includes(text), `work-harness: ${text}`);
// 未加载脚本时，四处岔口各自的稳妥做法都写在页面上
assert.equal(count(harness, /稳妥做法：/g), 4);
assert.doesNotMatch(
  harness,
  /probe-v|core-v|双端校准|实测记录|正式参测|产品排名/,
);

const docs = mainOf(await html('/docs'));
for (const path of ['/work', '/molis-link', '/drop-agent']) {
  assert(docs.includes(`id="${path.slice(1)}"`), `docs: anchor for ${path}`);
  assert(docs.includes(`href="${path}"`), `docs: product link ${path}`);
}
assert(docs.includes('id="cli"'), 'docs: cli anchor kept inside work guide');
assert(docs.includes('molis-work plugin dev tide'), 'docs: plugin example');
// 封面和三本手册全文都在服务器返回的页面里；顶栏的短地址不靠脚本也能落到第一课
for (const text of [
  '三本手册，跟着界面做一遍',
  'id="link"',
  'id="drop"',
  '把一份场地清单带进新项目',
  '在终端里跑通「潮汐笔记」',
  '在手机上打开自己的 Mac 桌面',
  '把一份 PDF 变成可以编辑的文字',
])
  assert(docs.includes(text), `docs: ${text}`);
assert.equal(count(docs, /class="hb-lesson"/g), 20, 'docs: lessons');
// 44 张截图在正文里各出现一次大图，都带替代文字和尺寸
assert.equal(count(docs, /class="hb-figure"/g), 44, 'docs: screenshots');
assert.doesNotMatch(
  docs,
  /桌面端开发中|源码版 · |Mac 端 0\.5\.7/,
  'docs: 不标版本',
);
const changelog = mainOf(await html('/changelog'));
for (const text of [
  '可以下载',
  '开发中',
  '/releases/tag/v0.2.0',
  '/molis-ai/molis-work/commit/',
  'id="drag-to-split"',
  'href="/changelog?p=work"',
  'href="/docs#cli-run"',
])
  assert(changelog.includes(text), `changelog: ${text}`);
// 给访客看的话里没有工程内部的说法；能下载的和开发中的各在自己那一栏
for (const text of ['主线', '合入', 'GoalBoard'])
  assert(!changelog.includes(text), `changelog: no ${text}`);
// 带产品参数的地址不靠脚本也只列这件产品；旧 ?p=cli 并入 Molis Work
const cliLog = mainOf(await html('/changelog?p=cli'));
assert(cliLog.includes('id="plugin-dev"'), 'changelog: cli maps to work');
assert(cliLog.includes('id="drag-to-split"'), 'changelog: cli includes work');
assert(!cliLog.includes('id="drop-agent-0.2.0"'), 'changelog: hides drop-agent');
const dropLog = mainOf(await html('/changelog?p=drop-agent'));
assert(dropLog.includes('id="drop-agent-0.2.0"'), 'changelog: drop agent');
assert(
  dropLog.includes('id="drop-prologue-models"'),
  'changelog: drop agent progress',
);
assert(!dropLog.includes('/molis-work/commit/'), 'changelog: drop agent only');
const readLog = mainOf(await html('/changelog?p=molis-read'));
assert(
  readLog.includes('id="read-card-assistant"'),
  'changelog: molis-read entry',
);
assert(
  !readLog.includes('github.com/molis-ai/molis-read'),
  'changelog: no private read link',
);
const linkLog = mainOf(await html('/changelog?p=molis-link'));
assert(
  linkLog.includes('id="link-kit-whiteboard"'),
  'changelog: molis-link entry',
);
assert(
  !linkLog.includes('github.com/molis-ai/molis-link'),
  'changelog: no private link link',
);

// 旧地址：全部转到新页面里对应的位置
for (const [from, to] of [
  ['/products', '/#products'],
  ['/solutions', '/enterprise'],
  ['/wiki', '/about#along'],
  ['/wiki/stagger', '/about#along'],
  ['/wiki/artists/monet-impressionism', '/about#along'],
  ['/community', '/about#along'],
  ['/community/methods', '/about#along'],
  ['/community/methods/artists/monet-impressionism', '/about#along'],
  ['/essays', '/about#essays'],
  ['/perspectives', '/about#essays'],
  ['/journal', '/about#essays'],
  ['/story/human-scale', '/essays/human-scale'],
  ['/studio', '/about'],
  ['/team', '/about'],
  ['/creators', '/about'],
  ['/community/adeptify', '/about'],
  ['/community/yijun', '/about'],
  ['/join', '/contact'],
  ['/along-the-way', '/about#along'],
  ['/works', '/about#along'],
  ['/works/niulai', '/about#along'],
  ['/atelier', '/'],
  ['/atelier/studio/work', '/'],
  ['/edition-c', '/'],
  ['/edition-c/products', '/'],
  ['/compare', '/'],
  ['/cli', '/work'],
  // 先不开放的产品详情页
  ['/life', '/#products'],
  ['/story', '/#products'],
  ['/world', '/#products'],
]) {
  const response = await fetch(`${origin}${from}`, { redirect: 'manual' });
  assert.equal(response.status, 307, from);
  assert.equal(
    new URL(response.headers.get('location'), origin).pathname +
      new URL(response.headers.get('location'), origin).hash,
    to,
    from,
  );
}

// 评审页还在原处，不受新站影响
assert.match(await html('/demos/community'), /id="methods"/);
assert.match(await html('/demos/community/methods/stagger'), /错落入场/);
assert.ok(artistSkills.length > 0, '缺少评审页的艺术家资料');
for (const { slug } of artistSkills) {
  const detail = await html(`/demos/community/methods/artists/${slug}`);
  const href = `/downloads/artists/${slug}.zip`;
  assert(detail.includes(`href="${href}"`), `评审页缺少下载链接 ${href}`);
  const response = await fetch(origin + href, { redirect: 'manual' });
  assert.equal(response.status, 200, href);
  const expected = await readFile(new URL(`../public${href}`, import.meta.url));
  assert.ok(expected.length > 0, href);
  assert(Buffer.from(await response.arrayBuffer()).equals(expected), href);
}
assert.equal((await fetch(`${origin}/demos/brand/r8/seaside`)).status, 200);
const seventhReview = await html('/demos/brand/r7');
const previousReview = seventhReview.match(
  /<a\b[^>]*\bhref="([^"]+)"[^>]*>\s*对照第六版\s*</,
)?.[1];
assert.equal(
  previousReview,
  '/demos/brand/pitch/white',
  '第七版的「对照第六版」链接',
);
const sixthReview = await fetch(new URL(previousReview, origin), {
  redirect: 'manual',
});
assert.equal(sixthReview.status, 200, previousReview);
assert.match(
  await sixthReview.text(),
  /<h1\b[^>]*\bid="wc-title"[^>]*>\s*Molis AI\s*<\/h1>/,
);

// 404：一句干幽默和回去的路
for (const path of ['/not-a-page', '/essays/not-an-essay']) {
  const response = await fetch(`${origin}${path}`);
  assert.equal(response.status, 404, path);
}
const lost = mainOf(await (await fetch(`${origin}/not-a-page`)).text());
assert.match(lost, /这一页还在沿途上/);
// 没有脚本也有三个去处；访客输入的地址只在浏览器里显示，服务端不回显
for (const href of ['/docs', '/changelog', '/'])
  assert(lost.includes(`href="${href}"`), `404: ${href}`);
assert(!lost.includes('not-a-page'));

// 登录：脚本接管之前按不动（否则没有 JavaScript 时密码会进地址栏），并说明原因
const loginPage = await html('/login');
assert.match(
  loginPage,
  /<button(?=[^>]*\bm-auth-submit\b)(?=[^>]*\bdisabled\b)[^>]*>/,
);
assert.match(loginPage, /登录需要启用 JavaScript/);

// 隐私说明：对照表的三个问题、五节正文与索引都在服务端输出里
const privacyPage = mainOf(await html('/privacy'));
assert.equal(count(privacyPage, /<th scope="row"/g), 3);
for (const question of ['收下什么', '放在哪', '谁看得见'])
  assert(privacyPage.includes(`<th scope="col">${question}</th>`), question);
for (let section = 1; section <= 5; section++) {
  assert(privacyPage.includes(`id="privacy-${section}"`));
  assert(privacyPage.includes(`href="#privacy-${section}"`));
}

// 私有试用：不公开收录
assert.equal(await html('/robots.txt'), 'User-agent: *\nDisallow: /\n');
assert(!(await html('/sitemap.xml')).includes('<loc>'));

// 常驻约束：不放引导与过渡句；负责人要求删掉的整段不再回来（评审 2026-10-16、负责人 2026-10-18）
for (const [path, text] of [
  ['/enterprise', '先说说，你们卡在哪'],
  // 负责人 2026-10-19：「都看看」、5.4 收尾那句与它下面的「聊聊企业合作」那一屏删去（旧版 ?study=current 里还有）
  ['/enterprise', '都看看'],
  ['/enterprise', '具体合作从团队眼前的问题出发'],
  ['/essays/human-scale', '接着读'],
  ['/about', '我们怎样要求自己'],
  ['/about', '这些信念怎样落到产品里'],
])
  assert(!(await html(path)).includes(text), `${path}: no「${text}」`);

// 「关于」（负责人 2026-12-25 批准的六屏）：你们是谁、为什么做、怎么做事、做出过什么、在想什么、怎么找到你们。
// 文章列表和沿途并在这一页，各成一屏；页面不出现任何成员的姓名和形象；旧的 ?study=、?makers= 对照版已删
{
  const about = await html('/about');
  const main = mainOf(about);
  const text = main
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<[^>]+>/g, '');
  assert.match(about, /<title>关于 · Molis AI<\/title>/, 'about: title');
  assert.match(
    main,
    /<h1[^>]*>[\s\S]*?Molis AI[\s\S]*?<\/h1>/,
    'about: Molis AI is the h1',
  );
  assert.equal(count(main, /<h1[\s>]/g), 1, 'about: one h1');
  let at = 0;
  for (const line of [
    // 1 你们是谁：竖排那句读屏读到的是完整一句
    '技术，回到人的尺度。',
    'Molis AI',
    '是一间围绕工作、生活与体验研发 AI 产品的工作室。',
    '愿每个人，都有余地。',
    '把事情做好之后，还能去生活、去体验、去创造。',
    '我们想帮大家把活干得更好，',
    '也希望大家把日子过得更好。',
    // 2 为什么做
    '为什么我拥有了这么多能干的 AI，自己依然这么忙？',
    '查资料',
    '认出要做的事',
    '记住谁在做什么',
    '示意',
    '让工作环境，围绕着我们想做的事逐渐形成。',
    '我们追求效率，归根结底，是想让人拥有不必事事追求效率的自由。',
    '做成的事，越来越多。',
    '重要的事，自己做主。',
    // 3 怎么做事
    '写代码、做设计、讲故事，都是同一种创造。',
    '先起稿，再一遍遍修改，直到经得起真实使用。',
    '达·芬奇《吉内薇拉·德·班琪》',
    'Paul Graham 在《黑客与画家》里写到这幅画',
    '1991 年修复时，人们在那里发现了他的指纹。',
    '没人细看的地方，也一样认真。',
    '产品设计',
    '写故事',
    '一个动作有点别扭，一句提醒来早了些',
    'AI 生成影像',
    '第 1 稿',
    '第 4 稿',
    '定稿',
    // 4 做出过什么
    '把 Molis 的仓库摊开，会看见许多不同的名字。',
    'mage-helper',
    'Cabinet of Everything',
    // 5 在想什么
    '选择做什么、为什么做，反而变得更重要。',
    '隐形的工作',
    '人的尺度',
    '落地主义',
    // 6 怎么找到你们
    'Same taste? Stay a while.',
    '带去聊一聊',
    '看看产品',
    '企业合作',
    'Work Harness 评测',
    '始终好奇，持续创造。',
  ]) {
    const next = text.indexOf(line, at);
    assert(next >= 0, `about: 「${line}」 in order`);
    at = next;
  }
  for (const id of ['why', 'makers', 'along', 'essays', 'stay'])
    assert(main.includes(`id="${id}"`), `about: anchor #${id}`);

  // 首屏：照片、叶影画布、打字机
  assert(main.includes('/site/about-light-'), 'about: the hero image');
  assert(main.includes('class="an-hero-leaves"'), 'about: moving leaf shadows');
  assert(main.includes('class="tw"'), 'about: typewriter');
  // 画的三层、四张手稿、三只开关
  for (const layer of ['whole', 'near', 'edge'])
    assert(main.includes(`/site/ginevra-${layer}-`), `about: layer ${layer}`);
  assert.equal(count(main, /class="mk-sheet"/g), 4, 'about: four sketches');
  assert.equal(count(main, /role="switch"/g), 3, 'about: three switches');
  // 54 件都在，没有 JS 也能展开；公开仓库的链接保留
  assert.equal(count(main, /<details class="dk-card"/g), 54, 'about: 54 cards');
  assert.equal(count(main, /<dt>它关心的问题<\/dt>/g), 54, 'about: each asks');
  assert(
    /href="https:\/\/github\.com\/molis-ai\/Jelly"/.test(main),
    'about: public repository links',
  );
  // 三本书各是一个链接，去各自的正文页
  assert.deepEqual(
    [...main.matchAll(/<a\b(?=[^>]*class="bk-unit")[^>]*href="([^"]+)"/g)].map(
      (match) => match[1],
    ),
    ['/essays/hidden-work', '/essays/human-scale', '/essays/idealism'],
    'about: three books',
  );
  // 三个去处；纸条没有 name，写的话不进地址栏
  for (const href of ['/#products', '/enterprise', '/work-harness', '/contact'])
    assert(main.includes(`href="${href}"`), `about: link ${href}`);
  const say = main.match(/<form class="te-say"[\s\S]*?<\/form>/)?.[0] ?? '';
  assert(
    say.includes('action="/contact"') && !/<input[^>]*name=/.test(say),
    'about: the note keeps words out of the url',
  );

  // 不出现成员的姓名、形象和那段来路；按负责人定的，这几句也不上这一页
  for (const name of [
    '一骏',
    '徐晶',
    '谢俊',
    '杨鹏飞',
    '庄昊哲',
    '赵壮实',
    '隋欣怡',
    '靳曲',
    '美团',
    '联创团队',
    '来来来',
    '见过这棵树',
  ])
    assert(!text.includes(name), `about: no「${name}」`);
  assert(
    !/\/site\/(face|art)-/.test(main),
    'about: no portraits or team illustrations',
  );
  // 不写引导字
  for (const hint of ['往下滑', '试试看', '点我', '点击'])
    assert(!text.includes(hint), `about: no hint 「${hint}」`);
  // 旧的对照参数不再有第二版
  for (const query of ['study=current', 'study=previous', 'makers=trio'])
    assert(
      !(await html(`/about?${query}`)).includes('m-review-bar'),
      `about: ?${query} is gone`,
    );
}

// 文章正文页：三篇首尾相接，返回都指到「关于」桌上的书；署名未定的那篇写工作室
{
  const order = ['hidden-work', 'human-scale', 'idealism'];
  for (const [index, slug] of order.entries()) {
    const essay = await html(`/essays/${slug}`);
    const main = mainOf(essay);
    assert(main.includes('href="/about#essays"'), `${slug}: back to the desk`);
    assert(main.includes('id="essay-toc"'), `${slug}: contents`);
    for (const [, id] of main.matchAll(/href="#([^"]+)"/g))
      assert(essay.includes(`id="${id}"`), `${slug}: contents anchor #${id}`);
    assert(main.includes('m-essay-progress'), `${slug}: progress`);
    assert(/aria-pressed="false"[^>]*aria-label="灯下"/.test(main), slug);
    for (const [way, other] of [
      ['prev', order[index - 1]],
      ['next', order[index + 1]],
    ]) {
      const link = main.match(
        new RegExp(`<a[^>]*data-way="${way}"[^>]*>`),
      )?.[0];
      assert.equal(
        link?.match(/href="([^"]+)"/)?.[1],
        other && `/essays/${other}`,
        `${slug}: ${way}`,
      );
    }
  }
  const hidden = await html('/essays/hidden-work');
  const text = mainOf(hidden).replace(/<[^>]+>/g, '');
  assert.match(
    hidden,
    /<title>隐形的工作：我们为什么做 Molis Work · Molis AI</,
  );
  assert.match(text, /来来来，我给你看个东西/, 'hidden-work: the full text');
  assert.match(text, /然后，他就可以开始了。/, 'hidden-work: to the last line');
  assert(!text.includes('一骏'), 'hidden-work: byline is not decided yet');
  assert(!hidden.includes('"@type":"Person"'), 'hidden-work: no person author');
}

// 联系页：只有验收过的一版，不带评审控件，旧版对照已删（E1，负责人 2026-10-18）
for (const path of ['/contact', '/contact?study=current']) {
  const contact = await html(path);
  assert(!contact.includes('m-review-bar'), `${path}: no review switch`);
  assert(
    !contact.includes('选一个来意，写几句就好'),
    `${path}: old lead removed`,
  );
}

// 联系页写成一张纸条（负责人 2026-12-25）：字段一个不少，没有 JS 也读得到处理方式；企业页里还是原来那张表
{
  const note = mainOf(await html('/contact'));
  for (const name of ['intent', 'idea', 'name', 'email', 'consent'])
    assert(note.includes(`name="${name}"`), `contact: field ${name}`);
  assert.equal(count(note, /name="intent"/g), 5, 'contact: five intents');
  assert.match(
    note,
    /<button class="m-lt-seal" type="submit"[^>]*disabled[^>]*><span>发送<\/span>/,
    'contact: the seal says 发送 and waits for JavaScript',
  );
  for (const text of [
    '门开着，',
    '表单内容存入团队私密收件箱，不公开展示，目前不会自动回信。',
    '只收你填写的称呼、邮箱、来意和内容，以及你从哪个入口过来。',
    '只用来了解你的想法、联系你；不出售，也不用于广告。',
    '同意 Molis AI 用这些信息联系我。',
    '这张表需要开启 JavaScript 才能发送',
  ])
    assert(note.includes(text), `contact: ${text}`);
  assert(note.includes('href="/privacy"'), 'contact: privacy link');
  assert(!note.includes('收到了'), 'contact: no receipt before sending');
  const embedded = mainOf(await html('/enterprise'));
  assert(
    embedded.includes('发给我们') && !embedded.includes('m-lt'),
    'enterprise: the plain form stays as it was',
  );
}

console.log(
  'PASS: every page of the rebuilt site, one h1 each, header/footer, honest stages and labels, legacy redirects, 404 and private indexing.',
);
