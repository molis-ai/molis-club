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
        // 默认没有显卡，走静态图；TEST_GPU=1 走 WebGL。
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

async function link(page) {
  await visit(page, 'molis-link');
  const trip = page.locator('.lk-journey');
  const phone = trip.locator('.lk-held');
  const says = (text) =>
    page.waitForFunction(
      (t) => document.querySelector('.lk-bar output').innerText.includes(t),
      text,
    );
  const at = (place) =>
    page.waitForFunction(
      (n) => document.querySelector('.lk-journey').dataset.place === n,
      String(place),
    );
  const go = async (name, place) => {
    await button(trip, name).click();
    await at(place);
  };
  await says('近控 · 4K');
  const chore = button(phone, '坐垫搬上车');
  await chore.click();
  assert.equal(await chore.getAttribute('aria-pressed'), 'true');

  // 出门那一下要重新接。上一帧还在，但按不动。这一刻很短，在页面里当场按。
  const held = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const root = document.querySelector('.lk-journey');
        const watch = new MutationObserver(() => {
          const first = root.querySelector('.lk-term button');
          if (root.dataset.path !== 'resume' || !first) return;
          watch.disconnect();
          first.click();
          resolve(first.getAttribute('aria-disabled'));
        });
        watch.observe(root, {
          attributes: true,
          childList: true,
          subtree: true,
        });
        root.querySelectorAll('.lk-stops button')[2].click();
      }),
  );
  assert.equal(held, 'true');
  await at(2);
  const answer = button(phone, '1. 宁可大一点，保住清楚');
  await says('远控 · 1080p');
  await answer.click();
  await phone.getByText('都好了，最大 3.1 MB').waitFor();

  await go('客户家', 1);
  await phone.getByRole('button', { name: /场地平面图\.pdf/ }).click();
  await phone.getByText('场地平面图.pdf 已保存到手机').waitFor();
  await go('作坊', 3);
  await button(phone, '添加到 Mac 当前窗口').click();
  await button(phone, '已添加到 Mac').waitFor();
  await go('海边', 4);
  await button(phone, '断开控制').click();
  await phone.getByRole('button', { name: /工作室 Mac/ }).click();
  await says('远控 · 1080p');

  // 回到工作室，早上勾的还在。
  await go('工作室', 0);
  await says('近控 · 4K');
  assert.equal(await phone.locator('[aria-pressed=true]').count(), 3);
  // 拖着手机走：松手时落在清单上，不算点按。
  const box = await phone.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height * 0.4;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 150, y, { steps: 8 });
  await page.mouse.move(x - Math.min(330, x - 4), y, { steps: 8 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await at(1);
  await go('工作室', 0);
  await says('近控 · 4K');
  assert.equal(await phone.locator('[aria-pressed=true]').count(), 3);

  const slide = (box, name, value) =>
    box.getByLabel(name).evaluate((el, v) => {
      el.value = String(v);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);

  // 拿起哪块屏幕，另外两块就停住。
  const any = page.locator('.lk-any');
  await button(any, '拿起另一台电脑').click();
  assert.equal(await any.locator('[aria-pressed=true]').count(), 1);
  assert.equal(await any.getAttribute('data-on'), 'laptop');

  // 文件抛过去就到。话送到输入框就停，回车由人按；输入位置变了，草稿不动。
  const carry = page.locator('.lk-carry');
  await button(carry, '把改过的图纸传到 Mac').press('Enter');
  await button(carry, '把改过的图纸取回手机').waitFor();
  const chat = carry.locator('.lk-chat-input > div span');
  await carry.getByLabel('草稿').fill('幕布带两块');
  await carry.locator('.lk-finder-bar').click();
  await button(carry, '填入 Mac').click();
  assert.match(
    await carry.locator('.lk-draft-note').innerText(),
    /草稿留在手机上/,
  );
  await carry.locator('.lk-chat-bar').click();
  await button(carry, '填入 Mac').click();
  assert.equal(await chat.innerText(), '幕布带两块');
  const sent = carry.locator('.lk-chat-log p:not([data-them])');
  assert.equal(await sent.count(), 0);
  await button(carry, '回车发送').click();
  assert.equal(await sent.count(), 1);

  // 减少动态时直接给出成品。搜索在 Mac 的 PDF 里，手机上只有产品真有的按钮。
  const scan = page.locator('.lk-scan');
  const pdf = scan.locator('.lk-pdf');
  const found = () => pdf.locator('output').innerText();
  assert.match(await found(), /3 处/);
  assert.equal(await scan.locator('.lk-scanner mark').count(), 0);
  await pdf.getByLabel('在这份 PDF 里搜索').fill('北门');
  assert.equal(await pdf.locator('mark').count(), 1);
  // 取消「可搜索 PDF」，文字层没了，就搜不到。
  await scan.getByLabel('可搜索 PDF').uncheck();
  assert.match(await found(), /0 处/);
  await scan.getByLabel('可搜索 PDF').check();
  await button(scan, '拍照').click();
  assert.equal(await pdf.getAttribute('aria-hidden'), 'true');
  for (const corner of ['左上', '右上', '右下', '左下']) {
    await button(scan, corner + '角').press('Enter');
    assert.ok(await button(scan, corner + '角，已对准').isVisible());
  }
  await button(scan, '添加到 Mac 当前窗口').click();
  assert.match(await found(), /3 处/);

  // 手动换路：旧的用到新的接上为止。走出 Wi-Fi：先停在上一幅画面，再从远控接回来。
  const walk = page.locator('.lk-walk');
  const route = (value) =>
    page.waitForFunction(
      (v) => document.querySelector('.lk-walk').dataset.path === v,
      value,
    );
  await button(walk, '远控').click();
  await route('far');
  await slide(walk, '手机离 Mac 多远', 90);
  await button(walk, '近控').click();
  await walk.getByText('近控没连上，继续用远控。').waitFor();
  await slide(walk, '手机离 Mac 多远', 10);
  await button(walk, '近控').click();
  await route('near');
  await slide(walk, '手机离 Mac 多远', 90);
  await route('resume');
  await route('far');

  // 弄乱一扇窗，恢复后回到原位。
  const scene = page.locator('.lk-homes');
  const win = scene.locator('.lk-home[data-h=work] [data-id=list]');
  const left = () => win.evaluate((e) => Math.round(e.offsetLeft));
  const home = await left();
  const bar = button(scene, '移动「放映前的清单」窗口');
  await bar.press('ArrowRight');
  await bar.press('ArrowRight');
  assert.ok((await left()) > home);
  await bar.evaluate((e) =>
    e.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  const grip = await bar.boundingBox();
  await page.mouse.move(grip.x + 30, grip.y + grip.height / 2);
  await page.mouse.down();
  await page.mouse.move(grip.x + 90, grip.y + 40, { steps: 4 });
  await page.mouse.up();
  assert.notEqual(await left(), home);
  await scene.getByRole('button', { name: /恢复「夏日放映」/ }).click();
  await page.waitForFunction(
    ([was]) =>
      Math.abs(
        document.querySelector('.lk-home[data-h=work] [data-id=list]')
          .offsetLeft - was,
      ) <= 1,
    [home],
  );

  // 推到另一扇窗，就是另一台 Mac。
  await button(scene, '家里的 Mac').click();
  assert.equal(await scene.getAttribute('data-side'), 'home');

  // 五幕设想前先说明没有上线，每一幕都标着「概念」。
  assert.match(
    await page.locator('.lk-turn').innerText(),
    /下面五幕是设想，还没有上线/,
  );
  assert.equal(await page.locator('.nx').count(), 5);
  assert.equal(await page.locator('.nx > .mx-sample').count(), 5);

  const pot = page.locator('.nx-pot');
  const ok = () => pot.getAttribute('data-ok');
  await slide(pot, '茶壶左右位置', 66);
  assert.match(await pot.locator('[data-k=tall]').innerText(), /把手出画了/);
  await slide(pot, '茶壶左右位置', 50);
  assert.match(await pot.locator('[data-k=wide]').innerText(), /壶嘴压到标题/);
  await button(pot, '把标题折成两行').click();
  assert.equal(await ok(), '3');

  const board = page.locator('.nx-board');
  await slide(board, '笔走到哪儿', 100);
  const margin = () => board.locator('.nx-num').innerText();
  assert.equal(await margin(), '23%');
  await button(board, '3 处').click();
  assert.equal(await margin(), '19%');
  await button(board, '照这条改').click();
  assert.equal(await margin(), '23%');
  await slide(board, '套数', 450);
  assert.equal(await margin(), '19%');

  const dock = page.locator('.nx-dock');
  const say = () => dock.locator('.nx-say').innerText();
  assert.match(await say(), /已经不收货了/);
  await button(dock, '周五到底有哪几家店做活动？').click();
  assert.match(await say(), /240 套赶得上/);
  await slide(dock, '承运点截单时间', 15 * 12);
  assert.match(await say(), /晚了 30 分钟/);

  const pact = page.locator('.nx-pact');
  await slide(pact, '译员最早能开讲的时间', 24);
  assert.equal(await pact.locator('.nx-beam[data-on]').count(), 0);
  await slide(pact, '译员最早能开讲的时间', 0);
  assert.match(await pact.locator('.nx-beam').innerText(), /14:45\s+15:30/);

  const rest = page.locator('.nx-rest');
  await button(rest, '放下').click();
  await button(rest, '拿起来看一眼').click();
  await button(rest, '保留原价，算一次例外').click();
  assert.match(await rest.locator('.nx-kept').innerText(), /只算这一单/);

  // 两边的四位数一致。同意前看不见权限标签，结束后要重新创建。
  const guest = page.locator('.lk-guest');
  const codes = () =>
    guest.locator('.sr-only').evaluateAll((all) => all.map((e) => e.innerText));
  const [mine, theirs] = await codes();
  assert.match(mine, /核对码 \d{4}/);
  assert.equal(mine, theirs);
  assert.equal(await guest.locator('.lk-badge').count(), 0);
  // 没点头，门是关着的。点了头才打开。
  const swung = () =>
    guest
      .locator('.lk-door')
      .evaluate((el) => Number(el.style.getPropertyValue('--open')));
  assert.equal(await swung(), 0);
  await button(guest, '允许观看').click();
  assert.match(await guest.locator('.lk-badge').innerText(), /仅观看/);
  await page.waitForFunction(
    () =>
      Number(
        document.querySelector('.lk-door').style.getPropertyValue('--open'),
      ) > 100,
  );
  await button(guest, '结束访问').click();
  assert.match(await guest.innerText(), /链接已失效/);
  await button(guest, '允许操作').click();
  await button(guest, '创建链接').click();
  assert.match(await guest.innerText(), /能操作整台 Mac/);
  await button(guest, '拒绝').click();
  assert.match(await guest.innerText(), /已拒绝/);
}

async function drop(page) {
  await visit(page, 'drop-agent');
  const desk = page.locator('.dp-desk');
  const paper = desk.locator('.dp-paper-grip');
  const petal = (name) => button(desk.locator('.dp-wheel'), name);
  const file = desk.getByRole('link', { name: /^下载 / });
  const made = (name) => desk.getByRole('link', { name: '下载 ' + name });
  const open = () =>
    page.waitForFunction(() =>
      [...document.querySelectorAll('.dp-petal')].every(
        (e) => e.style.visibility === 'visible' && e.style.opacity > 0.98,
      ),
    );
  const shut = () =>
    page.waitForFunction(() =>
      [...document.querySelectorAll('.dp-petal')].every(
        (e) => e.style.visibility === 'hidden',
      ),
    );
  // 减少动态时直接给出译稿。处理前后的校验值当场算出，一致才写一致。
  await made('translated.md').waitFor();
  await desk.getByText('处理前后，原件一致').waitFor();

  await paper.evaluate((e) =>
    e.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  /** 抓起放映单，等轮盘打开，从圆心依次经过几处，再松手。 */
  const carry = async (...stops) => {
    const { x, y, width, height } = await paper.boundingBox();
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.down();
    await page.mouse.move(x + width / 2 + 24, y + height / 2, { steps: 4 });
    await open();
    const a = await petal('加入材料').boundingBox();
    const b = await petal('提取信息').boundingBox();
    const cx = a.x + a.width / 2;
    const cy = (a.y + a.height / 2 + b.y + b.height / 2) / 2;
    for (const [u, v] of stops)
      await page.mouse.move(cx + u, cy + v, { steps: 5 });
    await page.mouse.up();
    await shut();
  };
  // 回到圆心、停在瓣与瓣的缝里、离开以后再折回，都不会误投。
  await carry([0, -96], [0, 0]);
  await carry([48, -83]);
  await carry([0, -170], [0, -96]);
  assert.equal(await file.innerText(), 'translated.md');
  await carry([83, 48]);
  await made('summary.md').waitFor();
  // 原件一直在原处，手里和飞行中的东西都收干净了。
  assert.equal(
    await desk
      .locator('.dp-hand, .dp-chip, .dp-cursor')
      .evaluateAll((all) =>
        all.every((e) => getComputedStyle(e).visibility === 'hidden'),
      ),
    true,
  );

  // 键盘：回车开轮盘，Esc 收起并回到原件，再绕到「提取信息」。
  await paper.focus();
  await page.keyboard.press('Enter');
  await open();
  await page.keyboard.press('Escape');
  await shut();
  assert.ok(await paper.evaluate((e) => e === document.activeElement));
  await page.keyboard.press('Enter');
  await open();
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  assert.ok(
    await petal('提取信息').evaluate((e) => e === document.activeElement),
  );
  await page.keyboard.press('Enter');
  await made('extracted.json').waitFor();
  const [saved] = await Promise.all([
    page.waitForEvent('download'),
    file.click(),
  ]);
  assert.equal(saved.suggestedFilename(), 'extracted.json');
  assert.equal(
    JSON.parse(await readFile(await saved.path(), 'utf8')).start,
    '19:00',
  );

  // 挑一件麻烦，就换成对应的材料和结果。边可以拖回去看原来的样子。
  const wish = page.locator('.dp-wish');
  const covered = () =>
    wish
      .locator('.dp-lay')
      .evaluate((e) => Number(e.style.getPropertyValue('--p')));
  for (const [trouble, file, says] of [
    ['太长了', 'summary.md', '还差三件事'],
    ['姓名和电话', 'redacted.md', '[REDACTED]'],
    ['说法对不上', 'brief.md', '灯塔二楼'],
    ['只想要正文', 'converted.md', '石阶'],
    ['看不懂', 'translated.md', '海边放映会'],
  ]) {
    await wish.getByRole('button', { name: new RegExp(trouble) }).click();
    assert.equal(await wish.locator('.dp-turned > p strong').innerText(), file);
    assert.ok((await wish.locator('.dp-new').innerText()).includes(says), file);
  }
  const slider = wish.getByRole('slider');
  await slider.fill('0');
  await page.waitForFunction(
    () =>
      document.querySelector('.dp-lay').style.getPropertyValue('--p') ===
      '0.0000',
  );
  assert.equal(await covered(), 0);
  // 点一下纸，新的那张再盖回来。
  await wish.locator('.dp-lay').click({ position: { x: 90, y: 60 } });
  await page.waitForFunction(
    () =>
      Number(document.querySelector('.dp-lay').style.getPropertyValue('--p')) >
      0.99,
  );

  // 副本怎么画，原件的校验值都不变。换一张，副本又和原件一样。
  const scrawl = page.locator('.dp-scrawl');
  const copy = scrawl.getByRole('button', { name: /^副本/ });
  const codes = () => scrawl.locator('code').allInnerTexts();
  const until = (test) =>
    page.waitForFunction((want) => {
      const [a, b] = [...document.querySelectorAll('.dp-scrawl code')].map(
        (e) => e.textContent,
      );
      return a && b && (want === 'same' ? a === b : a !== b);
    }, test);
  await copy.scrollIntoViewIfNeeded();
  await until('changed');
  const [original, before] = await codes();
  await copy.evaluate((e) =>
    e.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  const { x, y, width, height } = await copy.boundingBox();
  await page.mouse.move(x + width * 0.2, y + height * 0.2);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++)
    await page.mouse.move(
      x + width * (0.2 + i * 0.07),
      y + height * (i % 2 ? 0.4 : 0.2),
    );
  await page.mouse.up();
  await page.waitForFunction(
    (was) =>
      document.querySelectorAll('.dp-scrawl code')[1].textContent !== was,
    before,
  );
  assert.equal((await codes())[0], original);
  await scrawl.getByText('新文件').waitFor();
  await button(scrawl, '换一张').click();
  await until('same');
  // 键盘：回车替你画一笔。
  await copy.focus();
  await page.keyboard.press('Enter');
  await until('changed');
  assert.equal((await codes())[0], original);

  // 邮件缺一份附件，发不出去。没人碰时先演一次；减少动态时直接摆好。
  const away = page.locator('.dp-away');
  const take = away.getByRole('button', { name: /^translated\.md/ });
  const attached = away.getByRole('link', { name: '下载 translated.md' });
  const post = away.getByRole('button', { name: '发送', exact: true });
  await away.locator('.dp-slot').scrollIntoViewIfNeeded();
  await attached.waitFor();
  assert.equal(await post.isEnabled(), true);
  // 访客一上手，演示放进去的那份先拿出来。放歪了，附件位还是空的。
  await take.scrollIntoViewIfNeeded();
  const from = await take.boundingBox();
  await page.mouse.move(from.x + 40, from.y + 18);
  await page.mouse.down();
  await page.mouse.move(from.x + 50, from.y - 60, { steps: 5 });
  await page.mouse.up();
  await away.locator('.dp-stage[data-held="false"]').waitFor();
  assert.equal(await attached.count(), 0, '没放进邮件，不算附件');
  assert.equal(await post.isDisabled(), true);
  // 键盘放进附件，附件是真文件，信能发了。
  await take.focus();
  await page.keyboard.press('Enter');
  await attached.waitFor();
  const [letter] = await Promise.all([
    page.waitForEvent('download'),
    attached.click(),
  ]);
  assert.equal(letter.suggestedFilename(), 'translated.md');
  await post.click();
  await away.getByText('已发送').waitFor();
  await button(away, '再来一次').click();
  assert.equal(await attached.count(), 0);
  assert.equal(await post.isDisabled(), true);

  if (page.viewportSize().width > 1080) {
    // 真的拖一次：从面板拎起来，放进邮件。
    await away.evaluate((e) =>
      e.scrollIntoView({ block: 'center', behavior: 'instant' }),
    );
    const a = await take.boundingBox();
    const b = await away.locator('.dp-mail').boundingBox();
    await page.mouse.move(a.x + 40, a.y + 18);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 });
    await away.locator('.dp-stage[data-over="true"]').waitFor();
    await page.mouse.up();
    await attached.waitFor();

    // 有动效时：演到一半访客上手，那只手马上让开，附件位空着等他。
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.reload();
    await page.waitForFunction(
      () => document.querySelector('.dp-trio')?.dataset.live,
    );
    await away.evaluate((e) =>
      e.scrollIntoView({ block: 'center', behavior: 'instant' }),
    );
    await away.locator('.dp-stage[data-held="true"]').waitFor();
    const at = await take.boundingBox();
    await page.mouse.move(at.x + 40, at.y + 18);
    await page.mouse.down();
    await away.locator('.dp-guide[data-on="false"]').waitFor();
    await page.mouse.move(at.x + 60, at.y - 40, { steps: 4 });
    await page.mouse.up();
    await page.waitForTimeout(2200);
    assert.equal(await attached.count(), 0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
  }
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
    page.setDefaultTimeout(6500);
    // 开发预览首次打开要先编译，机器忙时更慢。
    page.setDefaultNavigationTimeout(45000);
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
