// 纸条递进门里的那一段：对折、盖上火漆、顺着光滑到门口、进门；没发出去就原路滑回来展开。
// 只管动，不管结果：什么时候进门、什么时候回来，由 letter.tsx 按服务端的回音决定。
// 折的是纸条本身的两份副本（上半张是翻下来的那一页，下半张留在原处），所以写的字会跟着折进去；
// 真正的表单一直在原处，只是先藏起来，回来时内容一个字不少。
// 位置都现量：门口和门里两个落点是照片上的两个空标记（page.tsx 的 data-spot）。

/** 折痕在纸条高度的多少处；翻下来的那一页比下半张略短，火漆压在它的边上 */
const FOLD = 0.47;
const AWAY = 1420;
const LAND = 620;

type Frames = Keyframe[];
type Timing = { at?: number; for: number; ease?: string };

export type Flight = {
  /** 已经停在门口 */
  away: Promise<void>;
  /** 进门，落在地板上 */
  land: () => Promise<void>;
  /** 原路回来，展开 */
  back: () => Promise<void>;
  clear: () => void;
};

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** 等动画走完；切到别的标签页时动画会停，超时也往下走，不把结果卡住 */
const settle = (all: Animation[], ms: number) =>
  Promise.race([
    Promise.all(all.map((one) => one.finished)).then(
      () => {},
      () => {},
    ),
    wait(ms + 900),
  ]);

function make(className: string, parent: HTMLElement) {
  const node = document.createElement('div');
  node.className = className;
  parent.appendChild(node);
  return node;
}

/** 纸条的一份副本：去掉 id 和 name，不会和真表单里的单选互相影响 */
function copyOf(note: HTMLElement) {
  const copy = note.cloneNode(true) as HTMLElement;
  copy.classList.add('is-copy');
  for (const node of [copy, ...copy.querySelectorAll('*')])
    for (const name of ['id', 'name', 'for', 'role', 'aria-describedby'])
      node.removeAttribute(name);
  return copy;
}

/** 输入框里现在的字和滚动位置：插进页面之后才设得上 */
function sameWriting(from: HTMLElement, to: HTMLElement) {
  const source = from.querySelectorAll<HTMLInputElement>('input, textarea');
  to.querySelectorAll<HTMLInputElement>('input, textarea').forEach(
    (node, index) => {
      if (node.type === 'checkbox' || node.type === 'radio')
        node.checked = source[index].checked;
      else node.value = source[index].value;
      node.scrollTop = source[index].scrollTop;
    },
  );
}

export function depart(
  stage: HTMLElement,
  note: HTMLElement,
  seal: HTMLElement,
  spots: { door: HTMLElement; floor: HTMLElement },
): Flight {
  const width = note.offsetWidth;
  const height = note.offsetHeight;
  const fold = Math.round(height * FOLD);

  const root = make('m-lf', stage);
  root.setAttribute('aria-hidden', 'true');
  root.inert = true;
  root.style.cssText = `left:${note.offsetLeft}px;top:${note.offsetTop}px;width:${width}px;height:${height}px;--fold:${fold}px`;
  const float = make('m-lf-float', root);
  const shadow = make('m-lf-shadow', float);
  const body = make('m-lf-body', float);
  const low = make('m-lf-low', body);
  const flap = make('m-lf-flap', body);
  const front = make('m-lf-front', flap);
  const back = make('m-lf-back', flap);
  const wax = make('m-lf-seal', body);
  for (const half of [low, front]) {
    const copy = copyOf(note);
    half.appendChild(copy);
    sameWriting(note, copy);
  }
  const lowShade = make('m-lf-shade', low);
  const frontShade = make('m-lf-shade', front);
  const backShade = make('m-lf-shade', back);
  const waxCopy = copyOf(seal);
  wax.appendChild(waxCopy);
  // 火漆的位置相对纸条量（中间隔着几层定位的盒子）
  let [sealX, sealY] = [0, 0];
  for (
    let node: HTMLElement | null = seal;
    node && node !== note;
    node = node.offsetParent as HTMLElement | null
  ) {
    sealX += node.offsetLeft;
    sealY += node.offsetTop;
  }
  const size = seal.offsetWidth;
  wax.style.cssText = `left:${sealX}px;top:${sealY}px;width:${size}px;height:${size}px`;

  // 折好以后只剩下半张：整个动作围着它的中心转
  const origin = { x: width / 2, y: (fold + height) / 2 };
  body.style.transformOrigin = `${origin.x}px ${origin.y}px`;
  const box = stage.getBoundingClientRect();
  const start = {
    x: box.left + note.offsetLeft + origin.x,
    y: box.top + note.offsetTop + origin.y,
  };
  const to = (spot: HTMLElement) => {
    const rect = spot.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2 - start.x,
      y: rect.top + rect.height / 2 - start.y,
      k: rect.width / width,
    };
  };
  const door = to(spots.door);
  const floor = to(spots.floor);
  const tilt =
    getComputedStyle(note).getPropertyValue('--tilt').trim() || '0deg';
  const pose = (
    x: number,
    y: number,
    turn: string,
    skew: number,
    sx: number,
    sy = sx,
  ) =>
    `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${turn}) skewX(${skew}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
  const rest = pose(0, 0, tilt, 0, 1);
  const atDoor = pose(door.x, door.y, '-9deg', -9, door.k, door.k * 0.94);
  const onFloor = pose(floor.x, floor.y, '-7deg', -34, floor.k, floor.k * 0.5);

  // 去程的每一段都补齐到同样长，倒着放就是原路回来
  const play = (
    node: Element,
    frames: Frames,
    { at = 0, for: duration, ease = 'linear' }: Timing,
  ) =>
    node.animate(frames, {
      delay: at,
      duration,
      endDelay: AWAY - at - duration,
      easing: ease,
      fill: 'both',
    });

  // 盖章的位置：翻下来那一页的边上
  const drop = fold * 2 - (sealY + size / 2) - size * 0.08;
  const sealAt = (z: number, y: number, k = 1) =>
    `translate3d(0, ${y.toFixed(1)}px, ${z}px) scale(${k})`;
  const out = [
    // 先从胶带下面抽出来，滑出去以后在最上面
    play(
      root,
      [
        { zIndex: 2 },
        { zIndex: 2, offset: 0.6 },
        { zIndex: 4, offset: 0.6 },
        { zIndex: 4 },
      ],
      { for: AWAY },
    ),
    // 火漆：按下去，提起来让出纸边，再盖下来
    play(
      wax,
      [
        { transform: sealAt(2, 0, 0.93), easing: 'cubic-bezier(.3,0,.2,1)' },
        {
          transform: sealAt(120, drop * 0.4, 1.02),
          offset: 0.42,
          easing: 'ease-in-out',
        },
        {
          transform: sealAt(120, drop, 1.02),
          offset: 0.7,
          easing: 'cubic-bezier(.6,0,.9,.5)',
        },
        { transform: sealAt(16, drop, 0.94), offset: 0.86 },
        { transform: sealAt(16, drop, 1) },
      ],
      { at: 60, for: 700 },
    ),
    // 上半张翻下来：到底时弹一下，纸不是贴死的
    play(
      flap,
      [
        { transform: 'rotateX(0deg)', easing: 'cubic-bezier(.5,0,.35,1)' },
        {
          transform: 'rotateX(-177deg)',
          offset: 0.8,
          easing: 'cubic-bezier(.2,.6,.4,1)',
        },
        {
          transform: 'rotateX(-168deg)',
          offset: 0.89,
          easing: 'cubic-bezier(.5,0,.8,.4)',
        },
        { transform: 'rotateX(-178.5deg)' },
      ],
      { at: 110, for: 580 },
    ),
    play(frontShade, [{ opacity: 0 }, { opacity: 0.5 }], { at: 110, for: 260 }),
    play(backShade, [{ opacity: 0.75 }, { opacity: 0 }], { at: 330, for: 330 }),
    play(lowShade, [{ opacity: 0 }, { opacity: 0.8 }], { at: 200, for: 380 }),
    // 盖章的那一下把纸压低一点，然后松手滑出去
    play(
      body,
      [
        { transform: rest },
        { transform: rest, offset: 0.44 },
        {
          transform: pose(0, 4, tilt, 0, 0.988),
          offset: 0.5,
          easing: 'cubic-bezier(.45,0,.3,1)',
        },
        {
          transform: pose(
            door.x * 0.42,
            door.y * 0.42 - Math.min(46, 30 + Math.abs(door.x) * 0.04),
            '-6deg',
            -5,
            1 + (door.k - 1) * 0.5,
          ),
          offset: 0.74,
          easing: 'cubic-bezier(.3,.5,.2,1)',
        },
        { transform: atDoor },
      ],
      { for: AWAY },
    ),
    play(
      shadow,
      [
        { transform: `${rest} translate(0, 0)`, opacity: 0 },
        {
          transform: `${rest} translate(4px, 10px)`,
          opacity: 0.55,
          offset: 0.48,
        },
        {
          transform: `${pose(door.x * 0.42 + 40, door.y * 0.42 + 46, '-6deg', -14, 1 + (door.k - 1) * 0.5)}`,
          opacity: 0.32,
          offset: 0.74,
        },
        {
          transform: pose(door.x + 16, door.y + 34, '-9deg', -18, door.k),
          opacity: 0.4,
        },
      ],
      { for: AWAY },
    ),
  ];

  const away = settle(out, AWAY).then(() => {
    // 停在门口等回音：轻轻浮着
    float.classList.add('is-waiting');
  });

  return {
    away,
    async land() {
      float.classList.remove('is-waiting');
      const go = [
        body.animate(
          [
            { transform: atDoor, easing: 'cubic-bezier(.5,0,.6,1)' },
            {
              transform: pose(
                (door.x + floor.x) / 2,
                (door.y + floor.y) / 2 - 16,
                '-10deg',
                -20,
                (door.k + floor.k) / 2,
                (door.k * 0.94 + floor.k * 0.5) / 2,
              ),
              offset: 0.5,
              easing: 'cubic-bezier(.2,.4,.3,1)',
            },
            { transform: onFloor },
          ],
          { duration: LAND, fill: 'forwards' },
        ),
        shadow.animate(
          [
            {
              transform: pose(door.x + 16, door.y + 34, '-9deg', -18, door.k),
              opacity: 0.4,
            },
            {
              transform: pose(
                floor.x + 2,
                floor.y + 3,
                '-7deg',
                -34,
                floor.k,
                floor.k * 0.5,
              ),
              opacity: 0.5,
            },
          ],
          { duration: LAND, easing: 'ease-in-out', fill: 'forwards' },
        ),
      ];
      await settle(go, LAND);
    },
    async back() {
      float.classList.remove('is-waiting');
      for (const one of out) {
        one.updatePlaybackRate(1.12);
        one.reverse();
      }
      await settle(out, AWAY);
    },
    clear() {
      for (const one of out) one.cancel();
      root.remove();
    },
  };
}
