import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { build } from 'esbuild';
import { workHero, workTerms } from '../content/site/work.ts';
import {
  acts,
  allSites,
  asks,
  cliSteps,
  count as cn,
  follow,
  grownBeats,
  kept,
  layers,
  morningChecks,
  over,
  plan,
  plate,
  price,
  saturday,
  season,
  seasonWorld,
  sites,
  stops,
  tideCall,
} from '../content/site/work-season.ts';
import {
  figures,
  fix,
  logs,
  looks,
  mail,
  quote,
  quoteSum,
  settled as watchSettled,
  start as watchStart,
  told,
  verify,
  watch,
  watchCopy,
  writeSource,
  wrongAt,
} from '../content/site/work-trust.ts';

await test('放映季的账：一场十二万加八万筹备，56 万正好四场；八处都照场数算', () => {
  assert.equal(workHero.name, 'Molis Work');
  assert.equal(price(6), season.was);
  assert.equal(price(kept.length), season.budget);
  assert.equal(over(kept.length), 0);
  assert(over(5) > 0 && over(3) < 0);
  assert.equal(price(0), 0);
  assert.deepEqual([0, 1, 2, 3].map(saturday), ['7/18', '7/25', '8/1', '8/8']);
  assert.equal(allSites.length, 6);
  assert(kept.every((id) => allSites.includes(id)));
  for (const { at } of sites)
    assert(at[0] > 40 && at[0] < 480 && at[1] > 25 && at[1] < 225);

  const four = plan(4);
  assert.equal(four.length, 8, '标题里说的八处');
  const value = (rows, id) => rows.find((row) => row.id === id).value;
  assert.deepEqual(
    ['price', 'dates', 'gear', 'crew', 'prints', 'pay', 'deck', 'speech'].map(
      (id) => value(four, id),
    ),
    ['56 万', '7/18–8/8', '4 周', '4 人', '4 套', '三期', '四场', '12 分钟'],
  );
  const six = plan(6);
  for (const row of six)
    assert.notEqual(row.value, value(four, row.id), row.id + ' 跟着场数变');
  assert.equal(value(plan(1), 'dates'), '7/18');
  assert.equal(value(plan(0), 'dates'), '未定');

  // 按住的那一处不动，放开就跟上
  const held = follow(3, { pay: '三期', gear: '4 周' });
  assert.equal(value(held, 'gear'), '4 周');
  assert.equal(held.filter((row) => row.pinned).length, 2);
  assert.equal(value(held, 'price'), '44 万');
  assert.deepEqual(
    follow(4, {}).map(({ id, name, value }) => ({ id, name, value })),
    four,
  );
});

await test('同一个周末前后对得上：开屏、原话、窗口资料、CLI 插件与敢交托说的是同一组数', () => {
  assert.deepEqual(
    stops.map((stop) => stop.at.slice(0, 2)),
    ['周五', '周五', '周五', '周一'],
  );
  assert(season.message.includes(season.budget + ' 万'));
  assert(
    asks[0].said.includes(season.budget + ' 万') &&
      asks[0].who.includes(season.contact),
  );
  for (const ask of asks) {
    assert(ask.layer > 0 && ask.layer < layers.length - 1, ask.q);
    const [month, day] = layers[ask.layer].date.split('/');
    assert(ask.who.includes(month + ' 月 ' + day + ' 日'), '原话的日期就是那一层的日期');
  }
  const sum = seasonWorld.sheet.find(([name]) => name === '合计');
  assert.equal(sum[1], price(kept.length) + ' 万');
  assert(
    seasonWorld.calendar.some(
      ([day, what]) => day === '7/18 周六' && what.includes(sites[0].name),
    ),
  );
  assert.equal(quote.shows, kept.length);
  assert(
    mail.body.includes(cn(kept.length) + '场') &&
      mail.body.includes(season.budget + ' 万'),
  );
  assert(mail.facts.some(([, value]) => value.includes(season.budget + ' 万')));
  assert.deepEqual(
    cliSteps.map((s) => s.verb),
    ['create', 'dev', 'pack', 'install'],
  );
  assert.equal(grownBeats.length, 3);
  assert(tideCall.answerLead.includes('18:52'));
});

await test('电路河谷五组油画与源码流图完整迁移到 public/site/work/valley/', () => {
  for (const i of [1, 2, 3, 4, 5]) {
    assert(existsSync(`public/site/work/valley/valley-${i}-1328.webp`));
    assert(existsSync(`public/site/work/valley/valley-${i}-1992.webp`));
    assert(existsSync(`public/site/work/valley/code-${i}.webp`));
  }
  assert(existsSync('public/site/work/valley/valley-5-lit-1328.webp'));
  assert(existsSync('public/site/work/valley/valley-5-lit-1992.webp'));
  assert(!existsSync('public/site/work/coast'));
  assert(!existsSync('public/site/work/cases'));
});

await test('敢交托 · 三道环境防线与只靠叮嘱原地对照', () => {
  assert.deepEqual(
    looks.map((look) => look.id),
    ['quote', 'check', 'send'],
  );
  for (const look of looks) {
    assert(look.worry.endsWith('？') && look.name && look.where, look.id);
    assert.notEqual(look.env, look.told, look.id);
    assert(told.says[look.id], look.id);
  }
  let state = watchStart;
  assert.deepEqual(state, { mode: 'env', view: 'quote' });
  state = watch(state, { type: 'next' });
  assert.equal(state.view, 'check');
  state = watch(state, { type: 'next' });
  assert.equal(state.view, 'send');
  assert.equal(watch(state, { type: 'next' }), state, '到第三道防线停住');

  const switched = watch(state, { type: 'mode', mode: 'told' });
  assert.deepEqual(switched, { mode: 'told', view: 'send' });
  assert.equal(watch(switched, { type: 'mode', mode: 'told' }), switched);
  assert.deepEqual(watch(switched, { type: 'jump', id: 'quote' }), {
    mode: 'told',
    view: 'quote',
  });
  assert.deepEqual(watchSettled, { mode: 'env', view: 'send' });

  // 只读资料、逐项核对、外发拦截均符合产品真实机制
  assert.equal(writeSource(true, quote.wrong), quote.each);
  assert.equal(writeSource(false, quote.wrong), quote.wrong);
  assert.equal(quoteSum(quote.each), 72000);
  assert(
    logs.quote.some(
      (line) => line.tone === 'stop' && line.text.includes('13,500'),
    ),
  );

  assert.equal(figures.length, 24);
  const first = verify(figures);
  assert.deepEqual([first.done, first.count, first.wrong.length], [false, 23, 1]);
  assert.equal(figures[wrongAt].page, '方案 12');
  assert.equal(figures[wrongAt].text, season.was + ' 万');
  const full = verify(fix(figures));
  assert.deepEqual([full.done, full.count], [true, 24]);

  assert(
    mail.oldFile.includes(season.was + '万') &&
      mail.facts.some(([, value]) => value.includes('收不回')),
  );
  const words = JSON.stringify([looks, logs, mail, watchCopy, told]);
  for (const claim of ['最多花', '用量上限', '回退'])
    assert(!words.includes(claim), claim);
});

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import { createElement } from 'react';
      import { renderToStaticMarkup } from 'react-dom/server';
      export { Workbench } from './app/_site/work/story/shell';
      export { Weekend } from './app/(site)/work/weekend';
      export { ChangeAct } from './app/(site)/work/change';
      export { OriginAct } from './app/(site)/work/origin';
      export { GrownAct } from './app/(site)/work/grown';
      export { HandoffAct } from './app/(site)/work/handoff';
      export { Plate } from './app/(site)/work/plate';
      export const render = (component, props) => renderToStaticMarkup(createElement(component, props));
    `,
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  jsx: 'automatic',
  loader: { '.css': 'empty' },
  plugins: [
    {
      name: 'next-stubs',
      setup(setup) {
        setup.onResolve({ filter: /^next\/(link|navigation)$/ }, (args) => ({
          path: args.path,
          namespace: 'next-stub',
        }));
        setup.onLoad({ filter: /.*/, namespace: 'next-stub' }, (args) => ({
          resolveDir: process.cwd(),
          loader: 'js',
          contents:
            args.path === 'next/link'
              ? `import { createElement } from 'react';
                 export default ({ children, ...props }) => createElement('a', props, children);`
              : 'export const useRouter = () => ({ push() {} });',
        }));
      },
    },
  ],
  banner: {
    js: 'import { createRequire } from "node:module"; const require = createRequire(process.cwd()+"/package.json");',
  },
});
const {
  render,
  Workbench,
  Weekend,
  ChangeAct,
  OriginAct,
  GrownAct,
  HandoffAct,
  Plate,
} = await import(
  'data:text/javascript;base64,' +
    Buffer.from(bundle.outputFiles[0].text).toString('base64')
);
const count = (html, pattern) => html.match(pattern)?.length ?? 0;

await test('工作台外壳：默认模式保持完整交互（企业页复用）；decorative 模式仅降噪顶底栏', () => {
  const tabs = [
    { id: 'home', label: workTerms.home, icon: 'home' },
    { id: 'a', label: '定价表', icon: 'table' },
    { id: 'b', label: '发货单', icon: 'boxes' },
  ];
  const html = render(Workbench, {
    label: '示意',
    tabs,
    active: 'b',
    onTab() {},
    setDressing: ['home'],
    children: '正文',
    world: seasonWorld,
  });
  assert.match(html, /^<figure class="m-ws-win[^"]*"/);
  assert(!html.includes('data-decorative'));
  assert(html.includes('data-slot="tab-a"') && html.includes('data-slot="tab-b"'));
  assert(html.includes('data-slot="composer"'));
  assert(html.includes(workTerms.home), '首个页签叫「项目主页」');
  assert(html.includes('placeholder="' + workTerms.input + '"'));
  for (const name of [
    '你和设置',
    '项目',
    '插件',
    '布局',
    '置物架',
    '灵光',
    '项目资料',
    '浏览器',
    '电脑',
    '讨论',
  ])
    assert(html.includes(name), name);
  const chrome = html.replace(/<div class="m-ws-win-body[\s\S]*?<footer/, '<footer');
  assert(count(chrome, /<button/g) >= 16);
  assert.equal(
    count(chrome, /<svg/g) -
      count(chrome, /<button[^>]*>(?:(?!<\/button>)[\s\S])*?<svg/g),
    0,
  );

  // decorative 模式：顶底栏只作展示承托（inert + aria-hidden），正文照常渲染
  const deco = render(Workbench, {
    label: '展示外壳',
    tabs,
    active: 'b',
    decorative: true,
    children: '<button>正文可点</button>',
    world: seasonWorld,
  });
  assert(deco.includes('data-decorative=""'));
  assert.equal(count(deco, /inert="" aria-hidden="true"/g), 2);
  assert(deco.includes('正文可点'));
});

const titled = (html, name) =>
  acts[name].every((line) => html.replace(/<[^>]+>/g, '').includes(line));

await test('第 1 幕开屏：无脚本停在周一清晨定格帧，底景为电路河谷 1，不含强制按钮', () => {
  const html = render(Weekend);
  assert(html.includes('data-beat="ready"'));
  assert(html.includes(stops[3].line));
  for (const check of morningChecks) assert(html.includes(check), check);
  for (const stop of stops) assert(html.includes(stop.at), stop.id);
  assert.equal(count(html, /<figure class="m-ws-win/g), 1);
  assert(html.includes('data-decorative=""'));
  assert(html.includes('/site/work/valley/valley-1-1328.webp'));
  assert(!html.includes('wo-replay'), '服务端无脚本不画重播按钮');
  assert(html.includes('示意'));
});

await test('第 2 幕改一个数（交互 #1）：六个点与八把锁可点，去掉假光标与团队协作标注', () => {
  const html = render(ChangeAct);
  assert(titled(html, 'change'));
  assert(!html.includes('团队协作') && !html.includes('wo-cursor'));
  assert(html.includes('/site/work/valley/valley-2-1328.webp'));
  for (const site of sites)
    assert(html.includes('aria-label="' + site.name + '"'), site.id);
  assert.equal(count(html, /role="button"[^>]*aria-pressed="true"/g), kept.length);
  for (const row of plan(kept.length))
    assert(
      html.includes('按住：' + row.name) && html.includes(row.value),
      row.id,
    );
});

await test('第 3 幕往下问一句：等轴六层纸面与电路河谷 3，首问直达预算原话', () => {
  const html = render(OriginAct);
  assert(titled(html, 'origin'));
  assert(html.includes('/site/work/valley/valley-3-1328.webp'));
  for (const layer of layers)
    assert(
      html.includes('<time>' + layer.date + '</time>') &&
        html.includes(layer.title),
    );
  for (const ask of asks) assert(html.includes(ask.q));
  assert(
    html.includes(asks[0].said) &&
      html.includes(asks[0].who) &&
      !html.includes(asks[1].said),
  );
});

await test('第 4 幕缺一件工具（含 CLI 精华）：无脚本停在终帧，终端、潮汐曲线与 AI 调用齐全', () => {
  const html = render(GrownAct);
  assert(titled(html, 'grown') && html.includes('插件创作 · 预览'));
  assert(html.includes('/site/work/valley/valley-4-1328.webp'));
  for (const step of cliSteps) assert(html.includes(step.verb), step.verb);
  assert(html.includes('西岸灯塔') && html.includes('18:52'));
  assert(html.includes(tideCall.action) && html.includes(tideCall.answerLead));
  assert(html.includes('href="/docs#cli"'));
  assert(!html.includes('wo-replay'), '服务端无脚本不画重播按钮');
});

await test('第 5 幕敢交托（交互 #2）：电路河谷夜景亮灯，无脚本停在外发拦截帧，保留环境/叮嘱开关', () => {
  const html = render(HandoffAct);
  assert(titled(html, 'handoff') && html.includes('示意'));
  assert.match(html, /data-mode="env"/);
  assert(html.includes('/site/work/valley/valley-5-1328.webp'));
  assert(html.includes('/site/work/valley/valley-5-lit-1328.webp'));
  assert(html.includes('data-on="true"'), '定在环境里时河谷灯火亮起');
  for (const look of looks) assert(html.includes(look.worry), look.id);
  assert(html.includes(mail.title) && html.includes(mail.pending));
  for (const [name, value] of mail.facts)
    assert(html.includes(name) && html.includes(value), name);
  for (const mode of watchCopy.modes) assert(html.includes(mode.name), mode.id);
  assert(!html.includes('wo-peek') && !html.includes('wo-shut'));
});

await test('收尾：克制大字、去砖墙、含 CLI 开发者入口、阶段与许可', () => {
  const html = render(Plate);
  assert(titled(html, 'close'));
  assert(html.includes('href="/contact?topic=work"') && html.includes(workHero.go));
  assert(!html.includes('wo-wall'), '已去掉 12 个月示例砖墙');
  for (const [term, line] of plate)
    assert(html.includes(term) && html.includes(line), term);
  assert(html.includes('href="/docs#cli"') && html.includes('插件开发手册'));
  assert(html.includes('tooling/plugin-cli') && html.includes('命令行源码'));
  assert(html.includes('Molis AI Cooperation Source License'));
  assert(plate[0][1].includes(workHero.stage));
});
