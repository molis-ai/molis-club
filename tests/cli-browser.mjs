// 仅操作官网示例。与 folio-browser 相同，用 PLAYWRIGHT_MODULE、CHROMIUM_PATH 指定现有浏览器。
// TEST_ORIGIN=http://127.0.0.1:3268 node tests/cli-browser.mjs
import assert from 'node:assert/strict';

const { chromium, webkit } = await import(
  process.env.PLAYWRIGHT_MODULE || 'playwright'
);
const origin = process.env.TEST_ORIGIN || 'http://127.0.0.1:3000';
const browser =
  process.env.TEST_BROWSER === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({
        executablePath: process.env.CHROMIUM_PATH,
        // 默认没有显卡，河里的字走静态图；TEST_GPU=1 走 WebGL。
        args: process.env.TEST_GPU
          ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']
          : [],
      });
const button = (parent, name) =>
  parent.getByRole('button', { name, exact: true });
async function visit(page, slug) {
  const response = await page.goto(origin + '/' + slug, {
    waitUntil: 'networkidle',
  });
  assert.equal(response.status(), 200);
  assert.equal(await page.locator('h1').count(), 1);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
}

async function cli(page) {
  await visit(page, 'cli');
  const screen = (name) => page.locator('.cl-' + name);
  const press = (bed) => bed.getByRole('button', { name: /^回车/ }).click();
  const shows = (bed, text) => bed.getByText(text).first().waitFor();
  const opens = (bed, name) =>
    bed.getByRole('heading', { name, exact: true }).isVisible();

  // 第 1 屏。减少动态：直接停在装好的画面。
  const make = screen('make');
  const at = (count) =>
    page.waitForFunction(
      (want) => document.querySelector('.cl-make').dataset.at === want,
      String(count),
    );
  await at(4);
  assert.ok(await opens(make, '西岸灯塔'));
  await make.getByRole('button', { name: '回车，从头再来' }).click();
  await at(0);
  assert.ok(await opens(make, '夏日放映'));
  // 焦点不在按钮上时，键盘回车归眼前这一屏。
  await page.evaluate(() => document.activeElement.blur());
  await make.locator('.cl-term').scrollIntoViewIfNeeded();
  for (const count of [1, 2, 3, 4]) {
    await page.keyboard.press('Enter');
    await at(count);
  }
  assert.match(await make.locator('output').innerText(), /潮汐笔记/);
  assert.ok(await opens(make, '西岸灯塔'));

  // 第 2 屏。少一条译文打不了包，补上就行；旁边的工作台一直不动。
  const trial = screen('trial');
  const bench = trial.locator('.cl-bench');
  const before = await bench.innerText();
  await press(trial);
  await shows(trial, '"补上译文"');
  await button(trial, '日文少了一条，补上').click();
  await press(trial);
  await shows(trial, '"packed"');
  assert.match(await trial.locator('output').innerText(), /写好了/);
  await press(trial);
  await shows(trial, /第 4 版/);
  assert.equal(await bench.innerText(), before);

  // 第 3 屏。对外接入关上，AI 查不到，页面照常。
  const both = screen('both');
  const claude = both.locator('.cl-claude');
  const access = both.getByRole('switch', { name: 'Claude Code' });
  await shows(claude, /tide\.high/);
  await access.press('Space');
  await shows(claude, /查不了/);
  assert.equal(await claude.getByText(/tide\.high/).count(), 0);
  assert.ok(await opens(both, '西岸灯塔'));
  await access.press('Space');
  await shows(claude, /满潮，/);
  await press(both);
  await shows(both, /already_installed_here/);

  // 第 4 屏。备份被改过一个字节就不恢复，改回来才换回周五的样子。
  const keep = screen('backup');
  const now = keep.locator('.cl-bench.cl-c3');
  await button(keep, '删掉「确认场地（旧）」').click();
  assert.match(await now.innerText(), /副本 2/);
  assert.doesNotMatch(await now.innerText(), /确认场地/);
  await button(keep, '把这个文件改掉一个字节').click();
  await press(keep);
  await shows(keep, /与快照记录不符/);
  assert.match(await now.innerText(), /副本 2/);
  await button(keep, '把这个文件改回来').click();
  await press(keep);
  await shows(keep, '恢复已完成。');
  assert.match(await now.innerText(), /印好二十份放映单/);

  // 第 5 屏。不加 --confirm 只列清单，加上才执行。
  const consent = screen('consent');
  const on = () => consent.getAttribute('data-on');
  await press(consent);
  assert.equal(await on(), 'false');
  assert.match(await consent.locator('output').innerText(), /没有执行/);
  await button(consent, '--confirm').click();
  assert.equal(await on(), 'false');
  await press(consent);
  await shows(consent, /已作为 macOS 用户级服务运行/);
  assert.equal(await on(), 'true');
  assert.match(
    await consent.locator('.cl-off').innerText(),
    /停止并移除常驻 Web 服务/,
  );
}

try {
  // TEST_WIDTHS=390,1366 可以只跑其中几种宽度。
  const widths = process.env.TEST_WIDTHS?.split(',').map(Number) ?? [
    320, 390, 744, 1366,
  ];
  for (const width of widths) {
    const page = await browser.newPage({
      viewport: { width, height: 844 },
      isMobile: width < 700,
      hasTouch: width < 700,
      reducedMotion: 'reduce',
    });
    // 开发预览要现编译，几个会话同时跑时一下点按能拖好几秒。只放宽等待，不放宽断言。
    page.setDefaultTimeout(20000);
    page.setDefaultNavigationTimeout(90000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    try {
      await cli(page);
      assert.deepEqual(errors, []);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      console.log(width, 'CLI 交互通过');
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
