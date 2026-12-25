import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BREATHS,
  MINUTE_TRACK,
  NIGHT_MINUTES,
  NIGHT_START,
  STORY_END,
  STORY_MINUTES,
  abilities,
  clockAt,
  cn,
  minuteAt,
  myEvening,
  nightActs,
  nightCopy,
  storyTime,
  timeLabel,
  trackAt,
} from '../content/site/home-assistant.ts';
import { homeChapters, story } from '../content/site/home-work.ts';

void test('五幕按顺序排开、互不重叠，最后一幕一直到结尾', () => {
  assert.deepEqual(
    nightActs.map((a) => a.id),
    ['loop', 'quiet', 'memory', 'draft', 'boundary'],
  );
  let last = 0;
  for (const act of nightActs) {
    const [a, b] = act.range;
    assert.ok(a >= last, `${act.id} 不和前一幕重叠`);
    assert.ok(b > a, `${act.id} 区间为正`);
    last = b;
  }
  assert.ok(nightActs[0].range[0] > 0, '开场留给那句大字');
  assert.equal(nightActs.at(-1)?.range[1], 1);
  // 故事占滚动的前一段，后面留给字条
  assert.ok(STORY_END > 0.7 && STORY_END < 1);
  assert.equal(storyTime(0), 0);
  assert.equal(storyTime(STORY_END), 1);
  assert.equal(storyTime(1), 1);
});

void test('时间只往前走：分钟、轨道位置和时钟读数都单调，起止是 18:40 和 08:30', () => {
  for (const table of [STORY_MINUTES, MINUTE_TRACK]) {
    for (let i = 1; i < table.length; i++) {
      assert.ok(table[i][0] > table[i - 1][0], '自变量递增');
      assert.ok(table[i][1] >= table[i - 1][1], '因变量不回头');
    }
  }
  assert.equal(minuteAt(0), 0);
  assert.equal(minuteAt(1), NIGHT_MINUTES);
  let minute = -1;
  let track = -1;
  let total = -1;
  for (let i = 0; i <= 1000; i++) {
    const s = i / 1000;
    const m = minuteAt(s);
    assert.ok(m >= minute, `minuteAt(${s})`);
    minute = m;
    const x = trackAt(m);
    assert.ok(x >= track && x <= 1, `trackAt at ${s}`);
    track = x;
    const c = clockAt(s);
    assert.ok(c.total >= total, `clockAt(${s}) 不回跳`);
    total = c.total;
    assert.ok(c.hour >= 0 && c.hour < 24 && c.minute >= 0 && c.minute < 60);
  }
  const start = clockAt(0);
  assert.deepEqual([start.hour, start.minute, start.day], [18, 40, '周一']);
  const end = clockAt(1);
  assert.deepEqual([end.hour, end.minute, end.day], [8, 30, '周二']);
  assert.equal(timeLabel(0), '18:40');
  assert.equal(timeLabel(NIGHT_MINUTES), '08:30');
  assert.equal(NIGHT_START + NIGHT_MINUTES, 24 * 60 + 8 * 60 + 30);
});

void test('只看天色的两段里时钟按整点跳，有戏的时段读数是准的', () => {
  for (const [a, b] of BREATHS) {
    const from = clockAt(a).total;
    for (let s = a + 0.002; s < b; s += 0.002) {
      const c = clockAt(s);
      assert.ok(c.coarse, `呼吸段 ${s}`);
      assert.ok(c.total === from || c.minute === 0, `呼吸段只停在起点或整点：${c.hour}:${c.minute}`);
    }
    assert.ok(!clockAt(a).coarse && !clockAt(b).coarse);
    // 呼吸段不落在任何一幕里
    for (const act of nightActs) {
      assert.ok(b <= act.range[0] || a >= act.range[1], `呼吸段不压在 ${act.id} 上`);
    }
  }
  // 每一幕落定的时刻都能在时钟上读到
  for (const act of nightActs) {
    const [a, b] = act.range;
    let seen = false;
    for (let i = 0; i <= 400; i++) {
      const c = clockAt(a + ((b - a) * i) / 400);
      if (c.total - NIGHT_START === act.minute) seen = true;
    }
    assert.ok(seen, `${act.id} 的 ${timeLabel(act.minute)} 出现在自己那一幕里`);
  }
});

void test('四项能力各对应一幕，「克制」那一幕不另立能力', () => {
  assert.deepEqual(
    abilities.map((a) => a.name),
    ['持续闭环', '跨项目记忆', '主动起草', '边界清晰'],
  );
  for (const ability of abilities) {
    assert.equal(nightActs.filter((act) => act.ability === ability.id).length, 1, ability.name);
  }
  assert.equal(nightActs.filter((act) => act.ability === null).length, 1);
  assert.equal(nightActs.find((act) => act.ability === null)?.id, 'quiet');
  for (const act of nightActs) {
    assert.ok(act.line.length > 4 && act.sub.length > 4, `${act.id} 有一句大字和一句小字`);
  }
});

void test('字条、回信和线上的标注，数字都和故事底稿一致', () => {
  const places = cn(story.rippleCount);
  const days = story.craftDelayDays;
  const { promise, boxes } = story.corp;
  assert.equal(places, '八');
  assert.ok(nightCopy.note[1].includes(`${places}处`), '字条：八处');
  assert.ok(nightCopy.note[2].includes(promise), '字条：承诺日期');
  assert.ok(nightCopy.letter.includes(promise), '回信：承诺日期');
  assert.ok(nightCopy.letter.includes(`${cn(days)}天`), '回信：多等几天');
  assert.ok(nightCopy.memories[0].includes(`${days} 天`), '记忆：多等几天');
  assert.ok(nightCopy.forkChosen.includes(promise));
  assert.ok(nightCopy.projects[0] === story.project);
  assert.ok(nightCopy.projects[1].includes(`${boxes} 盒`));
  assert.equal(nightCopy.projects.length, 3);
  assert.ok(nightCopy.loopSubs[0].includes(`${places}处`) && nightCopy.loopSubs[0].includes(`${cn(story.rippleCount - 1)}处`));
  assert.equal(nightCopy.loopSubs.join(''), nightActs[0].sub);
  // 字条只问一件事
  assert.equal(nightCopy.note.filter((line) => /[？?]/.test(line)).length, 1);
  assert.equal(nightCopy.done.length, 3);
  // 开场大字和小标取自章节表
  const chapter = homeChapters.find((c) => c.id === 'assistant');
  assert.equal(nightCopy.open, chapter?.line);
  assert.equal(nightCopy.name, chapter?.name);
});

void test('我的一晚从合上电脑到坐下，按时间排好，都落在这一夜里', () => {
  assert.equal(myEvening[0].minute, 0);
  assert.equal(myEvening.at(-1)?.minute, NIGHT_MINUTES);
  for (let i = 1; i < myEvening.length; i++) {
    assert.ok(myEvening[i].minute > myEvening[i - 1].minute);
  }
  for (const text of Object.values(nightCopy).flat()) {
    assert.ok(!/molis-club/i.test(String(text)));
  }
});
