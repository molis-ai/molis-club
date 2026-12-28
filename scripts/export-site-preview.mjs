// 把新站导出成一个不依赖服务器的静态预览包，放到只含静态文件的 Cloudflare Worker 上给别人看
// （现在的地址 https://molis-ai-preview.molis-club.workers.dev）。
// 用法：npm run build:site-preview（先 npm run build，再运行本脚本）。
// 脚本自己在空闲端口起 vinext start，从首页顺着站内链接找出全部页面（跳过 /api、/_next、/account、/demos），
// 抓下每页 HTML，整目录带上 dist/client/_next，图片、字体与下载包按引用逐个复制，生成 404 与静态托管规则。
// 结束时关掉服务。输出到 outputs/site-preview/，上传方法写在 deploy/site-preview/wrangler.jsonc。
// 预览里没有服务器：联系表单和登录 / 注册拦下不发，并在表单上方写明；站内 /api/ 请求不出浏览器；
// 站内跳转取不到 RSC 数据，会回落为整页打开。
// 只含页面、脚本样式、图片与下载包，不含后端、数据库、用户数据或凭据。

import { spawn } from 'node:child_process';
import {
  cp,
  mkdir,
  mkdtemp,
  rename,
  readFile,
  readdir,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { createServer } from 'node:net';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { previewAssets, withPreview } from './site-preview.mjs';

const root = process.cwd();
const client = resolve(root, 'dist/client');
const output = resolve(root, 'outputs/site-preview');

// 有的页面不一定能从首页一路点到，一起当作起点
const seeds = ['/', '/login', '/privacy', '/contact'];
// 后端接口、构建产物、要登录的账号页和评审页不进预览
const skip = (path) => /^\/(api|_next|account|demos)(\/|$)/.test(path);

const htmlPath = (path) =>
  path === '/' ? 'index.html' : path.slice(1) + '.html';

const walk = async (dir) => {
  const list = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) list.push(...(await walk(path)));
    else list.push(path);
  }
  return list;
};

try {
  await stat(join(client, '_next'));
  await stat(resolve(root, 'dist/server'));
} catch {
  throw new Error('先运行 npm run build，再导出预览。');
}

// .vinext/ 是 next/font 的本地缓存，样式里写的是绝对路径；从别的目录复制来的缓存会让页面引用本机路径
for (const file of await walk(resolve(root, '.vinext/fonts')).catch(() => [])) {
  if (!file.endsWith('.css')) continue;
  for (const [, url] of (await readFile(file, 'utf8')).matchAll(
    /url\((\/[^)]+)\)/g,
  ))
    if (!url.startsWith(resolve(root, '.vinext') + '/'))
      throw new Error(
        `.vinext/ 里的字体缓存指向别的目录（${url}）。请在当前目录重新生成字体缓存并构建。`,
      );
}

const port = await new Promise((done, fail) => {
  const probe = createServer();
  probe.once('error', fail);
  probe.listen(0, '127.0.0.1', () => {
    const { port } = probe.address();
    probe.close(() => done(port));
  });
});
const origin = `http://127.0.0.1:${port}`;
let log = '';
const server = spawn(
  process.execPath,
  [
    resolve(root, 'node_modules/.bin/vinext'),
    'start',
    '-p',
    String(port),
    '-H',
    '127.0.0.1',
  ],
  { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] },
);
server.stdout.on('data', (chunk) => (log += chunk));
server.stderr.on('data', (chunk) => (log += chunk));
const running = () => server.exitCode === null && server.signalCode === null;
const stopServer = () => {
  if (running()) server.kill('SIGTERM');
};
process.once('SIGINT', () => {
  stopServer();
  process.exit(130);
});

try {
  // 等服务能答话
  for (let tries = 0; ; tries++) {
    if (!running()) throw new Error(`vinext start 没起来：\n${log}`);
    if (tries > 200) throw new Error(`vinext start 一分钟内没有答话：\n${log}`);
    if (
      await fetch(origin + '/').then(
        (res) => res.ok,
        () => false,
      )
    )
      break;
    await new Promise((done) => setTimeout(done, 300));
  }

  // 静态包不执行 Next 重定向。所有导出的站内页面链接都需要能直接打开。
  const redirected = [];
  const broken = [];
  const seen = new Set();
  const queue = [...seeds];
  const htmlOf = new Map();
  while (queue.length) {
    const path = queue.shift();
    if (seen.has(path)) continue;
    seen.add(path);
    const res = await fetch(origin + path, { redirect: 'manual' });
    if (res.status >= 300 && res.status < 400) {
      redirected.push(`${path} → ${res.headers.get('location')}`);
      continue;
    }
    if (res.status === 404) {
      broken.push(path);
      continue;
    }
    if (res.status !== 200) throw new Error(`${path} 返回 ${res.status}`);
    const html = await res.text();
    htmlOf.set(htmlPath(path), withPreview(path, html));
    for (const [, href] of html.matchAll(/href="(\/[^"#?]*)/g)) {
      let next = href.replace(/&amp;/g, '&');
      if (next.split('/').includes('..') || next.includes('\\'))
        throw new Error(`站内链接路径越界 ${next}`);
      if (next.startsWith('//') || /\.[a-z0-9]{2,5}$/i.test(next)) continue;
      if (next.length > 1) next = next.replace(/\/$/, '');
      if (!skip(next) && !seen.has(next)) queue.push(next);
    }
  }

  if (redirected.length || broken.length)
    throw new Error(
      `静态预览无法直接打开以下链接\n${[...redirected, ...broken].join('\n')}`,
    );
  const missingPage = await fetch(origin + '/__preview-missing__');
  if (missingPage.status !== 404)
    throw new Error(`404 页返回 ${missingPage.status}`);
  htmlOf.set('404.html', withPreview('/404', await missingPage.text()));

  const texts = [...htmlOf.values()];
  for (const file of await walk(join(client, '_next')))
    if (/\.(js|css)$/.test(file)) texts.push(await readFile(file, 'utf8'));
  const used = previewAssets(texts);
  const missing = [];
  for (const path of used) {
    const file = await stat(join(client, path)).catch(() => null);
    if (!file?.isFile() || !file.size) missing.push(path);
  }
  if (missing.length)
    throw new Error(`预览资源缺失或为空\n${missing.join('\n')}`);

  // 先核验新包。保留旧预览，避免一次失败的导出让正在评审的版本消失。
  await mkdir(dirname(output), { recursive: true });
  const staging = await mkdtemp(output + '-build-');
  try {
    for (const [path, html] of htmlOf) {
      const file = join(staging, path);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, html);
    }
    await cp(join(client, '_next'), join(staging, '_next'), {
      recursive: true,
    });
    for (const path of used) {
      const file = join(staging, path);
      await mkdir(dirname(file), { recursive: true });
      await cp(join(client, path), file);
    }

    // 预览只提供登录提示，页头和页尾的账号入口不能落到 404。
    await writeFile(join(staging, '_redirects'), '/account /login 302\n');

    // 不让搜索引擎收录。带哈希的脚本样式长缓存沿用 vinext 生成的规则。
    await writeFile(
      join(staging, 'robots.txt'),
      'User-agent: *\nDisallow: /\n',
    );
    const builtHeaders = await readFile(join(client, '_headers'), 'utf8').catch(
      () => '',
    );
    await writeFile(
      join(staging, '_headers'),
      `${builtHeaders.trim()}\n\n/*\n  X-Robots-Tag: noindex, nofollow\n`.trimStart(),
    );

    // 不把本机路径带出去
    for (const file of await walk(staging)) {
      if (!/\.(html|js|css|json|md|txt)$/.test(file)) continue;
      if ((await readFile(file, 'utf8')).includes(homedir()))
        throw new Error(
          `${file} 里有本机路径，请检查资源并在当前目录重新构建。`,
        );
    }

    const previous = output + '-previous-' + staging.slice(-6);
    let saved = false;
    try {
      await rename(output, previous);
      saved = true;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    try {
      await rename(staging, output);
    } catch (error) {
      if (saved) await rename(previous, output);
      throw error;
    }
    console.log(
      JSON.stringify({
        output,
        previous: saved ? previous : undefined,
        pages: htmlOf.size - 1,
        assets: used.size,
      }),
    );
  } finally {
    // 仅清理本次导出独占的临时目录。
    await rm(staging, { recursive: true, force: true });
  }
} finally {
  stopServer();
}
