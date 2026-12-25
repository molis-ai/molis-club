import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clock,
  inkFor,
  latestStart,
  palette,
  skyAt,
  startVerdict,
  suggestedStart,
  sunAltitude,
  sunsetPoster,
  trackStops,
} from '../content/site/work-story/home-gallery-sunset.ts';
import {
  bands,
  energy,
  feel,
  sameLevels,
  shares,
  vinylDefault,
  vinylTakes,
  waveform,
} from '../content/site/work-story/home-gallery-vinyl.ts';
import {
  meetupAdvice,
  meetupFriends,
  meetupNodes,
  meetupRoads,
  meetupSpots,
  nearestSpot,
  planFor,
  recommendedSpot,
} from '../content/site/work-story/home-gallery-meetup.ts';
import {
  blockedFor,
  cookPlan,
  dinnerAdvice,
  dinnerDefault,
  dinnerMeta,
  dinnerSlots,
  dishIn,
  edibleCount,
  shoppingFor,
} from '../content/site/work-story/home-gallery-dinner.ts';

const at = (h, m) => h * 60 + m;

void test('日落海报：太阳落到海平线下才出星，天黑到够放映才建议开场', () => {
  assert.equal(sunAltitude(sunsetPoster.sunset), 0);
  assert.equal(skyAt(at(18, 20)).firstStar, 0);
  assert.ok(skyAt(at(18, 30)).firstStar > 0);
  assert.equal(skyAt(at(18, 20)).screen, 0);
  let last = -1;
  for (let m = sunsetPoster.from; m <= sunsetPoster.to; m += sunsetPoster.step) {
    const sky = skyAt(m);
    assert.ok(sky.screen >= last, '银幕只会越来越清楚');
    last = sky.screen;
    for (const hex of palette(m)) assert.match(hex, /^#[0-9a-f]{6}$/);
  }
  assert.equal(clock(suggestedStart()), '19:00');
  assert.equal(skyAt(suggestedStart()).screen, 1);
  assert.ok(skyAt(suggestedStart() - sunsetPoster.step).screen < 1);
  assert.equal(clock(latestStart()), '19:30');
  assert.equal(trackStops().length, 13);
});

void test('日落海报：开场定在不同时刻，各有各的后果', () => {
  const tones = [
    [at(17, 0), 'early', at(19, 0)],
    [at(18, 20), 'pretty', at(19, 0)],
    [at(18, 40), 'soon', at(19, 0)],
    [at(19, 10), 'good', null],
    [at(19, 40), 'late', at(19, 30)],
  ];
  for (const [minutes, tone, jump] of tones) {
    const verdict = startVerdict(minutes);
    assert.equal(verdict.tone, tone, clock(minutes));
    assert.equal(verdict.jump, jump, clock(minutes));
    assert.equal(verdict.ends, minutes + sunsetPoster.film);
  }
  assert.match(startVerdict(at(18, 40)).text, /再等 20 分钟/);
  assert.match(startVerdict(at(19, 40)).text, /21:16.*21:20/);
  // 天亮时标题用深字，入夜后换成浅字
  assert.notEqual(inkFor(at(17, 0), 'top'), inkFor(at(19, 40), 'top'));
});

void test('三轨唱片：纹带宽度按占比分，关掉的音轨没有纹带', () => {
  const part = shares(vinylDefault);
  assert.ok(Math.abs(part.voice + part.guitar + part.rain - 1) < 1e-9);
  const rings = bands(vinylDefault, 196, 62, 5);
  assert.deepEqual(rings.map((r) => r.id), ['voice', 'guitar', 'rain']);
  assert.equal(rings[0].outer, 196);
  assert.ok(Math.abs(rings.at(-1).inner - 62) < 1e-9);
  const width = (r) => r.outer - r.inner;
  assert.ok(Math.abs(width(rings[0]) / width(rings[2]) - vinylDefault.voice / vinylDefault.rain) < 1e-9);
  assert.deepEqual(bands({ voice: 50, guitar: 0, rain: 50 }).map((r) => r.id), ['voice', 'rain']);
  assert.equal(bands({ voice: 0, guitar: 0, rain: 0 }).length, 0);
  assert.deepEqual(shares({ voice: 0, guitar: 0, rain: 0 }), { voice: 0, guitar: 0, rain: 0 });
});

void test('三轨唱片：波形可复现、不出界，听感跟着占比换', () => {
  const wave = waveform(vinylDefault);
  assert.equal(wave.length, 180);
  assert.deepEqual(wave, waveform(vinylDefault));
  assert.ok(wave.every((v) => v >= -1 && v <= 1));
  assert.ok(waveform({ voice: 0, guitar: 0, rain: 0 }).every((v) => v === 0));
  assert.notDeepEqual(wave, waveform({ ...vinylDefault, rain: 90 }));
  assert.ok(energy(vinylDefault).every((v) => v >= 0 && v <= 1));
  assert.match(feel({ voice: 20, guitar: 20, rain: 80 }), /隔着窗/);
  assert.match(feel({ voice: 90, guitar: 20, rain: 10 }), /贴在耳边/);
  assert.match(feel({ voice: 0, guitar: 0, rain: 0 }), /空的/);
  assert.match(feel({ voice: 50, guitar: 48, rain: 46 }), /谁也不抢/);
  assert.notEqual(feel(vinylTakes[0].levels), feel(vinylTakes[1].levels));
  assert.ok(sameLevels(vinylDefault, vinylTakes[0].levels));
  assert.ok(!sameLevels(vinylDefault, null));
});

void test('海边汇合图：各人只走自己走得了的路，推荐到达时间差最小的地点', () => {
  const kinds = (path) =>
    path.slice(1).map((node, i) => {
      const prev = path[i];
      return meetupRoads
        .filter(([u, v]) => (u === prev && v === node) || (v === prev && u === node))
        .map(([, , kind]) => kind);
    });
  for (const spot of meetupSpots) {
    const plan = planFor(spot.id);
    for (const friend of meetupFriends) {
      const leg = plan.legs[friend.id];
      assert.equal(leg.path[0], friend.origin);
      assert.equal(leg.path.at(-1), spot.id);
      assert.ok(leg.path.every((node) => node in meetupNodes));
      assert.equal(leg.arrive, friend.depart + leg.minutes);
      for (const options of kinds(leg.path)) {
        assert.ok(options.length > 0, '相邻两点之间有路');
        if (friend.mode === 'car') assert.ok(options.some((k) => k === 'main' || k === 'street'));
        if (friend.mode === 'bike') assert.ok(options.some((k) => k !== 'rail'));
        if (friend.mode === 'transit') assert.ok(options.some((k) => k !== 'coast'));
      }
    }
    const arrivals = Object.values(plan.legs).map((leg) => leg.arrive);
    assert.equal(plan.meet, Math.max(...arrivals));
    assert.equal(plan.wait, Math.max(...arrivals) - Math.min(...arrivals));
    assert.ok(plan.daylight > 0);
  }
  const best = recommendedSpot();
  assert.equal(best, 'bridge');
  assert.equal(planFor(best).wait, 5);
  for (const spot of meetupSpots) assert.ok(planFor(spot.id).wait >= planFor(best).wait);
  // 骑车的人去灯塔一路沿海；开车的人到礁石滩要多走一段
  assert.deepEqual(planFor('light').legs.zhou.path, ['south', 'fish', 'pier', 'bridge', 'reef', 'light']);
  assert.equal(planFor('light').last, 'zhou');
  assert.equal(planFor('fish').first, 'zhou');
});

void test('海边汇合图：拖到哪儿就落到最近的候选地点，不是推荐点时给出回去的路', () => {
  for (const spot of meetupSpots) {
    const p = meetupNodes[spot.id];
    assert.equal(nearestSpot(p.x + 6, p.y - 5), spot.id);
  }
  assert.equal(meetupAdvice('bridge').back, null);
  assert.match(meetupAdvice('bridge').text, /只差 5 分钟/);
  const far = meetupAdvice('light');
  assert.equal(far.back, 'bridge');
  assert.match(far.text, /阿宁要等 19 分钟/);
});

void test('家宴菜单：换一道菜，清单、预算和能吃几道一起变', () => {
  const base = shoppingFor(dinnerDefault);
  assert.equal(base.total, 248);
  assert.equal(base.perHead, 41);
  assert.equal(base.delta, 0);
  assert.ok(base.lines.every((line) => !line.more));
  assert.deepEqual(base.dropped, []);
  assert.ok(base.have.includes('大米') && base.have.includes('蒜'));
  assert.equal(edibleCount(dinnerDefault, 'zhou'), 8);
  assert.equal(edibleCount(dinnerDefault, 'an'), 6);

  const spicy = { ...dinnerDefault, main: 'boiled-fish' };
  const shop = shoppingFor(spicy);
  const more = shop.lines.filter((line) => line.more).map((line) => line.name);
  assert.deepEqual(more.sort(), ['干辣椒', '花椒', '豆芽', '黑鱼片'].sort());
  assert.deepEqual(shop.dropped.sort(), ['蒸鱼豉油', '鲈鱼'].sort());
  assert.equal(shop.delta, shop.total - base.total);
  assert.equal(edibleCount(spicy, 'zhou'), 7);
  assert.deepEqual(blockedFor(dishIn('main', 'boiled-fish')).sort(), ['an', 'zhou']);
  assert.deepEqual(blockedFor(dishIn('green', 'broccoli')), []);

  // 同一样食材两道菜都要用，合并成一行，要得更多就标出来
  const pork = shoppingFor({ ...dinnerDefault, main: 'pork-belly', stir: 'twice-pork' });
  const line = pork.lines.find((l) => l.name === '五花肉');
  assert.equal(line.qty, 1200);
  assert.ok(line.more);
  for (const slot of dinnerSlots) assert.equal(slot.dishes.length, 3);
});

void test('家宴菜单：从开饭倒推，炒菜排在最后，切配不撞车', () => {
  const menus = [
    dinnerDefault,
    { ...dinnerDefault, main: 'boiled-fish', stir: 'twice-pork', cold1: 'chicken' },
    { ...dinnerDefault, main: 'boiled-fish', stir: 'mapo', green: 'three', soup: 'tomato-soup', staple: 'noodle', sweet: 'dumpling' },
  ];
  for (const menu of menus) {
    const plan = cookPlan(menu);
    assert.equal(plan.serve, dinnerMeta.serve);
    assert.equal(plan.rows.length, 8);
    const woks = plan.rows.filter((row) => row.tended).sort((a, b) => a.cook[0] - b.cook[0]);
    assert.equal(woks.at(-1).cook[1], plan.serve, '最后一道炒菜出锅就开饭');
    for (let i = 1; i < woks.length; i++) assert.equal(woks[i].cook[0], woks[i - 1].cook[1]);
    assert.equal(plan.wokMinutes, woks.reduce((sum, row) => sum + row.dish.cook, 0));
    const hands = [
      ...plan.rows.map((row) => row.prep),
      ...woks.map((row) => row.cook),
    ].sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < hands.length; i++) assert.ok(hands[i][0] >= hands[i - 1][1], '一双手一次只做一件');
    for (const row of plan.rows) {
      assert.equal(row.prep[1] - row.prep[0], row.dish.prep);
      assert.equal(row.cook[1] - row.cook[0], row.dish.cook);
      assert.ok(row.prep[1] <= row.cook[0], `${row.dish.name} 先切再下锅`);
      assert.ok(row.cook[1] <= plan.serve);
    }
    assert.equal(plan.start, Math.min(...plan.rows.map((row) => row.prep[0])));
  }
  assert.equal(clock(cookPlan(dinnerDefault).start), '16:35');
});

void test('家宴菜单：有人吃不上几道时，AI 给出能一键换的那道', () => {
  assert.equal(dinnerAdvice(dinnerDefault).swap, null);
  assert.match(dinnerAdvice(dinnerDefault).text, /16:35 开始备菜/);
  const hard = { ...dinnerDefault, main: 'boiled-fish', stir: 'twice-pork', cold1: 'chicken' };
  assert.equal(edibleCount(hard, 'an'), 4);
  const advice = dinnerAdvice(hard);
  assert.ok(advice.swap);
  const after = { ...hard, [advice.swap.slot]: advice.swap.to.id };
  assert.ok(edibleCount(after, 'an') > edibleCount(hard, 'an'));
  const busy = { ...dinnerDefault, main: 'boiled-fish', stir: 'mapo', green: 'three', soup: 'tomato-soup', staple: 'noodle', sweet: 'dumpling' };
  assert.match(dinnerAdvice(busy).text, /守在锅边/);
});
