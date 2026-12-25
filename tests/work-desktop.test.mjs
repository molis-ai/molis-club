import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
import { workBreak, workCases, workEnd, workHero, workTerms } from '../content/site/work.ts';
import { story } from '../content/site/work-story/home-work.ts';
import {
  afternoon,
  cardLength,
  cardLines,
  cardStage,
  CARD_START,
  CARTONS,
  cartons,
  dusk,
  firstWrite,
  hands,
  logOf,
  logs,
  looks,
  MISSED,
  notice,
  noticeText,
  PER_CARTON,
  quote,
  quoteSum,
  settled as trustSettled,
  start as trustStart,
  timeOf,
  told,
  trustCopy,
  verdict,
  verifyCartons,
  writeSource,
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
  assistantCopy,
  clash,
  clock as nightClock,
  DECIDE,
  draft as draftOf,
  knots,
  lightAt,
  lines as projectLines,
  memStart,
  minuteAt,
  night,
  NIGHT,
  paths,
  pointOf as eventPoint,
  rank,
  rankNote,
  ROLL,
  shortfall,
  shownAt,
  threads,
  xOf,
} from '../content/site/work-assistant.ts';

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
  // 撞在哪：数是对得上的
  assert.equal(clash.launch + clash.corp - clash.capacity, shortfall);
  assert.equal(shortfall, 100);
  assert.equal(clash.corp, story.corp.boxes);
  assert(assistantCopy.clashLine.includes(String(clash.launch)) && assistantCopy.math.includes(String(shortfall)));

  // 这一夜：时间只往前走，七件事按先后冒出来，最后一件才是等你的
  assert.equal(minuteAt(0), 0);
  assert.equal(minuteAt(1), NIGHT.minutes);
  for (let p = 0; p < 1; p += 0.01) assert(minuteAt(p + 0.01) >= minuteAt(p));
  assert.deepEqual(nightClock(0), { day: '周一', time: '18:40' });
  assert.deepEqual(nightClock(NIGHT.minutes), { day: '周二', time: '08:30' });
  assert.equal(night.length, 7);
  assert.deepEqual([...night].sort((a, b) => a.minute - b.minute), [...night]);
  assert.equal(shownAt(0).length, 0);
  assert.equal(shownAt(NIGHT.minutes).length, night.length);
  assert.equal(night.filter((event) => event.kind === 'ask').length, 1);
  assert.equal(night.at(-1).kind, 'ask');
  assert.equal(night.filter((event) => event.kind === 'done').length, 3, '办妥的不出声');
  assert(assistantCopy.final.includes(String(night.length)));
  for (const event of night) {
    const [x, y] = eventPoint(event);
    assert(x > 0 && x < ROLL.width && y > 0 && y < ROLL.height, event.id);
  }

  // 只有一条线是亮的；两根线来自另外两条，一根来自昨晚，一根来自三周前
  assert.equal(projectLines.filter((line) => line.lit).length, 1);
  assert.equal(knots.kiln.at[1], projectLines[2].y);
  assert.equal(knots.promise.at[1], projectLines[1].y);
  assert(knots.promise.at[0] < xOf(0), '三周前那句话画在这一夜的左边');
  assert(knots.promise.said.includes(story.corp.promise));
  assert.deepEqual(knots.decide.at, [DECIDE.x, DECIDE.y]);
  assert.deepEqual(threads(0), { kiln: 0, promise: 0, tied: false });
  assert.equal(threads(300).promise, 0, '窑那根线先出发');
  assert(threads(300).kiln > 0 && !threads(300).tied);
  assert.deepEqual(threads(440), { kiln: 1, promise: 1, tied: true });
  assert(threads(NIGHT.minutes).tied);
  assert.deepEqual(lightAt(272), knots.kiln.at, '暖光 23:12 在窑那里');
  assert.deepEqual(lightAt(340), knots.promise.at, '然后回到三周前那句话');
  assert(lightAt(NIGHT.minutes)[0] === DECIDE.x, '早上停在你要按的那个点上');

  // 记忆改变判断：记着原则，不用改口的排第一；不记，要改口的反而排第一
  assert.deepEqual(rank(memStart), ['keep', 'both', 'launch']);
  assert.deepEqual(rank({ ...memStart, promise: false }), ['launch', 'both', 'keep']);
  assert.notEqual(rankNote(memStart), rankNote({ ...memStart, promise: false }));
  assert(paths[rank(memStart)[0]].keepsPromise && !paths[rank(memStart)[0]].outward);
  assert(!paths[rank({ ...memStart, promise: false })[0]].keepsPromise);
  // 记忆改变口吻：不记就是通用写法；你改的那一句只在你的口吻里生效
  for (const path of Object.values(paths)) {
    assert.equal(draftOf(path.id, memStart), path.mine.join(''));
    assert.equal(draftOf(path.id, { ...memStart, voice: false }), path.plain);
    assert.equal(draftOf(path.id, { ...memStart, voice: false }, true), path.plain);
    assert.equal(draftOf(path.id, memStart, true), path.mine[0] + path.tailEdited);
    assert(path.plain.length > path.mine.join('').length, path.id + '：你的写法比套话短');
    assert(!path.mine.join('').includes('尊敬') && !path.mine.join('').includes('烦请'));
    assert(path.lesson && path.go && path.to);
    // 选哪条路，后面跟着变：落点都在「之后」那一半，并且各不相同
    for (const item of path.after) assert(item.x > DECIDE.x && item.x < ROLL.width, path.id);
    assert(path.after.some((item) => item.changed) || path.id === 'keep');
  }
  const after = Object.values(paths).map((path) => JSON.stringify(path.after));
  assert.equal(new Set(after).size, 3);
  assert.equal(paths.keep.launch, 400);
  assert.equal(paths.launch.launch + clash.corp > clash.capacity, true, '保首发那条路只能让年礼晚到');
});

await test('敢交托 · 三次回头：一次看一件，合上才接着写；换成只靠叮嘱，时刻不变、看到的变了', () => {
  assert.deepEqual(looks.map((look) => look.id), ['quote', 'ship', 'notice']);
  for (const look of looks) {
    assert(look.worry.endsWith('？') && look.name && look.how, look.id);
    assert.notEqual(look.env, look.told, look.id);
  }

  let state = trustStart;
  assert.deepEqual([timeOf(state), cardStage(state), verdict(state)], ['14:00', 0, null]);
  assert.equal(afternoon(state, { type: 'shut' }), state, '门本来就合着');
  const seen = [];
  for (const [i, look] of looks.entries()) {
    state = afternoon(state, { type: 'look' });
    assert.deepEqual([state.open, state.view, state.looked], [true, look.id, i + 1]);
    assert.equal(afternoon(state, { type: 'look' }), state, '门开着，不会再开一次');
    assert.equal(cardStage(state), i, '窗口开着时你没在写');
    seen.push(timeOf(state));
    const other = afternoon(state, { type: 'mode', mode: 'told' });
    assert.deepEqual([other.view, other.open, timeOf(other)], [look.id, true, look.time], '同一个时刻');
    assert.equal(cardStage(other), 0, '只靠叮嘱的下午，卡片停在第一句');
    state = afternoon(state, { type: 'shut' });
    assert.equal(cardStage(state), i + 1, '安心回来一次，写完一句');
    seen.push(timeOf(state));
  }
  assert.deepEqual([...seen].sort(), seen, '钟只往前走');
  assert.equal(afternoon(state, { type: 'look' }).view, 'notice', '看完三次再推门，还是最后那件');
  assert.equal(cardStage(afternoon(state, { type: 'look' })), 3, '又看一眼，写好的还在');
  assert(verdict(state).includes('还在等你'));
  assert(verdict({ ...state, answer: 'yes' }).includes('本来就在等你'));
  assert(verdict({ ...state, mode: 'told' }).includes('收拾'));
  assert.deepEqual(afternoon(state, { type: 'again', mode: 'told' }), { ...trustStart, mode: 'told' });

  // 直接点某一种担心：看过的次数只增不减
  const jumped = afternoon(trustStart, { type: 'jump', id: 'ship' });
  assert.deepEqual([jumped.looked, jumped.view, jumped.open], [2, 'ship', true]);
  assert.deepEqual([afternoon(jumped, { type: 'jump', id: 'quote' }).looked], [2]);

  assert.equal(cardLength(0), CARD_START);
  assert.equal(cardLength(1), cardLines[0].length);
  assert.equal(cardLength(3), cardLines.join('').length);
  assert.deepEqual(hands('15:00'), { hour: 450, minute: 5400 });
  assert(hands('14:50').minute > hands('14:20').minute, '分针不倒转');
  assert.equal(dusk('14:00'), 0);
  assert.equal(dusk('17:30'), 1);
});

await test('敢交托 · 看到的东西：只读写不进去，少一箱不算完，对外发送要你点头', () => {
  // 只读资料
  assert.equal(writeSource(true, quote.wrong), quote.price);
  assert.equal(writeSource(false, quote.wrong), quote.wrong);
  assert.equal(quoteSum(quote.price), 7400);
  assert.notEqual(quoteSum(quote.wrong), quoteSum(quote.price));

  // 逐项核对
  assert.equal(CARTONS * PER_CARTON, story.reservations);
  const first = verifyCartons(firstWrite);
  assert.deepEqual([first.done, first.count, first.gap, first.missing], [false, CARTONS - 1, PER_CARTON, [MISSED]]);
  const full = verifyCartons(cartons);
  assert(full.done && full.gap === 0 && full.boxes === story.reservations);
  const padded = verifyCartons([...firstWrite, 1, 1, 0, CARTONS + 1]);
  assert.deepEqual([padded.done, padded.count], [false, CARTONS - 1], '重复的和不存在的箱号不充数');

  // 外发先问你
  const waiting = trustSettled;
  assert.equal(waiting.answer, null);
  const tweaked = afternoon(waiting, { type: 'tweak' });
  assert.equal(tweaked.answer, null, '改完还要你点头，不会改完就发');
  assert(noticeText(tweaked).endsWith(notice.tail) && !noticeText(waiting).includes(notice.tail));
  const yes = afternoon(tweaked, { type: 'answer', value: 'yes' });
  assert.equal(yes.answer, 'yes');
  assert.equal(afternoon(yes, { type: 'answer', value: 'no' }), yes, '决定过的不再改');
  assert.equal(afternoon(yes, { type: 'tweak' }), yes);
  const toldState = { ...waiting, mode: 'told' };
  assert.equal(afternoon(toldState, { type: 'answer', value: 'yes' }), toldState, '只靠叮嘱时没人问过你');
  assert(noticeText({ mode: 'told', tweaked: false }).includes(notice.wrongDay));
  assert(!noticeText(waiting).includes(notice.wrongDay));
  assert(notice.facts.some(([, value]) => value.includes('收不回')));
  assert.equal(logOf('notice', null), logs.notice);
  for (const answer of ['yes', 'no']) {
    const lines = logOf('notice', answer);
    assert.equal(lines.length, logs.notice.length + 1);
    assert(!lines.some((line) => line.tone === 'wait'), '决定过就不再等你');
  }
  assert.equal(logOf('ship', 'yes'), logs.ship);

  // 只写产品里有依据的机制
  const words = JSON.stringify([looks, logs, notice, trustCopy, told]);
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
      export { Break } from './app/(site)/work/stream';
      export { Trust } from './app/(site)/work/trust';
      export { Closing } from './app/(site)/work/closing';
      export { CasesChapter } from './app/_site/work/cases/chapter';
      export { Assistant } from './app/(site)/work/assistant';
      export { quarterlyMeta } from './content/site/work-cases/quarterly';
      export { popupMeta } from './content/site/work-cases/popup';
      export { shopMeta } from './content/site/work-cases/shop';
      export { cashflowMeta } from './content/site/work-cases/cashflow';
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
const { render, Workbench, Break, Trust, Closing, CasesChapter, Assistant, quarterlyMeta, popupMeta, shopMeta, cashflowMeta } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64')
);
const count = (html, pattern) => html.match(pattern)?.length ?? 0;

await test('工作台外壳：叫法照真实产品，画出来的控件都是能按的按钮', () => {
  const tabs = [
    { id: 'home', label: workTerms.home, icon: 'home' },
    { id: 'a', label: '定价表', icon: 'table' },
    { id: 'b', label: '发货单', icon: 'boxes' },
  ];
  const html = render(Workbench, { label: '示意', tabs, active: 'b', onTab() {}, setDressing: ['home'], children: '正文' });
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

await test('破题：没有脚本时停在跑完的一帧，四重痛点各有现象、根因和回答，回答连到对应的一幕', async () => {
  const flat = render(Break);
  assert(flat.includes(workBreak.title) && flat.includes(workBreak.turn));
  assert.deepEqual(workBreak.pains.map((pain) => pain.answer), ['看全局', '接得上', '留得住', '敢交托']);
  for (const pain of workBreak.pains) {
    for (const text of [pain.name, pain.short, pain.line, pain.cause, pain.answer]) assert(flat.includes(text), pain.id);
    assert(flat.includes('href="' + pain.href + '"'), pain.id);
  }
  assert.match(flat, /data-phase="done"/);
  assert.equal(count(flat, /data-win="/g), Object.keys(windows).length);
  for (const { name } of Object.values(windows)) assert(flat.includes(name), name);
  assert.equal(count(flat, /class="wk-ask" data-state="done"/g), demands.length, '十二件事都留下了记号');
  assert.equal(count(flat, /data-state="live"/g), 0);
  for (const demand of demands) assert(flat.includes('<b>' + demand.act + '</b>'), demand.id);
  assert(flat.includes('d="' + pathOf(trail(allIds)) + '"'), '线是完整的一团');
  assert.equal(count(flat, /<text /g), demands.length);
  assert.equal(count(flat, /×3</g), workBreak.pains.length);
  assert(flat.includes(breakCopy.sum) && flat.includes('界面示意'));
  // 要脚本才能用的按钮，没有脚本时不画；真实工作台也还没出现
  assert(!flat.includes(breakCopy.fold) && !flat.includes(breakCopy.again) && !flat.includes('m-ws-win'));
  assert.equal(count(flat, /aria-pressed="true"/g), 0);
  assert.equal(count(flat, /<button/g), workBreak.pains.length, '只有四张卡是按钮');
  // 四个回答落到的锚点都在页面上
  const sources = await Promise.all(
    ['app/_site/work/story/arrival.tsx', 'app/_site/work/story/ripple.tsx', 'app/_site/work/story/builder.tsx', 'app/(site)/work/trust.tsx'].map(
      (file) => readFile(file, 'utf8'),
    ),
  );
  workBreak.pains.forEach((pain, i) => assert(sources[i].includes('id="' + pain.href.slice(1) + '"'), pain.href));
  // 收进去以后指着的四个控件，外壳里确实有
  const shell = await readFile('app/_site/work/story/shell.tsx', 'utf8');
  for (const name of ['m-ws-state', 'm-ws-rings', 'm-ws-tools']) assert(shell.includes(name), name);
});

await test('敢交托：没有脚本时停在第三次回头，三种担心各对应一个功能，要脚本的按钮不画', () => {
  const trust = render(Trust);
  assert.match(trust, /<section class="m-ws-chapter wt" id="wk-trust"/);
  assert(trust.includes(trustCopy.line) && trust.includes('界面示意'));
  for (const look of looks) for (const text of [look.worry, look.name, look.how]) assert(trust.includes(text), look.id);
  assert.match(trust, /data-mode="env" data-open="true" data-look="3"/);
  assert(trust.includes(looks[2].time) && trust.includes(looks[2].env));
  // 窗口是真实外壳，三个页签都在，正文是等你定的那件
  assert.equal(count(trust, /<figure class="m-ws-win/g), 1);
  for (const look of looks) assert(trust.includes('data-slot="tab-' + look.id + '"'), look.id);
  assert(trust.includes(notice.title) && trust.includes(noticeText(trustSettled)));
  for (const [name, value] of notice.facts) assert(trust.includes(name) && trust.includes(value), name);
  for (const label of ['同意', '拒绝', '改一下']) assert(trust.includes('>' + label + '</button>'), label);
  assert(!trust.includes(trustCopy.sent) && !trust.includes(trustCopy.declined));
  // 卡片写完前两句；对照的那个下午和开合的按钮都没画
  assert(trust.includes('<span class="sr-only">' + cardLines.slice(0, 2).join('') + '</span>'));
  assert(!trust.includes('wt-told') && !trust.includes('wt-peek') && !trust.includes('wt-modes'));
  for (const file of ['room.webp', 'door.webp']) assert(trust.includes('/site/work/trust/' + file), file);
});

await test('长出来的样子：四张工作台一次走进一张，没有脚本时显示第一张，四张的名字都在', () => {
  const html = render(CasesChapter);
  const metas = [quarterlyMeta, popupMeta, shopMeta, cashflowMeta];
  assert(html.includes(workCases.name) && html.includes(workCases.line));
  assert.match(html, /<section class="m-ws-chapter wcx" id="wk-cases"/);
  for (const meta of metas) for (const part of meta.scene.split(' · ')) assert(html.includes(part), meta.id);
  assert.equal(count(html, /class="wcx-pick"/g), 1);
  assert.equal(count(html.match(/<ol class="wcx-pick">[\s\S]*?<\/ol>/)[0], /<button/g), metas.length);
  // 只挂载第一张；嵌进这一章时不再各带幕名和大标题，几拍还在
  assert.equal(count(html, /class="m-ws wc-act"/g), 1);
  assert(html.includes('id="wc-' + quarterlyMeta.id + '"') && html.includes('data-embed="true"'));
  assert(!html.includes(quarterlyMeta.title) && !html.includes('wc-kicker'));
  for (const cue of quarterlyMeta.cues) assert(html.includes(cue.label) && html.includes(cue.line), cue.id);
  assert.equal(count(html, /<figure class="m-ws-win/g), 1);
  assert(html.includes('界面示意'));
});

await test('个人助理：没有脚本时停在清晨，结已打好，那一件事和按原则排第一的路都在', () => {
  const html = render(Assistant);
  assert.match(html, /<section class="m-ws-chapter wa" id="hw-assistant"/);
  assert(html.includes(assistantCopy.line) && html.includes(assistantCopy.stage));
  assert(html.includes('周二') && html.includes('08:30'));
  assert.equal(count(html, /class="wa-event"/g), night.length);
  for (const event of night) assert(html.includes(event.label) && html.includes(event.note), event.id);
  assert.equal(count(html, /<button type="button" class="wa-event"/g), 3, '两个出处和那个结可以点开看原话');
  assert(html.includes('class="wa-knot"'));
  assert.equal(count(html, /stroke-dashoffset:0/g), 2, '两根线都画到了头');
  for (const line of projectLines) assert(html.includes(line.name), line.id);
  assert(html.includes(assistantCopy.clashLine) && html.includes(assistantCopy.math));
  const order = rank(memStart).map((id) => paths[id].name);
  let last = -1;
  for (const name of order) {
    const at = html.indexOf('<b>' + name + '</b>');
    assert(at > last, name);
    last = at;
  }
  assert(html.includes(rankNote(memStart)) && html.includes(draftOf('keep', memStart)));
  assert.equal(count(html, /role="switch" aria-checked="true"/g), 2);
  for (const item of paths.keep.after) assert(html.includes(item.text), item.text);
  assert(html.includes(assistantCopy.unsent) && !html.includes(assistantCopy.sent) && !html.includes(assistantCopy.learn));
  assert(!html.includes('type="range"') && !html.includes(assistantCopy.replay), '时间条要脚本才能用，没有脚本时不画');
  assert(!html.includes('wa-source'));
  assert(html.includes('界面示意'));
});

await test('收尾：写下的话不进地址栏，阶段与许可写清', () => {
  const end = render(Closing);
  assert.match(end, /<form class="wk-try" action="\/contact">/);
  assert(end.includes('<input type="hidden" name="topic" value="work"/>'));
  assert.equal(count(end, /name="/g), 1, '留言框没有 name，不会被带进地址栏');
  assert(end.includes('href="/contact?topic=work"'));
  assert(end.includes(workEnd.ask) && !end.includes('wk-desk'), '示意小桌已退场');
  assert(end.includes(workEnd.belief.slice(0, 5)) && end.includes(workEnd.release));
  for (const line of workEnd.hopes) assert(end.includes(line));
  assert(end.includes(workHero.stage) && end.includes('Molis AI Cooperation Source License'));
});
