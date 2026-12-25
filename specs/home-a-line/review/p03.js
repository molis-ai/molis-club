// 03 · 插件 Builder 旗舰案例「定制礼盒台」小样。
// 一句抱怨 → 三位 UI Agent 各自长出看得见的部件（盒子 / 物料架 / 账）→ 合上成可玩的成品。
// 全部为示例数据。
(function () {
  'use strict';
  const mount = document.querySelector('#p03 .rv-fit');
  if (!mount || !window.RV) return;
  const { h, avatar, yuan, reduced, clamp, easeOut } = RV;

  /* ================= 数据 ================= */
  const BOX_COST = 8.6; // 盒与内托
  const BOX_G = 110;
  const BUDGET = 150; // 客户每盒预算
  const LINE = 0.2; // 你定的毛利线
  const COLS = 6;
  const ROWS = 4;
  const KG_MAX = 1400; // 重量条的满刻度
  const DISCOUNT = { 200: 1, 300: 0.97, 500: 0.93 };
  const QTY_WORD = { 200: '两百盒', 300: '三百盒', 500: '五百盒' };
  const DEFAULT_BOX = ['sun', 'wash', 'bean', 'honey', 'card'];

  const ITEMS = [
    { id: 'sun', name: '挂耳 · 日晒', short: '挂耳日晒', spec: '5 包', price: 16, g: 60, w: 2, hh: 1, stock: 2400, unit: '份', lead: 0, src: '烘焙成本表.xlsx', c: '--rose', icon: 'drip' },
    { id: 'wash', name: '挂耳 · 水洗', short: '挂耳水洗', spec: '5 包', price: 15, g: 60, w: 2, hh: 1, stock: 2400, unit: '份', lead: 0, src: '烘焙成本表.xlsx', c: '--blue', icon: 'drip' },
    { id: 'bean', name: '咖啡豆 200 g', short: '咖啡豆', price: 38, g: 215, w: 2, hh: 2, stock: 260, unit: '袋', lead: 3, why: '现烘', src: '烘焙成本表.xlsx', c: '--accent', icon: 'bean' },
    { id: 'cup', name: '陶杯', short: '陶杯', price: 22, g: 380, w: 2, hh: 2, stock: 140, unit: '只', lead: 12, why: '陶坊补货', src: '报价单_陶坊.pdf', c: '--ink', icon: 'cup' },
    { id: 'filter', name: '折叠滤杯', short: '折叠滤杯', price: 14.5, g: 86, w: 2, hh: 1, stock: 600, unit: '只', lead: 7, why: '滤杯厂补货', src: '报价单_滤杯厂.pdf', c: '--sage', icon: 'filter' },
    { id: 'honey', name: '桂花蜂蜜', short: '桂花蜂蜜', price: 18, g: 180, w: 1, hh: 2, stock: 300, unit: '瓶', lead: 10, why: '蜂场补货', src: '报价单_蜂场.pdf', c: '--gold', icon: 'honey' },
    { id: 'cookie', name: '手工曲奇', short: '手工曲奇', price: 12, g: 120, w: 2, hh: 1, stock: null, stockText: '现做', unit: '罐', lead: 2, always: true, why: '现做', src: '库存表.xlsx', c: '--gold', icon: 'cookie' },
    { id: 'card', name: '明信片套组', short: '明信片', price: 3.2, g: 18, w: 1, hh: 1, stock: 1000, unit: '套', lead: 0, src: '印厂报价.pdf', c: '--blue', icon: 'card' },
    { id: 'band', name: '定制腰封', short: '定制腰封', spec: '客户 Logo', price: 2.6, g: 12, w: 0, hh: 0, stock: null, stockText: '起订 100', unit: '条', lead: 5, always: true, why: '印刷', src: '印厂报价.pdf', c: '--gold', icon: 'band' },
  ];
  const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  /** 装箱顺序：先大后小，位置才稳定 */
  const PACK = ['bean', 'cup', 'sun', 'wash', 'filter', 'cookie', 'honey', 'card'];

  /** Agent 02 逐份读的文件，以及读完长出的物料 */
  const FILES = [
    { f: '烘焙成本表.xlsx', ids: ['sun', 'wash', 'bean'], say: '两款挂耳和咖啡豆的成本' },
    { f: '报价单_陶坊.pdf', ids: ['cup'], say: '陶杯 ¥22 · 380 g' },
    { f: '报价单_滤杯厂.pdf', ids: ['filter'], say: '折叠滤杯 ¥14.5 · 86 g' },
    { f: '报价单_蜂场.pdf', ids: ['honey'], say: '桂花蜂蜜 ¥18 · 180 g' },
    { f: '库存表.xlsx', ids: ['cookie'], stock: true, say: '每件物料的库存和补货天数' },
    { f: '印厂报价.pdf', ids: ['card', 'band'], say: '明信片 ¥3.2，定制腰封 ¥2.6' },
    { f: '快递协议价.xlsx', ids: [], rate: true, say: '1 kg 内 ¥6，超过 ¥10，交给 Agent 03' },
  ];

  const AGENTS = [
    { no: '01', name: '盒子', ac: '--accent', done: '盒子能放、能拿，会自己排布' },
    { no: '02', name: '物料架', ac: '--blue', done: '9 件物料上架，每个数都带着出处' },
    { no: '03', name: '账', ac: '--sage', done: '成本、毛利、运费、发货日，跟着盒子变' },
  ];

  /* ================= 小插画（48 × 48） ================= */
  const ICONS = {
    drip:
      '<rect class="f" x="9.5" y="10.5" width="29" height="27" rx="3.5"/>' +
      '<path class="s" d="M9.5 16.5h29" stroke-dasharray="1.5 2.6"/>' +
      '<ellipse class="d" cx="24" cy="27.5" rx="4.6" ry="6" transform="rotate(-28 24 27.5)"/>' +
      '<path class="s" d="M21.7 31.6c2.3-1.7 2.5-6.2 4.7-8.2"/>',
    bean:
      '<path class="f" d="M14 11.5h20l2.5 6v19a2.5 2.5 0 0 1-2.5 2.5H14a2.5 2.5 0 0 1-2.5-2.5v-19z"/>' +
      '<path class="s" d="M11.5 17.5h25"/>' +
      '<rect class="w" x="17.5" y="23" width="13" height="10" rx="2"/>' +
      '<path class="s" d="M21 28h6"/>',
    cup:
      '<path class="s" d="M35 19.6c4.6-.4 7 1.6 7 4.4s-2.4 4.8-7 4.4"/>' +
      '<circle class="f" cx="22.5" cy="24" r="13.5"/>' +
      '<circle class="d" cx="22.5" cy="24" r="9.3"/>',
    filter:
      '<path class="f" d="M8.5 14.5h31L31.5 35h-15z"/>' +
      '<path class="s" d="M16 14.5 20 35M24 14.5V35M32 14.5 28 35"/>' +
      '<path class="s" d="M19.5 39h9"/>',
    honey:
      '<rect class="d" x="15.5" y="8.5" width="17" height="6.5" rx="2"/>' +
      '<path class="f" d="M14.5 17.5h19a3 3 0 0 1 3 3V36a4 4 0 0 1-4 4h-17a4 4 0 0 1-4-4V20.5a3 3 0 0 1 3-3z"/>' +
      '<path class="w" d="M24 23.4l4.6 2.6v5.3L24 33.9l-4.6-2.6V26z"/>',
    cookie:
      '<circle class="f" cx="24" cy="24" r="15.5"/>' +
      '<circle class="d" cx="18.4" cy="19.4" r="5.2"/>' +
      '<circle class="d" cx="29.6" cy="21" r="5.2"/>' +
      '<circle class="d" cx="23.4" cy="30.6" r="5.2"/>',
    card:
      '<rect class="w" x="10" y="12.5" width="26" height="18" rx="2.5" transform="rotate(-7 23 21.5)"/>' +
      '<g transform="rotate(4 25 26.5)"><rect class="f" x="12" y="17.5" width="26" height="18" rx="2.5"/>' +
      '<rect class="d" x="30.5" y="20.5" width="4.5" height="5.5" rx="1"/>' +
      '<path class="s" d="M16 27.5h9M16 31h6"/></g>',
    band:
      '<rect class="s" x="10.5" y="9.5" width="27" height="29" rx="4" stroke-dasharray="2 3"/>' +
      '<rect class="f" x="5.5" y="18" width="37" height="12" rx="2"/>' +
      '<circle class="w" cx="24" cy="24" r="3"/>',
  };
  const icon = (it) =>
    h('span.p03-ic', {
      style: `--c: var(${it.c})`,
      html: `<svg viewBox="0 0 48 48" aria-hidden="true">${ICONS[it.icon]}</svg>`,
    });
  const svg = (body, vb = '0 0 16 16') =>
    `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const SVG_FILE = svg('<path d="M4 2.5h5l3 3v8H4z"/><path d="M9 2.5v3h3"/>');
  const SVG_BOX = svg('<path d="M2.5 5.5 8 3l5.5 2.5v5.5L8 13.5 2.5 11z"/><path d="M2.5 5.5 8 8l5.5-2.5M8 8v5.5"/>');
  const SVG_REPLAY = svg('<path d="M3 8a5 5 0 1 0 1.6-3.7"/><path d="M3 2.8v2.6h2.6"/>');
  const SVG_GLYPH =
    '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="1.75"/><circle cx="12" cy="12" r="2.8" fill="currentColor" opacity=".78"/></svg>';

  /* ================= 状态与计算 ================= */
  const state = {
    box: new Set(DEFAULT_BOX),
    qty: 200,
    quoted: false,
    stockKnown: true,
    rateKnown: true,
  };
  let prev = null;

  function calc(box, qty) {
    const list = ITEMS.filter((i) => box.has(i.id));
    const cost = list.reduce((s, i) => s + i.price, BOX_COST) * DISCOUNT[qty];
    const weight = list.reduce((s, i) => s + i.g, BOX_G);
    const ship = weight <= 1000 ? 6 : 10;
    const unit = BUDGET - cost - ship;
    let late = null;
    for (const item of list) {
      const short = item.stock != null && item.stock < qty ? qty - item.stock : 0;
      if (!item.lead || (!item.always && !short)) continue;
      if (!late || item.lead > late.item.lead || (item.lead === late.item.lead && short && !late.short)) {
        late = { item, short };
      }
    }
    const d = new Date(2026, 9, 17 + (late ? late.item.lead : 0));
    return {
      list,
      qty,
      cost,
      weight,
      ship,
      unit,
      margin: unit / BUDGET,
      late,
      md: `${d.getMonth() + 1}/${d.getDate()}`,
      wk: '周' + '日一二三四五六'[d.getDay()],
      thisWeek: d.getTime() <= new Date(2026, 9, 18).getTime(),
      cells: list.reduce((s, i) => s + i.w * i.hh, 0),
    };
  }

  /** 首次适应装箱：返回 id → {col,row}，放不下返回 null */
  function pack(box) {
    const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
    const pos = new Map();
    for (const id of PACK) {
      if (!box.has(id)) continue;
      const it = byId[id];
      let placed = false;
      for (let r = 0; r <= ROWS - it.hh && !placed; r++) {
        for (let c = 0; c <= COLS - it.w && !placed; c++) {
          let ok = true;
          for (let y = 0; y < it.hh && ok; y++) {
            for (let x = 0; x < it.w; x++) {
              if (grid[r + y][c + x]) {
                ok = false;
                break;
              }
            }
          }
          if (!ok) continue;
          for (let y = 0; y < it.hh; y++) for (let x = 0; x < it.w; x++) grid[r + y][c + x] = true;
          pos.set(id, { col: c, row: r });
          placed = true;
        }
      }
      if (!placed) return null;
    }
    return pos;
  }

  const pct = (m) => (m < 0 ? '−' : '') + Math.abs(m * 100).toFixed(1) + '%';
  const money1 = (v) => '¥' + v.toFixed(1);
  const whenText = (c) => (c.thisWeek ? '这周就能发' : `${c.md} 能发`);

  function whyText(c) {
    if (!c.late) return '盒内物料库存都够';
    const { item, short } = c.late;
    if (short) return `${item.short}缺 ${short} ${item.unit}，${item.why} ${item.lead} 天`;
    return `${item.short}${item.why}，要 ${item.lead} 天`;
  }

  /** AI 的那句话：随状态变，必要时带一个能直接执行的动作 */
  function sayFor(c) {
    const has = (id) => state.box.has(id);
    const qtyWord = QTY_WORD[c.qty];
    const low = c.margin < LINE;
    const swapCup = {
      label: '换成折叠滤杯',
      run() {
        state.box.delete('cup');
        state.box.add('filter');
      },
    };
    if (state.quoted) {
      return { text: `报价单已生成：${c.list.length} 件物料，${c.qty} 盒，${c.md} 发货。放进了项目资料。` };
    }
    if (!c.list.length) return { text: '盒子还是空的。' };

    if (c.weight > 1000 && has('cup')) {
      if (!has('filter')) {
        const alt = calc(new Set([...state.box].filter((id) => id !== 'cup').concat('filter')), c.qty);
        return {
          text: `陶杯让这盒过了 1 kg，运费从 ¥6 跳到 ¥10；库存也只有 140 只，${qtyWord}要等陶坊补货 12 天。换成折叠滤杯，能回到 1 kg 内，${whenText(alt)}。`,
          action: swapCup,
        };
      }
      const alt = calc(new Set([...state.box].filter((id) => id !== 'cup')), c.qty);
      return {
        text: `陶杯和折叠滤杯都在盒里，这盒 ${c.weight.toLocaleString('en-US')} g，过了 1 kg。拿掉陶杯，运费回到 ¥6，${whenText(alt)}。`,
        action: {
          label: '拿掉陶杯',
          run() {
            state.box.delete('cup');
          },
        },
      };
    }

    const lowTail = low ? `毛利 ${pct(c.margin)}，低于你定的 20%。` : '';
    if (c.late && c.late.short) {
      const { item, short } = c.late;
      if (item.id === 'cup') {
        if (!has('filter')) {
          const alt = calc(new Set([...state.box].filter((id) => id !== 'cup').concat('filter')), c.qty);
          return {
            text: `陶杯库存 140 只，${qtyWord}缺 ${short} 只，等陶坊补货 12 天，${c.md} 才能发。换成折叠滤杯，${whenText(alt)}。`,
            action: swapCup,
          };
        }
        return { text: `陶杯库存 140 只，${qtyWord}缺 ${short} 只，等陶坊补货 12 天，${c.md} 才能发。${lowTail}` };
      }
      return {
        text: `${item.short}库存 ${item.stock} ${item.unit}，${qtyWord}缺 ${short} ${item.unit}，${item.why} ${item.lead} 天，最早 ${c.md} 发。${lowTail}`,
      };
    }

    if (low) {
      const gap = c.cost + c.ship - BUDGET * (1 - LINE);
      const tier = [300, 500].find((q) => q > c.qty && calc(state.box, q).margin >= LINE);
      return {
        text:
          `每盒成本 ${money1(c.cost)}，毛利 ${pct(c.margin)}，离你定的 20% 每盒还差 ${money1(gap)}。` +
          (tier ? `${QTY_WORD[tier]}的阶梯价能补上；` : '') +
          '少放一件，或者和客户再谈预算，你来定。',
      };
    }

    return {
      text:
        `每盒成本 ${money1(c.cost)}，毛利 ${pct(c.margin)}，${c.md} 能发。` +
        (c.late ? `${whyText(c)}。` : ''),
      action: {
        label: '出报价单',
        quote: true,
        run() {
          state.quoted = true;
        },
      },
    };
  }

  /* ================= DOM：左栏对话 ================= */
  const reply = h(
    'div.p03-msg.p03-reply',
    h('span.p03-glyph', { html: SVG_GLYPH }),
    h('p', '读了四家供应商的报价单、烘焙成本表、快递协议价和库存表，一共 7 份。分给三位 UI Agent 同时做，你可以边看边改。'),
  );
  const agentEls = AGENTS.map((a) => {
    const line = h('div.p03-ag-line', { 'aria-live': 'off' });
    const card = h(
      'div.p03-ag',
      { style: `--ac: var(${a.ac})` },
      h('div.p03-ag-h', h('i'), h('b', 'Agent ' + a.no), h('span', a.name)),
      h('span.p03-ag-st'),
      line,
    );
    return { card, line };
  });
  const agentsWrap = h('div.p03-agents', agentEls.map((a) => a.card));
  const installed = h('div.p03-installed', h('i'), '已装进工作台 · 你、同事和 AI 都能用');
  const replayBtn = h(
    'button.p03-replay',
    { type: 'button', onclick: () => play() },
    h('span', { html: SVG_REPLAY, style: 'display:inline-flex' }),
    '重播搭建',
  );
  const chat = h(
    'div.p03-chat',
    h(
      'div.p03-msg',
      avatar('me', 26),
      h(
        'p.p03-bubble',
        '又来一家公司要订礼盒，两百盒，每盒预算一百五。每来一单我都得翻报价单重算一遍。帮我做个能直接往盒子里放东西、放完就知道多少钱的工具。',
      ),
    ),
    reply,
    agentsWrap,
    installed,
    replayBtn,
  );

  function setAgent(i, parts, mode) {
    const a = agentEls[i];
    a.card.classList.toggle('is-run', mode === 'run');
    a.card.classList.toggle('is-done', mode === 'done');
    a.line.replaceChildren(
      ...[].concat(parts).map((p) => (typeof p === 'string' ? document.createTextNode(p) : h('span.p03-fn', p.f))),
    );
    a.line.classList.remove('is-tick');
    void a.line.offsetWidth;
    a.line.classList.add('is-tick');
  }

  /* ================= DOM：物料架 ================= */
  const fileName = h('span');
  const file = h('span.p03-file', h('span', { html: SVG_FILE, style: 'display:inline-flex' }), fileName);
  const reader = h('div.p03-reader', file);
  const rows = new Map();
  for (const it of ITEMS) {
    const stock = h('span.p03-stock.num');
    const el = h(
      'button.p03-row',
      {
        type: 'button',
        style: `--c: var(${it.c})`,
        'aria-pressed': 'false',
        title: `${it.name}${it.spec ? '（' + it.spec + '）' : ''} · 出处 ${it.src}`,
        onclick: () => toggle(it.id),
      },
      h('span.p03-thumb', icon(it)),
      h(
        'span.p03-row-t',
        h('span.p03-row-l', h('span.p03-name', it.name), stock),
        h(
          'span.p03-row-l',
          h('span.p03-meta.num', `¥${it.price.toFixed(1)} · ${it.g} g`),
          h('span.p03-src', it.src),
        ),
      ),
    );
    rows.set(it.id, { el, stock });
  }
  const shelf = h(
    'div.p03-region.p03-shelf',
    { style: '--ac: var(--blue)' },
    h('span.p03-badge', h('i'), 'Agent 02 · 物料架'),
    reader,
    h('div.p03-items', [...rows.values()].map((r) => r.el)),
  );

  /* ================= DOM：盒子 ================= */
  const cells = Array.from({ length: COLS * ROWS }, (_, i) => h('i.p03-cell', { style: `--i: ${i}` }));
  const band = h('div.p03-band', h('i'), '客户 LOGO');
  const tray = h('div.p03-tray', h('div.p03-cells', cells), band);
  const box = h('div.p03-box', tray);
  const sketch = h('div', {
    html:
      '<svg class="p03-sketch" viewBox="0 0 392 268" aria-hidden="true">' +
      '<rect class="a" x="1" y="1" width="390" height="266" rx="21.5" pathLength="1"/>' +
      '<rect class="b" x="10.5" y="10.5" width="371" height="247" rx="14" pathLength="1"/></svg>',
  }).firstChild;
  const boxwrap = h('div.p03-boxwrap', box, sketch);
  const capCount = h('span.num');
  const capNote = h('em');
  const sayText = h('p');
  const sayBody = h('div.p03-say-body', { 'aria-live': 'polite' }, sayText);
  const say = h('div.p03-say', h('span.p03-glyph', { html: SVG_GLYPH }), sayBody);
  const mid = h(
    'div.p03-region.p03-mid',
    { style: '--ac: var(--accent)' },
    h('span.p03-badge', h('i'), 'Agent 01 · 盒子'),
    boxwrap,
    h('div.p03-boxcap', capCount, capNote),
    say,
  );
  const blocks = new Map();

  function makeBlock(it) {
    return h(
      'button.p03-blk',
      {
        type: 'button',
        style: `--c: var(${it.c}); --w: ${it.w}; --hh: ${it.hh}`,
        'data-shape': `${it.w}x${it.hh}`,
        title: `${it.name} · ¥${it.price.toFixed(1)} · ${it.g} g · 出处 ${it.src}`,
        'aria-label': `从盒里拿出${it.name}`,
        onclick: () => toggle(it.id),
      },
      icon(it),
      h('span', it.short),
    );
  }

  /* ================= DOM：账 ================= */
  const L = {};
  const lrow = (label, src, ...body) => {
    const srcEl = h('span.p03-lsrc', src);
    const row = h('div.p03-lr', h('div.p03-lh', h('span.p03-lk', label), srcEl), h('div.p03-lbody', body));
    row._src = srcEl;
    return row;
  };
  const segs = new Map();
  for (const it of ITEMS) segs.set(it.id, h('i', { style: `--c: var(${it.c})` }));
  const segBox = h('i', { style: '--c: var(--ink)', title: `盒与内托 ¥${BOX_COST}` });

  L.cost = h('b.p03-big.num');
  L.costRow = lrow('每盒成本', '报价单 · 成本表', L.cost, h('div.p03-mix', [...segs.values()], segBox));

  L.margin = h('span.p03-val.num');
  L.gauge = h('i');
  L.marginRow = lrow(
    '毛利',
    '客户预算 ¥150',
    L.margin,
    h('div.p03-track', L.gauge, h('u', { style: `left: ${(LINE / 0.6) * 100}%` })),
    h('span.p03-flag', '低于你定的 20% 毛利线'),
  );

  L.weight = h('span.p03-val.num');
  L.wfill = h('i');
  L.tick = h('u.p03-tick', { style: `left: ${(1000 / KG_MAX) * 100}%` }, h('span', '1 kg'));
  L.shipText = h('span.num');
  L.shipNote = h('small');
  L.chip = h('span.p03-chip', L.shipText, L.shipNote);
  L.weightRow = lrow(
    '重量',
    '快递协议价.xlsx',
    h('div.p03-wline', L.weight, L.chip),
    h('div.p03-track.p03-weight-pad', L.wfill, L.tick),
  );

  L.date = h('span.num');
  L.wk = h('small');
  L.dateVal = h('span.p03-val', L.date, L.wk);
  L.why = h('span.p03-why');
  L.dateRow = lrow('最早发货', '库存表.xlsx', L.dateVal, L.why);

  L.qtyBtns = [200, 300, 500].map((q) =>
    h('button.num', { type: 'button', 'aria-pressed': 'false', onclick: () => setQty(q) }, String(q)),
  );
  L.total = h('b.num');
  L.profit = h('b.num');
  L.qtyRow = lrow(
    '盒数',
    '',
    h('div.p03-seg', { role: 'group', 'aria-label': '盒数' }, L.qtyBtns),
    h('div.p03-tot', h('div', h('span', '总价'), L.total), h('div', h('span', '这一单毛利'), L.profit)),
  );
  L.rows = [L.costRow, L.marginRow, L.weightRow, L.dateRow, L.qtyRow];
  const ledger = h(
    'div.p03-region.p03-ledger',
    { style: '--ac: var(--sage)' },
    h('span.p03-badge', h('i'), 'Agent 03 · 账'),
    L.rows,
  );

  /* ================= 组装 ================= */
  const canvas = h(
    'div.p03-canvas',
    h(
      'div.p03-bar',
      h('span.p03-bar-ic', { html: SVG_BOX }),
      h('b', '定制礼盒台'),
      h('span.p03-bar-meta', '设计公司年礼 · 每盒预算 ¥150'),
      h(
        'span.p03-bar-files',
        { title: FILES.map((f) => f.f).join('\n') },
        h('span', { html: SVG_FILE, style: 'display:inline-flex' }),
        `读过 ${FILES.length} 份文件`,
      ),
    ),
    h('div.p03-cols', shelf, mid, ledger),
  );
  mount.append(
    h(
      'div.wb',
      h(
        'div.wb-top',
        h('span.wb-dots', h('i'), h('i'), h('i')),
        h('span.wb-tab', '项目首页'),
        h('span.wb-tab', '团队群'),
        h('span.wb-tab.on', '插件创作台'),
      ),
      h('div.wb-body', h('div.p03-root', chat, canvas)),
      h(
        'div.wb-dock',
        h('span.wb-composer', '发消息，@ 角色或材料，/ 命令'),
      ),
    ),
  );

  /* ================= 渲染 ================= */
  function num(el, to, fmt, instant) {
    const from = el._cur == null ? to : el._cur;
    cancelAnimationFrame(el._raf);
    if (instant || reduced() || from === to) {
      el._cur = to;
      el.textContent = fmt(to);
      return;
    }
    const t0 = performance.now();
    const step = (now) => {
      const t = clamp((now - t0) / 650);
      el._cur = from + (to - from) * easeOut(t);
      el.textContent = fmt(el._cur);
      if (t < 1) el._raf = requestAnimationFrame(step);
      else el._cur = to;
    };
    el._raf = requestAnimationFrame(step);
  }
  function retrigger(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }
  function setText(el, text, animate) {
    if (el.textContent === text) return;
    el.textContent = text;
    if (animate) retrigger(el, 'p03-swap');
  }

  function renderShelf(c) {
    for (const it of ITEMS) {
      const r = rows.get(it.id);
      const on = state.box.has(it.id);
      r.el.classList.toggle('is-on', on);
      r.el.setAttribute('aria-pressed', String(on));
      let text = '—';
      let short = false;
      if (state.stockKnown) {
        if (it.stock == null) text = it.stockText;
        else if (on && it.stock < c.qty) {
          text = `库存 ${it.stock} · 缺 ${c.qty - it.stock}`;
          short = true;
        } else text = `库存 ${it.stock.toLocaleString('en-US')}`;
      }
      r.stock.textContent = text;
      r.stock.classList.toggle('is-short', short);
    }
  }

  function renderBox(c, animate) {
    const pos = pack(state.box) || new Map();
    for (const [id, el] of Array.from(blocks)) {
      if (pos.has(id)) continue;
      blocks.delete(id);
      el.classList.add('is-out');
      el.disabled = true;
      setTimeout(() => el.remove(), animate ? 300 : 0);
    }
    for (const [id, p] of pos) {
      let el = blocks.get(id);
      const fresh = !el;
      if (fresh) {
        el = makeBlock(byId[id]);
        blocks.set(id, el);
        if (animate) {
          el.classList.add('is-drop');
          el.addEventListener('animationend', () => el.classList.remove('is-drop'), { once: true });
        }
      }
      el.style.setProperty('--col', p.col);
      el.style.setProperty('--row', p.row);
      if (fresh) tray.insertBefore(el, band);
    }
    band.classList.toggle('is-on', state.box.has('band'));
    capCount.textContent = `盒内 ${c.cells} / ${COLS * ROWS} 格`;
  }

  function renderLedger(c, instant) {
    const moved = !!prev && !instant;
    num(L.cost, c.cost, money1, instant);
    for (const it of ITEMS) {
      const seg = segs.get(it.id);
      const on = state.box.has(it.id);
      seg.style.flexGrow = on ? it.price : 0;
      seg.title = `${it.name} ¥${it.price.toFixed(1)} · ${it.src}`;
    }
    segBox.style.flexGrow = BOX_COST;

    num(L.margin, c.margin, pct, instant);
    L.gauge.style.width = clamp(c.margin / 0.6) * 100 + '%';
    L.marginRow.classList.toggle('is-low', c.margin < LINE);

    num(L.weight, c.weight, (v) => Math.round(v).toLocaleString('en-US') + ' g', instant);
    L.wfill.style.width = clamp(c.weight / KG_MAX) * 100 + '%';
    L.weightRow.classList.toggle('is-over', c.weight > 1000);
    L.shipText.textContent = '运费 ¥' + c.ship;
    L.shipNote.textContent = c.ship === 6 ? '1 kg 内' : '超过 1 kg';
    if (moved && prev.ship !== c.ship) retrigger(L.chip, 'is-bump');

    L.date.textContent = c.md;
    L.wk.textContent = c.wk;
    setText(L.why, whyText(c), moved);
    if (moved && prev.md !== c.md) retrigger(L.dateVal, 'p03-swap');
    L.dateRow.classList.toggle('is-late', !!(c.late && c.late.short));

    for (const b of L.qtyBtns) b.setAttribute('aria-pressed', String(Number(b.textContent) === c.qty));
    L.qtyRow._src.textContent =
      c.qty === 200 ? '300 盒起 97 折' : c.qty === 300 ? '已按 97 折 · 500 盒起 93 折' : '已按 93 折';
    num(L.total, BUDGET * c.qty, (v) => yuan(Math.round(v)), instant);
    num(L.profit, c.unit * c.qty, (v) => (v < 0 ? '−' : '') + yuan(Math.abs(Math.round(v))), instant);
  }

  let sayKey = '';
  function renderSay(c, instant) {
    const s = sayFor(c);
    const key = s.text + '|' + (s.action ? s.action.label : '');
    if (key === sayKey) return;
    sayKey = key;
    sayText.textContent = s.text;
    const kids = [sayText];
    if (s.action) {
      kids.push(
        h(
          'button.btn',
          {
            type: 'button',
            onclick: () => {
              s.action.run();
              if (!s.action.quote) state.quoted = false;
              clearNote();
              update();
            },
          },
          s.action.label,
        ),
      );
    }
    sayBody.replaceChildren(...kids);
    if (!instant) retrigger(sayBody, 'is-swap');
  }

  function update(opts) {
    const instant = !!(opts && opts.instant);
    const c = calc(state.box, state.qty);
    renderShelf(c);
    renderBox(c, !instant);
    renderLedger(c, instant);
    renderSay(c, instant);
    prev = c;
  }

  /* ================= 操作 ================= */
  let noteTimer = 0;
  function clearNote() {
    clearTimeout(noteTimer);
    capNote.textContent = '';
  }
  function toggle(id) {
    const it = byId[id];
    if (state.box.has(id)) state.box.delete(id);
    else {
      if (it.w && !pack(new Set(state.box).add(id))) {
        retrigger(boxwrap, 'is-nudge');
        capNote.textContent = `${it.short}放不下了，先拿出一件`;
        clearTimeout(noteTimer);
        noteTimer = setTimeout(clearNote, 2600);
        return;
      }
      state.box.add(id);
    }
    state.quoted = false;
    clearNote();
    update();
  }
  function setQty(q) {
    if (state.qty === q) return;
    state.qty = q;
    state.quoted = false;
    update();
  }

  /* ================= 搭建过程 ================= */
  let timers = [];
  const at = (ms, fn) => timers.push(setTimeout(() => fn(), ms));
  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }
  const run = (i, parts) => setAgent(i, parts, 'run');
  const put = (id) => {
    state.box.add(id);
    update();
  };

  /** 回到搭建前：三块空轮廓 */
  function setIdle() {
    clearTimers();
    clearNote();
    state.box = new Set();
    state.qty = 200;
    state.quoted = false;
    state.stockKnown = false;
    state.rateKnown = false;
    prev = null;
    sayKey = '';
    canvas.classList.add('is-building', 'is-idle');
    for (const el of [reply, agentsWrap, installed, replayBtn, say]) el.classList.remove('is-in');
    agentEls.forEach((a) => {
      a.card.classList.remove('is-run', 'is-done');
      a.line.textContent = '';
    });
    rows.forEach((r) => r.el.classList.remove('is-in', 'is-fresh'));
    file.classList.remove('is-in', 'is-out');
    sketch.classList.remove('is-on', 'is-done');
    box.classList.add('is-ghost');
    cells.forEach((c) => c.classList.remove('is-in'));
    blocks.forEach((b) => b.remove());
    blocks.clear();
    L.rows.forEach((r) => r.classList.add('is-sk', 'is-skv'));
    L.tick.classList.remove('is-in');
    L.chip.classList.remove('is-in');
    update({ instant: true });
  }

  /** 直接到成品 */
  function finish() {
    clearTimers();
    clearNote();
    state.box = new Set(DEFAULT_BOX);
    state.qty = 200;
    state.quoted = false;
    state.stockKnown = true;
    state.rateKnown = true;
    prev = null;
    sayKey = '';
    canvas.classList.remove('is-building', 'is-idle');
    for (const el of [reply, agentsWrap, installed, replayBtn, say]) el.classList.add('is-in');
    AGENTS.forEach((a, i) => setAgent(i, a.done, 'done'));
    rows.forEach((r) => {
      r.el.classList.add('is-in');
      r.el.classList.remove('is-fresh');
    });
    file.classList.remove('is-in', 'is-out');
    sketch.classList.remove('is-on', 'is-done');
    box.classList.remove('is-ghost');
    cells.forEach((c) => c.classList.add('is-in'));
    blocks.forEach((b) => b.remove());
    blocks.clear();
    L.rows.forEach((r) => r.classList.remove('is-sk', 'is-skv'));
    L.tick.classList.add('is-in');
    L.chip.classList.add('is-in');
    update({ instant: true });
  }

  function play() {
    if (reduced()) return finish();
    setIdle();
    canvas.classList.remove('is-idle');
    at(250, () => reply.classList.add('is-in'));
    at(700, () => agentsWrap.classList.add('is-in'));

    // Agent 01 · 盒子：画轮廓 → 分格 → 试放并吸附 → 自动排布
    at(1000, () => {
      run(0, '画出礼盒的俯视轮廓');
      sketch.classList.add('is-on');
    });
    at(2550, () => {
      run(0, '照内托的尺寸分出 6 × 4 共 24 格');
      box.classList.remove('is-ghost');
      sketch.classList.add('is-done');
      cells.forEach((c) => c.classList.add('is-in'));
    });
    at(3750, () => {
      run(0, '放一包挂耳进去，吸附到格子上');
      put('sun');
    });
    at(4750, () => {
      run(0, '再放两件，看它自己排布');
      put('bean');
    });
    at(5350, () => put('wash'));
    at(6050, () => setAgent(0, AGENTS[0].done, 'done'));

    // Agent 02 · 物料架：一份份读文件，读完长出物料卡
    FILES.forEach((f, i) => {
      const t = 1000 + i * 760;
      at(t, () => {
        run(1, ['正在读 ', { f: f.f }, ' → ' + f.say]);
        fileName.textContent = f.f;
        file.classList.remove('is-out');
        retrigger(file, 'is-in');
      });
      at(t + 430, () => {
        if (f.stock) {
          state.stockKnown = true;
          run(2, '拿到库存，算出最早发货日');
          L.dateRow.classList.remove('is-skv');
          update();
        }
        if (f.rate) {
          state.rateKnown = true;
          run(2, '拿到快递协议价，画出 1 kg 这条线');
          L.tick.classList.add('is-in');
          L.chip.classList.add('is-in');
        }
      });
      f.ids.forEach((id, k) => {
        const r = rows.get(id);
        at(t + 430 + k * 110, () => r.el.classList.add('is-in', 'is-fresh'));
        at(t + 1400 + k * 110, () => r.el.classList.remove('is-fresh'));
      });
      at(t + 640, () => {
        file.classList.remove('is-in');
        file.classList.add('is-out');
      });
    });
    at(6300, () => setAgent(1, AGENTS[1].done, 'done'));

    // Agent 03 · 账：空量表 → 标签 → 接上盒子，数字从 0 滚起来
    at(1000, () => run(2, '搭出成本、毛利、重量、发货四只量表'));
    L.rows.forEach((r, i) => at(1500 + i * 220, () => r.classList.remove('is-sk')));
    at(2850, () => {
      run(2, '接上盒子，放一件算一次');
      for (const r of [L.costRow, L.marginRow, L.weightRow, L.qtyRow]) r.classList.remove('is-skv');
      for (const el of [L.cost, L.margin, L.weight, L.total, L.profit]) el._cur = 0;
      prev = null;
      renderLedger(calc(state.box, state.qty), false);
      prev = calc(state.box, state.qty);
    });
    at(6500, () => setAgent(2, AGENTS[2].done, 'done'));

    // 合上：轮廓溶掉，三块滑到一起，补齐这一单的默认内容
    at(6850, () => canvas.classList.remove('is-building'));
    at(7050, () => put('honey'));
    at(7250, () => put('card'));
    at(7600, () => {
      say.classList.add('is-in');
      installed.classList.add('is-in');
    });
    at(8100, () => replayBtn.classList.add('is-in'));
  }

  /* ================= 启动 ================= */
  if (reduced() || !('IntersectionObserver' in window)) {
    finish();
  } else {
    setIdle();
    const stage = document.getElementById('p03');
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        play();
      },
      { threshold: 0.4 },
    );
    io.observe(stage);
  }
})();
