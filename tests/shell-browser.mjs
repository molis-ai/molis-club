// 全站顶栏、下拉、手机菜单、页尾的真实操作。与 matrix-browser 相同，用 PLAYWRIGHT_MODULE、CHROMIUM_PATH 指定现有浏览器。
// TEST_ORIGIN=http://127.0.0.1:3294 node tests/shell-browser.mjs
// 各段互不依赖，可以只跑其中几段：node tests/shell-browser.mjs pointer keyboard
import assert from 'node:assert/strict';

const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || 'playwright'
);
const origin = process.env.TEST_ORIGIN || 'http://127.0.0.1:3000';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
const phone = {
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
};

async function visit(path, { setup, ...options } = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    ...options,
  });
  const page = await context.newPage();
  page.problems = [];
  page.on('pageerror', (error) => page.problems.push(error.message));
  page.shots = [];
  page.on('request', (request) => {
    if (/\/site\/(handbooks|about-window|[^/]+\/menu)/.test(request.url()))
      page.shots.push(request.url());
  });
  await setup?.(page);
  await page.goto(origin + path, { waitUntil: 'load', timeout: 60_000 });
  if (options.javaScriptEnabled !== false)
    await page.locator('.m-nav[data-ready]').waitFor({ state: 'attached' });
  return page;
}
const summary = (page, name) =>
  page.locator('.m-nav summary', { hasText: name });
const opened = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.m-drop')]
      .filter((drop) => drop.querySelector('.m-drop-panel[data-active]'))
      .map((drop) => drop.querySelector('summary').textContent),
  );
const until = (page, name) =>
  page.waitForFunction(
    (want) =>
      ([...document.querySelectorAll('.m-drop')].find((drop) =>
        drop.querySelector('.m-drop-panel[data-active]'),
      )?.firstChild.textContent ?? null) === want,
    name,
  );
const settled = (page) =>
  page.waitForFunction(() =>
    document
      .querySelector('.m-header')
      .getAnimations({ subtree: true })
      .every((animation) => animation.playState !== 'running'),
  );
const focused = (page) =>
  page.evaluate(() => {
    const node = document.activeElement;
    return node.getAttribute('aria-label') ?? node.textContent;
  });
/** 底面和里面的内容重合，小角指着触发项的中点 */
const fitted = (page) =>
  page.evaluate(() => {
    const box = (node) => node.getBoundingClientRect();
    const surface = document.querySelector('.m-nav-surface');
    const panel = document.querySelector('.m-drop-panel[data-active]');
    const a = box(surface);
    const b = box(panel);
    const stop = box(panel.closest('details').querySelector('summary'));
    const corner =
      a.left + parseFloat(getComputedStyle(surface).getPropertyValue('--nx'));
    return Math.max(
      Math.abs(a.left - b.left),
      Math.abs(a.top - b.top),
      Math.abs(a.width - b.width),
      Math.abs(a.height - b.height),
      Math.abs(corner - (stop.left + stop.width / 2)),
    );
  });
const glideOn = (page, name) =>
  page.evaluate((want) => {
    const glide = document.querySelector('.m-nav-glide');
    const stop = [
      ...document.querySelectorAll('.m-nav > a, .m-nav summary'),
    ].find((node) => node.textContent === want);
    const a = glide.getBoundingClientRect();
    const b = stop.getBoundingClientRect();
    return (
      glide.hasAttribute('data-on') &&
      Math.abs(a.left - b.left) < 1 &&
      Math.abs(a.width - b.width) < 1
    );
  }, name);

const parts = {
  // 指针：停留才打开、面板变形、离开才收起、悬停打开后马上点一下不会关掉
  async pointer() {
    const page = await visit('/pricing');
    assert.deepEqual(page.shots, [], '面板没打开之前不请求截图');
    // 机器忙的时候外面的计时不准，延迟在页面里量
    await page.evaluate(() => {
      const log = (window.shellLog = []);
      const note = (what) => log.push([what, performance.now()]);
      const nav = document.querySelector('.m-nav');
      nav.querySelectorAll('.m-drop').forEach((drop) => {
        drop
          .querySelector('summary')
          .addEventListener('pointerenter', () => note('enter'));
        drop.addEventListener('pointerleave', () => note('leave'));
      });
      new MutationObserver(([change]) =>
        note(change.target.hasAttribute('data-open') ? 'open' : 'close'),
      ).observe(nav.querySelector('.m-nav-surface'), {
        attributeFilter: ['data-open'],
      });
    });
    await page.locator('.m-nav > a', { hasText: '首页' }).hover();
    await settled(page);
    assert(await glideOn(page, '首页'));
    await summary(page, '产品').hover();
    await until(page, '产品');
    await settled(page);
    assert(await glideOn(page, '产品'));
    assert((await fitted(page)) < 1.5, '底面贴合产品面板');
    assert.equal(new Set(page.shots).size, 5, '打开后才请求五张截图');

    for (const [name, say] of [
      ['Molis Link', '用手机、平板或另一台电脑远程操作自己的 Mac。'],
      ['Molis Work CLI', 'Molis Work 的命令行工具。'],
    ]) {
      await page.locator('.m-nav-row', { hasText: name }).hover();
      await settled(page);
      assert.equal(await page.locator('.m-nav-say [data-on]').innerText(), say);
      assert.equal(await page.locator('.m-nav-shot img[data-on]').count(), 1);
    }

    // 换到资源：一直只有一块底面，中途的宽度落在两块之间
    const widths = page.evaluate(
      () =>
        new Promise((done) => {
          const surface = document.querySelector('.m-nav-surface');
          const seen = [];
          const end = performance.now() + 1500;
          const step = () => {
            seen.push(Math.round(surface.offsetWidth));
            if (performance.now() < end) requestAnimationFrame(step);
            else done(seen);
          };
          step();
        }),
    );
    await summary(page, '资源').hover();
    await until(page, '资源');
    const seen = await widths;
    assert(
      seen.some((width) => width < 710 && width > 414),
      `面板没有连续变形：${seen.join(' ')}`,
    );
    await settled(page);
    assert((await fitted(page)) < 1.5, '底面贴合资源面板');
    assert.equal(await page.locator('.m-drop[open]').count(), 1);

    await page.mouse.move(20, 860);
    await until(page, null);
    const log = await page.evaluate(() => window.shellLog);
    const at = (what) => log.find(([name]) => name === what)[1];
    assert(at('open') - at('enter') >= 85, '停留 90ms 才打开');
    const leave = log.findLast(([name]) => name === 'leave')[1];
    const close = log.findLast(([name]) => name === 'close')[1];
    assert(close - leave >= 175, '离开 180ms 才收起');
    await page.waitForFunction(() => !document.querySelector('.m-drop[open]'));
    await page.waitForFunction(
      () => !document.querySelector('.m-nav-glide[data-on]'),
    );

    // 悬停刚打开就点了一下：不算关闭；过一会儿再点才关
    await page.evaluate(() => {
      const target = [...document.querySelectorAll('.m-nav summary')][0];
      new MutationObserver((_, observer) => {
        observer.disconnect();
        target.click();
      }).observe(document.querySelector('.m-nav-surface'), {
        attributeFilter: ['data-open'],
      });
    });
    await summary(page, '产品').hover();
    await until(page, '产品');
    await page.waitForTimeout(500);
    assert.deepEqual(await opened(page), ['产品']);
    await summary(page, '产品').click();
    await until(page, null);
    await summary(page, '产品').click();
    await until(page, '产品');
    await page.mouse.click(720, 860);
    await until(page, null);
    assert.deepEqual(page.problems, []);
  },

  async keyboard() {
    const page = await visit('/cli');
    await page.locator('.m-logo').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    assert.equal(await focused(page), '产品');
    await settled(page);
    assert(await glideOn(page, '产品'), '滑块跟着键盘焦点');
    // 焦点框不碰到相邻两项的字
    const ring = await page.evaluate(() => {
      const stop = document.activeElement;
      const style = getComputedStyle(stop);
      const reach =
        parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
      const text = (node) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return range.getBoundingClientRect();
      };
      const box = stop.getBoundingClientRect();
      return [
        box.left -
          reach -
          text(document.querySelector('.m-nav > a:nth-of-type(1)')).right,
        text(document.querySelector('.m-nav > a[href="/enterprise"]')).left -
          box.right -
          reach,
        reach,
      ];
    });
    assert(
      ring[0] > 8 && ring[1] > 8 && ring[2] > 0,
      `焦点框 ${ring.join(' ')}`,
    );

    await page.keyboard.press('Enter');
    await until(page, '产品');
    assert.equal(await focused(page), '产品', '打开后焦点留在触发项');
    // 当前页的截图先亮着
    assert.match(
      await page.locator('.m-nav-shot img[data-on]').getAttribute('src'),
      /\/cli\//,
    );
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(page), 'Molis Work Desktop');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(page), 'Molis Link');
    assert.match(
      await page.locator('.m-nav-shot img[data-on]').getAttribute('src'),
      /\/link\//,
    );
    await page.keyboard.press('End');
    assert.equal(await focused(page), 'Molis Tool');
    await page.keyboard.press('ArrowRight');
    await until(page, '资源');
    assert.match(await focused(page), /^更新日志/);
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(page), '产品文档');
    await page.keyboard.press('Tab');
    assert.equal(await focused(page), 'Molis Work Desktop 产品文档');
    await page.keyboard.press('ArrowRight');
    assert.equal(await focused(page), 'Molis Work CLI 产品文档');
    assert.deepEqual(await opened(page), ['资源'], '小胶囊里左右键不换面板');
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(page), '关于我们');
    await page.keyboard.press('Escape');
    await until(page, null);
    assert.equal(await focused(page), '资源', 'Esc 把焦点还给触发项');
    // Tab 顺序与看到的顺序一致；焦点走出面板就收起
    await page.keyboard.press('ArrowDown');
    await until(page, '资源');
    for (let i = 0; i < 7; i++) await page.keyboard.press('Tab');
    assert.equal(await focused(page), '登录');
    await until(page, null);
    assert.deepEqual(page.problems, []);
  },

  // 脚本还没到就点开：接管以后仍然开着
  async early() {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    let release;
    const gate = new Promise((resolve) => (release = resolve));
    await page.route(
      (url) => /\.(m?js|tsx?)$|@vite|@id|\/_next\/.*\.js/.test(url.pathname),
      async (route) => {
        await gate;
        await route.continue();
      },
    );
    await page.goto(origin + '/pricing', { waitUntil: 'commit' });
    await page.locator('.m-footer').waitFor();
    await summary(page, '产品').click();
    assert.equal(await page.locator('.m-drop[open]').count(), 1);
    assert.equal(await page.locator('.m-nav[data-ready]').count(), 0);
    await page.evaluate(() => document.fonts.ready.then(() => null));
    const before = await page.locator('.m-nav-products').boundingBox();
    await page.mouse.move(700, 200);
    release();
    await page.locator('.m-nav[data-ready]').waitFor({ timeout: 60_000 });
    await page.waitForTimeout(600);
    assert.deepEqual(await opened(page), ['产品'], '没有自己收起');
    const after = await page.locator('.m-nav-products').boundingBox();
    assert(
      Math.abs(before.x - after.x) < 1 && Math.abs(before.y - after.y) < 1,
      `接管前后位置不变：${JSON.stringify([before, after])}`,
    );
    assert((await fitted(page)) < 1.5);
  },

  async plain() {
    const page = await visit('/pricing', { javaScriptEnabled: false });
    for (const [name, link] of [
      ['产品', 'Drop Agent'],
      ['资源', '更新日志'],
    ]) {
      await summary(page, name).click();
      assert(
        await page.locator('.m-drop[open] a', { hasText: link }).isVisible(),
      );
      assert.equal(await page.locator('.m-drop[open]').count(), 1);
    }
    assert(await page.locator('.m-footer-brand').isVisible());
    // 「回到顶部」没有脚本也回得去
    // （页面里没有定时器可用，从外面读滚动位置）
    await page.locator('.m-footer-up').click();
    let top = 1;
    for (let i = 0; i < 50 && top; i++) {
      await page.waitForTimeout(100);
      top = await page.evaluate(() => scrollY);
    }
    assert.equal(top, 0, '回到顶部');
    const small = await visit('/pricing', {
      ...phone,
      javaScriptEnabled: false,
    });
    await small.locator('.m-menu > summary').click();
    assert(await small.locator('.m-menu-dock').isVisible());
    await small.locator('.m-menu > summary').click();
    assert(!(await small.locator('.m-menu-dock').isVisible()));
  },

  async menu() {
    const page = await visit('/pricing', phone);
    const toggle = page.locator('.m-menu > summary');
    const sheet = page.locator('.m-menu-sheet');
    assert.deepEqual(page.shots, []);
    await toggle.tap();
    await settled(page);
    assert.deepEqual(await sheet.boundingBox(), {
      x: 0,
      y: 64,
      width: 390,
      height: 780,
    });
    const room = await page
      .locator('.m-menu-scroll')
      .evaluate((node) => node.scrollHeight - node.clientHeight);
    assert.equal(room, 0, '390×844 一屏放得下');
    assert.equal(new Set(page.shots).size, 4);
    // 菜单开着时后面的页面不跟着滚
    await page.mouse.wheel(0, 600);
    assert.equal(await page.evaluate(() => scrollY), 0);
    await toggle.tap();
    await sheet.waitFor({ state: 'hidden' });
    // Esc 收起并还回焦点
    await toggle.tap();
    await page.keyboard.press('Escape');
    await sheet.waitFor({ state: 'hidden' });
    assert.equal(await focused(page), '菜单');
    // 矮屏：菜单里自己滚，底部两个按钮一直在
    await page.setViewportSize({ width: 390, height: 560 });
    await toggle.tap();
    await settled(page);
    const dock = await page.locator('.m-menu-dock').boundingBox();
    assert(Math.abs(dock.y + dock.height - 560) < 1);
    await page
      .locator('.m-menu-line', { hasText: '关于我们' })
      .scrollIntoViewIfNeeded();
    const last = await page
      .locator('.m-menu-line', { hasText: '关于我们' })
      .boundingBox();
    assert(last.y + last.height <= dock.y + 1);
    // 登录：菜单收起，弹窗出现，关掉以后焦点回到菜单键
    await page.locator('.m-menu-dock a', { hasText: '登录' }).tap();
    await page.locator('dialog.m-auth-dialog[open]').waitFor();
    assert(!(await sheet.isVisible()));
    await page.locator('dialog .m-auth-close').tap();
    await page.locator('dialog.m-auth-dialog').waitFor({ state: 'detached' });
    assert.equal(await focused(page), '菜单');
    // 去别的页：菜单立即收起
    await toggle.tap();
    await settled(page);
    await page.locator('.m-menu-line', { hasText: '企业' }).tap();
    await page.waitForURL('**/enterprise', { timeout: 60_000 });
    assert(!(await sheet.isVisible()));
    assert.deepEqual(page.problems, []);
  },

  async footer() {
    const page = await visit('/pricing', { reducedMotion: 'no-preference' });
    const brand = page.locator('.m-footer-brand');
    await page.evaluate(() => scrollTo({ top: 1e6, behavior: 'instant' }));
    assert(await brand.isVisible());
    assert.equal(
      await page.locator('.m-footer-lead p').innerText(),
      '重造人与这个时代的相处方式。',
    );
    const brandSize = await brand.evaluate((node) =>
      parseFloat(getComputedStyle(node).fontSize),
    );
    assert(brandSize >= 60, `常规页尾字标保持完整大字 (${brandSize}px)`);
    await page.locator('.m-footer-up').click();
    await page.waitForFunction(() => scrollY === 0);
    assert.equal(await focused(page), 'Molis AI 首页');
    assert.equal(new URL(page.url()).hash, '');

    // 短页各归各档：short 缩字标与留白；只留一条的页，页尾不到 100px
    const tiers = [
      ['/contact', 'short'],
      ['/login', 'line'],
      ['/account', 'line'],
      ['/no-such-page', 'line'],
    ];
    for (const [path, tier] of tiers) {
      const other = await visit(path);
      assert(await other.locator('.m-footer-brand').isVisible(), path);
      const height = (await other.locator('.m-footer').boundingBox()).height;
      assert(
        tier === 'line' ? height < 100 : height > 200 && height < 380,
        `${path} 页尾高 ${height}`,
      );
      assert.equal(
        await other.locator('.m-footer-cols h2').first().isVisible(),
        tier === 'short',
        path,
      );
    }
  },

  // 登录以后的头像菜单、手机底栏和账号页页尾。账号接口只在这个浏览器里模拟，不碰服务端
  async account() {
    const signedIn = async (page) => {
      let user = {
        issuer: 'test',
        userId: 'shell-test',
        displayName: '林见',
        email: null,
        avatarUrl: null,
        version: 1,
      };
      await page.route('**/api/account/**', async (route) => {
        const path = new URL(route.request().url()).pathname;
        if (path.endsWith('/logout')) user = null;
        const data = path.endsWith('/session')
          ? user
            ? { state: 'OFFLINE_CACHED', user }
            : { state: 'ANONYMOUS' }
          : { remoteRevocation: 'CONFIRMED' };
        await route.fulfill({ json: { data, requestId: 'shell-test' } });
      });
    };
    const page = await visit('/pricing', { setup: signedIn });
    const avatar = page.locator('.m-header-account-menu > summary');
    const panel = page.locator('.m-header-account-panel');
    await avatar.click();
    await panel.waitFor();
    await settled(page);
    await page.keyboard.press('Escape');
    await panel.waitFor({ state: 'hidden' });
    assert.equal(await focused(page), '账号菜单：林见');
    await avatar.click();
    await panel.waitFor();
    await page.mouse.click(300, 700);
    await panel.waitFor({ state: 'hidden' });
    await avatar.click();
    await panel.locator('button', { hasText: '退出登录' }).click();
    await page.locator('.m-header-login').waitFor();

    const small = await visit('/pricing?from=menu', {
      ...phone,
      setup: signedIn,
    });
    await small.locator('.m-header-account-menu').waitFor();
    await small.locator('.m-menu > summary').tap();
    await settled(small);
    assert(!(await small.locator('.m-header-account-menu').isVisible()));
    await small.locator('.m-menu-dock a', { hasText: '我的账号' }).tap();
    await small.waitForURL(
      `**/account?returnTo=${encodeURIComponent('/pricing?from=menu')}`,
      { timeout: 60_000 },
    );
    // 账号页登录以后内容长了，页尾从一条回到中间一档
    await small.locator('.m-account-foot').waitFor();
    assert(await small.locator('.m-footer-cols h2').first().isVisible());
    const smallBrand = await small
      .locator('.m-footer-brand')
      .evaluate((node) => parseFloat(getComputedStyle(node).fontSize));
    assert(smallBrand <= 32, `登录账号页页尾保持紧凑字标 (${smallBrand}px)`);
  },

  // 文档直达：从别的页来和已经在文档页，都落到对应手册
  async docs() {
    const page = await visit('/pricing');
    for (const [chip, id] of [
      ['Link', 'molis-link'],
      ['Drop', 'drop-agent'],
    ]) {
      await summary(page, '资源').click();
      await until(page, '资源');
      await page.locator('.m-nav-chips a', { hasText: chip }).click();
      await page.waitForURL(`**/docs#${id}`, { timeout: 60_000 });
      await page.locator(`[id="${id}"]`).waitFor();
      await until(page, null);
    }
  },

  async still() {
    const page = await visit('/pricing', { reducedMotion: 'reduce' });
    const running = () =>
      page.evaluate(
        () =>
          document
            .querySelector('.m-header')
            .getAnimations({ subtree: true })
            .filter((animation) => animation.playState === 'running').length,
      );
    await summary(page, '产品').click();
    assert.equal(await running(), 0);
    await until(page, '产品');
    await summary(page, '资源').click();
    assert.equal(await running(), 0);
    await until(page, '资源');
    assert((await fitted(page)) < 1.5);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.m-drop[open]'));
    assert(await page.locator('.m-footer-brand').isVisible());
  },
};

const wanted = process.argv.slice(2);
const queue = Object.entries(parts).filter(
  ([name]) => !wanted.length || wanted.includes(name),
);
const failures = [];
// 各段用自己的浏览上下文，三段一起跑
await Promise.all(
  Array.from({ length: 3 }, async () => {
    while (queue.length) {
      const [name, run] = queue.shift();
      try {
        await run();
        console.log(`✔ ${name}`);
      } catch (error) {
        failures.push(name);
        console.error(`✘ ${name}\n${error.stack}`);
      }
    }
  }),
);
await browser.close();
assert.deepEqual(failures, []);
console.log('Site shell browser checks passed.');
