// 只有静态评审包使用这些约束。页面和完整 Worker 不引入预览代码。
const forms = ['m-form', 'm-auth-form', 'm-lt'];
const selector = forms.map((name) => 'form.' + name).join(', ');

const previewHead = `<meta http-equiv="Content-Security-Policy" content="form-action 'none'">
<style id="m-preview">
:is(${selector})::before {
  content: '这是网站的预览版，表单暂时不会发出。';
  grid-column: 1 / -1;
  display: block;
  padding: 10px 14px;
  border: 1px dashed var(--accent-ink, #a85a32);
  border-radius: 10px;
  color: var(--accent-ink, #a85a32);
  font-size: 13px;
  line-height: 1.6;
  letter-spacing: 0.02em;
}
form.m-auth-form::before {
  content: '这是网站的预览版，登录和注册暂不可用。';
}
.m-auth-note,
.m-auth-foot {
  display: none;
}
:is(${selector}) button[type='submit'],
form.m-auth-form > button {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
<script id="m-preview-js">
(() => {
  const send = window.fetch;
  window.fetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input), location.href);
    if (url.origin === location.origin && (url.pathname === '/api' || url.pathname.startsWith('/api/')))
      return Promise.resolve(new Response(null, { status: 404 }));
    return send.call(window, input, init);
  };
  // 在 React 收到事件前拦截。登录表单没有显式的 method。
  window.addEventListener('submit', (event) => {
    const form = event.target;
    if (form instanceof HTMLFormElement && (form.method === 'post' || form.matches('${selector}'))) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
})();
</script>
`;

export function withPreview(path, html) {
  if (!html.includes('</head>')) throw new Error(`${path} 没有 </head>`);
  // 新 POST 表单在提供预览提示之前不能进入预览。按完整类名匹配。
  for (const [tag] of html.matchAll(/<form\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)) {
    if (!/\smethod\s*=\s*(?:"post"|'post'|post(?=[\s>]))/i.test(tag)) continue;
    const attr = tag.match(/\sclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const classes = (attr?.[1] ?? attr?.[2] ?? attr?.[3] ?? '').split(/\s+/);
    if (!forms.some((name) => classes.includes(name)))
      throw new Error(`${path} 有未处理的 POST 表单`);
  }
  return html.replace('</head>', previewHead + '</head>');
}

// 限定为公开资源路径。保留目录名，即使构建时漏掉整个 fonts 目录也要报错。
const asset =
  /\/(?:fonts|site|images|downloads|r8-[\w-]+)\/[\w./%@-]+?\.(?:jpe?g|png|webp|avif|svg|gif|ico|mp4|webm|mov|mp3|m4a|zip|pdf|txt|json|md|woff2?)\b/g;

export function previewAssets(texts) {
  const used = new Set();
  for (const text of texts) {
    for (const [raw] of text.matchAll(asset)) {
      const path = decodeURIComponent(raw);
      if (path.includes('\\') || path.split('/').includes('..'))
        throw new Error(`预览资源路径越界 ${raw}`);
      used.add(path);
    }
  }

  // 这些地址在浏览器里才拼完整，不能只搜构建产物里的字符串。
  for (const path of used) {
    const scene = path.match(/^(\/site\/tool\/[\w-]+)-(?:loose|off)\.webp$/);
    if (scene) {
      used.add(scene[1] + '.webp');
      used.add(scene[1] + '-s.webp');
      used.add(scene[1] + '-map.png');
    }
  }
  for (const view of ['scroll-small', 'train-day'])
    used.add(`/site/link/coast/${view}.webp`);
  for (const file of [
    'by-the-sea.pdf',
    'summary.md',
    'extracted.json',
    'translated.md',
    'converted.md',
  ])
    used.add(`/site/drop-agent/${file}`);
  for (const name of [
    'valley-1',
    'valley-2',
    'valley-3',
    'valley-4',
    'valley-5',
    'valley-5-lit',
  ]) {
    for (const width of [1328, 1992])
      used.add(`/site/work/valley/${name}-${width}.webp`);
  }
  for (let i = 1; i <= 5; i++) used.add(`/site/work/valley/code-${i}.webp`);
  return used;
}
