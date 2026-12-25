// 新站的 HTTP 检查（本地服务运行时：npm run test:http）。
// 覆盖 specs/site-rebuild/spec.md 第 3 节的全部页面、旧地址重定向、私有收录边界、诚实标注与 404。
import assert from 'node:assert/strict';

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
  '/work': 'Molis Work Desktop',
  '/cli': 'Molis Work CLI',
  '/molis-link': 'Molis Link',
  '/drop-agent': 'Drop Agent',
};
const resources = {
  '/changelog': '更新日志',
  '/docs': '产品文档',
  '/about': '关于我们',
  '/community': '社区',
};
const destinations = [
  '/',
  ...Object.keys(productPages),
  '/enterprise',
  '/pricing',
  ...Object.keys(resources),
  '/work-harness',
];
const pages = [
  ...destinations,
  '/tool',
  '/community/methods',
  '/community/methods/stagger',
  '/community/methods/artists/monet-impressionism',
  '/essays',
  '/essays/human-scale',
  '/essays/idealism',
  '/along-the-way',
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
  // 顶栏提供登录弹窗入口；页尾目录里有文章、沿途。
  for (const href of [
    '/enterprise',
    '/community',
    '/about',
    '/essays',
    '/along-the-way',
    '/contact',
  ])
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
        hrefs.filter((href) => !href.startsWith('/account')),
        destinations,
        `${path}: ${name} order`,
      );
    for (const [href, label] of Object.entries({
      ...productPages,
      ...resources,
    })) {
      assert(
        hrefs.includes(href) && nav.includes(label),
        `${path}: ${name} ${label}`,
      );
    }
    for (const href of ['/tool', '/life', '/story', '/world'])
      assert(!hrefs.includes(href), `${path}: ${name} old product ${href}`);
  }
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
assert.match(home, /<h1[^>]*>Molis AI<\/h1>/);
const homeMain = mainOf(home);
const hero = homeMain.split('</section>')[0];
assert.match(hero, /home-sky\.mp4/);
assert(!hero.includes('class="m-keys"'), '首屏去掉左下角中文');
// 旧地址 /#products 落在 Molis Work 段的开头；段尾一句话之后才是结尾
const homePlot = [
  'Molis AI',
  'id="products"',
  '重新定义',
  'data-chapter="ripple"',
  'data-chapter="builder"',
  'data-chapter="gallery"',
  'data-chapter="assistant"',
  '人和 AI 共用的沉浸式工作空间',
  'We build WarmHumanware',
  'Beyond Software',
];
let last = -1;
for (const phrase of homePlot) {
  const at = homeMain.indexOf(phrase, last + 1);
  assert(at > last, `home: ${phrase}`);
  last = at;
}
for (const text of [
  '秋季礼盒上市',
  '从 IM 到工作',
  '插件 Builder',
  '缺一个工具，就把它说出来。',
  '个人助理',
  '界面示意',
])
  assert(homeMain.includes(text), `home demo: ${text}`);
// 各章的演示共用首页自己的工作台外壳（app/_site/home/work/kit.tsx）；不写脚本也有内容
assert(count(homeMain, /class="m-hw-win[ "]/g) >= 3, 'home: workbench demos rendered');
assert.equal(count(homeMain, /data-chapter="/g), 5, 'home: five chapters');
assert(!homeMain.includes('Nova 3.0'), 'home: old launch story removed');
assert.match(homeMain, /aria-label="了解 Molis Work"/);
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
// 「想法」从首页直接进入文章页。
const closing = homeMain.slice(last);
for (const path of ['/enterprise', '/essays', '/about'])
  assert(closing.includes(`href="${path}"`), `home closing links ${path}`);
assert.match(
  closing,
  /<a\b(?=[^>]*href="\/essays")(?=[^>]*aria-label="想法")[^>]*>/,
);
assert(!closing.includes('href="/community"'), 'home: no community card');
assert(!home.includes('home-painting'), 'painting moved to community');
assert.match(home, /技术，回到人的尺度。/);
assert(!home.includes('安装 Molis Work 开源版'), 'no install promise on home');
assert.match(home, new RegExp(`rel="canonical" href="${canonicalOrigin}/?"`));

// 产品页：阶段、诚实标注；没有伪装可用的下载入口
const work = await html('/work');
assert.match(work, /界面示意/);
assert.equal(
  count(work, /class="m-work-window/g),
  1,
  'Desktop: a single fixed window',
);
for (const text of [
  '人和 AI 共用的沉浸式工作空间',
  '工作简报',
  '286 条反馈',
  '反馈地图',
  '专注',
  '积累',
  '托付',
])
  assert(work.includes(text), `Desktop scenario: ${text}`);
const forecast = await html('/work?demo=forecast');
assert.match(mainOf(forecast), /月底能收回 100 万吗/);
assert.match(mainOf(forecast), /回款推演器/);
assert.equal(count(forecast, /class="m-work-window/g), 1);
for (const [path, name] of Object.entries(productPages)) {
  const main = mainOf(await html(path));
  assert(
    main.includes(name) && main.includes('示意'),
    `${name}: product name and demo label`,
  );
}
assert.match(mainOf(work).replace(/<[^>]+>/g, ''), /判断归人，执行可以托付/);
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
for (const text of ['门店周报', '界面示意', 'href="#talk"', 'id="talk"'])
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
assert.equal(count(harness, /name="wh-approval"/g), 2);
assert.equal(count(harness, /name="wh-evidence"/g), 4);
assert.equal(count(harness, /name="wh-handover"/g), 3);
assert.equal(count(harness, /先查送达记录/g), 2);
for (const text of [
  'Work Harness Benchmark',
  '多人协作',
  '评测标准',
  '我们想推出',
  '场景示意',
  '交接示意',
  '交互示意',
  '接待组共享名单',
  '晚班接手时',
])
  assert(harness.includes(text), `work-harness: ${text}`);
assert.doesNotMatch(
  harness,
  /probe-v|core-v|双端校准|实测记录|正式参测|产品排名/,
);

const docs = mainOf(await html('/docs'));
for (const path of Object.keys(productPages)) {
  assert(docs.includes(`id="${path.slice(1)}"`), `docs: anchor for ${path}`);
  assert(docs.includes(`href="${path}"`), `docs: product link ${path}`);
}
assert(docs.includes('molis-work plugin dev tide'), 'docs: plugin example');
const changelog = mainOf(await html('/changelog'));
for (const text of [
  '主线开发',
  '公开版本',
  '/releases/tag/v0.2.0',
  'href="/docs#cli"',
])
  assert(changelog.includes(text), `changelog: ${text}`);

// 旧地址：全部转到新页面里对应的位置
for (const [from, to] of [
  ['/products', '/#products'],
  ['/solutions', '/enterprise'],
  ['/wiki', '/community/methods'],
  ['/wiki/stagger', '/community/methods/stagger'],
  [
    '/wiki/artists/monet-impressionism',
    '/community/methods/artists/monet-impressionism',
  ],
  ['/perspectives', '/essays'],
  ['/journal', '/essays'],
  ['/story/human-scale', '/essays/human-scale'],
  ['/studio', '/about'],
  ['/team', '/about#people'],
  ['/creators', '/about#people'],
  ['/community/adeptify', '/about#people'],
  ['/community/yijun', '/about#yijun'],
  ['/join', '/contact'],
  ['/works/niulai', '/along-the-way'],
  ['/atelier', '/'],
  ['/atelier/studio/work', '/'],
  ['/edition-c', '/'],
  ['/edition-c/products', '/'],
  ['/compare', '/'],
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
for (const path of [
  '/not-a-page',
  '/essays/not-an-essay',
  '/community/methods/not-a-method',
  '/community/methods/artists/not-an-artist',
]) {
  const response = await fetch(`${origin}${path}`);
  assert.equal(response.status, 404, path);
}
assert.match(
  await (await fetch(`${origin}/not-a-page`)).text(),
  /这一页还在沿途上/,
);

// 私有试用：不公开收录
assert.equal(await html('/robots.txt'), 'User-agent: *\nDisallow: /\n');
assert(!(await html('/sitemap.xml')).includes('<loc>'));

// 常驻约束：不放引导与过渡句；负责人要求删掉的整段不再回来（评审 2026-10-16、负责人 2026-10-18）
for (const [path, text] of [
  ['/community', '往下：四件作品，各自连着做法'],
  ['/enterprise', '先说说，你们卡在哪'],
  // 负责人 2026-10-19：「都看看」、5.4 收尾那句与它下面的「聊聊企业合作」那一屏删去（旧版 ?study=current 里还有）
  ['/enterprise', '都看看'],
  ['/enterprise', '具体合作从团队眼前的问题出发'],
  ['/about', '认识每一个人'],
  ['/essays/human-scale', '接着读'],
  ['/about', '我们怎样要求自己'],
  ['/about', '这些信念怎样落到产品里'],
])
  assert(!(await html(path)).includes(text), `${path}: no「${text}」`);

// 「关于」是一整页（C1，负责人 2026-10-18 看过样张后切成默认）。旧的展厅版暂留 /about?study=current 对照，
// 只有带参数时出现比较条
{
  const old = await html('/about?study=current');
  assert.match(
    old,
    /<title>我们相信什么 · Molis AI<\/title>/,
    'about: old version',
  );
  assert(old.includes('m-review-bar'), 'about current: review bar');
  assert((await html('/about?study=one')).includes('m-review-bar'));
  const one = await html('/about');
  assert(!one.includes('m-review-bar'), '/about: no review bar by default');
  // 第二版（负责人 2026-10-19）：上一版留在 ?study=previous 对照，?study=next 是带比较条的第二版
  {
    const previous = await html('/about?study=previous');
    assert(previous.includes('m-review-bar'), 'about previous: review bar');
    assert(
      previous.includes('class="hp-sheet"'),
      'about previous: the zoom pair of the previous version',
    );
    assert((await html('/about?study=next')).includes('m-review-bar'));
  }
  const text = one
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<[^>]+>/g, '');
  assert.equal(count(one, /<h1[\s>]/g), 1, 'about one: one h1');
  // 首屏（负责人 2026-10-19）：正中是 Molis AI，右下角两行画外音
  assert.match(
    one,
    /<h1[^>]*>[\s\S]*?Molis AI[\s\S]*?<\/h1>/,
    'about one: Molis AI is the h1',
  );
  assert.match(one, /<title>关于 · Molis AI<\/title>/, 'about one: title');
  // 首屏是满幅大图（图库「光-03」），顶栏压在图上（data-tone="light"），主线用打字机打出来；叶影那层画布
  assert(one.includes('/site/about-light-'), 'about one: the hero image');
  assert(
    one.includes('class="an-hero-leaves"'),
    'about one: the moving leaf shadows',
  );
  assert(one.includes('class="tw"'), 'about one: typewriter');
  // 顺序（负责人 2026-10-20 选了「方案二 · 读一个故事」，2026-10-22 第四版删去「我们相信什么」）：
  // 首屏 → 当想法更容易变成现实（摊开）→ 一扇窗，一天 → 绘图桌 → 联创团队 → 来路 → 《黑客与画家》→ 一句邀请，四个去处
  let at = 0;
  for (const line of [
    'Molis AI',
    // 大字 Molis AI 下面接底稿 1.1 的后半句
    '是一间围绕工作、生活与体验研发 AI 产品的工作室。',
    '愿每个人，都有余地。',
    '把事情做好之后，还能去生活、去体验、去创造。',
    '当想法更容易变成现实',
    '在整理 Molis 的介绍时，一骏曾打算把仓库摊开，让作品自己说话。',
    '对于一个小团队，这意味着可以走进更多以前难以涉足的地方。',
    '当越来越多想法能够被做出来，选择做什么、为什么做，反而变得更重要。',
    '我们想在产品里寻找这些答案。',
    '从怎样工作，走向怎样生活',
    '我们希望，技术带来的能力，能变成人手里的选择',
    '工作是其中一条清晰的线索。',
    '另一条线索伸向工作之外。',
    '从这些探索，看向更远的构想',
    'Molis World 是沿着这个问题生出的构想。',
    '它们共同构成 Molis 正在发生的故事',
    '联创团队',
    // 旧版团队页的导语，把产品接到人
    '做这些产品的，是下面这群人。',
    '王一骏',
    '发起人',
    '前美团 · 字节 · 滴滴 · LinkedIn',
    '靳曲',
    '从同事，到共同创造的伙伴',
    '我们曾是美团的同事。',
    'Molis 则给了我们一个共同探索的空间',
    // 《黑客与画家》一屏的开头是负责人写的一句过渡（2026-10-22）；底稿 1.3 那句跟着四张手稿，书名在过渡句里说过了
    '我们希望带着《黑客与画家》里说的那种匠人精神去创造。',
    '没人细看的地方，也一样认真。',
    '达·芬奇《吉内薇拉·德·班琪》',
    // 典故：书里写到的就是这一幅（上面那句已有书名，这里只说「书里」）
    'Paul Graham 在书里写到这幅画',
    // 指纹那句的短版、1.3 只留后半句（负责人 2026-10-23 缩成三拍）
    '1991 年修复时，人们在那里发现了他的指纹。',
    '先起稿，再一遍遍修改，直到经得起真实使用。',
    '产品设计',
    '写代码',
    '拍视频',
    '写故事',
    // 结尾「树下」（负责人 2026-10-24）：打字机打出一句英文，一行空白（Your turn.）带去聊一聊，另外三张卡
    'Same taste? Stay a while.',
    '聊一聊',
    '我们的产品',
    '企业合作',
    '社区',
  ]) {
    const next = text.indexOf(line, at);
    assert(next >= 0, `about one: 「${line}」 in order`);
    at = next;
  }
  // 只有王一骏写身份，其余人不写「联合创始人」
  assert.equal(count(one, /class="cr-founder"/g), 1, 'about one: one founder');
  assert(!text.includes('联合创始人'), 'about one: no co-founder labels');
  // 原句只出现一次
  for (const line of [
    '这些经历构成了我们的来路。',
    '我们想在产品里寻找这些答案。',
    '工作是其中一条清晰的线索。',
    '我们曾是美团的同事。',
  ])
    assert.equal(text.split(line).length - 1, 1, `about one: 「${line}」 once`);
  // 正文沿着摄影展的故事介绍四个产品，同时保留早期 Tool 入口。
  const aboutMain = mainOf(one);
  let previousLink = -1;
  for (const href of Object.keys(productPages)) {
    const next = aboutMain.indexOf(`href="${href}"`, previousLink + 1);
    assert(next > previousLink, `about: product link ${href}`);
    previousLink = next;
  }
  for (const href of [
    '/along-the-way',
    '/essays/human-scale',
    '/essays/idealism',
    '/tool',
    '/#products',
    '/enterprise',
    '/community',
    '/contact',
  ])
    assert(one.includes(`href="${href}"`), `about one: link ${href}`);
  // 沿途：摊开右上角那行小字；两篇文章：挂在作者一骏的卡上（负责人 2026-10-23）
  assert(
    /href="\/along-the-way" class="sp-credit-link" aria-label="看沿途"/.test(
      one,
    ),
    'about one: spread credit links to along-the-way',
  );
  const writes = one.match(/<p class="cr-writes">[\s\S]*?<\/p>/)?.[0] ?? '';
  for (const href of ['/essays/human-scale', '/essays/idealism'])
    assert(
      writes.includes(`href="${href}"`),
      `about one: yijun writes ${href}`,
    );
  assert.equal(
    count(one, /class="cr-writes"/g),
    1,
    'about one: essays only on yijun',
  );
  assert(!one.includes('og-links'), 'about one: origin cards removed');
  // Life、Story、World 先不开放（负责人 2026-10-18）：正文里不链，第一次说到的那段下面写「探索中，敬请期待」
  assert(
    !/class="m-inline" href="\/(life|story|world)"/.test(one),
    'about one: no inline links to products that are not open yet',
  );
  for (const name of ['Molis Life', 'Molis Story', 'Molis World'])
    assert(
      new RegExp(
        `${name}</span><span class="m-status"[^>]*>探索中，敬请期待`,
      ).test(one),
      `about one: ${name} is marked 探索中，敬请期待`,
    );
  // 不再是展厅：没有名牌、平面图、墙色与「下一个展厅」
  assert(!text.includes('展厅'), 'about one: no room names');
  // 《黑客与画家》：那句话就是这一屏的标题，书名在画面上只出现一次；画可以点着推近，右边四格
  assert.match(
    one,
    /<h2 class="mk-title" id="makers-title">/,
    'about one: the sentence is the heading',
  );
  assert.equal(
    text.split('《黑客与画家》').length - 1,
    1,
    'about one: book title once',
  );
  assert(
    /class="mk-paint"[^>]*aria-pressed="false"/.test(one),
    'about one: the painting zooms on click',
  );
  assert.equal(count(one, /class="mk-sheet"/g), 4, 'about one: four crafts');
  for (const layer of ['whole', 'near', 'edge'])
    assert(
      one.includes(`/site/ginevra-${layer}-`),
      `about one: painting layer ${layer}`,
    );
  // 上一版里《黑客与画家》两版对照照旧：?makers=trio 是原版三种媒介，带比较条
  {
    const trioPage = await html('/about?makers=trio');
    assert(
      trioPage.includes('ab-say-step'),
      'about makers=trio: the sentence drives the three windows',
    );
    assert(
      !trioPage.includes('class="hp-sheet"'),
      'about makers=trio: no zoom pair',
    );
    assert(!one.includes('ab-trio'), '/about: no old trio');
    for (const name of ['trio', 'painters'])
      assert(
        trioPage.includes(`href="/about?makers=${name}#makers"`),
        `about makers=trio: review link ${name}`,
      );
    assert(trioPage.includes('m-review-bar'), 'about makers: review bar');
  }
  // 「我们相信什么」一屏负责人 2026-10-22 删去（原句仍在 content/site/studio.ts）
  assert(
    !text.includes('有自己的判断，也有把它做成的本事。'),
    'about one: no beliefs screen',
  );
  // 第四版（负责人 2026-10-22）：摊开、一扇窗、绘图桌；人的那一厅（群像、一排肖像、来路）；结尾一张画
  for (const cls of [
    'class="sp"',
    'class="dy"',
    'class="wd"',
    'class="an-hall"',
    'class="cr-row"',
  ])
    assert(one.includes(cls), `about one: ${cls}`);
  assert.equal(count(one, /class="cr-pc"/g), 8, 'about one: eight portraits');
  // 摊开的就是沿途那些真实的尝试，留下的是并进 Work、Tool、Story 的那几件
  assert.equal(
    count(one, /class="sp-it"/g),
    count(await html('/along-the-way'), /class="al-row"/g),
    'about one: every try along the way is spread out',
  );
  assert(count(one, /data-keep="(work|tool|story)"/g) > 0, 'about one: kept');
  for (const name of ['boat', 'sun', 'house'])
    assert(one.includes(`/site/art-${name}-`), `about one: team art ${name}`);
  // 结尾回到光里：叶影、英文标题（「树下，总有空位」不再出现）、输入行（没有 name，写的话不进地址栏）
  assert(!text.includes('树下，总有空位'), 'about one: no tree-seat line');
  assert(
    /<h2 class="te-title" id="doors-title" lang="en">/.test(one),
    'about one: end title is the english invitation',
  );
  assert(one.includes('class="te-light"'), 'about one: end leaves');
  assert(
    /<form class="te-say" action="\/contact"/.test(one) &&
      !/<form class="te-say"[\s\S]*?<input[^>]*name=/.test(
        one.match(/<form class="te-say"[\s\S]*?<\/form>/)?.[0] ?? '',
      ),
    'about one: end say line keeps words out of the url',
  );
  assert(
    !one.includes('/site/film-s') && !one.includes('/site/lib-'),
    'about one: no film stills or library images',
  );
  // 八个人带锚点（旧地址 /team 跳到 #people，/community/yijun 跳到 #yijun）；故事三章的锚点照旧
  for (const id of [
    'people',
    'yijun',
    'jinqu',
    'makers',
    'origin',
    'change',
    'products',
    'further',
  ])
    assert(one.includes(`id="${id}"`), `about one: anchor #${id}`);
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

// 行动入口不用下划线文字：卡片里只留圆形箭头，读屏名写清去处（E3）
assert.match(
  await html('/community/methods'),
  /class="m-go"[^>]*aria-label="看方法：/,
);

console.log(
  'PASS: every page of the rebuilt site, one h1 each, header/footer, honest stages and labels, legacy redirects, 404 and private indexing.',
);
