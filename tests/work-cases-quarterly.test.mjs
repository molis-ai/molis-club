import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOOK_LEAVES,
  BOOK_VIEWS,
  JOB_SECONDS,
  adoptJob,
  applyNote,
  commit,
  diffSpread,
  dispatchJob,
  dryKg,
  facts,
  factsIn,
  finishIssue,
  firstPick,
  flipTo,
  freshKg,
  freshPerDry,
  historyStart,
  jobLine,
  jobProgress,
  jobShot,
  jobStart,
  keepsFacts,
  lateDays,
  latest,
  leafTurned,
  noteDone,
  notes,
  paraIds,
  paras,
  pickDays,
  proseOf,
  quarterlyIssue,
  quarterlyMeta,
  quarterlyPrompts,
  quarterlyWorld,
  redoJob,
  resolveFact,
  restoreVersion,
  rewrite,
  setTone,
  shownVersion,
  sources,
  spreadOfFact,
  spreadOfPara,
  spreads,
  sumKg,
  tickJob,
  viewVersion,
} from '../content/site/work-cases/quarterly.ts';

const toneIds = ['plain', 'short', 'casual', 'calm'];

void test('季刊：每个事实都指回项目资料里真有的一行，原话对得上', () => {
  for (const id of Object.keys(facts)) {
    const found = resolveFact(id);
    assert.ok(found, `${id} 找不到出处`);
    assert.equal(found.source, sources[facts[id].source]);
    const text = [found.line.at, ...found.line.cells].join(' ');
    assert.ok(text.includes(facts[id].proof), `${id} 的原话不在那一行里`);
  }
  // 版面上的数字和原件算得上
  assert.equal(freshKg, sumKg(pickDays));
  assert.equal(freshKg, 412);
  assert.equal(dryKg, 96);
  assert.equal(facts.fresh.text, '412 公斤');
  assert.equal(facts.days.text, pickDays.length + ' 天');
  assert.equal(lateDays, 9);
  assert.equal(facts.late.text, '晚了 9 天');
  assert.equal(facts.start.text, firstPick.thisYear.text);
  assert.equal(freshPerDry(freshKg, dryKg), 4.29);
  assert.ok(facts.ratio.text.startsWith('4.3 斤'));
  // 制茶记录三批的鲜叶，就是采摘记录每三天的合计
  const batches = sources.make.lines.slice(0, 3).map((line) => Number(line.cells[0]));
  assert.deepEqual(batches, [0, 3, 6].map((from) => sumKg(pickDays.slice(from, from + 3))));
});

void test('季刊：怎么改写，事实一处不少、一处不多', () => {
  for (const para of paraIds) {
    const base = factsIn(paras[para].tones.plain).toSorted();
    for (const tone of toneIds) {
      assert.ok(keepsFacts(para, tone), `${para} 的 ${tone} 丢了或多了事实`);
      assert.deepEqual(factsIn(paras[para].tones[tone]).toSorted(), base);
      for (const id of base) assert.ok(proseOf(paras[para].tones[tone]).includes(facts[id].text));
    }
    // 改短确实更短；原文是最长的一版，换哪种说法版面都放得下
    const lengths = Object.fromEntries(toneIds.map((tone) => [tone, proseOf(paras[para].tones[tone]).length]));
    assert.ok(lengths.short < lengths.plain);
    assert.ok(lengths.casual <= lengths.plain + 12, `${para} 的口语版太长`);
    assert.ok(lengths.calm <= lengths.plain);
  }
  // 段里的事实都登记在它所在的跨页上
  for (const para of paraIds)
    for (const id of factsIn(paras[para].tones.plain)) assert.ok(spreadOfPara(para).facts.includes(id));
  for (const spread of spreads) for (const id of spread.facts) assert.equal(spreadOfFact(id).facts.includes(id), true);
});

void test('季刊：版本只增不改，回看时不能动，恢复是再存一版', () => {
  const start = latest(historyStart);
  assert.equal(start.n, 3);
  assert.equal(shownVersion(historyStart), start);

  // 没有差别不存
  assert.equal(commit(historyStart, start.issue, '我', '没动'), historyStart);
  const wide = commit(historyStart, applyNote(start.issue, 'wide'), '我', '全景跨过订口');
  assert.equal(latest(wide).n, 4);
  assert.equal(latest(wide).issue.wide, true);
  assert.equal(historyStart.versions.length, 3);

  // 回看第一版：版面是旧的，最新一版还在；回看时提交无效
  const old = viewVersion(wide, 1);
  assert.equal(shownVersion(old).n, 1);
  assert.equal(shownVersion(old).issue.title, 'flat');
  assert.equal(commit(old, applyNote(start.issue, 'caption'), '我', '不该存'), old);
  assert.equal(rewrite(old, 'lead', 'short'), old);
  // 回看最新一版，或一个不存在的版本号，都是回到现在
  assert.equal(viewVersion(wide, 4).viewing, null);
  assert.equal(viewVersion(wide, 99).viewing, null);

  const back = restoreVersion(old, 1);
  assert.equal(back.viewing, null);
  assert.equal(back.versions.length, 5);
  assert.equal(latest(back).what, '恢复到 v1');
  assert.deepEqual(latest(back).issue, historyStart.versions[0].issue);
  assert.equal(back.versions[3].issue.wide, true);
  assert.equal(restoreVersion(wide, 99), wide);

  // 两版差在哪个跨页
  assert.equal(diffSpread(start.issue, latest(wide).issue), 'feature');
  assert.equal(diffSpread(start.issue, setTone(start.issue, 'fire', 'calm')), 'craft');
  assert.equal(diffSpread(start.issue, { ...start.issue, cup: 'a' }), 'ware');
  assert.equal(diffSpread(start.issue, start.issue), null);
});

void test('季刊：接着改同一段并进同一版，改回原样这一版就撤掉', () => {
  const short = rewrite(historyStart, 'lead', 'short');
  assert.equal(short.versions.length, 4);
  assert.equal(latest(short).who, '个人助理');
  assert.equal(latest(short).issue.tones.lead, 'short');
  const casual = rewrite(short, 'lead', 'casual');
  assert.equal(casual.versions.length, 4);
  assert.equal(latest(casual).n, 4);
  assert.equal(latest(casual).issue.tones.lead, 'casual');
  assert.ok(latest(casual).what.includes('更口语'));
  // 撤回：回到三版
  assert.deepEqual(rewrite(casual, 'lead', 'plain').versions, historyStart.versions);
  // 换一段改，另起一版
  const other = rewrite(casual, 'pick', 'calm');
  assert.equal(other.versions.length, 5);
  assert.equal(latest(other).issue.tones.lead, 'casual');
  assert.equal(rewrite(historyStart, 'lead', 'plain'), historyStart);
});

void test('季刊：配图交出去，办完停在待确认，采用或再来一版由人定', () => {
  assert.equal(jobProgress(jobStart), 0);
  assert.equal(jobShot(jobStart), 'raw');
  assert.equal(jobLine(jobStart), '');
  assert.equal(adoptJob(jobStart), jobStart);
  assert.equal(tickJob(jobStart, 5), jobStart);

  let job = dispatchJob(jobStart);
  assert.deepEqual(job, { state: 'running', elapsed: 0, take: 1 });
  assert.equal(dispatchJob(job), job);
  job = tickJob(job, JOB_SECONDS / 2);
  assert.equal(job.state, 'running');
  assert.equal(jobProgress(job), 0.5);
  assert.ok(jobLine(job).endsWith('50%'));
  assert.equal(adoptJob(job), job);

  // 做完不会自己采用
  job = tickJob(job, JOB_SECONDS);
  assert.equal(job.state, 'review');
  assert.equal(jobProgress(job), 1);
  assert.equal(tickJob(job, 60), job);
  assert.equal(dispatchJob(job), job);
  assert.equal(jobShot(job), 'a');

  // 再来一版：回到在办，出的是另一张
  const again = tickJob(redoJob(job), JOB_SECONDS);
  assert.equal(again.take, 2);
  assert.equal(again.state, 'review');
  assert.equal(jobShot(again), 'b');

  const done = adoptJob(again);
  assert.equal(done.state, 'adopted');
  assert.equal(redoJob(done), done);
  assert.ok(jobLine(done).includes('第 2 版'));
  // 采用之后还可以重新交办
  assert.equal(dispatchJob(done).take, 3);

  // 成品：没落的批注照办，原片换成第一版；已经采用的那一版原样带过去
  const start = latest(historyStart).issue;
  const printed = finishIssue(start);
  assert.deepEqual(notes.map((note) => noteDone(printed, note.id)), [true, true, true]);
  assert.equal(printed.cup, 'a');
  assert.equal(finishIssue({ ...start, cup: 'b' }).cup, 'b');
  assert.equal(finishIssue(setTone(start, 'lead', 'short')).tones.lead, 'short');

  // 批注落没落到版面上
  const issue = latest(historyStart).issue;
  assert.deepEqual(notes.map((note) => noteDone(issue, note.id)), [false, false, false]);
  assert.equal(noteDone(applyNote(issue, 'wide'), 'wide'), true);
  assert.equal(noteDone(applyNote(issue, 'caption'), 'caption'), true);
  assert.equal(applyNote(issue, 'cup'), issue);
  assert.equal(noteDone({ ...issue, cup: jobShot(done) }, 'cup'), true);
});

void test('季刊：成品五张纸十页，翻到头就停', () => {
  assert.equal(BOOK_LEAVES * 2, quarterlyIssue.pages);
  assert.equal(BOOK_VIEWS, 6);
  assert.equal(flipTo(0, -1), 0);
  assert.equal(flipTo(0, 1), 1);
  assert.equal(flipTo(BOOK_VIEWS - 1, 1), BOOK_VIEWS - 1);
  assert.equal(flipTo(2, 99), BOOK_VIEWS - 1);
  assert.equal(flipTo(3, -99), 0);
  // 合着的时候一张没翻，翻到底全翻过去
  const turned = (view) => Array.from({ length: BOOK_LEAVES }, (_, leaf) => leafTurned(view, leaf)).filter(Boolean).length;
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(turned), [0, 1, 2, 3, 4, 5]);
  // 跨页的页码连得上：1 到 10 各出现一次
  assert.deepEqual(
    spreads.flatMap((spread) => spread.pages).filter(Boolean),
    Array.from({ length: quarterlyIssue.pages }, (_, i) => i + 1),
  );
});

void test('季刊：这一幕的说明和外壳里的东西齐全', () => {
  assert.equal(quarterlyMeta.id, 'quarterly');
  assert.equal(quarterlyMeta.label, '专注');
  assert.equal(quarterlyMeta.cues.length, 4);
  assert.deepEqual(quarterlyMeta.cues.map((cue) => cue.id), Object.keys(quarterlyPrompts));
  assert.ok(quarterlyMeta.title.length > 0);
  assert.ok(quarterlyWorld.plugins.some((plugin) => plugin.added));
  // 外壳「项目资料」里列的原件，就是出处指回的那几份
  const listed = quarterlyWorld.materials.flatMap((group) => group.items);
  for (const source of Object.values(sources)) assert.ok(listed.includes(source.name));
});
