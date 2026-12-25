// 02 出场 ·「一方日光」
// 一句念头落在纸上，一方斜进来的日光把它照亮。散在暗处的人、资料、AI 和工具进了光就清晰、归位，
// 光的边缘收紧成窗框，镜头推进去就是项目首页。全程只读滚动进度。
(function () {
  const { h, clamp, lerp, seg, easeInOut, reduced, scrollProgress } = RV;
  const root = document.getElementById('p02');
  if (!root) return;

  const CW = 1440;
  const CH = 820;
  const RX = 120;
  const RY = 64;
  const W = 1200;
  const H = 700;
  /** 光的起始姿态：一块斜落在桌面上的平行四边形 */
  const L0 = { cx: 724, cy: 436, rot: -8, skew: -21, sx: 0.5, sy: 0.5 };
  /** 光铺满之后，那句话停在这里 */
  const MID = [720, 404];
  const INTENT = '秋天，出一款礼盒吧。';
  const AV = (id) => `img/home-avatar-${id}-160.webp`;

  const svg = (d, size = 16) =>
    `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    price: '<path d="M4 12h16"/><circle cx="9" cy="12" r="2.4" fill="currentColor" stroke="none"/><path d="M4 8v8M20 8v8"/>',
    swatch: '<rect x="3.5" y="6" width="5" height="12" rx="1.2"/><rect x="9.5" y="6" width="5" height="12" rx="1.2"/><rect x="15.5" y="6" width="5" height="12" rx="1.2"/>',
    table: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 10h17M3.5 14.5h17M9.5 5v14"/>',
    cal: '<rect x="4" y="5.5" width="16" height="14" rx="2.2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    pdf: '<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20z"/><path d="M14 3.5v4h4"/>',
    chat: '<path d="M5 6.5h14v9.5H10l-4 3v-3H5z"/>',
    home: '<path d="M4.5 11 12 4.5l7.5 6.5V19a.5.5 0 0 1-.5.5H5a.5.5 0 0 1-.5-.5z"/>',
  };

  // ---------- 舞台 ----------
  const stage = h('div.p02-stage');
  const canvas = h('div.p02-canvas');
  stage.append(canvas);
  root.append(stage);

  const head = h('div.p02-head', h('b', 'Molis Work'), h('span', '正在重新定义人和 AI 一起工作的方式。'));

  // 光，以及光里慢慢显出来的窗口
  const glow = h('div.p02-glow');
  const mullV = h('div.p02-mullion.v');
  const mullH = h('div.p02-mullion.h');
  const leaves = h(
    'div.p02-leaves',
    [
      [62, 6, 150, 70, -24, 0],
      [74, 16, 120, 56, 18, 1.2],
      [66, 28, 96, 44, -40, 2.1],
      [82, 4, 110, 60, 34, 0.6],
      [88, 24, 130, 52, -12, 1.8],
      [72, 42, 80, 36, 26, 2.6],
      [91, 44, 90, 40, -30, 0.9],
      [8, 70, 120, 50, 16, 1.5],
      [16, 84, 90, 40, -22, 2.3],
    ].map(([l, t, w, hh, r, dl]) =>
      h('i', {
        style: `left:${l}%;top:${t}%;width:${w}px;height:${hh}px;--r:${r}deg;animation-delay:${-dl}s`,
      }),
    ),
  );

  const home = h('div.p02-home', {
    html: `
      <div class="p02-cover" data-slot="cover">
        <small><span data-slot="date">10/24 周六开售 · 还有 12 天</span></small>
        <b data-slot="title">秋季礼盒上市</b>
        <svg width="150" height="96" viewBox="0 0 150 96" fill="none" aria-hidden="true">
          <rect x="40" y="38" width="78" height="58" rx="4" fill="#f7ead8"/>
          <rect x="34" y="28" width="90" height="16" rx="4" fill="#fbf3e6"/>
          <path d="M79 28v68" stroke="#c98a5e" stroke-width="5"/>
          <path d="M79 28c-10-16-28-10-20 0M79 28c10-16 28-10 20 0" stroke="#c98a5e" stroke-width="3.5" stroke-linecap="round"/>
          <path d="M14 78c8-10 20-8 24 2-8 6-18 6-24-2z" fill="#d99a63" opacity=".8"/>
          <path d="M126 86c6-9 16-8 20 0-6 5-14 5-20 0z" fill="#c97f52" opacity=".7"/>
        </svg>
      </div>
      <div class="p02-say">今天有 3 件事等你拿主意，其余都在往前走。</div>
      <div class="p02-row" style="top:212px">
        <span class="th" data-slot="th1"><svg width="58" height="26" viewBox="0 0 58 26"><path d="M3 18c10-1 14-11 26-11s16 10 26 11" fill="none" stroke="#ead9c4" stroke-width="6" stroke-linecap="round"/><path d="M3 20h52" stroke="#d8d5ce"/><circle cx="29" cy="20" r="3.6" fill="#ea9260"/></svg></span>
        <div data-slot="row1"><b>定价</b><span>成本、竞品价和平台扣点都拉好了，建议 ¥128</span></div>
        <em>数据 Agent</em>
      </div>
      <div class="p02-row" style="top:284px">
        <span class="th" data-slot="th2"><svg width="58" height="26" viewBox="0 0 58 26"><rect x="4" y="3" width="14" height="20" rx="2.5" fill="#f1e9dc"/><rect x="22" y="3" width="14" height="20" rx="2.5" fill="#dccbb2"/><rect x="40" y="3" width="14" height="20" rx="2.5" fill="#c9d3dc"/></svg></span>
        <div><b>包装打样</b><span>印厂寄来三版实拍，已逐版对色</span></div>
        <em><img class="av" src="${AV('lin')}" alt="">林夏</em>
      </div>
      <div class="p02-row" style="top:356px">
        <span class="th" data-slot="th3"><svg width="58" height="26" viewBox="0 0 58 26"><rect x="8" y="13" width="10" height="10" rx="2" fill="#e6e1d6"/><rect x="24" y="7" width="10" height="16" rx="2" fill="#ea9260"/><rect x="40" y="2" width="10" height="21" rx="2" fill="#e6e1d6"/></svg></span>
        <div><b>首批备货</b><span>三档数量的现金和缺货风险已算好</span></div>
        <em>数据 Agent</em>
      </div>
      <div class="p02-lines">
        <h6>在往前走</h6>
        <p><i data-slot="line1"></i>成本表 · 7 份报价单已汇总</p>
        <p><i class="run"></i>预售页 · 文案 Agent · 等定价</p>
        <p><i class="run"></i>详情页配图 · 设计 Agent · 等包装定版</p>
      </div>
      <div class="p02-side">
        <h6>常用</h6>
        <p><span data-slot="tool1">${svg(ICON.price)}</span>定价</p>
        <p><span data-slot="tool2">${svg(ICON.swatch)}</span>打样</p>
        <p><span data-slot="tool3">${svg(ICON.table)}</span>表格</p>
        <p>${svg(ICON.cal)}日历</p>
        <h6 style="margin-top:18px">一起做这件事的人</h6>
        <div class="ppl">
          <img data-slot="lin" src="${AV('lin')}" alt=""><img data-slot="zhou" src="${AV('zhou')}" alt=""><img data-slot="su" src="${AV('su')}" alt=""><img data-slot="chen" src="${AV('chen')}" alt="">
        </div>
      </div>`,
  });
  const win = h(
    'div.p02-win',
    h(
      'div.wb-top',
      h('span.wb-dots', h('i'), h('i'), h('i')),
      h('span.wb-tab.on', { html: svg(ICON.home, 13) + '项目首页' }),
      h('span.wb-tab', { 'data-slot': 'tab', html: svg(ICON.chat, 13) + '团队群' }),
    ),
    h('div.wb-body', home),
    h('div.wb-dock', h('div.wb-composer', { 'data-slot': 'composer' }, '发消息，@ 角色或材料，/ 命令')),
  );
  const light = h('div.p02-light', glow, mullV, mullH, leaves, win);
  const wrap = h('div.p02-lightwrap', light);
  const frame = h('div.p02-frame');

  const intentText = h('span');
  const caret = h('i.p02-caret');
  const intent = h('div.p02-intent', intentText, caret);
  const foot = h('div.p02-foot', '一个适合做这件事的工作环境，围绕你逐渐形成。');

  // ---------- 散在桌上的东西 ----------
  const person = (id, name, role) =>
    h('div.p02-f.p02-person', h('img', { src: AV(id), alt: '' }), h('span', `${name} · ${role}`));
  const tool = (icon, name) => h('div.p02-f.p02-tool', { html: svg(ICON[icon]) + name });
  /** x, y 是暗处的中心位置；r 角度；z 景深（正数更靠近镜头）；slot 是它最后落进首页的哪一处 */
  const FR = [
    {
      slot: 'th1', x: 296, y: 292, r: -7, z: 0.2, mx: 443, my: 612,
      el: h('div.p02-f.card.p02-sheet', { html: '<div class="t"><i></i>成本表</div><div class="g"><span>豆与挂耳</span><span>31.6</span><span>54%</span><span>陶杯</span><span>14.8</span><span>25%</span><span>盒与内托</span><span>8.6</span><span>15%</span><span><b>合计</b></span><span class="hl">¥58.4</span><span></span></div>' }),
    },
    {
      slot: 'row1', cap: 0.42, x: 1138, y: 246, r: 5, z: 0.5, mx: 982, my: 612,
      el: h('div.p02-f.card.p02-ai', { html: '<div class="t"><i></i>AI 对话</div><div class="q">帮我算一下，定多少钱合适</div><div class="a"><i style="width:62%"></i><i style="width:24%"></i></div>' }),
    },
    {
      slot: 'th2', x: 1196, y: 474, r: -4, z: 0.1, mx: 1180, my: 612,
      el: h('div.p02-f.p02-photo', { html: '<div class="ph"><i style="background:#f1e9dc"></i><i style="background:#dccbb2"></i><i style="background:#c9d3dc"></i></div><p>打样实拍 · 3 版</p>' }),
    },
    { slot: 'th3', x: 334, y: 650, r: 8, z: 0.4, mx: 610, my: 612, el: h('div.p02-f.p02-note', '首批做多少？') },
    {
      slot: 'line1', x: 170, y: 478, r: -11, z: 0.7, mx: 255, my: 612,
      el: h('div.p02-f.p02-pdf', { html: `<span style="color:var(--rose)">${svg(ICON.pdf, 22)}</span><div><b>报价单_陶坊.pdf</b><br>另有 6 份</div>` }),
    },
    {
      slot: 'tab', cap: 0.3, x: 392, y: 176, r: 3, z: -0.2, mx: 300, my: 198,
      el: h('div.p02-f.p02-chat', { html: `<img class="av" src="${AV('zhou')}" alt=""><div><b>周远</b> · 团队群<div class="bub">陶坊的报价来了，比上次低。</div></div>` }),
    },
    {
      slot: 'date', cap: 0.3, x: 112, y: 338, r: 6, z: 0.3, mx: 476, my: 198,
      el: h('div.p02-f.p02-cal', { html: '<div class="m">10 月 · 周六</div><div class="d">24</div><div class="e">开售 10:00</div>' }),
    },
    {
      slot: 'composer', cap: 0.46, x: 806, y: 694, r: -5, z: 0.6, mx: 782, my: 612,
      el: h('div.p02-f.card.p02-ai', { html: '<div class="t"><i></i>AI 对话</div><div class="q">同类礼盒别人卖多少</div><div class="a"><i style="width:44%"></i><i style="width:36%"></i></div>' }),
    },
    { slot: 'lin', x: 1004, y: 190, r: 0, z: -0.3, mx: 948, my: 198, el: person('lin', '林夏', '设计') },
    { slot: 'zhou', x: 1182, y: 356, r: 0, z: 0.2, mx: 1034, my: 198, el: person('zhou', '周远', '供应链') },
    { slot: 'su', x: 1338, y: 296, r: 0, z: 0.5, mx: 1120, my: 198, el: person('su', '苏禾', '客服') },
    { slot: 'chen', x: 1342, y: 612, r: 0, z: -0.1, mx: 1206, my: 198, el: person('chen', '陈默', '渠道') },
    { slot: 'tool1', x: 96, y: 632, r: -3, z: -0.2, mx: 610, my: 198, el: tool('price', '定价') },
    { slot: 'tool2', x: 640, y: 258, r: 4, z: 0.3, mx: 712, my: 198, el: tool('swatch', '打样') },
    { slot: 'tool3', x: 1296, y: 150, r: -6, z: 0.6, mx: 814, my: 198, el: tool('table', '表格') },
    // 留在光外的：到最后也没被照到，慢慢淡掉
    { noise: true, x: 52, y: 372, r: 9, z: 0.9, el: h('div.p02-f.card.p02-ai.noise', { html: '<div class="t"><i></i>AI 对话 #3</div><div class="q">顺便想个店庆活动</div>' }) },
    { noise: true, x: 1392, y: 598, r: -8, z: 0.9, el: h('div.p02-f.card.noise', { style: { width: '120px' }, html: '<div class="t"><i></i>未读 99+</div>' }) },
    { noise: true, x: 1378, y: 60, r: 7, z: 0.8, el: h('div.p02-f.card.noise', { style: { width: '150px' }, html: '<div class="t"><i></i>未命名文档 (7)</div>' }) },
  ];

  canvas.append(wrap, frame, head, ...FR.map((f) => f.el), intent, foot);

  // ---------- 几何 ----------
  function lightAt(p) {
    const t = easeInOut(seg(p, 0.02, 0.5));
    return {
      t,
      cx: lerp(L0.cx, RX + W / 2, t),
      cy: lerp(L0.cy, RY + H / 2, t),
      rot: lerp(L0.rot, 0, t),
      skew: lerp(L0.skew, 0, t),
      sx: lerp(L0.sx, 1, t),
      sy: lerp(L0.sy, 1, t),
    };
  }
  /** 一个点离光的边缘有多远（正数在光里），单位是画布像素 */
  function insideDist(x, y, L) {
    const a = (-L.rot * Math.PI) / 180;
    const dx = x - L.cx;
    const dy = y - L.cy;
    let rx = dx * Math.cos(a) - dy * Math.sin(a);
    const ry = dx * Math.sin(a) + dy * Math.cos(a);
    rx -= Math.tan((L.skew * Math.PI) / 180) * ry;
    const u = rx / L.sx;
    const v = ry / L.sy;
    return Math.min((W / 2 - Math.abs(u)) * L.sx, (H / 2 - Math.abs(v)) * L.sy);
  }
  /** 元素中心相对画布的坐标（沿 offsetParent 累加，不受 transform 影响） */
  function centerOf(el) {
    let x = el.offsetWidth / 2;
    let y = el.offsetHeight / 2;
    let n = el;
    while (n && n !== canvas) {
      x += n.offsetLeft;
      y += n.offsetTop;
      n = n.offsetParent;
    }
    return [x, y];
  }

  function measure() {
    const slots = {};
    light.querySelectorAll('[data-slot]').forEach((el) => {
      slots[el.dataset.slot] = { c: centerOf(el), w: el.offsetWidth };
    });
    FR.forEach((f, i) => {
      f.w = f.el.offsetWidth;
      f.hgt = f.el.offsetHeight;
      f.phase = i * 1.7;
      f.label = f.el.classList.contains('p02-person') ? f.el.querySelector('span') : null;
      if (f.noise) return;
      const s = slots[f.slot];
      f.hx = s.c[0];
      f.hy = s.c[1];
      f.hs = f.cap ? Math.min(f.cap, s.w / f.w) : clamp(s.w / f.w, 0.16, 0.9);
      // 光什么时候照到它：扫一遍进度，找到第一次进光的时刻
      let hit = 0.34;
      for (let p = 0; p <= 0.5; p += 0.004) {
        if (insideDist(f.x, f.y, lightAt(p)) > -24) {
          hit = p;
          break;
        }
      }
      f.t0 = clamp(hit + 0.01, 0.1, 0.34);
      f.k = i;
    });
    intentText.textContent = INTENT;
    intentFull = intentText.offsetWidth;
    intentText.textContent = INTENT.slice(0, typed);
    const t = slots.title;
    intentHome = [t.c[0] - t.w / 2, t.c[1]];
  }
  let intentHome = [348, 206];
  let intentW = 0;
  let intentFull = 0;
  const titleEl = home.querySelector('[data-slot="title"]');

  // ---------- 逐帧 ----------
  let P = 0;
  let typed = 0;
  let typingStart = 0;
  let pointer = [0, 0];
  const mix = (a, b, t) => Math.round(lerp(a, b, t));

  function render(time) {
    const p = P;
    const L = lightAt(p);
    light.style.transform = `translate(${L.cx - (RX + W / 2)}px, ${L.cy - (RY + H / 2)}px) rotate(${L.rot}deg) skewX(${L.skew}deg) scale(${L.sx}, ${L.sy})`;
    const blur = lerp(10, 0, seg(p, 0.02, 0.46));
    wrap.style.filter = blur > 0.4 ? `blur(${blur.toFixed(1)}px)` : 'none';

    const day = seg(p, 0.36, 0.8);
    stage.style.background = `rgb(${mix(221, 251, day)} ${mix(214, 250, day)} ${mix(200, 247, day)})`;
    stage.style.setProperty('--shade', (1 - day).toFixed(3));
    glow.style.opacity = 1 - seg(p, 0.5, 0.74);
    light.style.boxShadow = `0 0 ${lerp(120, 0, day)}px ${lerp(26, 0, day)}px rgb(255 244 222 / ${(0.6 * (1 - day)).toFixed(3)})`;
    const shadow = 1 - seg(p, 0.3, 0.52);
    mullV.style.opacity = mullH.style.opacity = leaves.style.opacity = shadow;
    win.style.opacity = seg(p, 0.5, 0.66);
    home.style.opacity = seg(p, 0.7, 0.86);
    titleEl.style.opacity = seg(p, 0.76, 0.84);
    frame.style.opacity = seg(p, 0.52, 0.72);

    const hd = seg(p, 0.05, 0.2);
    head.style.opacity = 1 - hd;
    head.style.transform = `translateY(${-22 * hd}px)`;

    // 那句念头：先跟着光停在中央，等东西摆齐，再滑到封面标题的位置
    if (typed < INTENT.length) {
      const k = p > 0.03 ? INTENT.length : typingStart ? Math.floor((time - typingStart) / 95) : 0;
      typed = clamp(k, 0, INTENT.length);
      intentText.textContent = INTENT.slice(0, typed);
    }
    if (!intentW && typed === INTENT.length) intentW = intentText.offsetWidth;
    const fullW = intentW || intentFull;
    const im = easeInOut(seg(p, 0.6, 0.76));
    const cx = lerp(L0.cx, MID[0], L.t);
    const cy = lerp(L0.cy, MID[1], L.t);
    const ix = lerp(cx - fullW / 2, intentHome[0], im);
    const iy = lerp(cy, intentHome[1], im);
    intent.style.transform = `translate(${ix}px, ${iy}px) translateY(-50%) scale(${lerp(1, 26 / 46, im)})`;
    intent.style.opacity = 1 - seg(p, 0.7, 0.76);
    caret.style.opacity = p > 0.2 ? 0 : '';

    const tt = time * 0.001;
    for (const f of FR) {
      const s = f.el.style;
      const float = [Math.sin(tt * 0.5 + f.phase) * 5, Math.cos(tt * 0.42 + f.phase * 1.3) * 4];
      const par = [pointer[0] * (8 + 10 * f.z), pointer[1] * (6 + 8 * f.z)];
      if (f.noise) {
        const out = seg(p, 0.16, 0.5);
        const x = f.x + (f.x - 720) * 0.05 * out + float[0] + par[0];
        const y = f.y + (f.y - 410) * 0.05 * out + float[1] + par[1];
        s.transform = `translate(${x - f.w / 2}px, ${y - f.hgt / 2}px) rotate(${f.r}deg) scale(${1 + 0.16 * f.z})`;
        s.opacity = 0.62 * (1 - out);
        s.filter = `blur(${(1.2 + 2 * f.z).toFixed(1)}px) saturate(.5)`;
        continue;
      }
      // 第一段：进了光，转正，摆到那句话四周；第二段：收进首页里它该在的位置
      const m1 = easeInOut(seg(p, f.t0, f.t0 + 0.2));
      const m2 = easeInOut(seg(p, 0.6 + f.k * 0.003, 0.74 + f.k * 0.003));
      const sx0 = f.x + (float[0] + par[0]) * (1 - m1);
      const sy0 = f.y + (float[1] + par[1]) * (1 - m1);
      const x = m2 > 0 ? lerp(f.mx, f.hx, m2) : lerp(sx0, f.mx, m1);
      const y = m2 > 0 ? lerp(f.my, f.hy, m2) : lerp(sy0, f.my, m1);
      const lit = Math.max(m1, clamp((insideDist(x, y, L) + 34) / 80));
      const sc = m2 > 0 ? lerp(0.96, f.hs, m2) : lerp(1 + 0.16 * f.z, 0.96, m1);
      s.transform = `translate(${x - f.w / 2}px, ${y - f.hgt / 2}px) rotate(${lerp(f.r, 0, m1)}deg) scale(${sc})`;
      s.opacity = lerp(0.8, 1, lit) * (1 - seg(p, 0.69 + f.k * 0.003, 0.77 + f.k * 0.003));
      const b = (1 - lit) * (0.5 + 1.5 * Math.abs(f.z));
      s.filter = lit > 0.98 ? 'none' : `blur(${b.toFixed(2)}px) saturate(${lerp(0.55, 1, lit).toFixed(2)}) brightness(${lerp(0.94, 1, lit).toFixed(3)})`;
      if (f.label) f.label.style.opacity = 1 - m2;
      if (!f.el.classList.contains('p02-person')) {
        const lift = lit * (1 - 0.6 * m1) * (1 - 0.6 * m2);
        s.boxShadow = `${(9 * lift).toFixed(1)}px ${(13 * lift + 1).toFixed(1)}px ${(8 + 22 * lift).toFixed(1)}px rgb(60 40 20 / ${(0.05 + 0.12 * lit).toFixed(3)})`;
      }
    }
    foot.style.opacity = seg(p, 0.92, 1);
  }

  // ---------- 启动 ----------
  function resize() {
    canvas.style.setProperty('--s', Math.min(stage.clientWidth / CW, stage.clientHeight / CH).toFixed(4));
  }
  resize();
  new ResizeObserver(resize).observe(stage);
  measure();
  if (document.fonts && document.fonts.ready) {
    void document.fonts.ready.then(() => {
      intentW = 0;
      measure();
    });
  }

  if (reduced()) {
    root.classList.add('is-static');
    stage.style.height = 'min(100vh, 62vw)';
    P = 1;
    typed = 0;
    render(0);
  } else {
    let visible = false;
    let raf = 0;
    const loop = (time) => {
      render(time);
      raf = visible ? requestAnimationFrame(loop) : 0;
    };
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !typingStart) typingStart = performance.now() + 250;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    }).observe(stage);
    scrollProgress(root, (p) => (P = p));
    stage.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      pointer = [((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2];
    });
    stage.addEventListener('pointerleave', () => (pointer = [0, 0]));
  }

  // ---------- 备选概念关键帧 ----------
  const alts = document.getElementById('p02-alts');
  if (alts) {
    const fr = (inner) => `<svg viewBox="0 0 200 120" fill="none" aria-hidden="true">${inner}</svg>`;
    const pencil = 'stroke="#8a8479" stroke-width="1.2" stroke-linecap="round" stroke-dasharray="1 0"';
    const B = [
      fr(`<path d="M30 22c40-2 100-3 142 0 2 26 1 52 0 78-46 2-98 2-142 0-2-26-1-52 0-78z" ${pencil}/><path d="M72 58h56" stroke="#1e1d1b" stroke-width="1.6" stroke-linecap="round"/>`),
      fr(`<path d="M30 22c40-2 100-3 142 0 2 26 1 52 0 78-46 2-98 2-142 0-2-26-1-52 0-78z" ${pencil}/><path d="M44 34h70M44 52h112M44 66h112M44 80h112M130 34h28" ${pencil}/><rect x="44" y="46" width="112" height="11" rx="3" fill="#fff" stroke="#d8d5ce"/><circle cx="150" cy="34" r="4" fill="#ea9260"/>`),
      fr(`<rect x="30" y="22" width="142" height="78" rx="7" fill="#fff" stroke="#d8d5ce"/><rect x="44" y="30" width="78" height="12" rx="3" fill="#ecc7a4"/><rect x="44" y="48" width="112" height="10" rx="3" fill="#f3f1ec"/><rect x="44" y="62" width="112" height="10" rx="3" fill="#f3f1ec"/><rect x="44" y="76" width="112" height="10" rx="3" fill="#f3f1ec"/>`),
    ];
    const C = [
      fr(`<rect x="46" y="20" width="70" height="12" rx="6" fill="#ebe8e1"/><rect x="84" y="38" width="70" height="12" rx="6" fill="#ebe8e1"/><rect x="46" y="58" width="96" height="16" rx="8" fill="#fff" stroke="#ea9260"/><rect x="84" y="82" width="70" height="12" rx="6" fill="#ebe8e1"/>`),
      fr(`<rect x="46" y="16" width="70" height="8" rx="4" fill="#ebe8e1" opacity=".5"/><rect x="34" y="32" width="132" height="62" rx="10" fill="#fff" stroke="#ea9260"/><rect x="46" y="42" width="60" height="8" rx="3" fill="#ecc7a4"/><rect x="46" y="56" width="108" height="7" rx="3" fill="#f3f1ec"/><rect x="46" y="68" width="108" height="7" rx="3" fill="#f3f1ec"/><rect x="84" y="100" width="70" height="8" rx="4" fill="#ebe8e1" opacity=".5"/>`),
      fr(`<rect x="22" y="14" width="156" height="92" rx="8" fill="#fff" stroke="#d8d5ce"/><rect x="36" y="24" width="80" height="12" rx="3" fill="#ecc7a4"/><rect x="36" y="44" width="128" height="10" rx="3" fill="#f3f1ec"/><rect x="36" y="58" width="128" height="10" rx="3" fill="#f3f1ec"/><rect x="36" y="72" width="128" height="10" rx="3" fill="#f3f1ec"/>`),
    ];
    alts.append(
      h('div.p02-alt', h('h4', '备选 B · 起稿'), h('p', '先是一张铅笔线稿，资料落进各自的格子，线稿一处处变成真界面。呼应「先起稿，再一遍遍修改」，但线条多，气质偏设计工具。'), h('div.strip', { html: B.join('') })),
      h('div.p02-alt', h('h4', '备选 C · 一句话长成工作台'), h('p', '镜头推进群里那句「先做一版吧」，气泡撑开成窗口。最贴演讲稿，但和下一章「从群聊到工作」的开头撞在一起。'), h('div.strip', { html: C.join('') })),
      h('div.p02-alt', h('h4', '为什么推荐「一方日光」'), h('p', '首屏是天空，这一屏是落进屋里的光，再往后是桌上的工作台，从天到人的尺度一路顺下来。画面里没有轨道、连线和发光的核，任何一帧停下来都是一张静物。')),
    );
  }
})();
