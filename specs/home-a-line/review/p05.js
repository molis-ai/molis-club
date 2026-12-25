// 05 个人助理 · 你不在的时候
// 滚动就是时间：周一 18:40 → 周二 08:30。上行是「我」的一晚，下行三条项目线，一盏小灯沿线走。
// 只读滚动位置驱动画面；减少动态或窄屏时改成静态竖排。
(function () {
  'use strict';
  const { clamp, lerp, seg, easeOut, easeInOut, h, scrollProgress, reduced } = window.RV;
  const root = document.getElementById('p05');
  if (!root) return;

  const NS = 'http://www.w3.org/2000/svg';
  function s(tag, attrs, ...kids) {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs || {}) el.setAttribute(k, attrs[k]);
    for (const kid of kids) if (kid) el.append(kid);
    return el;
  }

  // ---------- 文案（示例数据） ----------
  const ABIL = ['持续闭环', '跨项目记忆', '主动起草', '边界清晰'];
  const COPY = {
    open: '你合上电脑，它接着走。',
    a1: '交代过的事，跟到真的改完。',
    a1s: ['下午说的八处，七处已改。', '预售页线上还是旧的，它又刷了一次，20:40 确认换好。'],
    bell: '23:12 客户来消息。不急，没有叫你。',
    a3: '它记得别处发生过的事，所以这一次答得不一样。',
    a4: '信写好了，放在你桌上。',
    letter: '王经理，10 月 28 日可以到货。烫金要多等五天，这批改用压凹，样子我发你看。',
    note: [
      '早。',
      '昨天的八处都改完了，线上我看过。',
      '夜里企业年礼的客户问交期，我按压凹算了 10 月 28 日，回信写好了，没发。',
      '只有这一件等你：这个日子，我可以替你答应吗？',
    ],
    done: ['回信已发出 · 08:31', '向陶坊下了补货单 · 在你给的额度内', '交期写进两个项目的日历'],
    final: '夜里六件事，没有一件吵醒你。',
    lines: ['秋季礼盒上市', '企业年礼 · 200 盒', '春季新品预研'],
    mem: ['烫金要多等 5 天', '你说过：交期宁可说晚一天，别失约'],
    q: '能月底前到货吗？',
    forkA: '照惯例答 7 天',
    forkB: '按压凹工艺，答 10 月 28 日',
    bound: '以你的名义对外 · 你定过，先给你看',
    tick8: '预售页',
    tick8Note: '线上还是旧文案',
  };

  // 我的一晚：从 18:40 起算的分钟数
  const ME = [
    [0, '合上电脑', 'laptop'],
    [50, '晚饭', 'bowl'],
    [140, '陪孩子读绘本', 'book'],
    [260, '睡了', 'moon'],
    [740, '晨跑', 'run'],
    [790, '一杯咖啡', 'cup'],
    [830, '坐下', 'chair'],
  ];
  const ICONS = {
    laptop:
      '<path d="M3.4 10.1V9.5a.8.8 0 0 1 .8-.8h7.6a.8.8 0 0 1 .8.8v.6"/><path d="M2.4 10.1h11.2a.7.7 0 0 1 .7.7v.3a1.3 1.3 0 0 1-1.3 1.3H3a1.3 1.3 0 0 1-1.3-1.3v-.3a.7.7 0 0 1 .7-.7z"/>',
    bowl: '<path d="M2.8 8.2h10.4a5.2 5.2 0 0 1-10.4 0z"/><path d="M6.4 5.6c-.5-.8.5-1.3 0-2.2M9.4 5.6c-.5-.8.5-1.3 0-2.2"/>',
    book: '<path d="M8 5.1C6.7 4.1 4.7 3.9 3 4.3v7.2c1.7-.4 3.7-.2 5 .8 1.3-1 3.3-1.2 5-.8V4.3c-1.7-.4-3.7-.2-5 .8z"/><path d="M8 5.1v7.2"/>',
    moon: '<path d="M12.2 9.6A4.9 4.9 0 0 1 6.4 3.8a4.9 4.9 0 1 0 5.8 5.8z"/>',
    run: '<circle cx="10.2" cy="3.3" r="1.25"/><path d="M9.3 5.6 7.4 8.9l2.5 1.5-.5 3.1M7.4 8.9 5.6 11l-2.3.2M6.2 6.6l3.1-1 1.9 1.9 1.7.2"/>',
    cup: '<path d="M3.6 6.4h7.2v3.2a3.6 3.6 0 0 1-7.2 0z"/><path d="M10.8 7.4h1a1.5 1.5 0 0 1 0 3h-1.1M3 13.4h8.4M6 4.6c-.4-.7.4-1.1 0-1.9M8.4 4.6c-.4-.7.4-1.1 0-1.9"/>',
    chair: '<path d="M5 2.6v6.8h6.2M5 9.4v4M11.2 9.4v4M3.8 2.6h2.4"/>',
    bell: '<path d="M8 2.6a3.7 3.7 0 0 0-3.7 3.7v2.6L3 11h10l-1.3-2.1V6.3A3.7 3.7 0 0 0 8 2.6z"/><path d="M6.7 12.7a1.4 1.4 0 0 0 2.6 0"/>',
    check: '<path d="M3.4 8.4l3 3 6.2-6.6"/>',
  };
  function icon(name, size) {
    const el = s('svg', {
      viewBox: '0 0 16 16',
      width: size || 16,
      height: size || 16,
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': name === 'check' ? '1.5' : '1.15',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
    });
    el.innerHTML = ICONS[name];
    return el;
  }

  // ---------- 时间 ----------
  const T0 = 18 * 60 + 40;
  /** 分钟 → 轨道横向位置（0–1）。非线性：有戏的时段给得宽一些。 */
  const TIME_X = [
    [0, 0],
    [25, 0.05],
    [120, 0.27],
    [140, 0.295],
    [260, 0.375],
    [272, 0.4],
    [440, 0.6],
    [730, 0.8],
    [740, 0.812],
    [790, 0.872],
    [830, 0.93],
  ];
  /** 滚动进度 → 分钟 */
  const P_TIME = [
    [0, 0],
    [0.05, 25],
    [0.24, 120],
    [0.3, 272],
    [0.61, 440],
    [0.7, 730],
    [0.8, 790],
    [0.88, 830],
    [1, 830],
  ];
  function piece(table, v) {
    if (v <= table[0][0]) return table[0][1];
    for (let i = 0; i < table.length - 1; i++) {
      const a = table[i];
      const b = table[i + 1];
      if (v <= b[0]) return lerp(a[1], b[1], (v - a[0]) / (b[0] - a[0] || 1));
    }
    return table[table.length - 1][1];
  }
  const TICK_F = Array.from({ length: 8 }, (_, k) => 0.068 + k * 0.0235);
  const STARS = [
    [36, 7, 0],
    [47, 15, 1.4],
    [58, 5, 2.6],
    [66, 18, 0.8],
    [74, 9, 3.3],
    [90, 13, 2],
    [28, 19, 4.1],
  ];

  // ---------- 清晨：信纸与字条（滚动版和静态版共用） ----------
  function buildMorning(onSend) {
    const st = { sent: false, edit: false };
    let lastN = -1;
    const body = h('span.p05-letter-body', { spellcheck: 'false' });
    const caret = h('i.p05-caret', { 'aria-hidden': 'true', hidden: true });
    const tag = h('span.p05-letter-tag', '没发');
    const paper = h('div.p05-letter-paper', h('div.p05-letter-text', body, caret), tag);
    const letter = h('div.p05-letter', { role: 'group', 'aria-label': '写好的回信' }, paper);

    const acts = h(
      'div.p05-note-acts',
      h('button.btn', { type: 'button', onclick: send }, '就这样回'),
      h('button.btn.ghost', { type: 'button', onclick: edit }, '我改一句'),
    );
    const doneItems = COPY.done.map((t) => h('li', icon('check', 15), h('span', t)));
    const done = h('ul.p05-done', { hidden: true }, doneItems);
    const final = h('p.p05-final', { hidden: true }, COPY.final);
    const note = h(
      'div.p05-note',
      { role: 'group', 'aria-label': '它留在桌上的字条' },
      h('p.p05-note-hi', COPY.note[0]),
      h('p', COPY.note[1]),
      h('p', COPY.note[2]),
      h('p.p05-note-ask', COPY.note[3]),
      acts,
      done,
      final,
    );

    function send() {
      if (st.sent) return;
      st.sent = true;
      st.edit = false;
      body.removeAttribute('contenteditable');
      body.removeAttribute('role');
      letter.classList.remove('is-edit');
      letter.classList.add('is-sent');
      tag.textContent = '已发 · 08:31';
      acts.hidden = true;
      done.hidden = false;
      final.hidden = false;
      const k = reduced() ? 0 : 1;
      doneItems.forEach((li, i) => setTimeout(() => li.classList.add('is-in'), 30 + k * (480 + i * 650)));
      setTimeout(() => final.classList.add('is-in'), 30 + k * 2700);
      if (onSend) onSend();
    }
    function edit() {
      if (st.sent || st.edit) return;
      st.edit = true;
      caret.hidden = true;
      body.textContent = COPY.letter;
      body.setAttribute('contenteditable', 'plaintext-only');
      if (body.contentEditable !== 'plaintext-only') body.setAttribute('contenteditable', 'true');
      body.setAttribute('role', 'textbox');
      body.setAttribute('aria-label', '回信正文');
      letter.classList.add('is-edit');
      acts.replaceChildren(h('button.btn', { type: 'button', onclick: send }, '改好了，发出'));
      body.focus({ preventScroll: true });
      const r = document.createRange();
      r.selectNodeContents(body);
      r.collapse(false);
      const sel = getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
    }
    /** t 为 0–1：信纸上已经写出的比例 */
    function typed(t) {
      if (st.edit || st.sent) return;
      const n = Math.round(COPY.letter.length * clamp(t));
      if (n === lastN) return;
      lastN = n;
      body.textContent = COPY.letter.slice(0, n);
      caret.hidden = !(n > 0 && n < COPY.letter.length);
    }
    return { note, letter, tag, st, typed };
  }

  // ---------- 静态竖排 ----------
  function buildStatic() {
    root.className = 'p05 p05-static';
    const m = buildMorning(null);
    m.typed(1);
    const rows = [
      ['20:40', ABIL[0], COPY.a1, COPY.a1s.join('')],
      [
        '23:12',
        ABIL[1],
        COPY.a3,
        '客户夜里问能不能月底前到货。不急，没有叫你。它记得烫金要多等 5 天，也记得你说过交期宁可说晚一天、别失约，所以没有照惯例答 7 天，按压凹工艺算了 10 月 28 日。',
      ],
      ['06:50', ABIL[2], COPY.a4, '按你的口吻写的回信，没发。'],
      ['08:30', ABIL[3], '到了该你定的地方，它停下来等。', COPY.bound],
    ];
    root.replaceChildren(
      h(
        'div.p05-static-in',
        h('div.p05-static-clock', h('b', '08:30'), h('span', '周二')),
        h(
          'ol.p05-night',
          rows.map(([t, a, big, small]) =>
            h('li', h('div.p05-night-meta', h('span', t), h('b', a)), h('h3', big), h('p', small)),
          ),
        ),
        h('div.p05-morning', m.note, m.letter),
      ),
    );
    return null;
  }

  // ---------- 滚动版 ----------
  function buildSticky() {
    root.className = 'p05';
    let W = 0;
    let H = 0;
    let padX = 0;
    let xL = 0;
    let xR = 0;
    let xPast = 0;
    let xBead = 0;
    let yMe = 0;
    let ys = [0, 0, 0];
    let amp = 4;
    let wl = 600;
    let lastP = 0;
    let crossT = 0;
    let bead1 = { x: 0, y: 0 };
    let bead2 = { x: 0, y: 0 };
    let fork = { x: 0, y: 0 };
    let dock = [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
    ];
    let knot = { x: 0, y: 0 };
    const PH = [0.5, 2.3, 4.1];

    const X = (f) => xL + f * (xR - xL);
    const wy = (i, x) => ys[i] + amp * Math.sin(((x - xL) / wl) * Math.PI * 2 + PH[i]);
    const pt = (i, f) => ({ x: X(f), y: wy(i, X(f)) });
    const n1 = (v) => v.toFixed(1);
    function lineD(i, xa, xb) {
      const n = Math.max(2, Math.ceil(Math.abs(xb - xa) / 9));
      let d = '';
      for (let k = 0; k <= n; k++) {
        const x = lerp(xa, xb, k / n);
        d += (k ? 'L' : 'M') + n1(x) + ' ' + n1(wy(i, x));
      }
      return d;
    }
    const cub = (a, c1, c2, b) =>
      `M${n1(a.x)} ${n1(a.y)}C${n1(c1.x)} ${n1(c1.y)} ${n1(c2.x)} ${n1(c2.y)} ${n1(b.x)} ${n1(b.y)}`;
    function place(el, x, y, ax, ay) {
      el.style.transform = `translate(${n1(x)}px,${n1(y)}px) translate(${-(ax || 0) * 100}%,${-(ay || 0) * 100}%)`;
    }

    // 天色
    const sky = ['dusk', 'night', 'dawn', 'day'].map((n) => h('div.p05-sky.p05-sky-' + n));
    const stars = h(
      'div.p05-stars',
      { 'aria-hidden': 'true' },
      STARS.map(([x, y, d]) => h('i', { style: { left: x + '%', top: y + '%', animationDelay: d + 's' } })),
    );
    const sunEve = h('div.p05-orb.p05-sun-eve');
    const moon = h('div.p05-orb.p05-moon');
    const sunMorn = h('div.p05-orb.p05-sun-morn');

    // 时钟
    const digits = [0, 1, 2, 3].map(() => h('span', '0'));
    const dayEl = h('span.p05-day', '周一');
    const clock = h(
      'div.p05-clock',
      h('div.p05-time', digits[0], digits[1], h('span.p05-colon', ':'), digits[2], digits[3]),
      dayEl,
    );

    // 线稿
    const mePast = s('path', { class: 'p05-string p05-past' });
    const meLine = s('path', { class: 'p05-string' });
    const strPast = [0, 1, 2].map(() => s('path', { class: 'p05-string p05-past' }));
    const strMain = [0, 1, 2].map(() => s('path', { class: 'p05-string' }));
    const ghost = [0, 1].map(() => s('circle', { class: 'p05-ghost', r: 3.2 }));
    const bound = s('line', { class: 'p05-bound' });
    const stub = s('path', { class: 'p05-stub' });
    const strike = s('line', { class: 'p05-strike' });
    const feed = [0, 1].map(() => s('path', { class: 'p05-feed' }));
    const drop = s('path', { class: 'p05-trail p05-flight' });
    const SEG = [
      ['A', 0, 0.05],
      ['B', 0.05, 0.165],
      ['C', 0.175, 0.205, 1, 0],
      ['D', 0.205, 0.24],
      ['E', 0.24, 0.3],
      ['F', 0.31, 0.345, 1, 1],
      ['G', 0.365, 0.42, 1, 1],
      ['I', 0.475, 0.53, 1, 1],
      ['J1', 0.53, 0.555],
      ['J2', 0.575, 0.61],
      ['K', 0.61, 0.7],
      ['L', 0.7, 0.88],
    ].map(([k, p0, p1, ease, flight]) => ({
      k,
      p0,
      p1,
      ease: !!ease,
      flight: !!flight,
      el: s('path', { class: 'p05-trail' + (flight ? ' p05-flight' : '') }),
      len: 0,
    }));
    const segBy = Object.fromEntries(SEG.map((sg) => [sg.k, sg]));
    const segM = { el: s('path', { class: 'p05-trail' }), len: 0 };
    const ticks = TICK_F.map(() => {
      const dot = s('circle', { class: 'p05-tick', r: 2.7 });
      const chk = s('path', { class: 'p05-chk', d: 'M-3.6 -10.4l2.5 2.7 4.9-5.6' });
      return { g: s('g', {}, dot, chk), dot, chk };
    });
    const qText = s('text', { 'text-anchor': 'middle', y: 3.5 });
    qText.textContent = '?';
    const qDot = s('g', { class: 'p05-q' }, s('circle', { r: 7.5 }), qText);
    const svg = s(
      'svg',
      { class: 'p05-svg', 'aria-hidden': 'true' },
      mePast,
      meLine,
      ...strPast,
      ...strMain,
      bound,
      stub,
      strike,
      ...SEG.map((sg) => sg.el),
      segM.el,
      drop,
      ...feed,
      ...ghost,
      ...ticks.map((t) => t.g),
      qDot,
    );

    // 标注
    const lab = (text, cls) => h('div.p05-lab' + (cls ? '.' + cls : ''), text);
    const meName = lab('我');
    const lineNames = COPY.lines.map((t) => lab(t));
    const meItems = ME.map(([, label, ic]) => h('div.p05-me-item', icon(ic), h('span', label)));
    const t8Name = lab(COPY.tick8);
    const t8Note = lab(COPY.tick8Note, 'is-warn');
    const bellSlash = h('i');
    const bell = h('div.p05-bell', h('span.p05-bell-ico', icon('bell'), bellSlash), h('span', COPY.bell));
    const bellText = bell.lastChild;
    const qLab = lab(COPY.q, 'is-ink');
    const memLab = COPY.mem.map((t) => lab(t, 'is-mem'));
    const dockLab = COPY.mem.map((t) => lab(t, 'is-mem.is-dock'));
    const forkAStrike = h('i');
    const forkA = h('div.p05-lab.p05-lab-a', COPY.forkA, forkAStrike);
    const forkB = lab(COPY.forkB, 'p05-lab-b');
    const boundLab = lab(COPY.bound, 'is-ink');
    const labs = h(
      'div.p05-labs',
      meName,
      lineNames,
      meItems,
      t8Name,
      t8Note,
      bell,
      qLab,
      memLab,
      dockLab,
      forkA,
      forkB,
      boundLab,
    );

    // 我、灯、小珠
    const meDot = h('div.p05-me-dot');
    const meDotWrap = h('div', { style: { position: 'absolute', left: 0, top: 0 } }, meDot);
    const lamp = h('div.p05-lamp');
    const beads = [0, 1].map(() => h('div.p05-bead'));
    const beadWraps = beads.map((b) => h('div', { style: { position: 'absolute', left: 0, top: 0 } }, b));
    const dots = h('div.p05-dots', { 'aria-hidden': 'true' }, meDotWrap, beadWraps, lamp);

    // 文字
    const abil = ABIL.map((t) => h('li', t));
    const capOpen = h('div.p05-line', h('p.p05-big', COPY.open));
    const a1s = COPY.a1s.map((t) => h('span', t));
    const cap1 = h('div.p05-line', h('p.p05-big', COPY.a1), h('p.p05-small', a1s));
    const cap3 = h('div.p05-line', h('p.p05-big', COPY.a3));
    const cap4 = h('div.p05-line', h('p.p05-big', COPY.a4));
    const cap = h('div.p05-cap', h('ul.p05-abil', abil), capOpen, cap1, cap3, cap4);

    // 清晨
    const morning = buildMorning(() => {
      if (reduced()) {
        crossT = 1;
        draw(lastP);
        return;
      }
      const t0 = performance.now();
      const step = (now) => {
        crossT = clamp((now - t0) / 1700);
        draw(lastP);
        if (crossT < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });

    const stage = h(
      'div.p05-stage',
      sky,
      stars,
      sunEve,
      moon,
      sunMorn,
      clock,
      svg,
      labs,
      dots,
      cap,
      morning.letter,
      morning.note,
    );
    root.replaceChildren(stage);

    function layout() {
      W = stage.clientWidth;
      H = stage.clientHeight;
      if (!W || !H) return;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      padX = clamp(W * 0.039, 20, 56);
      xL = padX + clamp(W * 0.15, 170, 215);
      xR = W - padX - 16;
      xPast = xL - 86;
      xBead = xL - 46;
      yMe = H * 0.305;
      ys = [H * 0.455, H * 0.565, H * 0.675];
      amp = clamp(H * 0.0075, 3, 6);
      wl = (xR - xL) * 0.62;

      // 底线
      mePast.setAttribute('d', `M${n1(xPast)} ${n1(yMe)}H${n1(xL)}`);
      meLine.setAttribute('d', `M${n1(xL)} ${n1(yMe)}H${n1(xR)}`);
      for (let i = 0; i < 3; i++) {
        strPast[i].setAttribute('d', lineD(i, xPast, xL));
        strMain[i].setAttribute('d', lineD(i, xL, xR));
      }
      bead1 = { x: xBead, y: wy(0, xBead) };
      bead2 = { x: xBead, y: yMe };
      ghost[0].setAttribute('cx', n1(bead1.x));
      ghost[0].setAttribute('cy', n1(bead1.y));
      ghost[1].setAttribute('cx', n1(bead2.x));
      ghost[1].setAttribute('cy', n1(bead2.y));

      // 灯走过的路
      const la = pt(0, 0.25);
      const lb = pt(0, 0.213);
      knot = { x: (la.x + lb.x) / 2, y: (la.y + lb.y) / 2 };
      const hopA = pt(0, 0.385);
      const qP = pt(1, 0.4);
      const dx = qP.x - bead1.x;
      fork = pt(1, 0.5);
      const d = {
        A: lineD(0, X(0), X(0.05)),
        B: lineD(0, X(0.05), X(0.25)),
        C: cub(la, { x: la.x + 26, y: la.y - 48 }, { x: lb.x - 26, y: lb.y - 48 }, lb),
        D: lineD(0, X(0.213), X(0.27)),
        E: lineD(0, X(0.27), X(0.385)),
        F: cub(hopA, { x: hopA.x + 40, y: hopA.y }, { x: qP.x - 40, y: qP.y }, qP),
        G: cub(
          qP,
          { x: qP.x - dx * 0.22, y: ys[0] - H * 0.075 },
          { x: bead1.x + dx * 0.35, y: ys[0] - H * 0.095 },
          bead1,
        ),
        I: cub(
          bead1,
          { x: bead1.x + dx * 0.3, y: ys[0] + H * 0.08 },
          { x: qP.x - dx * 0.3, y: ys[1] - H * 0.015 },
          qP,
        ),
        J1: lineD(1, X(0.4), X(0.5)),
        J2: lineD(1, X(0.5), X(0.61)),
        K: lineD(1, X(0.61), X(0.8)),
        L: lineD(1, X(0.8), X(0.935)),
      };
      for (const sg of SEG) {
        sg.el.setAttribute('d', d[sg.k]);
        sg.len = sg.el.getTotalLength();
        sg.el.style.strokeDasharray = n1(sg.len + 1);
      }
      segM.el.setAttribute('d', lineD(1, X(0.935), X(0.99)));
      segM.len = segM.el.getTotalLength();
      segM.el.style.strokeDasharray = n1(segM.len + 1);
      // 第二粒小珠从「我」这行落到灯旁
      drop.setAttribute(
        'd',
        cub(
          bead2,
          { x: bead2.x - 20, y: lerp(bead2.y, bead1.y, 0.3) },
          { x: bead1.x - 26, y: lerp(bead2.y, bead1.y, 0.7) },
          { x: bead1.x - 13, y: bead1.y - 7 },
        ),
      );
      drop.style.strokeDasharray = n1(drop.getTotalLength() + 1);

      // 八处刻度
      ticks.forEach((t, k) => {
        const p = pt(0, TICK_F[k]);
        t.g.setAttribute('transform', `translate(${n1(p.x)} ${n1(p.y)})`);
      });
      const t8 = pt(0, TICK_F[7]);
      place(t8Name, t8.x, t8.y + 12, 0.5, 0);
      place(t8Note, t8.x, t8.y + 30, 0.5, 0);

      // 年礼线：来问、分叉、边界
      qDot.setAttribute('transform', `translate(${n1(qP.x)} ${n1(qP.y)})`);
      place(qLab, qP.x - 8, qP.y + 16, 0, 0);
      stub.setAttribute('d', `M${n1(fork.x)} ${n1(fork.y)}c26 2 50 15 76 30`);
      stub.style.strokeDasharray = '90';
      strike.setAttribute('x1', n1(fork.x + 44));
      strike.setAttribute('y1', n1(fork.y + 24));
      strike.setAttribute('x2', n1(fork.x + 56));
      strike.setAttribute('y2', n1(fork.y + 8));
      strike.style.strokeDasharray = '20';
      place(forkA, fork.x + 86, fork.y + 31, 0, 0.5);
      place(forkB, fork.x + 24, fork.y - 20, 0, 0.5);
      dock = [
        { x: fork.x - 22, y: fork.y - 35 },
        { x: fork.x - 22, y: fork.y - 57 },
      ];
      place(dockLab[0], dock[0].x - 12, dock[0].y, 1, 0.5);
      place(dockLab[1], dock[1].x - 12, dock[1].y, 1, 0.5);
      dock.forEach((dk, i) => {
        feed[i].setAttribute(
          'd',
          `M${n1(dk.x + 5)} ${n1(dk.y)}C${n1(dk.x + 20)} ${n1(dk.y)} ${n1(fork.x)} ${n1(fork.y - 22)} ${n1(fork.x)} ${n1(fork.y - 5)}`,
        );
        feed[i].style.strokeDasharray = '80';
      });
      const bP = pt(1, 0.955);
      bound.setAttribute('x1', n1(bP.x));
      bound.setAttribute('x2', n1(bP.x));
      bound.setAttribute('y1', n1(bP.y - 44));
      bound.setAttribute('y2', n1(bP.y + 44));
      place(boundLab, bP.x - 10, bP.y - 58, 1, 0.5);

      // 「我」这行
      place(meName, padX, yMe, 0, 0.5);
      lineNames.forEach((el, i) => place(el, padX, wy(i, xPast), 0, 0.5));
      meItems.forEach((el, i) => place(el, X(piece(TIME_X, ME[i][0])), yMe));
      place(bell, X(0.413), yMe - 20, 0, 0.5);
      // 记忆标注：取珠的那一刻，在各自那行的上方读出来
      memLab[0].style.transform = `translate(${n1(padX)}px,${n1(bead1.y - 16)}px) translateY(-100%)`;
      memLab[1].style.transform = `translate(${n1(padX)}px,${n1(bead2.y - 32)}px) translateY(-100%)`;
    }

    /** 某个进度上灯的位置（不含越线） */
    function lampAt(p) {
      let cur = SEG[0];
      for (const sg of SEG) {
        if (p >= sg.p0) cur = sg;
        else break;
      }
      const t = seg(p, cur.p0, cur.p1);
      return cur.el.getPointAtLength(cur.len * (cur.ease ? easeInOut(t) : t));
    }
    const put = (el, pos) => {
      el.style.transform = `translate(${n1(pos.x)}px,${n1(pos.y)}px)`;
    };
    const op = (el, v) => {
      el.style.opacity = v <= 0.002 ? '0' : v >= 0.998 ? '1' : v.toFixed(3);
    };

    function draw(p) {
      lastP = p;
      if (!W) return;
      const min = piece(P_TIME, p);

      // 时钟
      const t = Math.round(T0 + min);
      const hh = Math.floor(t / 60) % 24;
      const mm = t % 60;
      const str = String(hh).padStart(2, '0') + String(mm).padStart(2, '0');
      for (let i = 0; i < 4; i++) if (digits[i].textContent !== str[i]) digits[i].textContent = str[i];
      const day = t >= 1440 ? '周二' : '周一';
      if (dayEl.textContent !== day) dayEl.textContent = day;

      // 天色
      const night = seg(min, 60, 170) * (1 - seg(min, 600, 720));
      op(sky[0], 1 - seg(min, 20, 150));
      op(sky[1], night);
      op(sky[2], seg(min, 590, 700) * (1 - seg(min, 765, 830)));
      op(sky[3], seg(min, 735, 830));
      op(stars, Math.pow(night, 1.6));

      // 日、月
      const uE = seg(min, 0, 75);
      sunEve.style.transform = `translate(${n1(lerp(0.295, 0.245, uE) * W)}px,${n1(lerp(0.115, 0.275, easeInOut(uE)) * H)}px) translate(-50%,-50%)`;
      op(sunEve, 1 - seg(uE, 0.5, 1));
      const uM = seg(min, 80, 690);
      moon.style.transform = `translate(${n1(lerp(0.32, 0.8, uM) * W)}px,${n1((0.25 - Math.sin(Math.PI * uM) * 0.165) * H)}px) translate(-50%,-50%)`;
      op(moon, seg(uM, 0, 0.09) * (1 - seg(uM, 0.9, 1)));
      const uS = seg(min, 690, 830);
      sunMorn.style.transform = `translate(${n1(lerp(0.878, 0.846, uS) * W)}px,${n1(lerp(0.275, 0.105, easeOut(uS)) * H)}px) translate(-50%,-50%)`;
      op(sunMorn, seg(uS, 0, 0.3));

      // 我
      put(meDotWrap, { x: X(piece(TIME_X, min)), y: yMe });
      meDot.classList.toggle('is-asleep', min >= 258 && min < 738);
      meItems.forEach((el, i) => el.classList.toggle('is-on', min >= ME[i][0] - 1));

      // 灯走过的路
      // 取珠的来回弧线，灯回到年礼线后就淡下去，不和落定的标注抢
      const flightFade = lerp(0.42, 0.12, seg(p, 0.535, 0.57));
      for (const sg of SEG) {
        const tt = seg(p, sg.p0, sg.p1);
        const e = sg.ease ? easeInOut(tt) : tt;
        sg.el.style.strokeDashoffset = n1((sg.len + 1) * (1 - e));
        if (sg.flight) sg.el.style.opacity = flightFade.toFixed(3);
        sg.el.style.visibility = tt > 0 ? 'visible' : 'hidden';
      }
      // 小圈收成一个结
      const kt = easeInOut(seg(p, 0.222, 0.25));
      const ks = lerp(1, 0.4, kt);
      segBy.C.el.setAttribute(
        'transform',
        `translate(${n1(knot.x)} ${n1(knot.y)}) scale(${ks.toFixed(3)}) translate(${n1(-knot.x)} ${n1(-knot.y)})`,
      );
      segBy.C.el.style.strokeWidth = (1.7 / ks).toFixed(2);

      // 八处
      ticks.forEach((tk, k) => {
        let c;
        if (k < 7) {
          const pk = 0.05 + (0.115 * (TICK_F[k] - 0.05)) / 0.2;
          c = seg(p, pk, pk + 0.008);
        } else {
          c = seg(p, 0.217, 0.226);
          tk.dot.classList.toggle('is-flag', p >= 0.155 && c <= 0);
        }
        tk.dot.classList.toggle('is-ok', c > 0);
        // 第八处不另打勾：收紧的小结就是它的记号
        tk.chk.style.strokeDashoffset = (12 * (1 - (k < 7 ? c : 0))).toFixed(2);
      });
      op(t8Name, lerp(0.55, 1, seg(p, 0.15, 0.165)));
      op(t8Note, seg(p, 0.155, 0.17) * (1 - seg(p, 0.215, 0.232)));

      // 克制：没有响的铃
      op(bell, seg(p, 0.298, 0.312) * (1 - seg(p, 0.385, 0.41)));
      bellSlash.style.transform = `rotate(-38deg) scaleX(${seg(p, 0.318, 0.336).toFixed(3)})`;
      op(bell.firstChild, lerp(1, 0.45, seg(p, 0.33, 0.35)));
      op(bellText, seg(p, 0.305, 0.322));

      // 来问
      const qIn = easeOut(seg(p, 0.295, 0.315));
      const qP = pt(1, 0.4);
      qDot.setAttribute('transform', `translate(${n1(qP.x)} ${n1(qP.y)}) scale(${qIn.toFixed(3)})`);
      op(qLab, qIn * lerp(1, 0.6, seg(p, 0.6, 0.64)));

      // 记忆小珠
      const b1Lit = seg(p, 0.412, 0.428);
      const b2Lit = seg(p, 0.43, 0.445);
      const dropT = easeInOut(seg(p, 0.445, 0.475));
      const dockT = easeOut(seg(p, 0.555, 0.578));
      let b1;
      let b2;
      if (p < 0.475) {
        b1 = bead1;
        const dl = drop.getTotalLength();
        b2 = drop.getPointAtLength(dl * dropT);
        drop.style.strokeDashoffset = n1((dl + 1) * (1 - dropT));
        drop.style.visibility = dropT > 0 ? 'visible' : 'hidden';
      } else {
        const k = seg(p, 0.475, 0.49);
        const f1 = lampAt(clamp(p - 0.01, 0.475, 0.555));
        const f2 = lampAt(clamp(p - 0.02, 0.475, 0.555));
        b1 = { x: lerp(f1.x - 9 * k, dock[0].x, dockT), y: lerp(f1.y + 7 * k, dock[0].y, dockT) };
        b2 = { x: lerp(f2.x - 13, dock[1].x, dockT), y: lerp(f2.y - 7, dock[1].y, dockT) };
        drop.style.strokeDashoffset = '0';
        drop.style.visibility = 'visible';
      }
      drop.style.opacity = flightFade.toFixed(3);
      put(beadWraps[0], b1);
      put(beadWraps[1], b2);
      op(beads[0], b1Lit);
      op(beads[1], b2Lit);
      op(memLab[0], seg(p, 0.405, 0.42) * (1 - seg(p, 0.485, 0.505)));
      op(memLab[1], seg(p, 0.43, 0.445) * (1 - seg(p, 0.485, 0.505)));
      const dockIn = seg(p, 0.555, 0.585);
      op(dockLab[0], dockIn);
      op(dockLab[1], dockIn);
      const feedT = seg(p, 0.56, 0.585);
      feed.forEach((f) => {
        f.style.strokeDashoffset = (80 * (1 - feedT)).toFixed(1);
        f.style.visibility = feedT > 0 ? 'visible' : 'hidden';
      });

      // 分叉：因为记得，所以这次答得不一样
      const stubIn = seg(p, 0.5, 0.53);
      const decide = easeInOut(seg(p, 0.562, 0.59));
      stub.style.strokeDashoffset = (90 * (1 - stubIn)).toFixed(1);
      op(stub, stubIn * lerp(1, 0.42, decide));
      strike.style.strokeDashoffset = (20 * (1 - decide)).toFixed(1);
      strike.style.visibility = decide > 0 ? 'visible' : 'hidden';
      op(forkA, seg(p, 0.512, 0.535) * lerp(0.9, 0.5, decide));
      forkAStrike.style.transform = `scaleX(${decide.toFixed(3)})`;
      op(forkB, seg(p, 0.518, 0.54) * lerp(0.6, 1, decide));
      forkB.classList.toggle('is-on', decide > 0.5);

      // 边界：你定过的线
      const bIn = seg(p, 0.84, 0.87);
      op(bound, lerp(0.2, 0.62, bIn));
      op(boundLab, bIn);

      // 灯
      const crossing = morning.st.sent && p > 0.86;
      const ce = easeInOut(crossT);
      const pos = crossing ? segM.el.getPointAtLength(segM.len * ce) : lampAt(p);
      put(lamp, pos);
      segM.el.style.strokeDashoffset = n1((segM.len + 1) * (1 - (crossing ? ce : 0)));
      segM.el.style.visibility = crossing && ce > 0 ? 'visible' : 'hidden';
      lamp.style.setProperty('--g', (1 + night * 0.38).toFixed(3));
      lamp.classList.toggle('is-waiting', p >= 0.88 && !morning.st.sent);

      // 文字
      const env = (a, b) => seg(p, a, a + 0.02) * (1 - seg(p, b - 0.02, b));
      const show = (el, v) => {
        op(el, v);
        el.style.transform = `translateY(${n1((1 - v) * 10)}px)`;
      };
      show(capOpen, 1 - seg(p, 0.035, 0.055));
      show(cap1, env(0.06, 0.275));
      op(a1s[0], seg(p, 0.146, 0.16));
      op(a1s[1], seg(p, 0.222, 0.236));
      show(cap3, env(0.385, 0.64));
      show(cap4, env(0.745, 0.855));
      const lit = p >= 0.855 ? 3 : p >= 0.69 && p < 0.85 ? 2 : p >= 0.375 && p < 0.635 ? 1 : p >= 0.055 && p < 0.27 ? 0 : -1;
      abil.forEach((el, i) => el.classList.toggle('is-on', i === lit));

      // 信纸
      const tL = easeOut(seg(p, 0.675, 0.715));
      const L = morning.letter;
      L.style.visibility = tL > 0 ? 'visible' : 'hidden';
      if (!morning.st.edit) {
        L.style.transform = `translateY(${n1((1 - tL) * -16)}px) rotate(${lerp(4, 2.2, tL).toFixed(2)}deg)`;
      } else {
        L.style.transform = 'translateY(-6px) rotate(0deg) scale(1.03)';
      }
      L.firstChild.style.clipPath = tL >= 1 ? 'none' : `inset(-14px -4px ${n1((1 - tL) * 100)}% -4px)`;
      op(L, seg(tL, 0, 0.25));
      morning.typed(seg(p, 0.715, 0.79));
      const tagT = morning.st.sent ? 1 : easeOut(seg(p, 0.79, 0.806));
      morning.tag.style.opacity = tagT.toFixed(3);
      morning.tag.style.transform = `rotate(4deg) scale(${lerp(1.5, 1, tagT).toFixed(3)})`;

      // 字条
      const tN = easeOut(seg(p, 0.885, 0.945));
      const N = morning.note;
      N.style.visibility = tN > 0 ? 'visible' : 'hidden';
      N.style.pointerEvents = tN > 0.85 ? 'auto' : 'none';
      op(N, tN);
      N.style.transform = `translate(-50%,${n1((1 - tN) * 26)}px) rotate(-0.6deg) scale(${lerp(0.965, 1, tN).toFixed(4)})`;
    }

    layout();
    draw(0);
    const ro = new ResizeObserver(() => {
      layout();
      draw(lastP);
    });
    ro.observe(stage);
    // 进入编辑后立刻把信纸摆正
    morning.letter.addEventListener('focusin', () => draw(lastP));
    return {
      draw,
      destroy() {
        ro.disconnect();
      },
    };
  }

  // ---------- 入口 ----------
  let mode = '';
  let current = null;
  function render() {
    const next = reduced() || innerWidth < 760 ? 'static' : 'sticky';
    if (next === mode) return;
    mode = next;
    if (current) current.destroy();
    root.replaceChildren();
    current = next === 'sticky' ? buildSticky() : buildStatic();
  }
  render();
  scrollProgress(root, (p) => {
    if (current) current.draw(p);
  });
  addEventListener('resize', render);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', render);
})();
