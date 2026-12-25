// 画廊 · 三轨唱片：人声、吉他、雨声三只旋钮，拧一下，叠合波形和唱片上的三圈纹带一起变。
// 没有真实声音，波形和能量曲线都由下面的纯函数画出来。示例数据。

export type TrackId = 'voice' | 'guitar' | 'rain';
export type Levels = Record<TrackId, number>;

export const vinylTracks: readonly { id: TrackId; name: string; hint: string }[] = [
  { id: 'voice', name: '人声', hint: '低声哼唱' },
  { id: 'guitar', name: '吉他', hint: '尼龙弦' },
  { id: 'rain', name: '雨声', hint: '窗外' },
] as const;

export const vinylDemo = {
  title: '今晚的小样',
  /** 小样时长（秒） */
  length: 168,
  silent: '无声示意',
  save: '存到这里',
  empty: '空着',
  energy: '能量',
} as const;

export const vinylDefault: Levels = { voice: 62, guitar: 48, rain: 24 };

export interface Take {
  id: string;
  note: string;
  levels: Levels | null;
}

export const vinylTakes: readonly Take[] = [
  { id: 'A', note: '昨晚那版', levels: { voice: 62, guitar: 48, rain: 24 } },
  { id: 'B', note: '雨大一点', levels: { voice: 34, guitar: 40, rain: 72 } },
  { id: 'C', note: '', levels: null },
] as const;

const ORDER: readonly TrackId[] = ['voice', 'guitar', 'rain'];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** 2:48 */
export function mmss(seconds: number): string {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** 三条音轨各占几成。全关时都是 0 */
export function shares(levels: Levels): Levels {
  const sum = levels.voice + levels.guitar + levels.rain;
  if (sum <= 0) return { voice: 0, guitar: 0, rain: 0 };
  return { voice: levels.voice / sum, guitar: levels.guitar / sum, rain: levels.rain / sum };
}

export interface Band {
  id: TrackId;
  /** 外沿半径 */
  outer: number;
  /** 内沿半径 */
  inner: number;
}

/** 唱片上的三圈纹带：从外到内是人声、吉他、雨声，宽度按占比分。关掉的音轨没有纹带 */
export function bands(levels: Levels, outer = 196, inner = 62, gap = 5): Band[] {
  const part = shares(levels);
  const on = ORDER.filter((id) => levels[id] > 0);
  const room = outer - inner - gap * Math.max(0, on.length - 1);
  let edge = outer;
  return on.map((id) => {
    const width = room * part[id];
    const band = { id, outer: edge, inner: edge - width };
    edge -= width + gap;
    return band;
  });
}

const frac = (v: number) => v - Math.floor(v);
/** 固定的伪随机，同一个 i 永远得到同一个值 */
const noise = (i: number) => frac(Math.sin(i * 127.1 + 311.7) * 43758.5453) * 2 - 1;

/** 单条音轨的样子（幅度 -1…1），x 是 0…1 的位置 */
export function trackShape(id: TrackId, x: number, i: number): number {
  if (id === 'voice') {
    const phrase = 0.3 + 0.7 * Math.pow(Math.abs(Math.sin(Math.PI * x * 3.5)), 1.4);
    return phrase * Math.sin(2 * Math.PI * x * 9 + 0.9 * Math.sin(2 * Math.PI * x * 2));
  }
  if (id === 'guitar') {
    const pluck = frac(x * 12);
    return Math.exp(-5.5 * pluck) * Math.sin(2 * Math.PI * x * 46);
  }
  return 0.62 * (0.6 * noise(i) + 0.4 * noise(i + 1));
}

/** 一条音轨按音量缩放后的波形 */
export function layer(id: TrackId, level: number, n = 180): number[] {
  return Array.from({ length: n }, (_, i) => (trackShape(id, i / (n - 1), i) * level) / 100);
}

/** 三条叠在一起的波形（-1…1） */
export function waveform(levels: Levels, n = 180): number[] {
  const parts = ORDER.map((id) => layer(id, levels[id], n));
  return Array.from({ length: n }, (_, i) =>
    clamp((parts[0][i] + parts[1][i] + parts[2][i]) / 1.5, -1, 1),
  );
}

/** 整首小样里每条音轨的起伏（0…1）：人声有主副歌，吉他从头垫到尾，雨声一直在 */
function arc(id: TrackId, x: number): number {
  const fade = clamp(x / 0.05) * clamp((1 - x) / 0.07);
  if (id === 'voice') {
    const chorus = (x > 0.34 && x < 0.54) || (x > 0.68 && x < 0.9) ? 1 : 0.42;
    return fade * (x < 0.09 ? 0 : chorus);
  }
  if (id === 'guitar') return fade * (0.55 + 0.3 * clamp((x - 0.6) / 0.3));
  return clamp(x / 0.03) * (0.5 + 0.12 * Math.sin(2 * Math.PI * x * 1.5));
}

/** 时长内的能量曲线（0…1） */
export function energy(levels: Levels, n = 56): number[] {
  return Array.from({ length: n }, (_, i) => {
    const x = i / (n - 1);
    const sum = ORDER.reduce((acc, id) => acc + Math.pow((levels[id] / 100) * arc(id, x), 2), 0);
    return clamp(Math.sqrt(sum) / 1.15);
  });
}

/** 这一版听起来像什么：看三条音轨的占比落在哪一段 */
export function feel(levels: Levels): string {
  const sum = levels.voice + levels.guitar + levels.rain;
  if (sum === 0) return '三只旋钮都关着，这一版是空的。';
  if (sum < 45) return '太轻了，像还没开始。';
  const part = shares(levels);
  if (part.rain > 0.5) return '像隔着窗听，人在屋里，歌在雨后面。';
  if (part.voice > 0.55) return '人声贴在耳边，吉他只剩一点影子。';
  if (part.guitar > 0.55) return '一把吉他撑着，人声退到后面。';
  if (Math.max(part.voice, part.guitar, part.rain) < 0.4) return '三样都在，谁也不抢。';
  if (part.voice >= part.guitar && part.guitar >= part.rain) return '人声在前，吉他托着，雨在远处。';
  if (part.rain >= part.guitar && part.rain >= part.voice) return '雨最响，歌是雨里顺带听见的。';
  if (part.guitar >= part.voice && part.voice >= part.rain) return '吉他领着走，人声跟在半步之后。';
  if (part.voice >= part.rain && part.rain >= part.guitar) return '人声和雨挨着，吉他偶尔冒一下。';
  return '吉他和雨搭着，人声偶尔冒出来。';
}

export function sameLevels(a: Levels, b: Levels | null): boolean {
  return !!b && a.voice === b.voice && a.guitar === b.guitar && a.rain === b.rain;
}
