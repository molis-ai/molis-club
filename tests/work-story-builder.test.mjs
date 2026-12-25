import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AGENTS,
  BOX,
  BUDGET,
  DEFAULT_BOX,
  DISCOUNT,
  FILES,
  ITEMS,
  MARGIN_LINE,
  START_STATE,
  builderCopy,
  calc,
  pack,
  pct,
  runAction,
  sayFor,
  setQty,
  toggleItem,
  whyText,
} from '../content/site/work-story/home-builder.ts';
import { story } from '../content/site/work-story/home-work.ts';

const near = (actual, expected, message) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${message}: ${actual} ≠ ${expected}`);

void test('这一单取自整页故事：两百盒、每盒预算一百五，一共读过 7 份文件', () => {
  assert.equal(BUDGET, story.corp.budget);
  assert.equal(START_STATE.qty, story.corp.boxes);
  assert.equal(FILES.length, 7);
  assert.equal(FILES.filter((f) => f.file.startsWith('报价单_')).length, 4);
  assert.match(builderCopy.reply, /四家供应商的报价单.*一共 7 份/);
  assert.ok(!builderCopy.reply.includes('边看边改'));
  // 每件物料的出处都在这 7 份文件里，读完 7 份正好长出全部 9 件
  const files = new Set(FILES.map((f) => f.file));
  for (const item of ITEMS) assert.ok(files.has(item.src), `${item.name} 的出处 ${item.src}`);
  assert.deepEqual(FILES.flatMap((f) => f.items).sort(), ITEMS.map((i) => i.id).sort());
  assert.equal(AGENTS.length, 3);
});

void test('默认内容：643 g、运费 ¥6、毛利 30.1%、10/17 能发', () => {
  const sum = calc(DEFAULT_BOX, 200);
  near(sum.cost, 98.8, '每盒成本');
  assert.equal(sum.weight, 643);
  assert.equal(sum.ship, 6);
  assert.equal(pct(sum.margin), '30.1%');
  assert.equal(sum.md, '10/17');
  assert.equal(sum.weekday, '周六');
  assert.equal(sum.thisWeek, true);
  assert.equal(sum.late, null);
  assert.equal(whyText(sum), '盒内物料库存都够');
  assert.equal(sum.cells, 14);
});

void test('放进陶杯：过 1 kg，运费跳到 ¥10，缺 60 只推到 10/29，毛利 12.8% 跌破 20% 线', () => {
  const { state, rejected } = toggleItem(START_STATE, 'cup');
  assert.equal(rejected, undefined);
  const sum = calc(state.box, state.qty);
  assert.equal(sum.weight, 1023);
  assert.equal(sum.ship, 10);
  assert.equal(sum.md, '10/29');
  assert.equal(sum.thisWeek, false);
  assert.equal(sum.late?.item.id, 'cup');
  assert.equal(sum.late?.short, 60);
  assert.equal(whyText(sum), '陶杯缺 60 只，陶坊补货 12 天');
  assert.equal(pct(sum.margin), '12.8%');
  assert.ok(sum.margin < MARGIN_LINE);
  const say = sayFor(state);
  assert.equal(
    say.text,
    '陶杯让这盒过了 1 kg，运费从 ¥6 跳到 ¥10；库存也只有 140 只，两百盒要等陶坊补货 12 天。换成折叠滤杯，能回到 1 kg 内，这周就能发。',
  );
  assert.deepEqual(say.action, { label: '换成折叠滤杯', kind: 'swap-cup' });
});

void test('换成折叠滤杯：回到 1 kg 内，这周能发，毛利不低于 20%，可以出报价单', () => {
  const withCup = toggleItem(START_STATE, 'cup').state;
  const state = runAction(withCup, 'swap-cup');
  assert.ok(!state.box.includes('cup') && state.box.includes('filter'));
  const sum = calc(state.box, state.qty);
  assert.equal(sum.weight, 729);
  assert.equal(sum.ship, 6);
  assert.equal(sum.md, '10/17');
  assert.equal(sum.thisWeek, true);
  assert.equal(pct(sum.margin), '20.5%');
  assert.ok(sum.margin >= MARGIN_LINE);
  const say = sayFor(state);
  assert.equal(say.action?.kind, 'quote');
  const quoted = runAction(state, 'quote');
  assert.match(sayFor(quoted).text, /^报价单已生成：6 件物料，200 盒，10\/17 发货/);
  // 动过盒子，报价单作废
  assert.equal(toggleItem(quoted, 'card').state.quoted, false);
});

void test('搭完后的第一句话带出客户想加陶杯；试过一次就不再提', () => {
  const first = sayFor(START_STATE);
  assert.match(first.text, /^每盒成本 ¥98\.8，毛利 30\.1%，10\/17 能发。客户刚回消息，想再加一只陶杯。$/);
  assert.deepEqual(first.action, { label: '放进陶杯', kind: 'add-cup' });
  const added = runAction(START_STATE, 'add-cup');
  assert.ok(added.box.includes('cup'));
  assert.equal(added.asked, false);
  const back = toggleItem(added, 'cup').state;
  assert.deepEqual([...back.box].sort(), [...DEFAULT_BOX].sort());
  assert.equal(sayFor(back).action?.kind, 'quote');
});

void test('300 盒：97 折，咖啡豆缺 40 袋，现烘 3 天推到 10/20', () => {
  const state = setQty(START_STATE, 300);
  const sum = calc(state.box, state.qty);
  assert.equal(DISCOUNT[300], 0.97);
  near(sum.cost, 98.8 * 0.97, '每盒成本');
  assert.equal(sum.late?.item.id, 'bean');
  assert.equal(sum.late?.short, 40);
  assert.equal(sum.md, '10/20');
  assert.match(sayFor(state).text, /咖啡豆库存 260 袋，三百盒缺 40 袋，现烘 3 天，最早 10\/20 发/);
});

void test('500 盒：93 折，桂花蜂蜜缺 200 瓶，蜂场补货 10 天推到 10/27', () => {
  const sum = calc(DEFAULT_BOX, 500);
  assert.equal(DISCOUNT[500], 0.93);
  near(sum.cost, 98.8 * 0.93, '每盒成本');
  assert.equal(sum.late?.item.id, 'honey');
  assert.equal(sum.late?.short, 200);
  assert.equal(sum.md, '10/27');
  assert.ok(sum.margin > calc(DEFAULT_BOX, 200).margin, '折扣让毛利变高');
});

void test('装箱：同一组东西永远排成同一个样子，互不重叠，都在 6 × 4 以内', () => {
  const check = (box) => {
    const layout = pack(box);
    assert.ok(layout, `${box.join(',')} 应当放得下`);
    const seen = new Set();
    for (const id of box) {
      const item = ITEMS.find((i) => i.id === id);
      if (!item.w) {
        assert.equal(layout[id], undefined, '腰封不占格');
        continue;
      }
      const slot = layout[id];
      assert.ok(slot, `${id} 有位置`);
      assert.ok(slot.col + item.w <= BOX.cols && slot.row + item.h <= BOX.rows, `${id} 没出界`);
      for (let y = 0; y < item.h; y++)
        for (let x = 0; x < item.w; x++) {
          const key = `${slot.col + x},${slot.row + y}`;
          assert.ok(!seen.has(key), `${id} 与别的重叠在 ${key}`);
          seen.add(key);
        }
    }
    return layout;
  };
  const base = check(DEFAULT_BOX);
  assert.deepEqual(base, pack([...DEFAULT_BOX].reverse()), '顺序无关');
  assert.deepEqual(base.bean, { col: 0, row: 0 });
  check([...DEFAULT_BOX, 'cup']);
  check([...DEFAULT_BOX, 'band']);
  // 陶杯和折叠滤杯占格一样，换的时候别的东西不用动
  const cup = check([...DEFAULT_BOX, 'cup']);
  const filter = check([...DEFAULT_BOX, 'filter']);
  assert.deepEqual(cup.cup, filter.filter);
  for (const id of DEFAULT_BOX) assert.deepEqual(cup[id], filter[id]);
  // 首次适应排不下、换个顺序能排下的组合
  check(['bean', 'cup', 'filter', 'sun', 'wash', 'honey', 'card']);
  check(['bean', 'cup', 'filter', 'cookie', 'sun', 'wash', 'honey']);
});

void test('八件占格的物料合计 26 格，全放放不下；放不下时状态不变', () => {
  const all = ITEMS.filter((i) => i.w > 0).map((i) => i.id);
  assert.equal(all.length, 8);
  assert.equal(pack(all), null);
  let state = START_STATE;
  for (const id of ['cup', 'filter']) state = toggleItem(state, id).state;
  const { state: after, rejected } = toggleItem(state, 'cookie');
  assert.equal(rejected, 'cookie');
  assert.equal(after, state);
  assert.equal(builderCopy.full('手工曲奇'), '手工曲奇放不下了，先拿出一件');
  // 腰封不占格，满了也能加
  assert.equal(toggleItem(state, 'band').rejected, undefined);
});
