import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';

void test('工程入口和文档索引中的本地链接都有对应文件或目录', () => {
  for (const file of [
    'README.md',
    'AGENTS.md',
    'docs/README.md',
    'docs/legacy-routes.md',
    'docs/DEPLOYMENT.md',
  ]) {
    const text = readFileSync(file, 'utf8');
    for (const [, link] of text.matchAll(/\[[^\]]*\]\(([^)#\s]+)/g)) {
      if (/^[a-z]+:|^\/\//i.test(link)) continue;
      const target = resolve(dirname(file), decodeURIComponent(link));
      assert.ok(existsSync(target), `${file} → ${link}`);
    }
  }
});
