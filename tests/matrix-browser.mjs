// 仅操作官网示例。与 folio-browser 相同，用 PLAYWRIGHT_MODULE、CHROMIUM_PATH 指定现有浏览器。
// TEST_ORIGIN=http://127.0.0.1:3268 node tests/matrix-browser.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const { chromium, webkit } = await import(
  process.env.PLAYWRIGHT_MODULE || 'playwright'
);
const origin = process.env.TEST_ORIGIN || 'http://127.0.0.1:3000';
const browser =
  process.env.TEST_BROWSER === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({
        executablePath: process.env.CHROMIUM_PATH,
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

async function link(page) {
  await visit(page, 'molis-link');
  const rig = page.locator('.m-ml');
  const phone = rig.locator('.m-ml-phone');
  const screen = rig.locator('.m-ml-screen');
  await button(phone, '下一页').click();
  assert.match(await screen.innerText(), /追着日落骑行/);
  await button(phone, '上一页').click();
  await button(rig, '触控板').click();
  const pad = phone.locator('.m-ml-pad');
  await pad.press('Enter');
  assert.match(await screen.innerText(), /追着日落骑行/);

  await button(rig, '草稿接力').click();
  const draft = phone.getByLabel('手机草稿');
  await draft.fill('请从北侧进场。');
  await button(screen, '切到邮件').click();
  assert.equal(await button(phone, '填入 Mac').count(), 0);
  assert.doesNotMatch(await screen.innerText(), /请从北侧进场/);
  await button(phone, '回到备忘录').click();
  assert.equal(await draft.inputValue(), '请从北侧进场。');
  await button(phone, '填入 Mac').click();
  assert.match(await screen.innerText(), /请从北侧进场/);
  await button(phone, '下个窗口').click();
  await button(phone, '骑行剧照.jpg').click();
  await button(phone, '下载到手机').click();
  assert.ok(await button(phone, '已取回到手机').isDisabled());
  assert.equal(
    await button(screen, '骑行剧照.jpg').getAttribute('aria-pressed'),
    'true',
  );

  const scan = page.locator('.m-ml-scan');
  const corner = button(scan, '调整左上角');
  await corner.press('ArrowRight');
  assert.equal(await corner.evaluate((e) => e.style.left), '1px');
  await button(scan, '查看第二页').click();
  assert.equal(await corner.evaluate((e) => e.style.left), '0px');
  await button(scan, '校正预览').click();
  await button(scan, '生成可搜索 PDF').click();
  await scan.getByLabel('搜索扫描件').fill('北门');
  assert.equal(await scan.locator('mark').count(), 2);
  await button(scan, '查看第一页').click();
  assert.equal(await scan.locator('mark').count(), 0);
  const desk = page.locator('.m-ml-desk');
  await button(desk, '恢复「夏日放映」').click();
  await desk.getByRole('button', { name: /家里的 Mac/ }).click();
  assert.ok(await button(desk, '恢复「周末出行」').isVisible());
  await desk.getByRole('button', { name: /工作室 Mac/ }).click();
  assert.ok(await button(desk, '回到原布局').isVisible());

  const guest = page.locator('.m-ml-guest');
  await guest.getByLabel('多久内可连接').selectOption({ label: '24 小时' });
  await guest.getByLabel('接入后可使用').selectOption({ label: '15 分钟' });
  await button(guest, '模拟访客打开链接').click();
  assert.match(await guest.innerText(), /15 分钟/);
  assert.doesNotMatch(await guest.innerText(), /24 小时/);
  assert.match(await guest.innerText(), /核对码\s*\d{4}/);
  await button(guest, '允许观看').click();
  await button(guest, '结束访问').click();
  assert.match(await guest.innerText(), /链接已失效/);
}

async function download(page, file) {
  const [saved] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: '取走示例文件' }).click(),
  ]);
  assert.equal(saved.suggestedFilename(), file);
  return readFile(await saved.path(), 'utf8');
}

async function drop(page) {
  await visit(page, 'drop-agent');
  const stage = page.locator('.m-da-stage');
  const work = page.locator('.m-da-workspace');
  const click = async (name) => button(work, name).click();
  // 真实指针路径经过扇区后又回到中心，不能误投。
  await stage
    .locator('.m-da-wheel')
    .evaluate((e) =>
      e.scrollIntoView({ block: 'center', behavior: 'instant' }),
    );
  const { x, y, width: w } = await stage.locator('.m-da-wheel').boundingBox();
  const point = (u, v) => page.mouse.move(x + w * u, y + w * v, { steps: 6 });
  await point(0.5, 0.5);
  await page.mouse.down();
  await point(0.5, 0.13);
  await point(0.5, 0.5);
  await page.mouse.up();
  assert.equal(await stage.locator('.m-da-delivery').count(), 0);
  // 两瓣之间的缝隙，及移出外圈之后的折返，都不能落到附近的动作上。
  await page.mouse.down();
  await point(0.6875, 0.175);
  await page.mouse.up();
  assert.equal(await stage.locator('.m-da-delivery').count(), 0);
  await point(0.5, 0.5);
  await page.mouse.down();
  await point(0.5, -0.1);
  await point(0.5, 0.13);
  await page.mouse.up();
  assert.equal(await stage.locator('.m-da-delivery').count(), 0);
  if (page.viewportSize().width >= 744) {
    const paper = await stage.locator('.m-da-pickup').boundingBox();
    await page.mouse.move(
      paper.x + paper.width / 2,
      paper.y + paper.height / 2,
    );
    await page.mouse.down();
    const moved = await stage.locator('.m-da-wheel').boundingBox();
    assert.ok(moved.x < x - 100);
    await page.mouse.move(moved.x + w * 0.825, moved.y + w * 0.688, {
      steps: 5,
    });
    await page.mouse.up();
    assert.match(await stage.innerText(), /summary\.md/);
    await stage.locator('.m-da-cargo').click();
  }
  await point(0.5, 0.5);
  await page.mouse.down();
  await point(0.17, 0.69);
  await page.mouse.up();
  assert.match(await stage.innerText(), /translated.md/);
  assert.ok(
    Math.abs((await stage.locator('.m-da-wheel').boundingBox()).y - y) < 1,
  );
  await stage.getByRole('link', { name: /查看文件架/ }).click();
  await click('对照原文');
  assert.match(await work.innerText(), /Meet on the lawn/);
  assert.match(await download(page, 'translated.md'), /18:30 在草坪集合/);

  await click('全选');
  await click('整合');
  assert.match(await work.innerText(), /2 份材料的副本/);
  await click('开始处理');
  const brief = await download(page, 'brief.md');
  assert.match(brief, /西岸灯塔二楼/);
  assert.doesNotMatch(brief, /21:10/);
  await click('用作材料');
  await click('返程提醒');
  assert.match(await work.innerText(), /仅预览/);
  await click('加入材料');
  await work.getByLabel('多选 brief.md').check();
  await click('整合');
  await click('开始处理');
  const revised = await download(page, 'brief 2.md');
  assert.match(revised, /西岸灯塔二楼/);
  assert.match(revised, /21:10/);

  for (const [source, file, expected] of [
    ['放映单.pdf', 'pdf.md', /Meet on the lawn/],
    ['场地通知.png', 'ocr.md', /海风太大/],
  ]) {
    await click(source);
    await click('提取文字');
    assert.match(await work.innerText(), /无需联网/);
    await click('开始提取');
    assert.match(await download(page, file), expected);
  }
}

try {
  for (const width of [320, 390, 744, 1366]) {
    const page = await browser.newPage({
      viewport: { width, height: 844 },
      isMobile: width < 700,
      hasTouch: width < 700,
      reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(6500);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    try {
      await link(page);
      await drop(page);
      assert.deepEqual(errors, []);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      console.log(width, 'Molis Link 和 Drop Agent 交互通过');
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
