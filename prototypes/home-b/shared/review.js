// 评审用：方案切换条 + 截图辅助参数。不属于任何方案的设计。
(function () {
  const pages = [
    ['index.html', '阐述'],
    ['i.html', 'I 人字旁'],
    ['j.html', 'J 七巧'],
    ['k.html', 'K 背面'],
    ['c.html', 'C 石与流'],
    ['e.html', 'E 朱批'],
    ['h.html', 'H 长出来'],
  ];
  const here = location.pathname.split('/').pop() || 'index.html';
  const bar = document.createElement('nav');
  bar.className = 'rv';
  bar.setAttribute('aria-label', '评审切换');
  pages.forEach(function (p) {
    const a = document.createElement('a');
    a.href = p[0];
    a.textContent = p[1];
    if (p[0] === here) a.setAttribute('aria-current', 'page');
    bar.appendChild(a);
  });
  const q = new URLSearchParams(location.search);
  if (!q.has('bare')) {
    document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(bar); });
  }
  // ?y=1200 载入后滚到指定位置，便于无头截图核对中间态
  if (q.has('y')) {
    window.addEventListener('load', function () {
      document.documentElement.style.scrollBehavior = 'auto';
      window.scrollTo(0, parseFloat(q.get('y')) || 0);
    });
  }
})();
