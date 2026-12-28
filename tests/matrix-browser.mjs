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
  const center = (locator) =>
    locator.evaluate((e) =>
      e.scrollIntoView({ block: 'center', behavior: 'instant' }),
    );
  /** 从 (x, y) 按住，拖出 (dx, dy)，松手前停一下，不带惯性。 */
  const pull = async (x, y, dx, dy, steps = 24) => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps });
    await page.waitForTimeout(120);
    await page.mouse.up();
  };

  // 首屏：桌上和手机里是同一张清单。
  const walk = page.locator('.co-walk[data-on]');
  await walk.waitFor();
  const says = (text) =>
    page.waitForFunction(
      (t) => document.querySelector('.co-walk output').textContent.includes(t),
      text,
    );
  const go = async (name, place) => {
    await button(walk, name).click();
    await page.waitForFunction(
      (n) => document.querySelector('.co-walk').dataset.place === n,
      String(place),
    );
  };
  const ticked = (row) =>
    walk
      .locator(`.co-row[data-row="${row}"]`)
      .evaluateAll((all) => all.map((e) => e.dataset.done));
  await says('近控 · 4K');
  await button(walk, '放映单印二十份').click();
  assert.deepEqual(await ticked(2), ['true', 'true']);
  // 从手机里的按钮上也能拖着走，松手不算点按。
  const row = button(walk, '幕布送到草坡');
  await center(row);
  const box = await row.boundingBox();
  await pull(box.x + 60, box.y + 12, -Math.min(200, box.x + 50), 0);
  assert.notEqual(await walk.getAttribute('data-place'), '0');
  assert.deepEqual(await ticked(4), ['false', 'false']);
  await says('远控 · 1080p');

  await go('镇上', 1);
  // motion.ts 在拖动结束后拦截 60ms 内的误触。模拟下一次独立的按下和松开。
  await button(walk, '下载到本机').click({ delay: 90 });
  await button(walk, '已下载').waitFor();
  await button(walk, '镇上').press('ArrowRight');
  await button(walk, '1. 宁可大一点，保住清楚').click();
  await walk.getByText('都好了，最大 3.1 MB').waitFor();
  await go('作坊', 3);
  await button(walk, '添加到 Mac 当前窗口').click();
  await button(walk, '已添加到 Mac').waitFor();
  // 在海边勾掉最后一项，回到工作室，桌上已经勾好。
  await go('海边', 4);
  await row.click();
  await go('工作室', 0);
  await says('近控 · 4K');
  assert.deepEqual(await ticked(4), ['true', 'true']);

  // 三种屏幕是同一扇窗。在手机上接着写，桌上当场多一行，换到电脑上还在。
  const any = page.locator('.co-any');
  const corner = any.getByRole('slider', { name: '屏幕大小' });
  await center(corner);
  const line = any.getByLabel('接着写');
  await line.fill('风大，带一条毯子和一壶水。');
  assert.equal(
    await any.locator('[data-mirror]').innerText(),
    '风大，带一条毯子和一壶水。',
  );
  await corner.press('ArrowRight');
  assert.equal(await corner.getAttribute('aria-valuetext'), 'iPad');
  await button(any, '另一台电脑').click();
  assert.equal(await corner.getAttribute('aria-valuetext'), '另一台电脑');
  assert.equal(await line.inputValue(), '风大，带一条毯子和一壶水。');
  // 角往里推，又收回手机。
  await center(corner);
  const grip = await corner.boundingBox();
  const wide = page.viewportSize().width > 780;
  await pull(grip.x + 29, grip.y + 29, wide ? -900 : -300, wide ? 0 : 100);
  assert.equal(await corner.getAttribute('aria-valuetext'), '手机');

  // 文件扔过去就到。拖到半空松手前，进度停在那儿。
  const pass = page.locator('.co-pass');
  const paper = pass.locator('[data-sheet=chair]');
  await center(pass.locator('.co-stage'));
  const from = await paper.boundingBox();
  const goal = await pass
    .locator('[data-pad=mac][data-n="0"]')
    .boundingBox();
  const middle = (b) => [b.x + b.width / 2, b.y + b.height / 2];
  const [[x0, y0], [x1, y1]] = [middle(from), middle(goal)];
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  await page.mouse.move((x0 + x1) / 2, (y0 + y1) / 2, { steps: 12 });
  const going = pass.locator('[data-going=chair]');
  assert.match(await going.innerText(), /已暂停/);
  const held = await going.innerText();
  assert.match(held, /(4[5-9]|5[0-5])%/);
  await page.waitForTimeout(200);
  assert.equal(await going.innerText(), held);
  await page.mouse.move(x0 + (x1 - x0) * 0.8, y0 + (y1 - y0) * 0.8, {
    steps: 6,
  });
  await page.waitForTimeout(120);
  await page.mouse.up();
  await pass.locator('[data-sheet=chair][data-at=mac]').waitFor();
  assert.equal(await going.isVisible(), false);
  // 键盘也能传回来。
  await paper.press('Enter');
  await pass.locator('[data-sheet=chair][data-at=phone]').waitFor();

  // 火车：两根线都够得着的那一段换得成，换的时候画面不停。
  const ride = page.locator('.co-cross');
  const train = ride.getByRole('slider', { name: '火车开到哪儿' });
  const route = (text) =>
    page.waitForFunction(
      (t) => document.querySelector('.co-cross output').textContent.includes(t),
      text,
    );
  await center(train);
  await route('近控 · 4K');
  await train.press('ArrowRight');
  await train.press('ArrowRight');
  await route('远控 · 1080p');
  await train.press('ArrowLeft');
  await train.press('ArrowLeft');
  await route('近控 · 4K');
  // 一下子冲出 Wi-Fi，来不及换：先停在上一幅画面，再从远控接上。
  const seen = await train.evaluate(
    (el) =>
      new Promise((resolve) => {
        const ui = document.querySelector('.co-cross .co-ui');
        const all = [];
        const watch = new MutationObserver(() => {
          all.push(ui.dataset.link);
          if (ui.dataset.link !== 'far') return;
          watch.disconnect();
          resolve(all);
        });
        watch.observe(ui, { attributes: true, attributeFilter: ['data-link'] });
        const { x, y, width, height } = el.getBoundingClientRect();
        const at = (type, dx) =>
          new PointerEvent(type, {
            bubbles: true,
            isPrimary: true,
            clientX: x + width / 2 + dx,
            clientY: y + height / 2,
          });
        el.dispatchEvent(at('pointerdown', 0));
        dispatchEvent(at('pointermove', 600));
        dispatchEvent(at('pointerup', 600));
      }),
  );
  assert.deepEqual(seen, ['resume', 'far']);

  // 推到右半边是白天的工作室，推到左半边是夜里的家。
  const two = page.locator('.co-two');
  const push = two.getByRole('slider', { name: '在哪台 Mac 前' });
  await center(two.locator('.co-stage'));
  const phone = await push.boundingBox();
  await pull(phone.x + phone.width / 2, phone.y + 300, wide ? -820 : -110, 0);
  assert.equal(await push.getAttribute('aria-valuetext'), '家里');
  assert.match(
    await two.locator('.co-carry .co-page-letter').innerText(),
    /小时候你带我去看过/,
  );
  await button(two, '工作室').click();
  assert.equal(await push.getAttribute('aria-valuetext'), '工作室');

  // 四位数两边一致。没点头看不见，点了头也只能看。
  const friend = page.locator('.co-visit');
  await center(friend.locator('.co-stage'));
  const codes = await friend.locator('[data-code]').allInnerTexts();
  assert.equal(codes.length, 2);
  assert.match(codes[0], /^\d{4}$/);
  assert.equal(codes[0], codes[1]);
  const clear = () =>
    friend
      .locator('[data-guest]')
      .evaluate((e) => Number(e.style.getPropertyValue('--clear')));
  assert.equal(await clear(), 0);
  await button(friend, '允许观看').click();
  await page.waitForFunction(
    () =>
      document
        .querySelector('.co-visit [data-guest]')
        .style.getPropertyValue('--clear') === '1.000',
  );
  // 这边把圈挪开，那边跟着挪；那边怎么点都没反应。
  const circle = friend.getByRole('button', { name: /圈出要改的地方/ });
  const echo = friend.locator('[data-echo]');
  const spotOf = (e) => e.style.left + e.style.top;
  const was = await echo.evaluate(spotOf);
  await circle.press('ArrowRight');
  assert.notEqual(await echo.evaluate(spotOf), was);
  assert.equal(await echo.evaluate(spotOf), await circle.evaluate(spotOf));
  const guest = await friend.locator('[data-guest]').boundingBox();
  await page.mouse.click(guest.x + guest.width / 2, guest.y + 200);
  await friend.getByText('只能看，点了没有反应').waitFor();
  assert.equal(await echo.evaluate(spotOf), await circle.evaluate(spotOf));
  // 真的另开一个窗口，看见的是同一张图。
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    friend.getByRole('button', { name: /另开一个窗口/ }).click(),
  ]);
  await circle.press('ArrowRight');
  assert.equal(
    await popup.locator('[data-echo]').evaluate(spotOf),
    await circle.evaluate(spotOf),
  );
  await popup.close();
  await page.bringToFront();
  await button(friend, '结束访问').click();
  await friend.getByText('链接已经失效').waitFor();
  assert.equal(await clear(), 0);
  await button(friend, '创建链接').click();
  await button(friend, '拒绝').click();
  await friend.getByText('对方没有同意').first().waitFor();

  // 三张小卡：搜得到字，话停在回车前，圈画得上去也撤得掉。
  const cards = page.locator('.co-cards');
  const search = cards.getByLabel('在这份 PDF 里搜');
  assert.equal(await cards.locator('mark').count(), 2);
  await search.fill('坐高');
  assert.equal(await cards.locator('mark').count(), 1);
  const send = cards.getByRole('button', { name: '回车，发送' });
  assert.equal(await send.isDisabled(), true);
  await cards.getByLabel('草稿').fill('能到');
  await button(cards, '填入 Mac').click();
  assert.equal(await cards.locator('[data-log] li').count(), 0);
  await send.click();
  assert.equal(await cards.locator('[data-log] li').innerText(), '能到');
  const pad = cards.getByRole('img', { name: '画在截图上的标注' });
  await center(pad);
  const sheet = await pad.boundingBox();
  await pull(sheet.x + 40, sheet.y + 40, 60, 40);
  assert.equal(await pad.locator('path').count(), 2);
  await button(cards, '撤销上一笔').click();
  assert.equal(await pad.locator('path').count(), 1);

  // 两张桌子：标着「概念」，写明没有上线。
  const desks = page.locator('.co-desks');
  const joined = () => desks.evaluate((e) => 'joined' in e.dataset);
  assert.match(await desks.innerText(), /下面是设想，还没有上线/);
  assert.match(
    await desks.locator('.mx-sample').innerText(),
    /概念，还没有上线/,
  );
  assert.equal(await joined(), false);
  const latch = button(desks, '把两张桌子推到一起');
  await center(latch);
  if (page.viewportSize().width > 780) {
    const theirs = await desks.locator('[data-side=theirs]').boundingBox();
    const [x, y] = [theirs.x + 480, theirs.y + 460];
    await pull(x, y, -57, -37);
    assert.equal(await joined(), true);
    await pull(x - 57, y - 37, 110, 60);
    assert.equal(await joined(), false);
  }
  await latch.click();
  assert.equal(await joined(), true);

  // 往下拖太阳：黑字看不清，有人换成白的，三边都成立才定得下来。
  const sun = desks.getByRole('slider', { name: '太阳的高低' });
  const pick = desks.locator('.co-pick');
  const word = (value) =>
    page.waitForFunction(
      (v) => document.querySelector('.co-desks .co-stage').dataset.word === v,
      value,
    );
  assert.equal(await pick.getAttribute('aria-disabled'), 'true');
  await center(sun);
  const spot = await sun.boundingBox();
  const sky = await desks.locator('.co-pic').boundingBox();
  await pull(
    spot.x + spot.width / 2,
    spot.y + spot.height / 2,
    0,
    sky.height * 0.46,
  );
  await word('cream');
  await desks.getByText('三边都成立，就用这个天色').waitFor();
  await pick.click();
  await pick.getByText(/定了，19:\d\d 的天色/).waitFor();
  await sun.press('End');
  await desks.getByText('太深，会印糊').waitFor();
  assert.equal(await pick.getAttribute('aria-disabled'), 'true');
  await sun.press('Home');
  await word('ink');

  // 两家排期：错开时没有光，对上了才定得下来。
  const light = page.locator('.co-light');
  const agenda = light.locator('.co-agenda');
  await center(light.locator('.co-stage'));
  assert.match(await agenda.innerText(), /两边还没对上/);
  const slot = light.getByRole('slider', { name: /同传公司/ });
  for (let i = 0; i < 5; i++) await slot.press('ArrowUp');
  await light.locator('.co-agenda[data-on]').waitFor();
  assert.match(await agenda.innerText(), /14:45 开讲\s+讲 45 分钟，到 15:30/);
  for (let i = 0; i < 5; i++) await slot.press('ArrowDown');
  assert.equal(await light.locator('.co-agenda[data-on]').count(), 0);

  // 请访客订一次。只选不提交，他就是没订上的那个人。
  const trial = page.locator('.co-trial');
  const step = (name) => trial.and(page.locator(`[data-step=${name}]`)).waitFor();
  const pickTwo = async () => {
    await button(trial, '周五 19:00').click();
    await button(trial, '周五 20:00').click();
  };
  await center(trial.locator('.co-stage'));
  await button(trial, '订好了').click();
  assert.match(await trial.locator('[data-ask]').innerText(), /先在/);
  await pickTwo();
  await button(trial, '订好了').click();
  await step('look');
  await trial.getByText('你以为订好了').waitFor();
  await button(trial, '改两处，请你再订一次').click();
  await step('again');
  await pickTwo();
  await trial.getByText('已选 2 小时，尚未预约').waitFor();
  await button(trial.locator('.co-bar-new'), '提交预约').click();
  await step('done');
  await trial.getByText('编号 0719，周五').waitFor();

  // 扣下手机，越了线才来问一件事，答完接着安静。
  const rest = page.locator('.co-rest');
  const state = (name) => rest.and(page.locator(`[data-state=${name}]`)).waitFor();
  await center(rest.locator('.co-stage'));
  await button(rest, '把手机扣下').click();
  await state('work');
  await button(rest, '拿起来看一眼').click();
  await button(rest, '保留原价，算一次例外').click();
  assert.match(await rest.locator('[data-kept]').innerText(), /只算这一单/);
  await state('done');

  // 今天能用的六幕和三张小卡标「示意」，设想的四幕标「概念」。
  const labels = await page.locator('.co-page .mx-sample').allInnerTexts();
  assert.equal(labels.filter((t) => t === '示意').length, 9);
  assert.equal(labels.filter((t) => t === '概念，还没有上线').length, 4);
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
