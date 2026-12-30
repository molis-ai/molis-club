import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { previewAssets, withPreview } from '../scripts/site-preview.mjs';

const page = (form) => withPreview('/example', '<head></head>' + form);

void test('静态预览识别完整的表单类名，未处理的 POST 阻止导出', () => {
  for (const name of ['m-lt', 'm-form', 'm-auth-form']) {
    const html = page(`<form class="extra ${name}" method="post">`);
    assert.match(html, /form-action 'none'/);
    assert.match(html, /预览版/);
  }
  for (const tag of [
    '<form method="post">',
    "<form class='m-lt-stage' method='POST'>",
    '<form data-class="m-form" method=post>',
    '<form title="a > b" method = "post" class="m-form-next">',
  ])
    assert.throws(() => page(tag), /\/example.*POST/);
  assert.throws(() => withPreview('/', '<body>'), /head/);
});

void test('预览脚本在页面处理之前拦截提交和站内 API，保留取图和草稿跳转', async () => {
  const html = page('<form class="m-lt" method="post">');
  const script = html.match(
    /<script id="m-preview-js">([\s\S]*?)<\/script>/,
  )[1];
  let submit;
  const window = {
    fetch: (input) => input,
    addEventListener(name, listener, capture) {
      assert.equal(name, 'submit');
      assert.equal(capture, true);
      submit = listener;
    },
  };
  class Form {
    constructor(name, method) {
      this.name = name;
      this.method = method;
    }
    matches(selectors) {
      return selectors.split(', ').includes('form.' + this.name);
    }
  }
  runInNewContext(script, {
    window,
    HTMLFormElement: Form,
    location: new URL('https://preview.invalid/contact'),
    URL,
    Request,
    Response,
  });
  for (const [name, method, blocked] of [
    ['m-lt', 'post', true],
    ['m-form', 'post', true],
    ['m-auth-form', 'get', true],
    ['new-post', 'post', true],
    ['te-say', 'get', false],
  ]) {
    const event = new Event('submit', { cancelable: true });
    Object.defineProperty(event, 'target', { value: new Form(name, method) });
    let stopped = false;
    event.stopImmediatePropagation = () => {
      stopped = true;
    };
    submit(event);
    assert.equal(event.defaultPrevented, blocked, name);
    assert.equal(stopped, blocked, name);
  }
  assert.equal(
    (await window.fetch('/api/join', { method: 'POST' })).status,
    404,
  );
  const req = new Request('https://preview.invalid/api/account/session');
  assert.equal((await window.fetch(req)).status, 404);
  assert.equal(window.fetch('/site/cover.webp'), '/site/cover.webp');
});

void test('资源扫描覆盖字体、延迟图片和示例文件，拒绝越界路径', () => {
  const used = previewAssets([
    "url('/fonts/local.woff2?v=1')",
    '/site/tool/table-loose.webp',
    '/site/tool/desk-loose.webp',
    '/downloads/sample.md#readme',
    '/private/key.txt',
  ]);
  for (const path of [
    '/fonts/local.woff2',
    '/site/tool/table-map.png',
    '/site/tool/desk-s.webp',
    '/site/link/coast/train-day.webp',
    '/site/link/coast/scroll-small.webp',
    '/site/drop-agent/converted.md',
    '/site/drop-agent/extracted.json',
    '/site/work/valley/valley-1-1328.webp',
    '/site/work/valley/valley-5-lit-1992.webp',
    '/site/work/valley/code-1.webp',
    '/downloads/sample.md',
  ])
    assert.ok(used.has(path), path);
  assert.ok(!used.has('/private/key.txt'));
  assert.throws(() => previewAssets(['/site/%2e%2e/secret.txt']), /越界/);
});
