// 评审页公共小工具。各小样用 IIFE 挂到自己的容器里，互不影响。
(function () {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  /** 把 v 在 [a, b] 区间内归一到 0–1 */
  const seg = (v, a, b) => clamp((v - a) / (b - a));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** h('div.cls', {attrs}, ...children)：极简 DOM 构造。字符串子节点按文本处理。 */
  function h(sel, attrs, ...kids) {
    const [tag, ...cls] = sel.split('.');
    const el = document.createElement(tag || 'div');
    if (cls.length) el.className = cls.join(' ');
    if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) {
      kids.unshift(attrs);
      attrs = null;
    }
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return el;
  }

  /** 人像：me / lin / zhou / su / chen / assistant */
  function avatar(id, size = 22) {
    return h('img.av', {
      src: `img/home-avatar-${id}-160.webp`,
      width: size,
      height: size,
      alt: '',
      style: { width: size + 'px', height: size + 'px' },
    });
  }

  /** 让 .rv-stage 里的 .rv-fit（1280×760 逻辑画布）随容器宽度等比缩放 */
  function fit(stage) {
    const inner = stage.querySelector('.rv-fit');
    const apply = () => {
      inner.style.transform = `scale(${stage.clientWidth / 1280})`;
    };
    new ResizeObserver(apply).observe(stage);
    apply();
  }

  /**
   * 滚动进度：el 是一段很高的区块，里面放 position: sticky 的满屏舞台。
   * cb(p) 里 p 为 0–1。只读滚动位置，不拦截、不改写原生滚动。
   */
  function scrollProgress(el, cb) {
    let raf = 0;
    const read = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const span = r.height - innerHeight;
      cb(span > 0 ? clamp(-r.top / span) : 1);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    read();
  }

  const yuan = (n, digits = 0) =>
    '¥' + n.toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits });

  window.RV = { clamp, lerp, seg, easeOut, easeInOut, reduced, h, avatar, fit, scrollProgress, yuan };
})();
