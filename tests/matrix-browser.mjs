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

async function cli(page) {
  await visit(page, 'cli');
  const stage = page.locator('.cl-stage');
  const seated = () =>
    page.waitForFunction(
      () => document.querySelector('.cl-stage').dataset.seat === 'open',
    );
  const name = stage.getByLabel('插件名字');
  await name.fill(`阿海的"潮"$表`);
  await name.press('Enter');
  await seated();
  assert.equal(await stage.locator('.cl-tide h2').innerText(), '阿海的"潮"$表');
  // 减少动态时四条命令也都写出来。
  assert.match(
    await stage.locator('.cl-lines').innerText(),
    /plugin install tide\.json personal/,
  );
  // 会被 shell 解释的字符，显示和复制时都换成单引号。
  assert.match(await stage.locator('.cl-first').innerText(), /'阿海的"潮"\$表/);
  const time = stage.getByLabel('查看潮位的时间');
  const high = await stage.locator('.cl-tide strong').innerText();
  await time.fill('12.75');
  assert.notEqual(await stage.locator('.cl-tide strong').innerText(), high);
  await name.fill('   ');
  await button(stage, '运行').click();
  await seated();
  assert.equal(await stage.locator('.cl-tide h2').innerText(), '潮汐笔记');

  // 缺词、参数对不上、补齐，三种判断依次出现。
  const gate = page.locator('.cl-gate');
  const said = () => gate.locator('output').innerText();
  assert.match(await said(), /ui\.locale_missing_key/);
  const gap = gate.getByLabel('补上 main.rise 的日语译文');
  await gap.fill('潮が満ちていきます');
  await gap.press('Enter');
  assert.match(await said(), /ui\.locale_args/);
  await button(gate, '补上译文').click();
  assert.match(await said(), /"packed": true/);

  // 声明了 mcp，又开着对外接入，AI 才查得到。
  const reach = page.locator('.cl-reach');
  const chat = reach.locator('.cl-chat');
  const access = reach.getByRole('switch', { name: '对外接入' });
  assert.match(await chat.innerText(), /18:52/);
  await button(reach, '对 AI 开放这个动作').click();
  assert.match(await chat.innerText(), /查不到/);
  await button(reach, '对 AI 开放这个动作').click();
  await access.press('Space');
  assert.match(await chat.innerText(), /没有开放对外接入/);
  await access.press('Space');
  assert.match(await chat.innerText(), /18:52/);

  // 存一份，删一件，再换回来。
  const keep = page.locator('.cl-keep');
  const rows = keep.locator('.cl-card:last-child li:not([data-gone=true])');
  const before = await rows.count();
  await keep.getByRole('button', { name: /home restore/ }).click();
  assert.equal(await rows.count(), before + 1);
  await button(keep, '删掉「约好投影师傅」').click();
  await keep.getByRole('button', { name: /home snapshot/ }).click();
  await button(keep, '删掉「确认西岸灯塔的场地」').click();
  await keep.getByRole('button', { name: /home restore/ }).click();
  assert.equal(await rows.count(), before);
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
  const desk = page.locator('.dp-desktop');
  const paper = desk.locator('.dp-original button');
  const ring = desk.locator('.dp-ring');
  const settled = (phase) =>
    page.waitForFunction(
      (p) => document.querySelector('.dp-desktop').dataset.phase === p,
      phase,
    );
  // 减少动态时直接给出译稿。
  await settled('done');
  assert.match(await desk.innerText(), /translated\.md/);
  await paper.evaluate((e) =>
    e.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  /** 从放映单抓起，按 [x, y] 依次经过轮盘上的几处（256 的盘面），再松手。 */
  const carry = async (...stops) => {
    const { x, y, width, height } = await paper.boundingBox();
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.down();
    await page.mouse.move(x + width / 2 + 9, y + height / 2, { steps: 3 });
    assert.equal(await ring.getAttribute('data-open'), 'true');
    const r = await ring.boundingBox();
    const at = (u, v) =>
      page.mouse.move(r.x + r.width / 2 + u, r.y + r.height / 2 + v, {
        steps: 5,
      });
    for (const [u, v] of stops) await at(u, v);
    await page.mouse.up();
  };
  const crumb = () => desk.locator('.dp-crumb').textContent();
  // 回到圆心、停在瓣与瓣的缝里、移出外圈再折回，都不会误投。
  await carry([0, -96], [0, 0]);
  await settled('done');
  assert.match(await crumb(), /translated/);
  await carry([48, -83]);
  await settled('done');
  assert.match(await crumb(), /translated/);
  await carry([0, -160], [0, -96]);
  await settled('done');
  assert.match(await crumb(), /translated/);
  await carry([83, 48]);
  await page.waitForFunction(() =>
    document.querySelector('.dp-crumb').textContent.includes('summary.md'),
  );
  // 两段校验值当场算出，前后一致。
  const proof = await desk.locator('.dp-proof dd').allInnerTexts();
  assert.equal(proof.length, 2);
  assert.match(proof[0], /^[0-9a-f]{8}…[0-9a-f]{6}$/);
  assert.equal(proof[0], proof[1].trim());
  // 键盘：回车开轮盘，Esc 收起并回到原件，再选「提取信息」。
  await paper.press('Enter');
  await settled('pick');
  await page.keyboard.press('Escape');
  await settled('done');
  await paper.press('Enter');
  await settled('pick');
  await button(ring, '提取信息').press('Enter');
  const file = desk.getByRole('link', { name: '取走 extracted.json' });
  const [saved] = await Promise.all([
    page.waitForEvent('download'),
    file.click(),
  ]);
  assert.equal(saved.suggestedFilename(), 'extracted.json');
  assert.equal(
    JSON.parse(await readFile(await saved.path(), 'utf8')).start,
    '19:00',
  );

  // 换执行者，四行事实跟着变。
  const scope = page.locator('.dp-scope');
  const unsure = scope.locator('[data-sure=false]');
  assert.equal(await unsure.count(), 3);
  await button(scope, 'Codex').click();
  assert.equal(await unsure.count(), 0);
  assert.match(await scope.innerText(), /实际限制由执行器提供/);
  await button(scope, '本机提取').click();
  assert.match(await scope.innerText(), /本机提取，不发送/);

  // 每句整合稿都指得回一处出处。
  const brief = page.locator('.dp-brief');
  const said = brief.locator('[data-claim]');
  for (let i = 0; i < (await said.count()); i++) {
    await said.nth(i).click();
    assert.equal(await brief.locator('[data-line][data-on=true]').count(), 1);
  }
  assert.match(
    await brief.locator('[data-stale=true]').innerText(),
    /on the lawn/,
  );

  const keys = page.locator('.dp-keys');
  const landed = keys.locator('[data-on=true]');
  assert.equal(await landed.count(), 3);
  await keys.getByRole('button', { name: /当前网页/ }).click();
  await page.waitForFunction(
    () => document.querySelectorAll('.dp-slot[data-on=true]').length === 3,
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
    page.setDefaultTimeout(6500);
    // 开发预览首次打开要先编译，机器忙时更慢。
    page.setDefaultNavigationTimeout(45000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    try {
      await cli(page);
      await link(page);
      await drop(page);
      assert.deepEqual(errors, []);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      console.log(width, 'CLI、Molis Link 和 Drop Agent 交互通过');
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
