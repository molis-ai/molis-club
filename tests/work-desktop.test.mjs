import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
import { workBreak, workHero, workTerms } from '../content/site/work.ts';
import {
  acts,
  allSites,
  asks,
  count as cn,
  doneBy,
  follow,
  kept,
  layers,
  months,
  over,
  plan,
  plate,
  price,
  saturday,
  season,
  seasonWorld,
  sites,
  stops,
  toolsBy,
  wishes,
} from '../content/site/work-season.ts';
import {
  figures,
  fix,
  logOf,
  logs,
  looks,
  mail,
  mailText,
  quote,
  quoteSum,
  settled as watchSettled,
  start as watchStart,
  told,
  verdict,
  verify,
  watch,
  watchCopy,
  writeSource,
  wrongAt,
} from '../content/site/work-trust.ts';
import {
  allIds,
  breakCopy,
  demands,
  DESK,
  HOME,
  landings,
  pathOf,
  pending,
  play,
  pointOf,
  settled,
  tally,
  trail,
  windows,
} from '../content/site/work-break.ts';
import {
  aideCopy,
  clock,
  DECIDE,
  draft,
  knots,
  lightAt,
  lines as projectLines,
  memories,
  memStart,
  minuteAt,
  night,
  NIGHT,
  PAST_X,
  paths,
  pointOf as eventPoint,
  rank,
  rankNote,
  ROLL,
  shownAt,
  threads,
  xOf,
} from '../content/site/work-assistant.ts';

await test('放映季的账：一场十二万加八万筹备，56 万正好四场；八处都照场数算', () => {
  assert.equal(price(6), season.was);
  assert.equal(price(kept.length), season.budget);
  assert.equal(over(kept.length), 0);
  assert(over(5) > 0 && over(3) < 0);
  assert.equal(price(0), 0);
  assert.deepEqual([0, 1, 2, 3].map(saturday), ['7/18', '7/25', '8/1', '8/8']);
  assert.equal(allSites.length, 6);
  assert(kept.every((id) => allSites.includes(id)));
  for (const { at } of sites) assert(at[0] > 40 && at[0] < 480 && at[1] > 25 && at[1] < 225);

  const four = plan(4);
  assert.equal(four.length, 8, '标题里说的八处');
  const value = (rows, id) => rows.find((row) => row.id === id).value;
  assert.deepEqual(
    ['price', 'dates', 'gear', 'crew', 'prints', 'pay', 'deck', 'speech'].map((id) => value(four, id)),
    ['56 万', '7/18–8/8', '4 周', '4 人', '4 套', '三期', '四场', '12 分钟'],
  );
  const six = plan(6);
  for (const row of six) assert.notEqual(row.value, value(four, row.id), row.id + ' 跟着场数变');
  assert.equal(value(plan(1), 'dates'), '7/18');
  assert.equal(value(plan(0), 'dates'), '未定');

  // 按住的那一处不动，放开就跟上
  const held = follow(3, { pay: '三期', gear: '4 周' });
  assert.equal(value(held, 'gear'), '4 周');
  assert.equal(held.filter((row) => row.pinned).length, 2);
  assert.equal(value(held, 'price'), '44 万');
  assert.deepEqual(follow(4, {}).map(({ id, name, value }) => ({ id, name, value })), four);
});

await test('同一个周末前后对得上：开屏、原话、窗口资料和敢交托说的是同一组数', () => {
  assert.deepEqual(stops.map((stop) => stop.at.slice(0, 2)), ['周五', '周五', '周五', '周日', '周一']);
  assert(season.message.includes(season.budget + ' 万'));
  assert(asks[0].said.includes(season.budget + ' 万') && asks[0].who.includes(season.contact));
  for (const ask of asks) {
    assert(ask.layer > 0 && ask.layer < layers.length - 1, ask.q);
    const [month, day] = layers[ask.layer].date.split('/');
    assert(ask.who.includes(month + ' 月 ' + day + ' 日'), '原话的日期就是那一层的日期');
  }
  const sum = seasonWorld.sheet.find(([name]) => name === '合计');
  assert.equal(sum[1], price(kept.length) + ' 万');
  assert(seasonWorld.calendar.some(([day, what]) => day === '7/18 周六' && what.includes(sites[0].name)));
  assert.equal(quote.shows, kept.length);
  assert(mail.body.includes(cn(kept.length) + '场') && mail.body.includes(season.budget + ' 万'));
  assert(mail.facts.some(([, value]) => value.includes(season.budget + ' 万')));
});

await test('收尾那面墙：每个月做成的事只多不少，留下的工具只增不减', () => {
  assert.equal(months.length, 12);
  for (let m = 1; m <= 12; m++) {
    assert(doneBy(m) > doneBy(m - 1));
    assert(toolsBy(m) >= toolsBy(m - 1));
    assert(m === 1 || months[m - 1].done >= months[m - 2].done);
  }
  assert.deepEqual([doneBy(12), toolsBy(12)], [51, 6]);
});

await test('破题：十二件事每个痛点三件，只能处理冒出来的，处理的先后就是注意力走过的线', () => {
  assert.equal(demands.length, 12);
  assert.deepEqual(tally(allIds), [3, 3, 3, 3]);
  assert.equal(new Set(allIds).size, 12);
  for (const demand of demands) {
    assert(windows[demand.win], demand.id);
    const [x, y, w, h] = windows[demand.win].box;
    const [px, py] = pointOf(demand);
    assert(px > x && px < x + w && py > y && py < y + h, demand.id + ' 落在自己的窗口里');
    assert(demand.text && demand.act.length <= 8, demand.id);
  }
  for (const { box } of Object.values(windows))
    assert(box[0] >= 0 && box[1] >= 0 && box[0] + box[2] <= DESK.width && box[1] + box[3] <= DESK.height - 60);
  // 相邻两件不在同一扇窗：每处理一件，注意力都得挪地方
  demands.slice(1).forEach((demand, i) => assert.notEqual(demand.win, demands[i].win, demand.id));

  const start = play(settled, { type: 'start' });
  assert.deepEqual(start, { phase: 'run', shown: 0, handled: [] });
  assert.equal(play(start, { type: 'handle', id: allIds[0] }), start, '还没冒出来的点不掉');
  let state = play(play(start, { type: 'spawn' }), { type: 'spawn' });
  assert.deepEqual(pending(state).map((demand) => demand.id), allIds.slice(0, 2));
  state = play(state, { type: 'handle', id: allIds[1] });
  assert.deepEqual(state.handled, [allIds[1]]);
  assert.equal(play(state, { type: 'handle', id: allIds[1] }), state, '同一件不算两次');
  assert.equal(play(state, { type: 'handle', id: 'nope' }), state);
  assert.equal(play(state, { type: 'finish' }), state, '没处理完不算跑完');
  assert.equal(play(state, { type: 'fold' }), state, '没跑完不能收');
  assert.deepEqual(trail(state.handled), [HOME, pointOf(demands[1])]);
  assert.equal(pathOf(trail(state.handled)), `M${HOME[0]} ${HOME[1]} L${pointOf(demands[1]).join(' ')}`);
  assert.deepEqual(tally(state.handled), [1, 0, 0, 0]);
  assert.deepEqual(tally([allIds[0], allIds[0], 'nope']), [1, 0, 0, 0]);

  for (let i = 0; i < 20; i++) state = play(state, { type: 'spawn' });
  assert.equal(state.shown, 12, '冒完十二件就不再冒');
  for (const id of [...allIds].reverse()) state = play(state, { type: 'handle', id });
  assert.equal(state.handled.length, 12);
  assert.equal(trail(state.handled).length, 13);
  state = play(state, { type: 'finish' });
  assert.equal(state.phase, 'done');
  assert.equal(play(state, { type: 'handle', id: allIds[0] }), state);
  const calm = play(state, { type: 'fold' });
  assert.equal(calm.phase, 'calm');
  assert.equal(play(calm, { type: 'unfold' }).phase, 'done');
  assert.equal(play(state, { type: 'unfold' }), state);
  assert.equal(settled.phase, 'done');
  assert.deepEqual(settled.handled, allIds);
  assert.equal(landings.length, workBreak.pains.length);
});

await test('个人助理：两根暗线在你按下去之前打成结；记着原则和口吻，排序和稿子才是你的', () => {
  // 这一夜：时间只往前走，六件事按先后冒出来，最后一件才是等你的
  assert.equal(minuteAt(0), 0);
  assert.equal(minuteAt(1), NIGHT.minutes);
  for (let p = 0; p < 1; p += 0.01) assert(minuteAt(p + 0.01) >= minuteAt(p));
  assert.deepEqual(clock(0), { day: '周日', time: '20:30' });
  assert.deepEqual(clock(NIGHT.minutes), { day: '周一', time: '08:00' });
  assert.equal(night.length, 6);
  assert(aideCopy.final.includes('六件事'));
  assert.deepEqual([...night].sort((a, b) => a.minute - b.minute), [...night]);
  assert.equal(shownAt(0).length, 0);
  assert.equal(shownAt(NIGHT.minutes).length, night.length);
  assert.deepEqual(night.filter((event) => event.kind === 'ask'), [night.at(-1)]);
  assert.equal(night.filter((event) => event.kind === 'done').length, 3, '办妥的不出声');
  for (const event of night) {
    const [x, y] = eventPoint(event);
    assert(x > 0 && x < ROLL.width && y > 0 && y < ROLL.height, event.id);
  }

  // 只有一条线是亮的；两根线都来自另一个项目，一根是昨晚，一根是三周前
  assert.equal(projectLines.filter((line) => line.lit).length, 1);
  const chat = night.find((event) => event.id === 'chat');
  const promise = night.find((event) => event.id === 'promise');
  assert(chat.line === 'market' && promise.line === 'market');
  assert(knots.chat.when.endsWith(clock(chat.minute).time), '原话的时间就是线上那个点');
  assert(PAST_X < xOf(0), '三周前那句话画在这一夜的左边');
  assert(knots.promise.said.includes('7 月 25 日') && knots.ask.said.includes('7 月 25 日'), '撞在同一天');
  assert.deepEqual(threads(0), { chat: 0, promise: 0, tied: false });
  assert(threads(220).chat > 0 && threads(220).promise === 0, '群里那根线先出发');
  assert(!threads(300).tied && threads(310).tied && threads(NIGHT.minutes).tied);
  assert.deepEqual(lightAt(chat.minute), eventPoint(chat));
  assert.deepEqual(lightAt(promise.minute), eventPoint(promise));
  assert.equal(lightAt(NIGHT.minutes)[0], DECIDE.x, '早上停在你要按的那个点上');

  // 记忆改变判断：记着原则，不失约、不用改口的排第一；不记，要失约的反而排第一
  const loose = { ...memStart, promise: false };
  assert.deepEqual(rank(memStart), ['zhou', 'shift', 'half']);
  assert.deepEqual(rank(loose), ['half', 'zhou', 'shift']);
  assert.notEqual(rankNote(memStart), rankNote(loose));
  assert(paths[rank(memStart)[0]].keepsPromise && !paths[rank(memStart)[0]].outward);
  assert(!paths[rank(loose)[0]].keepsPromise);
  for (const path of Object.values(paths)) {
    assert.equal(draft(path.id, memStart), path.mine);
    assert.equal(draft(path.id, { ...memStart, voice: false }), path.plain);
    assert(path.plain.length > path.mine.length, path.id + '：你的写法比套话短');
    assert(!/尊敬|烦请|敬请/.test(path.mine), path.id);
    // 选哪条路，后面跟着变：落点都在「之后」那一半，每条路都有一处不一样
    for (const item of path.after) assert(item.x > DECIDE.x && item.x < ROLL.width, path.id);
    assert.equal(path.after.filter((item) => item.changed).length, 1, path.id);
  }
  assert.equal(new Set(Object.values(paths).map((path) => JSON.stringify(path.after))).size, 3);
});

await test('敢交托 · 三次回头：一次看一件，时间只往前走；换成只靠叮嘱，时刻不变、看到的变了', () => {
  assert.deepEqual(looks.map((look) => look.id), ['quote', 'check', 'send']);
  for (const look of looks) {
    assert(look.worry.endsWith('？') && look.name && look.where, look.id);
    assert.notEqual(look.env, look.told, look.id);
    assert(told.says[look.id], look.id);
  }
  let state = watchStart;
  assert.equal(verdict(state), null);
  assert.equal(watch(state, { type: 'shut' }), state, '本来就没打开');
  for (const [i, look] of looks.entries()) {
    state = watch(state, { type: 'look' });
    assert.deepEqual([state.open, state.view, state.looked], [true, look.id, i + 1]);
    assert.equal(watch(state, { type: 'look' }), state, '开着的时候不会再开一次');
    const other = watch(state, { type: 'mode', mode: 'told' });
    assert.deepEqual([other.view, other.open, other.looked], [look.id, true, i + 1], '同一眼');
    assert.equal(watch(other, { type: 'mode', mode: 'told' }), other);
    assert.equal(verdict(state), null, '开着的时候不下结论');
    state = watch(state, { type: 'shut' });
  }
  assert.equal(watch(state, { type: 'look' }).view, 'send', '看完三次再看，还是最后那件');
  assert(verdict(state).includes('还在等你'));
  assert(verdict({ ...state, answer: 'yes' }).includes('本来就在等你'));
  assert(verdict({ ...state, mode: 'told' }).includes('收拾'));

  // 直接点某一种担心：看过的次数只增不减
  const jumped = watch(watchStart, { type: 'jump', id: 'check' });
  assert.deepEqual([jumped.looked, jumped.view, jumped.open], [2, 'check', true]);
  assert.equal(watch(jumped, { type: 'jump', id: 'quote' }).looked, 2);
});

await test('敢交托 · 看到的东西：只读写不进去，漏一处不算完，对外发送要你点头', () => {
  // 只读资料
  assert.equal(writeSource(true, quote.wrong), quote.each);
  assert.equal(writeSource(false, quote.wrong), quote.wrong);
  assert.equal(quoteSum(quote.each), 72000);
  assert(logs.quote.some((line) => line.tone === 'stop' && line.text.includes('13,500')));

  // 逐项核对
  assert.equal(figures.length, 24);
  const first = verify(figures);
  assert.deepEqual([first.done, first.count, first.wrong.length], [false, 23, 1]);
  assert.equal(figures[wrongAt].page, '方案 12');
  assert.equal(figures[wrongAt].text, season.was + ' 万', '漏的是砍预算之前的旧总价');
  const full = verify(fix(figures));
  assert.deepEqual([full.done, full.count], [true, 24]);
  assert.equal(verify([]).done, false, '一处都没对不算完');
  assert.equal(figures[wrongAt].text, season.was + ' 万', '补的是新的一份，不改原来那份');

  // 外发先问你
  assert.deepEqual([watchSettled.view, watchSettled.open, watchSettled.answer], ['send', true, null]);
  const tweaked = watch(watchSettled, { type: 'tweak' });
  assert.equal(tweaked.answer, null, '改完还要你点头，不会改完就发');
  assert(mailText(tweaked).endsWith(mail.tail) && !mailText(watchSettled).includes(mail.tail));
  const yes = watch(tweaked, { type: 'answer', value: 'yes' });
  assert.equal(yes.answer, 'yes');
  assert.equal(watch(yes, { type: 'answer', value: 'no' }), yes, '决定过的不再改');
  assert.equal(watch(yes, { type: 'tweak' }), yes);
  const nobody = { ...watchSettled, mode: 'told' };
  assert.equal(watch(nobody, { type: 'answer', value: 'yes' }), nobody, '只靠叮嘱时没人问过你');
  assert(mail.oldFile.includes(season.was + '万') && mail.facts.some(([, value]) => value.includes('收不回')));
  for (const answer of ['yes', 'no']) {
    const lines = logOf('send', answer);
    assert.equal(lines.length, logs.send.length + 1);
    assert(!lines.some((line) => line.tone === 'wait'), '决定过就不再等你');
  }
  assert.equal(logOf('check', 'yes'), logs.check);

  // 只写产品里有依据的机制
  const words = JSON.stringify([looks, logs, mail, watchCopy, told]);
  for (const claim of ['最多花', '用量上限', '回退']) assert(!words.includes(claim), claim);
});

// 和官网用相同的组件，检查没有交互脚本时每一段落定的那一帧。滚动、拖动和动画另在浏览器里看。
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import { createElement } from 'react';
      import { renderToStaticMarkup } from 'react-dom/server';
      export { Workbench } from './app/_site/work/story/shell';
      export { Weekend } from './app/(site)/work/weekend';
      export { DeskAct } from './app/(site)/work/desk';
      export { ChangeAct } from './app/(site)/work/change';
      export { OriginAct } from './app/(site)/work/origin';
      export { GrownAct } from './app/(site)/work/grown';
      export { HandoffAct } from './app/(site)/work/handoff';
      export { AideAct } from './app/(site)/work/aide';
      export { Plate } from './app/(site)/work/plate';
      export { QuarterlyBench } from './app/_site/work/cases/quarterly';
      export { PopupBench } from './app/_site/work/cases/popup';
      export { ShopBench } from './app/_site/work/cases/shop';
      export { CashflowBench } from './app/_site/work/cases/cashflow';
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
      // 测试里没有路由：链接就是普通的 a，跳转不发生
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
  render, Workbench, Weekend, DeskAct, ChangeAct, OriginAct, GrownAct, HandoffAct, AideAct, Plate,
  QuarterlyBench, PopupBench, ShopBench, CashflowBench,
} = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64')
);
const count = (html, pattern) => html.match(pattern)?.length ?? 0;

await test('工作台外壳：叫法照真实产品，画出来的控件都是能按的按钮', () => {
  const tabs = [
    { id: 'home', label: workTerms.home, icon: 'home' },
    { id: 'a', label: '定价表', icon: 'table' },
    { id: 'b', label: '发货单', icon: 'boxes' },
  ];
  const html = render(Workbench, { label: '示意', tabs, active: 'b', onTab() {}, setDressing: ['home'], children: '正文', world: seasonWorld });
  assert.match(html, /^<figure class="m-ws-win[^"]*"/);
  assert(html.includes('data-slot="tab-a"') && html.includes('data-slot="tab-b"'));
  assert(html.includes('data-slot="composer"'));
  assert(html.includes(workTerms.home), '首个页签叫「项目主页」');
  assert(html.includes('placeholder="' + workTerms.input + '"'));
  assert(!html.includes('项目首页') && !html.includes('@ 角色或材料'));
  for (const name of ['你和设置', '项目', '插件', '布局', '置物架', '灵光', '项目资料', '浏览器', '电脑', '讨论'])
    assert(html.includes(name), name);
  // 顶栏和底栏里每一个带图标的控件都是 button；没有只画不接的图标
  const chrome = html.replace(/<div class="m-ws-win-body[\s\S]*?<footer/, '<footer');
  assert(count(chrome, /<button/g) >= 16, '目录、前后、页签、加号、布局、三个圆、状态圆、添加、发送、六个工具');
  assert.equal(count(chrome, /<svg/g) - count(chrome, /<button[^>]*>(?:(?!<\/button>)[\s\S])*?<svg/g), 0);
});

const titled = (html, name) => acts[name].every((line) => html.replace(/<[^>]+>/g, '').includes(line));

await test('开屏：先看到那条消息和还没改的方案；五个时刻都能点，窗口是真实外壳', () => {
  const html = render(Weekend);
  assert(html.includes(season.message) && html.includes(stops[0].line));
  for (const stop of stops) assert(html.includes(stop.at), stop.id);
  assert.equal(count(html, /<figure class="m-ws-win/g), 1);
  assert.equal(count(html, /aria-pressed="true">周五 16:02/g), 1);
  for (const hour of new Set(stops.map((stop) => stop.hour))) assert(html.includes('/coast/studio-' + hour + '.webp'), hour);
  assert(html.includes('示意'));
});

await test('破题：没有脚本时停在跑完的一帧，十二件事都留下记号，要脚本的按钮不画', async () => {
  const flat = render(DeskAct);
  assert(titled(flat, 'desk') && flat.includes(breakCopy.sum) && flat.includes('示意'));
  assert.match(flat, /data-phase="done"/);
  assert.equal(count(flat, /data-win="/g), Object.keys(windows).length);
  for (const { name } of Object.values(windows)) assert(flat.includes(name), name);
  assert.equal(count(flat, /class="wk-ask" data-state="done"/g), demands.length);
  assert.equal(count(flat, /data-state="live"/g), 0);
  for (const demand of demands) assert(flat.includes('<b>' + demand.act + '</b>'), demand.id);
  assert(flat.includes('d="' + pathOf(trail(allIds)) + '"'), '线是完整的一团');
  for (const pain of workBreak.pains) assert(flat.includes(pain.name + ' 3'), pain.id);
  assert(!flat.includes(breakCopy.fold) && !flat.includes(breakCopy.again) && !flat.includes('m-ws-win'));
  // 收进去以后指着的四个控件，外壳里确实有
  const shell = await readFile('app/_site/work/story/shell.tsx', 'utf8');
  for (const name of ['m-ws-state', 'm-ws-rings', 'm-ws-tools']) assert(shell.includes(name), name);
});

await test('改一个数：六个点都能点，八处各带一个按住的开关', () => {
  const html = render(ChangeAct);
  assert(titled(html, 'change') && html.includes('团队协作 · 开发中'));
  for (const site of sites) assert(html.includes('aria-label="' + site.name + '"'), site.id);
  assert.equal(count(html, /role="button"[^>]*aria-pressed="true"/g), kept.length);
  for (const row of plan(kept.length)) assert(html.includes('按住：' + row.name) && html.includes(row.value), row.id);
});

await test('往下问一句：每一层都有日期，第一问直接钻到预算那天的原话', () => {
  const html = render(OriginAct);
  assert(titled(html, 'origin'));
  for (const layer of layers) assert(html.includes('<time>' + layer.date + '</time>') && html.includes(layer.title));
  for (const ask of asks) assert(html.includes(ask.q));
  assert(html.includes(asks[0].said) && html.includes(asks[0].who) && !html.includes(asks[1].said));
});

await test('说一句就有：四句话各长出一扇完整的窗口，每扇都带着做出来的成品', () => {
  const html = render(GrownAct);
  assert(titled(html, 'grown') && html.includes('插件创作 · 预览'));
  assert(html.includes(wishes[0].say) && !html.includes(wishes[1].say));
  for (const wish of wishes) assert(html.includes('>' + wish.name + '</button>'), wish.id);
  const product = {
    quarterly: [QuarterlyBench, ['desk', 'book']],
    popup: [PopupBench, ['plan', 'drawing']],
    shop: [ShopBench, ['desk', 'builder', 'board', 'report']],
    cashflow: [CashflowBench, ['sandbox', 'plan']],
  };
  assert.deepEqual(Object.keys(product), wishes.map((wish) => wish.id));
  for (const [id, [Bench, tabs]] of Object.entries(product)) {
    const bench = render(Bench);
    assert.equal(count(bench, /<figure class="m-ws-win/g), 1, id);
    for (const tab of tabs) assert(bench.includes('data-slot="tab-' + tab + '"'), id + ' ' + tab);
  }
});

await test('手机上一次看一段：分段钮和窗口里的块一一对上，桌面上不画这排钮', async () => {
  const css = await readFile('app/_site/work/story/kit.css', 'utf8');
  assert.match(css, /^\.m-ws-parts \{\s*display: none;/m);
  for (const [Bench, active] of [
    [PopupBench, 0],
    [ShopBench, 0],
    [CashflowBench, 1],
  ]) {
    const html = render(Bench);
    const bar = html.match(/<fieldset class="m-ws-parts"[\s\S]*?<\/fieldset>/)[0];
    const names = count(bar, /<button/g);
    assert.equal(count(bar, /aria-pressed="true"/g), 1);
    assert(html.includes('data-part="' + active + '"'));
    const blocks = new Set([...html.matchAll(/data-p="([\d ]+)"/g)].flatMap((match) => match[1].split(' ')));
    assert.deepEqual([...blocks].map(Number).sort((a, b) => a - b), Array.from({ length: names }, (_, i) => i), '每一段都有东西，每一块都有段');
    for (let i = 0; i < names; i++) assert(css.includes(`[data-part='${i}'] [data-p]:not([data-p~='${i}'])`), '样式里有第 ' + i + ' 段');
  }
});

await test('敢交托：没有脚本时停在第三次回头，三种担心都能点，要脚本的按钮不画', () => {
  const html = render(HandoffAct);
  assert(titled(html, 'handoff') && html.includes('示意'));
  assert.match(html, /data-open="" data-mode="env"/);
  for (const look of looks) assert(html.includes(look.worry) && html.includes('data-slot="tab-' + look.id + '"'), look.id);
  assert(html.includes(looks[2].time) && html.includes(looks[2].env));
  assert(html.includes(mail.title) && html.includes(mailText(watchSettled)));
  for (const [name, value] of mail.facts) assert(html.includes(name) && html.includes(value), name);
  for (const label of ['同意', '拒绝', '改一下']) assert(html.includes('>' + label + '</button>'), label);
  assert(!html.includes(watchCopy.sent) && !html.includes(watchCopy.declined));
  assert(!html.includes('wo-peek') && !html.includes('wo-switch') && !html.includes('wo-shut'));
});

await test('个人助理：没有脚本时停在清晨，结已打好，那一件事和按原则排第一的路都在', () => {
  const html = render(AideAct);
  assert(titled(html, 'aide') && html.includes('跨项目记忆 · 开发中') && html.includes('示意'));
  assert(html.includes('周一') && html.includes('08:00'));
  for (const event of night) assert(html.includes(event.label) && html.includes(event.note), event.id);
  assert.equal(count(html, /<button type="button" class="wo-event"/g), 3, '两个出处和那个结可以点开看原话');
  assert.equal(count(html, /stroke-dashoffset:0/g), 2, '两根线都画到了头');
  for (const line of projectLines) assert(html.includes(line.name), line.id);
  assert(html.includes(aideCopy.clash) && html.includes(aideCopy.final));
  let last = -1;
  for (const id of rank(memStart)) {
    const at = html.indexOf('<b>' + paths[id].name);
    assert(at > last, id);
    last = at;
  }
  assert(html.includes(rankNote(memStart)) && html.includes(draft('zhou', memStart)));
  assert.equal(count(html, /role="switch" aria-checked="true"/g), memories.length);
  for (const item of paths.zhou.after) assert(html.includes(item.text), item.text);
  assert(!html.includes(aideCopy.sent) && !html.includes('type="range"') && !html.includes('wo-source'));
});

await test('收尾：两个入口、阶段、数据和许可写清', () => {
  const html = render(Plate);
  assert(titled(html, 'close'));
  assert(html.includes('href="/contact?topic=work"') && html.includes(workHero.go));
  assert(html.includes('做成 51 件事') && html.includes('留下 6 件工具'));
  assert.equal(count(html, /<rect data-tool="true"/g), 6);
  for (const [term, line] of plate) assert(html.includes(term) && html.includes(line), term);
  assert(html.includes('Molis AI Cooperation Source License'));
  assert(plate[0][1].includes(workHero.stage));
});
