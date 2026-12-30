import test from 'node:test';
import assert from 'node:assert/strict';
import { nearestPage, shownAddress } from '../app/_site/nearest-page.ts';

const odd = (marks) => marks.filter((mark) => mark.odd).map((mark) => mark.text);
const plain = (marks) => marks.map((mark) => mark.text).join('');

void test('404 按拼写猜最近的一页，并标出对不上的字', () => {
  const lost = nearestPage('/pricng');
  assert.equal(lost.best.href, '/pricing');
  assert.equal(lost.best.label, '定价');
  assert.deepEqual(odd(lost.best.marks), ['i']);
  assert.deepEqual(odd(lost.typed), ['n']);
  assert.equal(plain(lost.typed), '/pricng');
  assert.deepEqual(
    lost.rows.map((row) => row.href),
    ['/pricing', '/docs', '/'],
  );
  for (const [typed, href] of [
    ['/doc', '/docs'],
    ['/Docs/install', '/docs'],
    ['/chagelog', '/changelog'],
    ['/entreprise', '/enterprise'],
    ['/dropagent', '/drop-agent'],
    ['/molis-tool', '/tool'],
    ['/work-harnes', '/work-harness'],
    ['/privcy', '/privacy'],
    ['/link', '/molis-link'],
    ['/cli', '/work'],
    ['/read', '/molis-read'],
  ])
    assert.equal(nearestPage(typed).best?.href, href, typed);
});

void test('404 不把人带去社区，文章与沿途都指向关于', () => {
  assert.equal(nearestPage('/community/methods/not-a-method').best, null);
  assert.equal(nearestPage('/comunity').best, null);
  for (const path of ['/essays/not-an-essay', '/essay', '/along-the-wya'])
    assert.equal(nearestPage(path).best?.href, '/about', path);
});

void test('离得都远时只给三个固定去处', () => {
  for (const path of ['/zzzz/qwerty', '/', '/一二三四五六七']) {
    const lost = nearestPage(path);
    assert.equal(lost.best, null, path);
    assert.deepEqual(
      lost.rows.map((row) => row.href),
      ['/docs', '/changelog', '/'],
    );
  }
});

void test('输入的地址只当文字：看不见的字符去掉，过长截断，坏编码不报错', () => {
  assert.equal(shownAddress('/%E0%A4%A'), '/%E0%A4%A');
  assert.equal(shownAddress('/a%E2%80%AEgpj.exe%00%0A'), '/agpj.exe');
  const long = shownAddress(`/${'长'.repeat(5000)}`);
  assert.equal(Array.from(long).length, 40);
  assert(long.endsWith('…'));
  // 去处永远来自固定的表，不会用输入拼出来
  for (const path of ['//evil.example/docs', '/javascript:alert(1)', '/<img src=x>'])
    for (const row of nearestPage(path).rows)
      assert.match(row.href, /^\/[a-z-]*$/, path);
});
