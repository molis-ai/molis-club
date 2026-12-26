// Molis Tool 页的浏览器检查：真实指针和键盘走一遍首屏和两幕。
// 用法：PLAYWRIGHT_MODULE=… CHROMIUM_PATH=… BASE=http://127.0.0.1:3292 node tests/tool-browser.mjs
// 后面可以跟幕名只跑一部分：hero things ladder errand desk resume plug end widths calm。
// 不要和构建同时跑：机器一忙，停留的时间就量不准。
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ?? 'playwright-core',
);
const base = process.env.BASE ?? 'http://127.0.0.1:3292';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
});

async function open(options = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
    permissions: ['clipboard-read', 'clipboard-write'],
    ...options,
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.goto(`${base}/tool`, { waitUntil: 'load', timeout: 60_000 });
  if (!options.reducedMotion && options.javaScriptEnabled !== false)
    await page.waitForSelector('.tl-paint[data-painted]', {
      state: 'attached',
      timeout: 40_000,
    });
  await page.waitForTimeout(options.reducedMotion ? 5000 : 1200);
  return page;
}
const lens = (page) =>
  page.evaluate(() => ({
    on: !document.querySelector('.tl > .tl-frame').hidden,
    text: document
      .querySelector('.tl > .tl-stack')
      .innerText.replace(/\s+/g, ' '),
  }));
/** 像人一样慢慢移过去，停住 */
async function rest(page, x, y) {
  for (let i = 12; i > 0; i--) {
    await page.mouse.move(x - i * 5, y - i * 2);
    await page.waitForTimeout(16);
  }
  await page.mouse.move(x, y);
  await page.waitForTimeout(700);
}
const spot = (page, selector, fx = 0.3, fy = 0.5) =>
  page.evaluate(
    ([s, a, b]) => {
      const r = document.querySelector(s).getBoundingClientRect();
      return [r.left + r.width * a, r.top + r.height * b];
    },
    [selector, fx, fy],
  );
/** 点动作条上的按钮；等卡片长完再继续，不然 Playwright 会为了「稳定」去滚页面 */
async function press(page, name) {
  await page
    .locator('.tl > .tl-stack button', { hasText: name })
    .first()
    .click();
  await page.waitForTimeout(300);
}
const jump = (page, selector, k = 0) =>
  page.evaluate(
    ([s, t]) => {
      const r = document.querySelector(s).getBoundingClientRect();
      scrollTo({
        top: r.top + scrollY - 70 + (r.height - innerHeight + 70) * t,
        behavior: 'instant',
      });
    },
    [selector, k],
  );

const parts = {
  // 首屏：标题停上去就能译、能放回原处、能撤销
  async hero() {
    const page = await open();
    assert.match((await lens(page)).text, /花和水罐 裁切 压缩/);
    await rest(page, ...(await spot(page, '.tl h1 span')));
    assert.match((await lens(page)).text, /1 句 · 13 字 翻译 统计文字/);
    await press(page, '翻译');
    await press(page, '放回原处');
    assert.match(
      await page.locator('.tl h1').innerText(),
      /Where the cursor is, the software is\./,
    );
    await press(page, '撤销');
    assert.match(await page.locator('.tl h1').innerText(), /软件就在哪里。/);
    await page.keyboard.press('Escape');
    assert.deepEqual(await lens(page), { on: false, text: '' });

    // 信里的一句、一张表；表能存成真的 CSV
    await page.waitForTimeout(800);
    await rest(page, ...(await spot(page, '.tl-hero td + td')));
    await press(page, '合计表格数值');
    assert.match((await lens(page)).text, /合计 · 36 143\.00/);
    const [sheet] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('.tl > .tl-stack a').click(),
    ]);
    assert.match(
      await readFile(await sheet.path(), 'utf8'),
      /Strawberry,10,5\.00,50\.00\r\n合计,36,,143\.00$/,
    );

    // 自己选中的一段照常能复制，Tab 进动作条，Esc 收起
    await page.mouse.move(60, 300);
    await page.waitForTimeout(400);
    const [x, y] = await spot(
      page,
      '.tl-hero .tl-mail-in > p:nth-of-type(4)',
      0,
      0.25,
    );
    await page.mouse.move(x + 3, y);
    await page.mouse.down();
    await page.mouse.move(x + 220, y, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(700);
    const chosen = await page.evaluate(() => getSelection().toString());
    assert.match((await lens(page)).text, /选中 · \d+ 字/);
    await page.keyboard.press('ControlOrMeta+c');
    assert.equal(
      await page.evaluate(() => navigator.clipboard.readText()),
      chosen,
    );
    await page.keyboard.press('Tab');
    assert.equal(
      await page.evaluate(() => !!document.activeElement.closest('.tl-bar')),
      true,
    );
    await page.keyboard.press('Escape');
    assert.equal((await lens(page)).on, false);

    // 快速划过，什么都不出现
    await page.evaluate(() => {
      getSelection().removeAllRanges();
      window.shown = 0;
      const frame = document.querySelector('.tl > .tl-frame');
      new MutationObserver(() => {
        if (!frame.hidden) window.shown++;
      }).observe(frame, { attributes: true });
    });
    await page.waitForTimeout(800);
    for (let k = 0; k < 6; k++)
      for (let i = 0; i <= 12; i++)
        await page.mouse.move(
          k % 2 ? 700 - i * 46 : 120 + i * 46,
          480 + k * 30,
        );
    await page.mouse.move(1430, 250);
    assert.equal(await page.evaluate(() => window.shown), 0);
    await page.context().close();
    console.log('PASS: 首屏的标题、表格、选中、快划');
  },

  // 画里的东西：键盘走到就画完；裁下来的图不发黑
  async things() {
    const page = await open();
    await page.locator('.tl-hero .m-btn').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.waitForTimeout(1200);
    assert.match((await lens(page)).text, /茶杯 裁切 压缩/);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    assert.equal(
      await page.evaluate(() => document.activeElement.textContent),
      '裁切',
    );
    await page.keyboard.press('Enter');
    await page.waitForSelector('.tl > .tl-stack figure img');
    const [low, solid] = await page.evaluate(async () => {
      const image = document.querySelector('.tl > .tl-stack figure img');
      await image.decode();
      const c = document.createElement('canvas');
      c.width = image.naturalWidth;
      c.height = image.naturalHeight;
      const x = c.getContext('2d');
      x.drawImage(image, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data;
      let min = 255;
      let alpha = 255;
      for (let i = 0; i < d.length; i += 4) {
        min = Math.min(min, d[i] + d[i + 1] + d[i + 2]);
        alpha = Math.min(alpha, d[i + 3]);
      }
      return [min, alpha];
    });
    assert.equal(solid, 255);
    assert.ok(low > 60, `最暗的一点 ${low}`);
    await page.keyboard.press('Escape');
    assert.equal(
      await page.evaluate(() => document.activeElement.textContent),
      '茶杯',
    );
    assert.equal((await lens(page)).on, false);
    await page.context().close();
    console.log('PASS: 画里的东西，键盘和裁切');
  },

  // 第二幕：滑到哪扩到哪，能点、能按键、能原路退回
  async ladder() {
    const page = await open();
    const level = () =>
      page.locator('.tl-ladder .tl-stage').getAttribute('data-level');
    for (const [k, want] of [
      [0.1, '0'],
      [0.32, '1'],
      [0.52, '2'],
      [0.72, '3'],
      [0.95, '4'],
      [0.32, '1'],
    ]) {
      await jump(page, '.tl-ladder', k);
      await page.waitForTimeout(500);
      assert.equal(await level(), want, `滑到 ${k}`);
    }
    // 停在行与行之间，认的是眼前那个词，不是行首
    await jump(page, '.tl-ladder', 0.02);
    await page.waitForTimeout(900);
    const [gx, gy] = await page.evaluate(() => {
      const line = [
        ...document.querySelectorAll('.tl-ladder .tl-mail-in > p'),
      ].find((p) => p.textContent.includes('seedlings')).firstChild;
      const range = document.createRange();
      const start = line.data.indexOf('plant');
      range.setStart(line, start);
      range.setEnd(line, start + 5);
      const r = range.getBoundingClientRect();
      return [r.left + r.width / 2, r.top - 4];
    });
    await rest(page, gx, gy);
    await page.locator('.tl-ladder .tl-acts button').first().click();
    assert.match(await page.locator('.tl-ladder .tl-card').innerText(), /植物/);
    await jump(page, '.tl-ladder', 0.32);
    await page.waitForTimeout(1200);
    await page.locator('.tl-ladder .tl-chip').click();
    await page
      .locator('.tl-ladder .tl-pop button', { hasText: '整封邮件' })
      .click();
    await page.waitForTimeout(1800);
    assert.equal(await level(), '3');
    await page.keyboard.press('Alt+ArrowUp');
    await page.waitForTimeout(3000);
    assert.equal(await level(), '4');
    await page.locator('.tl-ladder .tl-acts button').first().click();
    await page.waitForSelector('.tl-ladder figure img');
    assert.match(
      await page.locator('.tl-ladder figcaption').innerText(),
      /PNG .+ → JPEG /,
    );
    await page.context().close();
    console.log('PASS: 第二幕的五级范围');
  },

  // 第三幕：六下做完，标题写的是量出来的距离；每一步都能点回去
  async errand() {
    const page = await open();
    const cards = () => page.locator('.tl-deck .tl-card').count();
    for (const [k, want] of [
      [0.2, 1],
      [0.62, 4],
      [0.8, 5],
      [0.02, 0],
    ]) {
      await jump(page, '.tl-errand', k);
      await page.waitForTimeout(400);
      assert.equal(await cards(), want, `滑到 ${k}`);
    }
    await jump(page, '.tl-errand .tl-in');
    await page.waitForTimeout(900);
    const next = page.locator('.tl-foot .tl-next');
    await page.locator('.tl-foot .tl-acts button').first().click();
    for (const name of [
      '提取文档表格',
      '合计表格数值',
      '起草回复',
      '翻译成英文',
    ]) {
      assert.match(await next.innerText(), new RegExp(name));
      await next.click();
      await page.waitForTimeout(250);
    }
    assert.equal(await cards(), 5);
    await page.waitForTimeout(500);
    await page.locator('.tl-deck [data-step="sum"] .tl-return').click({
      position: { x: 40, y: 20 },
    });
    assert.match(
      await page.locator('.tl-deck [data-now]').innerText(),
      /合计\s+36\s+143\.00/,
    );
    await page.locator('.tl-deck [data-now] .tl-nav button').last().click();
    await page.locator('.tl-deck [data-now] .tl-nav button').last().click();
    await next.click();
    await page.waitForTimeout(1200);
    // 做完了，再滑一下就往下走，不拖着
    const before = await page.evaluate(
      () =>
        document.querySelector('.tl-errand .tl-stage').getBoundingClientRect()
          .top,
    );
    await page.mouse.wheel(0, 240);
    await page.waitForTimeout(500);
    const after = await page.evaluate(
      () =>
        document.querySelector('.tl-errand .tl-stage').getBoundingClientRect()
          .top,
    );
    assert.ok(before - after > 200, `${before} → ${after}`);
    assert.match(
      await page.locator('#tl-errand').innerText(),
      /光标只走了 \d+ 像素|没有离开过这封信/,
    );
    assert.match(
      await page.locator('.tl-answer').innerText(),
      /还没有发送[\s\S]+36 pots, 143\.00/,
    );
    await page.context().close();
    console.log('PASS: 第三幕从读信到回信');
  },

  // 第四幕：五样东西各有一组动作，存出来的都是真文件
  async desk() {
    const page = await open();
    await jump(page, '.tl-desk', 0.5);
    // 没人碰的时候，框自己在桌上走一圈，动作跟着换
    const met = new Set();
    for (let i = 0; i < 26; i++) {
      await page.waitForTimeout(300);
      met.add((await lens(page)).text.split(' · ')[0]);
    }
    assert.ok(met.has('录音') && met.has('图片') && met.has('表格'));
    const on = async (fx, fy) =>
      rest(page, ...(await spot(page, '.tl-desk canvas', fx, fy)));
    const save = async () => {
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        page.locator('.tl > .tl-stack .tl-card a').last().click(),
      ]);
      return [file.suggestedFilename(), await readFile(await file.path())];
    };
    // 手一动就停，听手的；直接点那样东西，就是点第一个动作
    await on(0.7, 0.25);
    await page.waitForTimeout(2600);
    assert.match((await lens(page)).text, /录音 · 窗外 截取音频片段/);
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForSelector('.tl-wave');
    const wave = await page.locator('.tl-wave').boundingBox();
    await page.mouse.move(wave.x + wave.width * 0.5, wave.y + 30);
    await page.mouse.down();
    await page.mouse.move(wave.x + wave.width * 0.75, wave.y + 30, {
      steps: 6,
    });
    await page.mouse.up();
    assert.match((await lens(page)).text, /2\.0 秒/);
    const [clipName, clip] = await save();
    assert.equal(clipName, '鸟叫.wav');
    assert.equal(clip.toString('latin1', 0, 4), 'RIFF');

    await page.keyboard.press('Escape');
    await page.waitForTimeout(800);
    await on(0.53, 0.7);
    assert.match((await lens(page)).text, /图片 · 明信片 裁切 转换图片 压缩/);
    await press(page, '裁切');
    await page.waitForTimeout(500);
    const before = (await lens(page)).text.match(/(\d+) × (\d+) 像素/);
    const corner = await page.locator('.tl-crop button').last().boundingBox();
    await page.mouse.move(corner.x + 15, corner.y + 15);
    await page.mouse.down();
    await page.mouse.move(corner.x + 65, corner.y - 25, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(600);
    const after = (await lens(page)).text.match(/(\d+) × (\d+) 像素/);
    assert.ok(+after[1] > +before[1] && +after[2] < +before[2]);
    const [, png] = await save();
    assert.equal(png.toString('latin1', 1, 4), 'PNG');
    assert.equal(png.readUInt32BE(16), +after[1]);

    await page.keyboard.press('Escape');
    await page.waitForTimeout(800);
    await on(0.72, 0.72);
    await press(page, '合计表格数值');
    assert.match(
      (await lens(page)).text,
      /选中 5 格\s*合计 510\.50\s*平均 102\.10/,
    );
    await page.locator('.tl-cells').focus();
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Shift+ArrowLeft');
    assert.match((await lens(page)).text, /选中 2 格\s*合计 114\.00/);
    await press(page, '绘制图表');
    const [, svg] = await save();
    assert.match(svg.toString(), /^<svg[\s\S]+164\.50/);

    await page.keyboard.press('Escape');
    await page.waitForTimeout(800);
    await on(0.44, 0.3);
    await press(page, '关注这块');
    await page.getByRole('button', { name: '加一个' }).click();
    await page.getByRole('button', { name: '开始关注' }).click();
    assert.match((await lens(page)).text, /7 \+ 时提醒我/);
    await page.context().close();
    console.log('PASS: 第四幕的五样东西');
  },

  // 第五幕：自己收进菜单栏，名额往下掉；打字时不出来，停下才落。做过的事真的留着
  async resume() {
    const page = await open();
    await rest(page, ...(await spot(page, '.tl-hero canvas', 0.2, 0.55)));
    const thing = (await lens(page)).text.split(' 裁切')[0];
    await press(page, '裁切');
    await page.waitForTimeout(1500);
    await jump(page, '.tl-pair', 0.5);
    const panel = page.locator('.tl-panel');
    assert.equal(await page.locator('.tl-watching[data-away]').count(), 0);
    await page.waitForSelector('.tl-watching[data-away]', {
      state: 'attached',
    });
    // 一直在写，就一直不出来；数字照样往下掉
    await page.locator('.tl-paper textarea').focus();
    await page.keyboard.press('ControlOrMeta+End');
    for (let i = 0; i < 16; i++) {
      await page.keyboard.type('胶带', { delay: 100 });
      await page.waitForTimeout(160);
      assert.equal(await panel.count(), 0);
    }
    assert.equal(await page.locator('.tl-spot strong').innerText(), '5');
    await panel.waitFor({ timeout: 4000 });
    assert.match(await panel.innerText(), /只剩 5 位了[\s\S]+刚才/);
    assert.match(await panel.innerText(), new RegExp(`裁切\\s+${thing}`));
    assert.equal(await panel.locator('img').count(), 1);
    // 稍后：收回去，不再自己落，但还在里面
    await panel.getByRole('button', { name: '稍后' }).click();
    await page.waitForTimeout(2000);
    assert.equal(await panel.count(), 0);
    await page.locator('.tl-menubar button').click();
    await panel.getByRole('button', { name: '回到网页' }).click();
    await page.waitForSelector('.tl-spot[data-on]');

    // 点一下，回到首屏那样东西，卡片还开着
    await page.locator('.tl-menubar button').click();
    await panel.locator('.tl-row', { hasText: '裁切' }).click();
    await page.waitForSelector('.tl > .tl-stack figure img', {
      timeout: 6000,
    });
    assert.ok((await lens(page)).text.includes(thing));
    assert.ok((await page.evaluate(() => scrollY)) < 900);
    await page.context().close();
    console.log('PASS: 第五幕收起和接续');
  },

  // 第六幕：一个开关，三个软件一起会算；关掉一起收走；每一处都能动手
  async plug() {
    const page = await open();
    await jump(page, '.tl-plug', 0.5);
    const extra = page.locator('.tl-plug .tl-extra button');
    const answers = () => page.locator('.tl-app output').allInnerTexts();
    const all = ['北京时间 5 月 20 日 周四 21:00', '45.72 cm', '143'];
    await page.waitForTimeout(300);
    assert.equal(await extra.filter({ visible: true }).count(), 0);
    await page.waitForTimeout(4600);
    assert.equal(await extra.filter({ visible: true }).count(), 3);
    assert.deepEqual(await answers(), all);
    await page.getByRole('switch').click();
    await page.waitForTimeout(900);
    assert.equal(await extra.filter({ visible: true }).count(), 0);
    assert.deepEqual(await answers(), []);
    // 再打开，答案自己回来；中途自己动手，就听手的
    await page.getByRole('switch').click();
    await page.waitForTimeout(500);
    await extra.nth(0).click();
    assert.deepEqual(await answers(), all.slice(0, 1));
    await page.waitForTimeout(2600);
    assert.deepEqual(await answers(), all.slice(0, 1));
    const chip = await page.locator('.tl-lift').boundingBox();
    const dock = await page.locator('.tl-dock').boundingBox();
    await page.mouse.move(chip.x + 20, chip.y + 14);
    await page.mouse.down();
    await page.mouse.move(dock.x + 40, dock.y + 22, { steps: 8 });
    await page.mouse.up();
    assert.deepEqual(await answers(), [all[0], all[2]]);
    await page.context().close();
    console.log('PASS: 第六幕装上和卸掉');
  },

  // 结尾：停在「还没有公开提供安装包」上，动作就是关注
  async end() {
    const page = await open();
    await jump(page, '.tl-end', 0);
    await page.waitForTimeout(600);
    await rest(page, ...(await spot(page, '.tl-end dd', 0.3, 0.5)));
    await press(page, '关注这块').catch(() => {});
    await page.waitForURL('**/contact?topic=tool', { timeout: 20_000 });
    await page.context().close();
    console.log('PASS: 结尾的关注');
  },

  // 四种宽度都不横向溢出，触屏按住能用
  async widths() {
    for (const width of [320, 390, 744, 1366]) {
      const touch = width < 744;
      const page = await open({
        viewport: { width, height: 844 },
        hasTouch: touch,
        isMobile: touch,
      });
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
      if (width === 390) {
        const [x, y] = await spot(page, '.tl-hero canvas', 0.3, 0.42);
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [{ x, y }],
        });
        await page.waitForTimeout(900);
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchEnd',
          touchPoints: [],
        });
        assert.match((await lens(page)).text, /花和水罐/);
      }
      await jump(page, '.tl-errand .tl-in');
      await page.waitForTimeout(900);
      await page.locator('.tl-foot .tl-acts button').first().click();
      for (let i = 0; i < 5; i++) {
        await page.waitForTimeout(250);
        await page.locator('.tl-foot .tl-next').click();
      }
      await page.waitForTimeout(400);
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
      await page.context().close();
      console.log(`PASS: ${width} 宽`);
    }
  },

  // 减少动态：不钉住，范围照样能换。没有 JS：整页读得完
  async calm() {
    const page = await open({ reducedMotion: 'reduce' });
    await jump(page, '.tl-ladder .tl-in');
    await page.locator('.tl-ladder .tl-chip').click();
    await page.locator('.tl-ladder .tl-pop button').nth(3).click();
    await page.waitForTimeout(200);
    assert.equal(
      await page.locator('.tl-ladder .tl-stage').getAttribute('data-level'),
      '3',
    );
    await page.context().close();
    const plain = await open({ javaScriptEnabled: false });
    assert.match(
      await plain.locator('main').innerText(),
      /还没有公开提供安装包[\s\S]+停在哪，就在哪做完/,
    );
    await plain.context().close();
    console.log('PASS: 减少动态，没有 JS');
  },
};

const picked = process.argv.slice(2);
for (const [name, run] of Object.entries(parts))
  if (!picked.length || picked.includes(name)) await run();
await browser.close();
