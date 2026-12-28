import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AISLE,
  ROOM,
  SNAP,
  addMatter,
  bom,
  cableOf,
  castVote,
  finishArea,
  finishMatter,
  fits,
  islandIds,
  islandInfo,
  materials,
  moveIsland,
  narrowAisles,
  placedOf,
  popupMeta,
  popupProject,
  popupStart,
  popupTalk,
  popupVote,
  popupWorld,
  rearrange,
  rectOf,
  routeOf,
  setMaterial,
  tally,
  toMatter,
  togglePin,
  turnOf,
} from '../content/site/work-cases/popup.ts';

const positions = (state) => Object.fromEntries(state.islands.map((p) => [p.id, [p.x, p.y]]));
const valid = (state) => state.islands.every((p) => fits(state, p.id, p.x, p.y));

void test('快闪展：起始的平面摆得下，有三处通道过窄，动线按编号走完九站回到门口', () => {
  assert.ok(valid(popupStart));
  assert.equal(popupStart.islands.length, 10);
  for (const p of popupStart.islands) {
    assert.equal(p.x % SNAP, 0);
    assert.equal(p.y % SNAP, 0);
  }
  const narrow = narrowAisles(popupStart);
  assert.deepEqual(
    narrow.map((item) => item.a + '/' + item.b),
    ['long/workshop', 'workshop/partition', 'video/cashier'],
  );
  assert.ok(narrow.every((item) => item.gap > 0 && item.gap < AISLE));
  const route = routeOf(popupStart);
  assert.deepEqual(
    route.order,
    islandIds.filter((id) => islandInfo[id].stop),
  );
  assert.equal(route.order.at(-1), 'cashier');
  assert.deepEqual(route.unreachable, []);
  assert.deepEqual(route.points[0], route.points.at(-1));
  assert.ok(route.length > 30 && route.length < 60);
});

void test('快闪展：拖动吸附到半米，不出屋子、不压别的展位；定下的拖不动', () => {
  const moved = moveIsland(popupStart, 'plant', 12.26, 6.7);
  assert.deepEqual(positions(moved).plant, [12.5, 6.5]);
  // 拖到主展台身上：放不下，不动
  assert.equal(moveIsland(popupStart, 'plant', 8, 4.5), popupStart);
  // 拖出屋外：贴着墙停住
  const edge = moveIsland(popupStart, 'plant', 40, 40);
  assert.deepEqual(positions(edge).plant, [ROOM.w - islandInfo.plant.w, ROOM.h - islandInfo.plant.h]);
  // 斜着放不下时，顺着放得下的那个方向滑
  const slid = moveIsland(popupStart, 'wallB', 40, -3);
  assert.deepEqual(positions(slid).wallB, [12, 0]);
  // 定下的不动
  assert.equal(placedOf(popupStart, 'main').pinnedBy, 'me');
  assert.equal(moveIsland(popupStart, 'main', 2, 2), popupStart);
  // 只有定下它的人能松开
  assert.equal(togglePin(popupStart, 'main', 'lin'), popupStart);
  const loose = togglePin(popupStart, 'main', 'me');
  assert.equal(placedOf(loose, 'main').pinnedBy, null);
  assert.equal(placedOf(togglePin(loose, 'main', 'zhou'), 'main').pinnedBy, 'zhou');
});

void test('快闪展：把工作坊桌挪开，过窄的通道就少了', () => {
  const moved = moveIsland(popupStart, 'workshop', 14, 5.5);
  assert.deepEqual(positions(moved).workshop, [14, 5.5]);
  assert.ok(valid(moved));
  const left = narrowAisles(moved).map((item) => item.a + '/' + item.b);
  assert.ok(!left.includes('long/workshop'));
  assert.ok(!left.includes('workshop/partition'));
});

void test('快闪展：重排只动没定下的，结果摆得下、没有过窄的通道，动线更短，而且每次都一样', () => {
  const first = rearrange(popupStart);
  const again = rearrange(popupStart);
  assert.deepEqual(first, again);
  assert.ok(valid(first.state));
  for (const id of first.kept) {
    assert.deepEqual(positions(first.state)[id], positions(popupStart)[id]);
    assert.ok(!first.moved.includes(id));
  }
  assert.deepEqual(first.kept, ['wallA', 'main', 'cashier']);
  assert.ok(first.moved.length >= 3);
  assert.equal(first.narrowBefore, 3);
  assert.equal(first.narrowAfter, 0);
  assert.equal(narrowAisles(first.state).length, 0);
  assert.ok(first.lengthAfter < first.lengthBefore);
  assert.equal(first.line, `动了 ${first.moved.length} 处，定下的 3 处没动`);
  assert.equal(first.state.rev, popupStart.rev + 1);
  // 全都定下，就什么也不动
  let all = popupStart;
  for (const id of islandIds) if (!placedOf(all, id).pinnedBy) all = togglePin(all, id, 'me');
  const none = rearrange(all);
  assert.deepEqual(none.moved, []);
  assert.equal(none.state, all);
});

void test('快闪展：改结构要两票，一个人只有一票，通过后隔板拆掉、动线变短、清单多一项', () => {
  assert.equal(tally(popupStart.votes).line, '已收到 1 票，需要 2 票。');
  // 发起人已经投过，再投不算
  assert.equal(castVote(popupStart, 'me', 'yes'), popupStart);
  assert.equal(castVote(popupStart, 'me', 'no'), popupStart);
  const passed = castVote(popupStart, 'lin', 'yes');
  assert.equal(tally(passed.votes).line, '已收到 2 票，通过。');
  assert.equal(passed.partition, false);
  assert.ok(routeOf(passed).length < routeOf(popupStart).length);
  assert.ok(!narrowAisles(passed).some((item) => item.b === 'partition'));
  assert.equal(bom(passed).total - bom(popupStart).total, popupVote.cost);
  // 已经有结果，第三票不再收
  assert.equal(castVote(passed, 'zhou', 'no'), passed);
  // 一票同意一票拒绝：还开着，等第三个人
  const split = castVote(popupStart, 'lin', 'no');
  assert.equal(tally(split.votes).open, true);
  assert.equal(split.partition, true);
  const rejected = castVote(split, 'zhou', 'no');
  assert.equal(tally(rejected.votes).line, '已有 2 票拒绝，没有通过。');
  assert.equal(rejected.partition, true);
});

void test('快闪展：讨论里的一句话变成一件事，办完落到图上；别人定下的位置不硬改', () => {
  const line = popupTalk.find((item) => item.matter?.effect === 'power');
  assert.equal(toMatter(popupTalk[0]), null);
  const matter = toMatter(line);
  assert.equal(matter.owner, 'zhou');
  assert.equal(matter.state, 'run');
  const asked = addMatter(popupStart, line);
  assert.equal(asked.matters.length, 1);
  assert.equal(addMatter(asked, line), asked);
  const before = cableOf(rectOf(placedOf(asked, 'video'))).length;
  const done = finishMatter(asked, matter.id);
  const video = placedOf(done, 'video');
  assert.equal(done.matters[0].state, 'done');
  assert.equal(video.pinnedBy, 'zhou');
  assert.equal(video.x + islandInfo.video.w, ROOM.w);
  assert.ok(cableOf(rectOf(video)).length < before);
  assert.ok(valid(done));
  assert.equal(finishMatter(done, matter.id), done);
  // 林夏先把影像角定下了：这件事停下来，不去动它
  const held = addMatter(togglePin(popupStart, 'video', 'lin'), line);
  const blocked = finishMatter(held, matter.id);
  assert.equal(blocked.matters[0].state, 'blocked');
  assert.deepEqual(positions(blocked).video, positions(popupStart).video);
  // 换材质的那一句
  const linen = popupTalk.find((item) => item.matter?.effect === 'linen');
  const soft = finishMatter(addMatter(popupStart, linen), toMatter(linen).id);
  assert.equal(placedOf(soft, 'long').material, 'linen');
});

void test('快闪展：物料清单跟着材质、位置和表决走，合计等于各行之和', () => {
  const base = bom(popupStart);
  assert.equal(base.total, base.rows.reduce((sum, row) => sum + row.cost, 0));
  assert.equal(base.left, popupProject.budget - base.total);
  assert.ok(base.left > 0);
  const oak = base.rows.find((row) => row.key === 'oak');
  assert.deepEqual(oak.islands, ['long', 'workshop', 'main']);
  // 主展台从橡木换成水磨石：橡木少、水磨石多，差额就是面积乘单价之差
  const stone = bom(setMaterial(popupStart, 'main', 'terrazzo'));
  const area = finishArea('main');
  assert.equal(area, 18.8);
  assert.equal(stone.rows.find((row) => row.key === 'oak').qty, +(oak.qty - area).toFixed(1));
  assert.ok(Math.abs(stone.total - base.total - area * (materials.terrazzo.price - materials.oak.price)) <= 2);
  // 通过表决再换水磨石，就超预算了
  const over = bom(setMaterial(castVote(popupStart, 'zhou', 'yes'), 'main', 'terrazzo'));
  assert.ok(over.left < 0);
  // 影像角靠到电源边上，电源线变短
  const line = popupTalk.find((item) => item.matter?.effect === 'power');
  const near = finishMatter(addMatter(popupStart, line), toMatter(line).id);
  const cable = (state) => bom(state).rows.find((row) => row.key === 'cable').qty;
  assert.ok(cable(near) < cable(popupStart));
});

void test('快闪展：每个人该拿主意的事不一样；外壳里的内容是这个项目自己的', () => {
  assert.ok(turnOf(popupStart, 'me')[0].includes('等另一票'));
  assert.ok(turnOf(popupStart, 'lin')[0].includes('等你投票'));
  assert.ok(turnOf(popupStart, 'me').some((line) => line.includes('3 处通道')));
  assert.equal(popupMeta.cues.length, 4);
  assert.equal(popupMeta.stage, '开发中');
  assert.equal(popupWorld.name, popupProject.name);
  assert.deepEqual(popupWorld.members, ['我', '林夏', '周远']);
  assert.ok(popupWorld.matters.turn[0].includes('已收到 1 票，需要 2 票。'));
});
