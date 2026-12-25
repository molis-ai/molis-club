/* 01 项目首页与待办 · 小样。渲染进 #p01 .rv-fit（1280×760 逻辑画布）。
   故事：四人咖啡工作室，「秋季礼盒上市」，10/12 周一，10/24 周六开售。全部为示例数据。 */
(function () {
  const root = document.querySelector('#p01 .rv-fit');
  if (!root || !window.RV) return;
  const { h, avatar, yuan, clamp, reduced } = window.RV;

  /* ---------- 小工具 ---------- */
  const tpl = document.createElement('template');
  const frag = (html) => {
    tpl.innerHTML = html.trim();
    return tpl.content.firstChild;
  };
  /** reduced-motion 下不等，直接到结果 */
  const wait = (ms, fn) => {
    if (reduced()) fn();
    else setTimeout(() => fn(), ms);
  };

  const ICON = {
    home: 'M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z',
    chat: 'M5 6.5A1.5 1.5 0 0 1 6.5 5h11A1.5 1.5 0 0 1 19 6.5v8a1.5 1.5 0 0 1-1.5 1.5H11l-4 3v-3h-.5A1.5 1.5 0 0 1 5 14.5z',
    doc: 'M7 4h7l4 4v11a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM14 4v4h4M9 12.5h6M9 16h6',
    table:
      'M5 6a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zM5 10h14M5 14.5h14M10 5v14',
    cal: 'M5 7a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zM5 10.5h14M9 4v3.5M15 4v3.5',
    tag: 'M4.5 12.2V6A1.5 1.5 0 0 1 6 4.5h6.2a1.5 1.5 0 0 1 1.06.44l6 6a1.5 1.5 0 0 1 0 2.12l-6.2 6.2a1.5 1.5 0 0 1-2.12 0l-6-6a1.5 1.5 0 0 1-.44-1.06zM8.6 8.6h.01',
    swatch: 'M5 5h9v9H5zM10 10h9v9h-9z',
    box: 'M4.5 8.5 12 5l7.5 3.5v7L12 19l-7.5-3.5zM4.5 8.5 12 12l7.5-3.5M12 12v7',
    arrow: 'M5 12h14M13.5 6.5 19 12l-5.5 5.5',
    back: 'M19 12H5M10.5 6.5 5 12l5.5 5.5',
    check: 'M5.5 12.5 10 17l8.5-9.5',
    send: 'M20 4 10.5 13.5M20 4l-6 16-3.5-6.5L4 10z',
    user: 'M12 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5.5 19.5a6.5 6.5 0 0 1 13 0',
    folder:
      'M4.5 7A1.5 1.5 0 0 1 6 5.5h3.6l1.8 2H18A1.5 1.5 0 0 1 19.5 9v8a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 17z',
    grid: 'M5 5h5.5v5.5H5zM13.5 5H19v5.5h-5.5zM5 13.5h5.5V19H5zM13.5 13.5H19V19h-5.5z',
    spark: 'M12 4.5 13.6 10.4 19.5 12l-5.9 1.6L12 19.5l-1.6-5.9L4.5 12l5.9-1.6z',
    plus: 'M12 5.5v13M5.5 12h13',
    sidebar: 'M5 6a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zM9.5 5v14',
    clock: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 7.5V12l3 2',
    sides: 'M9 8 5 12l4 4M15 8l4 4-4 4',
  };
  /** 细线图标：任何尺寸下描边都是 1.5 逻辑像素 */
  const icon = (name, size = 16) =>
    frag(
      `<svg class="p01-ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${(36 / size).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[name]}"/></svg>`,
    );

  /* ---------- 数据与公式 ---------- */
  const COST = 58.4;
  const P_MIN = 98;
  const P_MAX = 168;
  const P_SUG = 128;
  const FLOOR = 0.35;
  const FIXED = 9800;
  const RIVALS = [
    [99, '电商白牌'],
    [105, '商超礼盒'],
    [108, '平台自营'],
    [118, '新锐线上品牌'],
    [126, '社区烘焙店'],
    [138, '精品连锁 · 轻享款'],
    [148, '精品连锁'],
    [158, '进口挂耳'],
    [168, '酒店联名款'],
  ];
  const net = (p) => 0.94 * p - 64.4;
  const qty = (p) => Math.round(520 * Math.exp(-0.018 * (p - 128)));
  const gain = (p) => qty(p) * net(p);
  /** 画曲线用：销量不取整，线才顺 */
  const gainSmooth = (p) => 520 * Math.exp(-0.018 * (p - 128)) * net(p);
  let PEAK = 0;
  for (let p = P_MIN; p <= P_MAX; p++) PEAK = Math.max(PEAK, gain(p));

  const PROOF = {
    A: {
      name: '米白',
      de: 1.8,
      flat: '#efe6d6',
      shot: '#eadfc7',
      shift: 4,
      note: '烫金偏右 0.8 mm',
      say: '颜色合格。烫金要请印厂往左挪 0.8 mm。',
      marks: [
        { x: 304, y: 148, r: 48, t: '烫金偏右 0.8 mm' },
        { x: 440, y: 240, r: 16, t: '底色 ΔE 1.8' },
      ],
    },
    B: {
      name: '燕麦',
      de: 1.1,
      flat: '#dccdb3',
      shot: '#d9c9ad',
      shift: 0,
      sug: true,
      note: '最接近设计稿',
      say: '三版里最接近设计稿，烫金对位也准。',
      marks: [{ x: 440, y: 240, r: 16, t: '底色 ΔE 1.1' }],
    },
    C: {
      name: '雾蓝',
      de: 4.6,
      flat: '#bfcad0',
      shot: '#a6b8c7',
      shift: 0,
      note: '底色偏冷，超出色差线 3.0',
      say: '底色偏冷，超出色差线。要用的话，得请印厂重新调墨。',
      marks: [{ x: 440, y: 240, r: 16, t: '底色偏冷 ΔE 4.6' }],
    },
  };
  const DE_LINE = 3.0;

  const STOCK = [
    [300, '稳'],
    [500, '建议'],
    [800, '冲'],
  ];
  const LAUNCH = new Date(2026, 9, 24);
  const RESTOCK_DAYS = 9;
  const dayStr = (d) => {
    const t = new Date(LAUNCH);
    t.setDate(t.getDate() + Math.round(d));
    return `${t.getMonth() + 1}/${t.getDate()}`;
  };
  /** 开售后销量前高后低：四周各占首月的 40 / 25 / 20 / 15%，之后每周约 10% */
  function sellDay(n, q) {
    const w = [0.4, 0.25, 0.2, 0.15];
    let cum = 0;
    for (let i = 0; i < 10; i++) {
      const wk = (w[i] ?? 0.1) * q;
      if (cum + wk >= n) return i * 7 + ((n - cum) / wk) * 7;
      cum += wk;
    }
    return 70;
  }

  const PEOPLE = { me: '我', lin: '林夏', zhou: '周远', su: '苏禾', chen: '陈默' };
  const who = (id) => h('span.p01-owner', avatar(id, 20), PEOPLE[id]);
  const agent = (name) => h('span.p01-owner', h('span.p01-agent', icon('spark', 12)), name);

  const PLUG = {
    price: { name: '定价', icon: 'tag' },
    proof: { name: '包装打样', icon: 'swatch' },
    stock: { name: '首批备货', icon: 'box' },
  };

  /* ---------- 状态 ---------- */
  const state = {
    view: 'home',
    tabs: [],
    price: { value: P_SUG, decided: false },
    proof: { pick: 'B', split: 0.5, decided: false },
    stock: { pick: 500, decided: false },
    inquiry: 'draft', // draft | editing | sent
    inquiryText: '陶杯想再补 200 只，同款同釉色。10/20 前能到的话，麻烦报个价。',
    resumed: false,
    flow: { presale: 'wait', art: 'wait' },
    flowRun: { presale: 0, art: 0 },
    fresh: [], // 刚定下、回首页时要演示变化的事
    lit: [],
  };
  const FLOW_OF = { price: 'presale', proof: 'art' };

  /* ---------- 外壳 ---------- */
  const tabsEl = h('div.p01-tabs');
  const body = h('div.wb-body');
  const deco = (name) => h('span.wb-round', { 'aria-hidden': 'true' }, icon(name, 15));
  root.append(
    h(
      'div.wb',
      h(
        'div.wb-top',
        h('span.wb-dots', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
        h('span.p01-topic', { 'aria-hidden': 'true' }, icon('sidebar', 15)),
        tabsEl,
      ),
      body,
      h(
        'div.wb-dock',
        deco('user'),
        deco('folder'),
        deco('grid'),
        h(
          'div.wb-composer',
          h('span.p01-agent', icon('spark', 12)),
          h('span', '发消息，@ 角色或材料，/ 命令'),
          h('span.p01-composer-r', { 'aria-hidden': 'true' }, icon('plus', 14)),
        ),
      ),
    ),
  );

  function tab(id, name, ic) {
    const on = state.view === id;
    return h(
      'button.wb-tab' + (on ? '.on' : ''),
      { type: 'button', 'aria-current': on ? 'page' : null, onclick: () => go(id) },
      icon(ic, 14),
      name,
    );
  }
  function drawTabs() {
    tabsEl.replaceChildren(
      tab('home', '项目首页', 'home'),
      h('span.wb-tab', icon('chat', 14), '团队群'),
      ...state.tabs.map((id) => tab(id, PLUG[id].name, PLUG[id].icon)),
    );
  }

  const VIEWS = { home: viewHome, price: viewPrice, proof: viewProof, stock: viewStock };
  function go(view) {
    if (view !== 'home' && !state.tabs.includes(view)) state.tabs.push(view);
    state.view = view;
    drawTabs();
    const el = VIEWS[view]();
    el.classList.add('p01-in');
    body.replaceChildren(el);
    if (view === 'home') settleHome();
  }
  function redrawHome() {
    if (state.view === 'home') body.replaceChildren(viewHome());
  }

  /** 回到首页后稍停一下，再让刚定下的那一行收起、下游的事动起来 */
  function settleHome() {
    if (!state.fresh.length) return;
    wait(620, () => {
      const ids = state.fresh;
      if (!ids.length) return;
      state.fresh = [];
      for (const id of ids) {
        const key = FLOW_OF[id];
        if (!key || state.flow[key] !== 'wait') continue;
        const run = ++state.flowRun[key];
        state.flow[key] = 'run';
        wait(1500, () => {
          if (state.flowRun[key] !== run) return;
          state.flow[key] = 'done';
          redrawHome();
        });
      }
      state.lit = ids;
      redrawHome();
      state.lit = [];
    });
  }

  function decide(id) {
    state[id].decided = true;
    if (!state.fresh.includes(id)) state.fresh.push(id);
  }
  function undo(id) {
    state[id].decided = false;
    state.fresh = state.fresh.filter((x) => x !== id);
    const key = FLOW_OF[id];
    if (key) {
      state.flowRun[key]++;
      state.flow[key] = 'wait';
    }
  }

  /** 定下之后接着发生的几件事，逐条打勾 */
  function stepList(list, animate) {
    const els = list.map((t) =>
      h('span.pill.p01-step' + (animate ? '' : '.is-ok'), h('i.p01-spin'), icon('check', 13), t),
    );
    if (animate) els.forEach((el, i) => wait(460 * (i + 1), () => el.classList.add('is-ok')));
    return h('div.p01-next', els);
  }
  const aiLine = (text) =>
    h('p.p01-ai', { 'aria-live': 'polite' }, h('span.p01-agent', icon('spark', 12)), h('span', text));
  const crumb = (name, src) =>
    h(
      'div.p01-crumb',
      h('button.p01-back', { type: 'button', onclick: () => go('home') }, icon('back', 15), '秋季礼盒上市'),
      h('span.p01-slash', '/'),
      h('span.p01-here', name),
      h('span.p01-src', src),
    );
  const homeBtn = () => h('button.btn', { type: 'button', onclick: () => go('home') }, '回项目首页');
  const redoBtn = (fn) => h('button.p01-redo', { type: 'button', onclick: fn }, '重新定');
  const settled = (text) => h('span.p01-settled', icon('check', 15), text);

  /* ================= 项目首页 ================= */
  function cover() {
    const leaf = 'M0-9c-5 3-6 7-4.4 11 .8 2 2.2 3 4.4 3.4 2.2-.4 3.6-1.4 4.4-3.4C6 7 5 3 0-9z';
    return h(
      'div.p01-cover',
      frag(`<svg class="p01-cover-art" viewBox="0 0 780 100" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
        <circle class="cv-sun" cx="540" cy="60" r="46"/>
        <path class="cv-hill-a" d="M236 100C320 62 410 48 516 64s176-10 264 4v32z"/>
        <path class="cv-hill-b" d="M350 100c74-24 156-24 236-15s132-3 194-3v18z"/>
        <path class="cv-table" d="M452 100c70-11 232-13 328-9v9z"/>
        <g transform="translate(610 45)">
          <ellipse class="cv-shadow" cx="44" cy="51" rx="58" ry="4.5"/>
          <rect class="cv-box" x="2" y="15" width="84" height="35" rx="2.5"/>
          <rect class="cv-lid" x="-2" y="6" width="92" height="13" rx="2.5"/>
          <rect class="cv-band" x="38" y="6" width="12" height="44"/>
          <path class="cv-leaf cv-l3" transform="translate(64 3) rotate(64)" d="${leaf}"/>
        </g>
        <g transform="translate(722 64)">
          <ellipse class="cv-shadow" cx="15" cy="32" rx="24" ry="3.5"/>
          <path class="cv-cup" d="M0 6h28v15a10 10 0 0 1-10 10h-8A10 10 0 0 1 0 21z"/>
          <path class="cv-cup-h" d="M28 10h4a5 5 0 0 1 0 10h-4"/>
          <path class="cv-steam" d="M9 1c-3-5 3-8 0-13M19 1c-3-5 3-8 0-13"/>
        </g>
        <path class="cv-leaf cv-l1" transform="translate(456 26) rotate(28)" d="${leaf}"/>
        <path class="cv-leaf cv-l2" transform="translate(586 18) rotate(-36) scale(.8)" d="${leaf}"/>
        <path class="cv-leaf cv-l3" transform="translate(388 58) rotate(112) scale(.7)" d="${leaf}"/>
        <path class="cv-leaf cv-l1" transform="translate(700 30) rotate(-12) scale(.62)" d="${leaf}"/>
      </svg>`),
      h(
        'div.p01-cover-t',
        h('span.p01-cover-m', '10/24 周六开售 · 还有 12 天'),
        h('h3.p01-cover-h', '秋季礼盒上市'),
      ),
    );
  }

  function thumbPrice() {
    const mx = 10 + ((state.price.value - P_MIN) / (P_MAX - P_MIN)) * 72;
    const dots = RIVALS.map(
      ([c]) => `<circle class="th-dot" cx="${(10 + ((c - P_MIN) / 70) * 72).toFixed(1)}" cy="32" r="1.5"/>`,
    ).join('');
    return frag(`<svg class="p01-th" width="92" height="44" viewBox="0 0 92 44" aria-hidden="true">
      <path class="th-area" d="M10 28C22 18 34 13 44 13s28 5 38 13v6H10z"/>
      <path class="th-curve" d="M10 28C22 18 34 13 44 13s28 5 38 13"/>
      <line class="th-axis" x1="8" x2="84" y1="32" y2="32"/>${dots}
      <line class="th-mark" x1="${mx}" x2="${mx}" y1="8" y2="32"/>
      <circle class="th-grip" cx="${mx}" cy="32" r="3.4"/>
    </svg>`);
  }
  function thumbProof() {
    const done = state.proof.decided;
    return h(
      'span.p01-th.p01-th-proof',
      { 'aria-hidden': 'true' },
      Object.entries(PROOF).map(([k, d]) =>
        h('i' + (done && state.proof.pick === k ? '.on' : ''), { style: `background:${d.shot}` }),
      ),
    );
  }
  function thumbStock() {
    return h(
      'span.p01-th.p01-th-stock',
      { 'aria-hidden': 'true' },
      STOCK.map(([n]) =>
        h('i' + (state.stock.pick === n ? '.on' : ''), { style: `height:${Math.round((n / 800) * 28)}px` }),
      ),
    );
  }

  const ITEMS = {
    price: {
      title: '定价',
      desc: '成本、竞品价和平台扣点都拉好了，建议 ¥128',
      owner: () => agent('数据 Agent'),
      thumb: thumbPrice,
      done: () => `定价 ¥${state.price.value} · 已写进预售页和成本表`,
    },
    proof: {
      title: '包装打样',
      desc: '印厂寄来三版实拍，已逐版对色',
      owner: () => who('lin'),
      thumb: thumbProof,
      done: () => `包装定 ${state.proof.pick} 版 · ${PROOF[state.proof.pick].name}`,
    },
    stock: {
      title: '首批备货',
      desc: '三档数量的现金和缺货风险已算好',
      owner: () => agent('数据 Agent'),
      thumb: thumbStock,
      done: () => `首批 ${state.stock.pick} 盒 · 占用 ${yuan(state.stock.pick * COST)}`,
    },
  };

  function itemRow(id) {
    const it = ITEMS[id];
    return h(
      'button.p01-item',
      { type: 'button', onclick: () => go(id) },
      h('span.p01-thumb', it.thumb()),
      h('span.p01-item-t', h('b', it.title), h('span', it.desc)),
      it.owner(),
      h('span.p01-go', icon('arrow', 15)),
    );
  }
  function doneRow(id) {
    return h(
      'button.p01-done' + (state.lit.includes(id) ? '.p01-fresh' : ''),
      { type: 'button', onclick: () => go(id) },
      h('span.p01-ok', icon('check', 14)),
      h('span', ITEMS[id].done()),
      h('span.p01-go', icon('arrow', 14)),
    );
  }

  function askCard() {
    if (state.inquiry === 'sent')
      return h(
        'div.p01-done.p01-sent',
        h('span.p01-ok', icon('check', 14)),
        h('span', '已发给陶坊 · 10:12'),
      );
    const editing = state.inquiry === 'editing';
    const quote = h(
      'p.p01-ask-q',
      editing ? { contenteditable: 'plaintext-only', spellcheck: 'false', 'aria-label': '询价正文' } : null,
      state.inquiryText,
    );
    const keep = () => {
      state.inquiryText = quote.textContent.trim() || state.inquiryText;
    };
    return h(
      'div.p01-ask' + (editing ? '.is-edit' : ''),
      h(
        'div.p01-ask-m',
        h('div.p01-ask-h', icon('send', 15), h('b', '给陶坊的补货询价'), h('span', '按上次的模板写好了')),
        quote,
      ),
      h(
        'div.p01-ask-b',
        h(
          'button.btn.p01-sm',
          {
            type: 'button',
            onclick: () => {
              keep();
              state.inquiry = 'sent';
              redrawHome();
            },
          },
          '发出',
        ),
        h(
          'button.btn.ghost.p01-sm',
          {
            type: 'button',
            onclick: () => {
              keep();
              state.inquiry = editing ? 'draft' : 'editing';
              redrawHome();
              if (!editing) body.querySelector('.p01-ask-q')?.focus();
            },
          },
          editing ? '改好了' : '改一句',
        ),
      ),
    );
  }

  function resumeRow() {
    return h(
      'div.p01-resume',
      h('span.p01-lab-in', '接着上次'),
      icon('doc', 15),
      h('span.p01-resume-t', '详情页 · 第三屏写到一半'),
      h('span.p01-resume-w', '昨天 18:40'),
      state.resumed
        ? h('span.pill.p01-opened', '已在文稿里打开')
        : h(
            'button.p01-resume-go',
            {
              type: 'button',
              'aria-label': '接着写详情页',
              onclick: () => {
                state.resumed = true;
                redrawHome();
              },
            },
            icon('arrow', 15),
          ),
    );
  }

  const mark = (st) =>
    st === 'done'
      ? h('span.p01-ok', icon('check', 13))
      : st === 'run'
        ? h('i.p01-spin')
        : h('i.p01-hold');
  function flowRows() {
    const v = state.price.value;
    const k = state.proof.pick;
    const rows = [
      ['presale', '预售页', agent('文案 Agent'), state.flow.presale, { wait: '等定价', run: `写入 ¥${v}，生成中`, done: `已更新 · ¥${v}` }],
      ['art', '详情页配图', agent('设计 Agent'), state.flow.art, { wait: '等包装定版', run: `换成 ${k} 版底色，渲染中`, done: `已更新 · ${k} 版底色` }],
      ['', '成本表', agent('数据 Agent'), 'done', { done: '7 份报价单已汇总' }],
      ['', '寄样名单', who('chen'), 'done', { done: '已确认 20 位' }],
    ];
    return rows.map(([key, name, owner, st, text]) =>
      h(
        'div.p01-flow-row.is-' + st + (key && state.lit.some((id) => FLOW_OF[id] === key) ? '.p01-fresh' : ''),
        mark(st),
        h('span.p01-flow-n', name),
        owner,
        h('span.p01-flow-s', text[st]),
      ),
    );
  }

  function side() {
    const list = [
      ['doc', '文稿'],
      ['table', '表格'],
      ['cal', '日历'],
      ['tag', '定价', 'price'],
      ['swatch', '打样', 'proof'],
      ['chat', '团队群'],
    ];
    return h(
      'aside.p01-side',
      h('div.p01-lab', '常用'),
      h(
        'div.p01-fav',
        list.map(([ic, name, to]) =>
          to
            ? h('button.p01-fav-i', { type: 'button', onclick: () => go(to) }, icon(ic, 16), name)
            : h('span.p01-fav-i', icon(ic, 16), name),
        ),
      ),
      h(
        'div.p01-team',
        Object.entries(PEOPLE).map(([id, name]) => h('span.p01-mate', avatar(id, 30), name)),
      ),
    );
  }

  function viewHome() {
    const ids = ['price', 'proof', 'stock'];
    const pending = ids.filter((id) => !state[id].decided || state.fresh.includes(id));
    const done = ids.filter((id) => state[id].decided && !state.fresh.includes(id));
    const n = pending.length;
    const over = (t) => h('span.p01-over-i', icon('check', 13), t);
    return h(
      'div.p01-home',
      h(
        'div.p01-main',
        cover(),
        h(
          'p.p01-status' + (state.lit.length ? '.p01-fresh-t' : ''),
          { 'aria-live': 'polite' },
          n ? ['今天有 ', h('b.num', n), ' 件事等你拿主意，其余都在往前走。'] : '今天等你的事都定了。',
        ),
        h('div.p01-wait', pending.map(itemRow)),
        done.length ? h('div.p01-dones', done.map(doneRow)) : null,
        askCard(),
        resumeRow(),
        h('div.p01-lab', '在往前走'),
        h('div.p01-flow', flowRows()),
        h(
          'div.p01-over',
          h('span.p01-lab-in', '办完的'),
          over('回了 11 条常规咨询'),
          over('把周五的会议纪要转成 6 条待办'),
        ),
      ),
      side(),
    );
  }

  /* ================= 插件一：定价 ================= */
  function viewPrice() {
    const S = state.price;
    const W = 1150;
    const PADX = 30;
    const AX = 294; // 价格轴的 y
    const LANE = 270; // 竞品圆点所在的 y
    const H = AX + 50;
    const X = (p) => PADX + ((p - P_MIN) / (P_MAX - P_MIN)) * (W - 2 * PADX);
    const Y = (g) => 250 - ((g - 20000) / 10000) * 150;

    const pts = [];
    for (let p = P_MIN; p <= P_MAX; p++) pts.push(`${X(p).toFixed(1)} ${Y(gainSmooth(p)).toFixed(1)}`);
    const line = 'M' + pts.join('L');
    const area = `${line}L${X(P_MAX)} ${AX}L${X(P_MIN)} ${AX}Z`;
    const lowEdge = X(109.5);
    let ticks = '';
    for (let p = P_MIN; p <= P_MAX; p += 10)
      ticks += `<line class="p01-axis" x1="${X(p)}" x2="${X(p)}" y1="${AX}" y2="${AX + 5}"/>`;

    const chart = frag(`<svg class="p01-chart" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <defs>
        <linearGradient id="p01-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="p01-g0"/><stop offset="1" class="p01-g1"/></linearGradient>
        <pattern id="p01-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line class="p01-hatch-l" x1="0" y1="0" x2="0" y2="7"/></pattern>
      </defs>
      <path d="${area}" fill="url(#p01-g)"/>
      <rect x="${PADX - 12}" y="86" width="${(lowEdge - PADX + 12).toFixed(1)}" height="${AX - 86}" rx="6" fill="url(#p01-hatch)"/>
      <line class="p01-low-edge" x1="${lowEdge}" x2="${lowEdge}" y1="86" y2="${AX}"/>
      <path class="p01-curve" d="${line}"/>
      <line class="p01-sug" x1="${X(P_SUG)}" x2="${X(P_SUG)}" y1="${(Y(gainSmooth(P_SUG)) + 8).toFixed(1)}" y2="${AX}"/>
      <line class="p01-axis" x1="${PADX - 12}" x2="${W - PADX + 12}" y1="${AX}" y2="${AX}"/>${ticks}
      <circle class="p01-cdot" r="4.5"/>
    </svg>`);
    const cdot = chart.querySelector('.p01-cdot');

    const tickEls = [];
    for (let p = P_MIN; p <= P_MAX; p += 10)
      tickEls.push(
        h(
          'span.p01-tick.num' + (p === P_SUG ? '.is-sug' : ''),
          { style: `left:${X(p)}px` },
          p === P_SUG ? `建议 ¥${p}` : `¥${p}`,
        ),
      );
    const dots = RIVALS.map(([c, name]) => [
      h('span.p01-dot', { style: `left:${X(c)}px;top:${LANE}px`, 'data-tip': `${name} ¥${c}` }),
      c,
    ]);

    const priceNum = h('span.num');
    const priceEl = h('div.p01-price', h('span.p01-yen', '¥'), priceNum);
    const hline = h('i.p01-hline');
    const grip = h('div.p01-grip', {
      role: 'slider',
      tabindex: '0',
      'aria-label': '礼盒定价',
      'aria-valuemin': P_MIN,
      'aria-valuemax': P_MAX,
    });
    const band = h(
      'div.p01-band',
      { style: `--ax:${AX}px` },
      chart,
      h('span.p01-low-t', '低于你定的 35% 毛利线'),
      h('span.p01-curve-t', '首月利润'),
      tickEls,
      dots.map((d) => d[0]),
      hline,
      priceEl,
      grip,
    );

    const cell = (label, unit) => {
      const v = h('span.num');
      const sub = h('span.p01-m-sub.num');
      return {
        v,
        sub,
        el: h('div.p01-m', h('span.p01-m-l', label), h('span.p01-m-v', v, unit ? h('i', unit) : null), sub),
      };
    };
    const mNet = cell('每盒净赚');
    const mMargin = cell('毛利率');
    const mQty = cell('首月预计销量', '盒');
    const mGain = cell('首月利润');
    const mEven = cell('保本', '盒');
    const mRival = cell('竞品 9 款', '款更便宜');
    const footEl = h('div.p01-foot');

    function say(p) {
      const n = net(p);
      if (n / p < FLOOR) return `走量，但每盒只赚 ${yuan(n, 1)}，低于你定的 35% 毛利线。`;
      if (p > 138) return `进了精品连锁的价位，销量预计掉到 ${qty(p)} 盒。`;
      const gap = (PEAK - gain(p)) / PEAK;
      if (gap < 0.03) return '这一段利润相差不到 3%，可以凭感觉定。';
      return `刚过 35% 毛利线，首月利润比最高点少 ${Math.round(gap * 100)}%。`;
    }

    function drawFoot(animate) {
      const p = S.value;
      if (S.decided) {
        footEl.replaceChildren(
          settled(`定为 ¥${p}`),
          stepList(['预售页 · 写入价格', '成本表 · 更新毛利', '渠道报价单 · 生成'], animate),
          h('span.p01-gap'),
          redoBtn(() => {
            undo('price');
            sync();
          }),
          homeBtn(),
        );
        return;
      }
      const low = net(p) / p < FLOOR;
      footEl.replaceChildren(
        aiLine(say(p)),
        low ? h('span.p01-why', '低于 35% 毛利线，先不能定') : '',
        h(
          'button.btn.p01-decide',
          {
            type: 'button',
            disabled: low,
            onclick: () => {
              decide('price');
              band.classList.add('is-locked');
              grip.setAttribute('aria-disabled', 'true');
              drawFoot(true);
            },
          },
          '定为 ',
          h('span.num', `¥${p}`),
        ),
      );
    }

    function sync() {
      const p = S.value;
      const n = net(p);
      const q = qty(p);
      const x = X(p);
      priceEl.style.left = clamp(x, 84, W - 84) + 'px';
      priceNum.textContent = p;
      hline.style.left = x + 'px';
      grip.style.left = x + 'px';
      grip.setAttribute('aria-valuenow', p);
      grip.setAttribute('aria-valuetext', `¥${p}`);
      cdot.setAttribute('cx', x);
      cdot.setAttribute('cy', Y(gainSmooth(p)));
      dots.forEach(([el, c]) => el.classList.toggle('is-below', c < p));
      band.classList.toggle('is-low', n / p < FLOOR);
      band.classList.toggle('is-locked', S.decided);
      if (S.decided) grip.setAttribute('aria-disabled', 'true');
      else grip.removeAttribute('aria-disabled');
      mNet.v.textContent = yuan(n, 1);
      mNet.sub.textContent = `扣点和快递后`;
      mMargin.v.textContent = ((n / p) * 100).toFixed(1) + '%';
      mMargin.sub.textContent = `你定的线 35%`;
      mQty.v.textContent = q;
      mQty.sub.textContent = `${Math.round(q * 0.85)}–${Math.round(q * 1.17)} 盒`;
      mGain.v.textContent = yuan(Math.round(q * n));
      mGain.sub.textContent = `最高点 ${yuan(Math.round(PEAK))}`;
      mEven.v.textContent = Math.ceil(FIXED / n);
      mEven.sub.textContent = `摊掉前期 ${yuan(FIXED)}`;
      const below = RIVALS.filter((r) => r[0] < p).length;
      const above = RIVALS.filter((r) => r[0] > p).length;
      const same = RIVALS.length - below - above;
      mRival.v.textContent = below;
      mRival.sub.textContent = `${above} 款更贵` + (same ? ` · ${same} 款同价` : '');
      drawFoot(false);
    }

    const set = (p) => {
      if (S.decided) return;
      const next = clamp(Math.round(p), P_MIN, P_MAX);
      if (next === S.value) return;
      S.value = next;
      sync();
    };
    let dragging = false;
    const fromPointer = (e) => {
      const r = band.getBoundingClientRect();
      const lx = ((e.clientX - r.left) / r.width) * W;
      set(P_MIN + ((lx - PADX) / (W - 2 * PADX)) * (P_MAX - P_MIN));
    };
    band.addEventListener('pointerdown', (e) => {
      if (S.decided || e.button > 0) return;
      e.preventDefault();
      dragging = true;
      band.setPointerCapture(e.pointerId);
      band.classList.add('is-drag');
      grip.focus({ preventScroll: true });
      fromPointer(e);
    });
    band.addEventListener('pointermove', (e) => dragging && fromPointer(e));
    const stop = () => {
      dragging = false;
      band.classList.remove('is-drag');
    };
    band.addEventListener('pointerup', stop);
    band.addEventListener('pointercancel', stop);
    grip.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 5 : 1;
      const map = {
        ArrowLeft: S.value - step,
        ArrowDown: S.value - step,
        ArrowRight: S.value + step,
        ArrowUp: S.value + step,
        PageDown: S.value - 10,
        PageUp: S.value + 10,
        Home: P_MIN,
        End: P_MAX,
      };
      if (!(e.key in map)) return;
      e.preventDefault();
      set(map[e.key]);
    });

    sync();
    return h(
      'div.p01-plug.p01-pricing',
      crumb('定价', '成本 ¥58.4（7 份报价单）· 竞品 9 款 · 平台扣点 6% · 快递 ¥6'),
      band,
      h('div.p01-metrics', mNet.el, mMargin.el, mQty.el, mGain.el, mEven.el, mRival.el),
      footEl,
    );
  }

  /* ================= 插件二：包装打样 ================= */
  /** 一只盒面。mode: flat 设计稿 / shot 实拍 */
  function art(ver, mode, withMarks) {
    const d = PROOF[ver];
    const shot = mode === 'shot';
    return h(
      'div.p01-art.is-' + mode,
      { style: `--lid:${shot ? d.shot : d.flat}` },
      h(
        'div.p01-lid',
        h(
          'div.p01-foil',
          { style: shot && d.shift ? `transform:translateX(${d.shift}px)` : null },
          h('i.p01-leaf'),
          h('span.p01-foil-t', '秋 · 挂耳礼盒'),
        ),
        h('span.p01-lid-s', '挂耳咖啡 12 包 · 三种风味'),
      ),
      shot ? h('i.p01-grain') : null,
      shot && withMarks
        ? d.marks.map((m) =>
            h(
              'span.p01-mark',
              { style: `left:${m.x - m.r}px;top:${m.y - m.r}px;width:${m.r * 2}px;height:${m.r * 2}px` },
              h('span.p01-mark-t', m.t),
            ),
          )
        : null,
    );
  }
  const gauge = (de) =>
    h(
      'span.p01-gauge' + (de > DE_LINE ? '.is-over' : ''),
      h('i', { style: `width:${Math.min(100, (de / 6) * 100)}%` }),
      h('b', { style: `left:${(DE_LINE / 6) * 100}%` }),
    );

  function viewProof() {
    const S = state.proof;
    const cards = h('div.p01-vers');
    const cmpFit = h('div.p01-cmp-fit');
    const cmp = h('div.p01-cmp', cmpFit);
    const sideEl = h('div.p01-proof-side');
    let divider;

    const applySplit = () => {
      const x = Math.round(S.split * 600);
      cmpFit.style.setProperty('--x', x + 'px');
      cmpFit.style.setProperty('--cut', 600 - x + 'px');
      divider?.setAttribute('aria-valuenow', Math.round(S.split * 100));
    };
    const setSplit = (r) => {
      S.split = clamp(r, 0.06, 0.94);
      applySplit();
    };

    function drawCards() {
      cards.replaceChildren(
        ...Object.entries(PROOF).map(([k, d]) =>
          h(
            'button.p01-ver' + (S.pick === k ? '.on' : ''),
            {
              type: 'button',
              'aria-pressed': S.pick === k ? 'true' : 'false',
              disabled: S.decided,
              onclick: () => {
                S.pick = k;
                draw();
              },
            },
            h('span.p01-ver-art', art(k, 'shot', false)),
            h(
              'span.p01-ver-m',
              h('span.p01-ver-n', h('b', k), d.name, d.sug ? h('span.pill.p01-sug-pill', '建议') : null),
              h('span.p01-ver-de', h('span.num', `ΔE ${d.de.toFixed(1)}`), gauge(d.de)),
              h('span.p01-ver-note', d.note),
            ),
          ),
        ),
      );
    }
    function drawCmp() {
      divider = h(
        'div.p01-div',
        {
          role: 'slider',
          tabindex: '0',
          'aria-label': '设计稿与实拍的分界',
          'aria-valuemin': '6',
          'aria-valuemax': '94',
          onkeydown: (e) => {
            const d = { ArrowLeft: -0.04, ArrowRight: 0.04, Home: -1, End: 1 }[e.key];
            if (!d) return;
            e.preventDefault();
            setSplit(S.split + d);
          },
        },
        h('i', icon('sides', 14)),
      );
      cmpFit.replaceChildren(
        art(S.pick, 'shot', true),
        h('div.p01-cmp-flat', art(S.pick, 'flat', false)),
        h('span.p01-cmp-l', '设计稿'),
        h('span.p01-cmp-r', '实拍'),
        divider,
      );
      applySplit();
    }
    function drawSide(animate) {
      const d = PROOF[S.pick];
      sideEl.replaceChildren(
        h('h4.p01-proof-h', `${S.pick} 版`, h('span', d.name), d.sug ? h('span.pill.p01-sug-pill', '建议') : null),
        h(
          'div.p01-proof-de',
          h('span.p01-m-l', '和设计稿的色差'),
          h('span.p01-m-v', h('span.num', `ΔE ${d.de.toFixed(1)}`)),
          gauge(d.de),
          h('span.p01-m-sub.num', `色差线 ${DE_LINE.toFixed(1)}`),
        ),
        aiLine(d.say),
        h('span.p01-gap'),
        ...(S.decided
          ? [
              settled(`就用 ${S.pick} 版 · ${d.name}`),
              stepList(['给印厂的确认函 · 已起草', `详情页配图 · 换成 ${S.pick} 版底色`], animate),
              h(
                'div.p01-proof-b',
                redoBtn(() => {
                  undo('proof');
                  draw();
                }),
                homeBtn(),
              ),
            ]
          : [
              h(
                'div.p01-proof-b',
                h(
                  'button.btn',
                  {
                    type: 'button',
                    onclick: () => {
                      decide('proof');
                      drawCards();
                      drawSide(true);
                    },
                  },
                  `就用 ${S.pick} 版`,
                ),
              ),
            ]),
      );
    }
    function draw() {
      drawCards();
      drawCmp();
      drawSide(false);
    }

    let dragging = false;
    const fromPointer = (e) => {
      const r = cmp.getBoundingClientRect();
      setSplit((e.clientX - r.left) / r.width);
    };
    cmp.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      e.preventDefault();
      dragging = true;
      cmp.setPointerCapture(e.pointerId);
      divider?.focus({ preventScroll: true });
      fromPointer(e);
    });
    cmp.addEventListener('pointermove', (e) => dragging && fromPointer(e));
    const stop = () => (dragging = false);
    cmp.addEventListener('pointerup', stop);
    cmp.addEventListener('pointercancel', stop);

    draw();
    return h(
      'div.p01-plug.p01-proofing',
      crumb('包装打样', '林夏上传了印厂的三版实拍 · 设计 Agent 已逐版对色'),
      cards,
      h('div.p01-proof-main', cmp, sideEl),
    );
  }

  /* ================= 插件三：首批备货 ================= */
  function viewStock() {
    const S = state.stock;
    const p = state.price.value;
    const q = qty(p);
    const SPAN = 35; // 时间条覆盖开售后五周
    const CN = ['一', '二', '三', '四'];
    const opts = h('div.p01-opts');
    const footEl = h('div.p01-foot');

    function outlook(n) {
      const d = sellDay(n, q);
      const early = n <= q && d <= 21;
      if (early)
        return {
          d,
          early,
          when: `${dayStr(d)} 前后断货`,
          risk: `第${CN[Math.max(0, Math.ceil(d / 7) - 1)]}周可能断货，补货要 ${RESTOCK_DAYS} 天。`,
        };
      if (n <= q)
        return { d, when: `${dayStr(d)} 前后卖完`, risk: '开售一个月内卖完，接得上第二批。' };
      const left = n - q;
      return {
        d,
        left,
        when: d >= 70 ? '年底前卖不完' : `约 ${dayStr(d)} 才卖完`,
        risk: `首月后约剩 ${left} 盒，压着 ${yuan(Math.round(left * COST))}。`,
      };
    }

    function drawOpts() {
      opts.replaceChildren(
        ...STOCK.map(([n, tag]) => {
          const o = outlook(n);
          const fill = Math.min(1, o.d / SPAN) * 100;
          return h(
            'button.p01-opt' + (S.pick === n ? '.on' : ''),
            {
              type: 'button',
              'aria-pressed': S.pick === n ? 'true' : 'false',
              disabled: S.decided,
              onclick: () => {
                S.pick = n;
                draw();
              },
            },
            h(
              'span.p01-opt-h',
              h('span.p01-opt-n', h('span.num', n), h('i', '盒')),
              h('span.pill' + (tag === '建议' ? '.p01-sug-pill' : ''), tag),
            ),
            h(
              'span.p01-opt-r',
              h('span.p01-m-l', '现金占用'),
              h('span.p01-opt-v.num', yuan(Math.round(n * COST))),
              h('span.p01-bar', h('i', { style: `width:${(n / 800) * 100}%` })),
            ),
            h(
              'span.p01-opt-r',
              h('span.p01-m-l', '卖完'),
              h('span.p01-opt-v.num', o.when),
              h(
                'span.p01-line',
                h('i.p01-line-f' + (o.left ? '.is-left' : ''), { style: `width:${fill}%` }),
                o.early
                  ? h('i.p01-line-g', { style: `left:${fill}%;width:${(RESTOCK_DAYS / SPAN) * 100}%` })
                  : null,
              ),
              h('span.p01-line-t.num', h('span', '10/24 开售'), h('span', '11/28')),
            ),
            h('span.p01-opt-risk', o.risk),
          );
        }),
      );
    }
    function drawFoot(animate) {
      const n = S.pick;
      if (S.decided) {
        footEl.replaceChildren(
          settled(`首批做 ${n} 盒`),
          stepList(
            ['烘焙排产 · 排进本周', `包材下单 · ${n} 套`, `现金表 · 记入 ${yuan(Math.round(n * COST))}`],
            animate,
          ),
          h('span.p01-gap'),
          redoBtn(() => {
            undo('stock');
            draw();
          }),
          homeBtn(),
        );
        return;
      }
      const o = outlook(n);
      footEl.replaceChildren(
        aiLine(
          o.early
            ? `按 ¥${p} 的预计销量，${n} 盒撑不到第${CN[Math.ceil(o.d / 7)]}周。`
            : o.left
              ? `比首月预计销量多出 ${o.left} 盒，卖得慢就要多压一个月。`
              : `${n} 盒差不多就是首月的量，现金占用也在中间。`,
        ),
        h(
          'button.btn',
          {
            type: 'button',
            onclick: () => {
              decide('stock');
              drawOpts();
              drawFoot(true);
            },
          },
          '首批做 ',
          h('span.num', n),
          ' 盒',
        ),
      );
    }
    function draw() {
      drawOpts();
      drawFoot(false);
    }
    draw();
    return h(
      'div.p01-plug.p01-stocking',
      crumb(
        '首批备货',
        `按${state.price.decided ? '已定的' : '建议价'} ¥${p} 估，首月约卖 ${q} 盒 · 每盒成本 ¥58.4 · 补货 ${RESTOCK_DAYS} 天`,
      ),
      opts,
      footEl,
    );
  }

  go('home');
})();
