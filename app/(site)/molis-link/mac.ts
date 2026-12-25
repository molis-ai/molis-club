import { chair, chairPen, chores, SHOTS, type Desk } from './day';

// 工作室里那台 Mac 的屏幕，画在画布上再贴进背景，所以会跟着景深、折射和拖影一起走。
export const MAC = { width: 1600, height: 900 };

export function drawMac(
  c: CanvasRenderingContext2D,
  desk: Desk,
  wallpaper: CanvasImageSource | null,
  family: string,
) {
  const { width: W, height: H } = MAC;
  const font = (size: number, weight = 400) =>
    (c.font = `${weight} ${size}px ${family}`);
  const text = (s: string, x: number, y: number, fill: string) => {
    c.fillStyle = fill;
    c.fillText(s, x, y);
  };
  const box = (x: number, y: number, w: number, h: number, r: number) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
  };
  c.textBaseline = 'middle';
  c.textAlign = 'left';
  if (wallpaper) {
    const [iw, ih] =
      wallpaper instanceof HTMLImageElement
        ? [wallpaper.naturalWidth, wallpaper.naturalHeight]
        : [W, H];
    const s = Math.max(W / iw, H / ih);
    c.drawImage(wallpaper, (W - iw * s) / 2, (H - ih * s) / 2, iw * s, ih * s);
  } else {
    c.fillStyle = '#aab6c2';
    c.fillRect(0, 0, W, H);
  }
  c.fillStyle = 'rgb(255 255 255 / .5)';
  c.fillRect(0, 0, W, 38);
  font(20, 500);
  text('备忘录', 30, 20, '#1c1d1f');
  font(20);
  ['文件', '编辑', '显示', '窗口'].forEach((m, i) =>
    text(m, 128 + i * 66, 20, '#1c1d1f'),
  );
  c.textAlign = 'right';
  text('周六 9:41', W - 28, 20, '#1c1d1f');
  c.textAlign = 'left';

  const pane = (
    x: number,
    y: number,
    w: number,
    h: number,
    title: string,
    dark = false,
  ) => {
    c.save();
    c.shadowColor = 'rgb(14 24 36 / .42)';
    c.shadowBlur = 46;
    c.shadowOffsetY = 24;
    c.fillStyle = dark ? '#1c1d20' : '#fff';
    box(x, y, w, h, 16);
    c.fill();
    c.restore();
    c.save();
    box(x, y, w, h, 16);
    c.clip();
    c.fillStyle = dark ? '#2a2b2f' : '#f3f3f1';
    c.fillRect(x, y, w, 46);
    c.restore();
    ['#ee6a5f', '#f5bd4f', '#61c454'].forEach((dot, i) => {
      c.fillStyle = dot;
      c.beginPath();
      c.arc(x + 26 + i * 24, y + 23, 7.5, 0, 7);
      c.fill();
    });
    font(19);
    text(title, x + 106, y + 24, dark ? '#b9bbc0' : '#5d6062');
  };

  // 终端
  pane(56, 470, 690, 372, 'claude — 海报', true);
  font(21);
  const log = [
    ['› 把 48 张海报压到 2 MB 以内', '#eceef1'],
    [`⏺ 已处理 ${desk.shots} / ${SHOTS}`, '#a9b0b8'],
    ...(desk.answer
      ? [
          [
            desk.answer === 1 ? '› 宁可大一点，保住清楚' : '› 照 2 MB 压',
            '#eceef1',
          ],
          ...(desk.shots === SHOTS ? [['✓ 都好了', '#9fd3ae']] : []),
        ]
      : [
          ['最后几张会糊，怎么办？', '#f2c199'],
          ['❯ 1. 宁可大一点，保住清楚', '#eceef1'],
          ['   2. 照 2 MB 压', '#a9b0b8'],
        ]),
  ];
  log.forEach(([line, fill], i) => text(line, 88, 556 + i * 46, fill));

  // 扫描回来的图纸
  if (desk.drawing) {
    pane(1030, 96, 500, 640, '扫描.pdf');
    c.save();
    c.translate(1070, 170);
    c.scale(2.1, 2.1);
    c.lineWidth = 1.8;
    c.lineCap = c.lineJoin = 'round';
    c.strokeStyle = '#4c5257';
    c.stroke(new Path2D(chair));
    c.strokeStyle = '#b3532c';
    c.stroke(new Path2D(chairPen));
    c.restore();
    font(24);
    text('22 → 18', 1410, 366, '#b3532c');
    text('扶手再低一点', 1116, 204, '#5d6062');
  }

  // 备忘录
  const [x, y] = [desk.drawing ? 560 : 640, 116];
  pane(x, y, desk.drawing ? 560 : 780, 520, '备忘录');
  font(40, 500);
  text('放映前的清单', x + 48, y + 112, '#262728');
  chores.forEach((chore, i) => {
    const cy = y + 196 + i * 78;
    c.beginPath();
    c.arc(x + 66, cy, 17, 0, 7);
    if (desk.done[i]) {
      c.fillStyle = '#3d6478';
      c.fill();
      c.strokeStyle = '#fff';
      c.lineWidth = 4;
      c.lineCap = c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(x + 58, cy + 1);
      c.lineTo(x + 64, cy + 7);
      c.lineTo(x + 75, cy - 6);
      c.stroke();
    } else {
      c.strokeStyle = '#b3b6b8';
      c.lineWidth = 2.6;
      c.stroke();
    }
    font(30);
    text(chore, x + 106, cy + 1, desk.done[i] ? '#7b7e80' : '#262728');
  });
  c.save();
  c.translate(x + 72, y + 204 + desk.aim * 78);
  c.scale(1.7, 1.7);
  c.fillStyle = '#111';
  c.strokeStyle = '#fff';
  c.lineWidth = 1.6;
  const arrow = new Path2D(
    'M0 0 L0 19 L4.6 14.8 L7.6 21.4 L10.8 20 L7.8 13.6 L14 13.2 Z',
  );
  c.fill(arrow);
  c.stroke(arrow);
  c.restore();
}
