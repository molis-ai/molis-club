import test from 'node:test';
import { build } from 'esbuild';
import { handoff } from '../app/(site)/work/handoff.ts';
import assert from 'node:assert/strict';
import {
  accounts,
  examples,
  feedbackCount,
  feedbackOrigin,
  feedbackSource,
  projection,
  topics,
} from '../content/site/work-desktop.ts';

import {
  chapterFor,
  readProgress,
  stepPosition,
} from '../app/(site)/work/timeline.ts';

await test('三幕九个停留点正反一致，跨一屏不会错过创作台，按钮落在同一拍', () => {
  const compact = (beats) => beats.filter((n, i) => n !== beats[i - 1]);
  for (const height of [
    560, 600, 632, 667, 720, 768, 800, 812, 844, 900, 1024, 1061, 1200, 1366,
  ]) {
    const travel = Math.round(height * 3.1);
    const at = (pixel) => readProgress(-pixel, travel).beat;
    const sequence = Array.from({ length: travel + 1 }, (_, i) => at(i));
    const forward = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    assert.deepEqual(compact(sequence), forward);
    assert.deepEqual(compact(sequence.reverse()), forward.toReversed());
    for (const beat of forward)
      assert.equal(at(Math.round((travel * stepPosition(beat)) / 3)), beat);
    for (let start = 0; start < height; start += 11) {
      const chapters = [
        -height,
        0,
        height,
        2 * height,
        3 * height,
        4 * height,
      ].map((pos) => chapterFor(at(pos + start)));
      assert.deepEqual(compact(chapters), [0, 1, 2]);
    }
  }
});

await test('反馈地图与简报的消息、工单、回访逐条对应，切换客群保留原件', () => {
  const positions = topics.flatMap(({ count }, topic) =>
    Array.from({ length: count }, (_, index) => feedbackOrigin(topic, index)),
  );
  for (const [group, count] of [128, 96, 62].entries()) {
    const order = positions
      .filter((p) => p.group === group)
      .map((p) => p.order)
      .sort((a, b) => a - b);
    assert.deepEqual(
      order,
      Array.from({ length: count }, (_, i) => i),
    );
  }
  const records = topics.flatMap(({ count }, topic) =>
    Array.from({ length: count }, (_, index) => feedbackSource(topic, index)),
  );
  assert.equal(new Set(records.map((r) => r.id)).size, 286);
  assert.equal(new Set(records.map((r) => r.quote)).size, 286);
  assert(records.every((r) => r.quote && !r.quote.includes('undefined')));
  assert.equal(feedbackCount(false), 286);
  assert.equal(feedbackCount(true), 112);
  assert.equal(
    records.filter((r) => r.customer === '老客户').length,
    feedbackCount(true),
  );
  for (const source of examples.feedback.sources) {
    const originals = records.filter((r) => r.source === source.title);
    assert.equal(originals.length, parseInt(source.info, 10));
    assert(
      originals.some((r) => r.quote === source.quote),
      source.title,
    );
  }
  const first = (key) => topics.toSorted((a, b) => b[key] - a[key])[0];
  assert.equal(first('count').name, '回复慢');
  assert.equal(first('returning').name, '重复填表');
  assert.equal(first('returning').returning, 49);
  assert.equal(feedbackSource(1, 0).quote, examples.feedback.sources[2].quote);
});

await test('回款推演把已入账、预计到账和提前回款分开，滑块边界和目标交点一致', () => {
  assert.deepEqual(projection(60, 0), {
    due: 24,
    total: 92,
    gap: 8,
    verdict: '还差 8 万',
  });
  assert.equal(projection(80, 0).verdict, '刚好达标');
  assert.equal(projection(60, 8).total, 100);
  assert.equal(projection(100, 12).verdict, '超出 20 万');
  for (let rate = 0; rate <= 100; rate += 5) {
    for (let early = 0; early <= 12; early++) {
      const { due, total, gap } = projection(rate, early);
      assert.equal(due, (40 * rate) / 100);
      assert.equal(total - due - early, 68);
      assert.equal(gap + total, 100);
    }
  }
  assert.deepEqual(accounts, {
    received: 68,
    remaining: 40,
    confirmed: 24,
    target: 100,
  });
});

// 和官网用相同的组件。这里检查静态结构和回执，滚轮与拖动要另看浏览器。
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import { createElement } from 'react';
      import { renderToStaticMarkup } from 'react-dom/server';
      export { Studio, Workspace } from './app/(site)/work/studio';
      export { Brief, planFor, Review } from './app/(site)/work/work-scenes';
      export { FeedbackMap,overview } from './app/(site)/work/feedback-map';
      export { confirmedPoint, end, pivot, recorded, start, trend, y } from './app/(site)/work/forecast-geometry';
      export { Forecast } from './app/(site)/work/forecast';
      export const render = (component,props) => renderToStaticMarkup(createElement(component,props));
    `,
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  jsx: 'automatic',
  loader: { '.css': 'empty' },
  banner: {
    js: 'import { createRequire } from "node:module"; const require = createRequire(process.cwd()+"/package.json");',
  },
});
const {
  render,
  Studio,
  Workspace,
  Brief,
  FeedbackMap,
  Forecast,
  confirmedPoint,
  end,
  pivot,
  recorded,
  start,
  trend,
  y,
  overview,
  planFor,
  Review,
} = await import(
  'data:text/javascript;base64,' +
    Buffer.from(bundle.outputFiles[0].text).toString('base64')
);

await test('两版共用一个工作台，核对原件和切换工具时示例数据互不混用', () => {
  for (const example of ['feedback', 'forecast']) {
    const shell = render(Studio, { example });
    assert.equal(shell.match(/class="m-work-window/g)?.length, 1);
    assert.match(shell, /界面示意/);
    assert(shell.includes(examples[example].title));
    for (const [i, item] of examples[example].sources.entries()) {
      const source = render(Brief, { example, source: i });
      assert(source.includes('<mark>' + item.quote + '</mark>'));
    }
  }
  for (const returning of [false, true]) {
    const map = render(FeedbackMap, { view: overview(returning) });
    assert.equal(map.match(/class="m-d-point"/g)?.length, 286);
    assert(map.includes(returning ? '重复填表' : '回复慢'));
    assert.equal(
      map.match(/pointer-events:auto/g)?.length,
      feedbackCount(returning),
    );
  }
  const curve = render(Forecast, { value: { rate: 75, early: 4 } });
  assert.match(curve, /预计月底回款 102 万/);
  assert.equal(curve.match(/type="range"/g)?.length, 2);
});

await test('滚动的每一拍都只有一张可操作的工作纸，不自动安装、授权或发送', () => {
  for (const example of ['feedback', 'forecast']) {
    const feedback = example === 'feedback';
    const sample = examples[example];
    for (let beat = 0; beat <= 8; beat++) {
      const html = render(Workspace, { example, beat });
      const sheets = html.split('<div class="m-d-sheet"').slice(1);
      assert.equal(sheets.length, 3);
      assert.equal(
        sheets.filter((s) =>
          s.startsWith(' data-place="here" aria-hidden="false"'),
        ).length,
        1,
      );
      assert.equal(
        sheets.filter(
          (s) =>
            s.startsWith(' data-place="next" aria-hidden="true" inert=""') ||
            s.startsWith(' data-place="past" aria-hidden="true" inert=""'),
        ).length,
        2,
      );
      const active = sheets[chapterFor(beat)].split('<div class="m-ww-bar"')[0];
      assert(!html.includes('已安装到项目') && !html.includes('已模拟执行'));
      if (beat === 0) assert(active.includes(sample.title));
      if (beat === 1)
        assert(active.includes('<mark>' + sample.sources[2].quote + '</mark>'));
      if (beat === 2) {
        assert(active.includes('生成预览') && active.includes(sample.design));
        assert(!active.includes('安装到项目'));
      }
      if (beat === 3) {
        assert(active.includes('重看生成过程') && active.includes('沙箱预览'));
        assert(active.includes(feedback ? '回复慢' : '预计月底回款 92 万'));
        assert(html.includes(sample.change));
      }
      if (beat === 4 || beat === 5) {
        assert(
          active.includes(feedback ? '老客户反馈' : '预计月底回款 100 万'),
        );
        assert(active.includes('安装到项目'));
        if (beat === 5) assert(active.includes('下次可以接着用'));
      }
      if (beat >= 6) {
        assert(
          active.includes(
            feedback
              ? '优先处理「<span data-decision="">重复填表</span>」'
              : '已收 68 万 · 预计再收 32 万',
          ),
        );
        assert.equal(active.match(/type="checkbox"/g)?.length, 3);
        assert.equal(active.match(/checked=""/g)?.length, 2);
        const plan = planFor(example, overview(true), { rate: 60, early: 8 });
        assert(active.includes(plan.rows[beat - 6].target));
      }
    }
  }
});

await test('设计、生成和修改是三次可独立停留的变化，核实材料在前，安装需主动选择', () => {
  const design = render(FeedbackMap, { draft: true, view: overview(false) });
  assert(design.includes(examples.feedback.prompt));
  assert(
    design.includes('128 条消息') &&
      design.includes('96 张工单') &&
      design.includes('62 份记录'),
  );
  assert.equal(design.match(/class="m-d-point"/g)?.length, 286);
  assert.equal(design.match(/pointer-events:auto/g)?.length ?? 0, 0);
  const forecast = render(Forecast, {
    draft: true,
    value: { rate: 60, early: 0 },
  });
  assert(forecast.includes('已确认 24 万'));
  assert.equal(
    forecast.match(/class="m-d-confirmed"/g)?.length,
    accounts.confirmed,
  );
  assert.equal(forecast.match(/type="range"/g)?.length ?? 0, 0);
  assert.equal(forecast.match(/<rect /g)?.length, 40);
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5, 6, 7, 8].map(chapterFor),
    [0, 0, 1, 1, 1, 1, 2, 2, 2],
  );
});

await test('创作台第二次修改新增控件，并把提前回款作为未确认条件传入审批', () => {
  const refine = () => {};
  const first = render(FeedbackMap, { view: overview(false), refine });
  assert(first.includes('增加老客户筛选'));
  assert(!first.includes('按客户筛选'));
  const chart = render(Forecast, { value: { rate: 60, early: 0 }, refine });
  assert.equal(chart.match(/type="range"/g)?.length, 1);
  assert(chart.includes('增加提前到账滑块'));
  const decision = planFor('forecast', overview(false), { rate: 60, early: 8 });
  assert.equal(decision.finding + decision.suffix, '100 万');
  assert.match(decision.safe, /8 万待确认/);
  assert.match(decision.rows[2].detail, /提前支付 8 万/);
  assert.match(
    planFor('forecast', overview(false), { rate: 30, early: 4 }).safe,
    /4 万待确认/,
  );
});

await test('问题、试算结果延续到正确的草稿，全部八种授权组合均逐项回执', () => {
  for (const example of ['feedback', 'forecast']) {
    const plan = planFor(
      example,
      { ...overview(true), topic: 2 },
      { rate: 75, early: 4 },
    );
    assert(
      plan.rows[1].detail.includes(
        example === 'feedback'
          ? '24 条老客户反馈提到「进度不明」'
          : '月底预计 102 万',
      ),
    );
    for (let mask = 0; mask < 8; mask++) {
      for (let focus = 0; focus < 3; focus++) {
        const html = render(Review, { plan, mask, focus, done: true });
        assert(html.includes(plan.rows[focus].target));
        assert(html.includes(plan.rows[focus].detail));
        assert(
          html.includes(
            mask & (1 << focus) ? '已模拟执行' : '未获授权，已跳过',
          ),
        );
        assert.equal(
          html.match(/checked=""/g)?.length ?? 0,
          mask.toString(2).replaceAll('0', '').length,
        );
      }
    }
  }
});
await test('待收标记沿同一条预测线前进，实收的终点与预测起点重合', () => {
  assert(recorded.endsWith(pivot + ' ' + start));
  const total = accounts.received + accounts.confirmed;
  assert(trend(total).startsWith('M' + pivot + ' ' + start));
  assert(trend(total).endsWith(end + ' ' + y(total)));
  let last = [pivot, start];
  for (let i = 0; i < accounts.confirmed; i++) {
    const [cx, cy] = confirmedPoint(i);
    assert(cx > last[0] && cy < last[1]);
    last = [cx, cy];
  }
  assert.deepEqual(last, [end, y(92)]);
});

await test('两次交接正反路径一致，切换时可打断，跳过、不同内容或减少动态时不补播', () => {
  // 只校验位移的坐标和中断逻辑。实际合成、缩放及滚动效果另需在设备上检查。
  let reduced = false;
  const animations = [];
  function animate(frames) {
    const a = {
      frames,
      cancelled: false,
      cancel() {
        this.cancelled = true;
      },
    };
    animations.push(a);
    return a;
  }
  const nodes = {};
  const surface = {
    offsetWidth: 960,
    offsetHeight: 620,
    querySelector: (key) => nodes[key],
  };
  const layer = {
    parentElement: surface,
    animate,
    ownerDocument: {
      defaultView: { matchMedia: () => ({ matches: reduced }) },
    },
  };
  const box = (textContent, offsetLeft, offsetTop) => ({
    textContent,
    offsetLeft,
    offsetTop,
    offsetWidth: 60,
    offsetHeight: 30,
    offsetParent: { offsetLeft: 6, offsetTop: 4, offsetParent: surface },
    animate,
  });
  for (const [i, name, from, to] of [
    [1, examples.feedback.prompt, '.m-ww-input', '[data-request]'],
    [5, '100 万', '[data-finding]', '[data-decision]'],
  ]) {
    const a = { beat: i, prompt: name },
      b = { beat: i + 1, prompt: '下一步' };
    nodes[from] = box(name, 210, 400);
    nodes[to] = box(name, 690, 140);
    const stop = handoff(layer, a, b);
    const frames = animations.at(-2).frames;
    assert.equal(layer.textContent, name);
    assert.match(frames[0].transform, /translate3d\(246px,419px/);
    assert.match(frames.at(-1).transform, /translate3d\(726px,159px/);
    stop();
    assert.equal(layer.textContent, '');
    assert(animations.slice(-2).every((x) => x.cancelled));
    const back = handoff(layer, b, a);
    assert.equal(
      animations.at(-2).frames[0].transform,
      frames.at(-1).transform,
    );
    assert.equal(
      animations.at(-2).frames.at(-1).transform,
      frames[0].transform,
    );
    back();
    const n = animations.length;
    reduced = true;
    assert.equal(handoff(layer, a, b), undefined);
    reduced = false;
    assert.equal(handoff(layer, a, { ...b, beat: i + 2 }), undefined);
    nodes[to].textContent = '另一份结果';
    assert.equal(handoff(layer, a, b), undefined);
    assert.equal(animations.length, n);
  }
});
