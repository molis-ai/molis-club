// 画廊 · 日落海报：一张露天放映的海报，拖动开场时间，天色、太阳、银幕和字色一起变。
// 太阳高度、天色、银幕可见度都是纯函数，时间一律用「从零点起的分钟数」。示例数据。

export type SunsetLayout = 'top' | 'horizon' | 'vertical';

export const sunsetPoster = {
  title: '海边露天放映',
  titleLines: ['海边', '露天放映'],
  series: '秋夜 · 第三场',
  date: '10 月 18 日 周六',
  place: '老码头沙滩',
  /** 片长（分钟） */
  film: 96,
  /** 走到车站要留的时间 */
  walk: 10,
  lastBus: 21 * 60 + 20,
  sunset: 18 * 60 + 24,
  from: 17 * 60,
  to: 20 * 60,
  step: 5,
  initial: 18 * 60 + 35,
  /** 旁边那排小样的时刻 */
  samples: [17 * 60 + 30, 18 * 60 + 20, 19 * 60, 19 * 60 + 40],
} as const;

export const sunsetLayouts: readonly { id: SunsetLayout; name: string }[] = [
  { id: 'top', name: '标题在上' },
  { id: 'horizon', name: '压在海平线' },
  { id: 'vertical', name: '竖排' },
] as const;

export const sunsetLabels = {
  sunset: '日落',
  suggested: '建议开场',
  ends: '散场',
  lastBus: '末班车',
  screen: '银幕可见',
  layout: '版式',
  start: '开场',
  jump: (time: string) => `调到 ${time}`,
} as const;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** 18:35 */
export function clock(minutes: number): string {
  const m = Math.round(minutes);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}

/** 太阳高度（度）。日落时为 0，每分钟落 0.2 度 */
export function sunAltitude(minutes: number): number {
  return (sunsetPoster.sunset - minutes) * 0.2;
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** 两个颜色按 t 混合，返回 #rrggbb */
export function mix(a: string, b: string, t: number): string {
  const x = rgb(a);
  const y = rgb(b);
  const k = clamp(t);
  return (
    '#' +
    x
      .map((v, i) =>
        Math.round(v + (y[i] - v) * k)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

/** 相对亮度 0–1 */
export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** 太阳高度 → 天顶、天腰、海平线、海面四个颜色。相邻两档之间线性过渡 */
const SKY: readonly (readonly [number, string, string, string, string])[] = [
  [17, '#9fc3dc', '#cfe0e4', '#f4e6c8', '#a9c6d1'],
  [9, '#8fb0d0', '#dcd3bf', '#f8d9a0', '#b3c0c0'],
  [4, '#8197c0', '#ecb894', '#fabb6e', '#c9a492'],
  [0.5, '#6a75ab', '#e28f7e', '#f7955a', '#b98479'],
  [-3, '#4a5290', '#b06e8e', '#ec8663', '#7a6686'],
  [-7, '#333b72', '#665688', '#bf6f7c', '#4f5078'],
  [-12, '#262c56', '#373c6b', '#58527f', '#333859'],
  [-20, '#1c2143', '#242a50', '#30365e', '#232847'],
];

export type SkyPhase = 'day' | 'golden' | 'sunset' | 'dusk' | 'night';

const PHASE_NAME: Record<SkyPhase, string> = {
  day: '白天',
  golden: '金色时刻',
  sunset: '日落',
  dusk: '暮色',
  night: '入夜',
};

export interface Sky {
  altitude: number;
  phase: SkyPhase;
  phaseName: string;
  top: string;
  mid: string;
  low: string;
  sea: string;
  /** 太阳在海平线上方的相对高度，1 在画面最高处，负数已落下 */
  sunLift: number;
  /** 海平线附近那团暖光 0–1 */
  glow: number;
  /** 第一颗星 0–1：太阳落下后才出现 */
  firstStar: number;
  /** 其余的星 0–1 */
  stars: number;
  /** 银幕看得清的程度 0–1 */
  screen: number;
}

export function skyAt(minutes: number): Sky {
  const altitude = sunAltitude(minutes);
  let i = 0;
  while (i < SKY.length - 2 && altitude < SKY[i + 1][0]) i++;
  const a = SKY[i];
  const b = SKY[i + 1];
  const t = clamp((a[0] - altitude) / (a[0] - b[0]));
  const phase: SkyPhase =
    altitude > 8
      ? 'day'
      : altitude > 2
        ? 'golden'
        : altitude > -1
          ? 'sunset'
          : altitude > -7
            ? 'dusk'
            : 'night';
  return {
    altitude,
    phase,
    phaseName: PHASE_NAME[phase],
    top: mix(a[1], b[1], t),
    mid: mix(a[2], b[2], t),
    low: mix(a[3], b[3], t),
    sea: mix(a[4], b[4], t),
    sunLift: altitude / 17,
    glow: clamp(1 - Math.abs(altitude - 1.5) / 9),
    firstStar: clamp(-altitude / 2.5),
    stars: clamp((-altitude - 4) / 8),
    screen: clamp((-altitude - 1) / 6),
  };
}

/** 这一刻的主色板：天顶、天腰、海平线、海面 */
export function palette(minutes: number): string[] {
  const sky = skyAt(minutes);
  return [sky.top, sky.mid, sky.low, sky.sea];
}

/** 天黑到够放映的第一个整点刻度 */
export function suggestedStart(): number {
  const { from, to, step } = sunsetPoster;
  for (let m = from; m <= to; m += step) if (skyAt(m).screen >= 1) return m;
  return to;
}

/** 最晚几点开场还赶得上末班车 */
export function latestStart(): number {
  const { lastBus, film, walk, step } = sunsetPoster;
  return Math.floor((lastBus - film - walk) / step) * step;
}

export type StartTone = 'early' | 'pretty' | 'soon' | 'good' | 'late';

export interface StartVerdict {
  tone: StartTone;
  text: string;
  ends: number;
  /** 值得一键跳过去的时刻；已经合适时为 null */
  jump: number | null;
}

/** 把开场定在这一刻会怎样 */
export function startVerdict(minutes: number): StartVerdict {
  const { sunset, film, lastBus } = sunsetPoster;
  const ends = minutes + film;
  const best = suggestedStart();
  const latest = latestStart();
  if (minutes > latest) {
    return {
      tone: 'late',
      text: `散场要到 ${clock(ends)}，赶不上 ${clock(lastBus)} 的末班车。`,
      ends,
      jump: latest,
    };
  }
  if (minutes >= best) {
    return {
      tone: 'good',
      text: `够暗了。${clock(ends)} 散场，离末班车还有 ${lastBus - ends} 分钟。`,
      ends,
      jump: null,
    };
  }
  if (minutes >= sunset + 10) {
    return {
      tone: 'soon',
      text: `快了，再等 ${best - minutes} 分钟银幕就清楚。`,
      ends,
      jump: best,
    };
  }
  if (minutes >= sunset - 20) {
    return { tone: 'pretty', text: '天色最好看的一刻，可银幕还是白的。', ends, jump: best };
  }
  return { tone: 'early', text: '天还亮着，银幕上什么都看不清。', ends, jump: best };
}

const DARK_INK = '#2a2420';
const LIGHT_INK = '#fff6e6';

/** 标题压在天空的哪一段，就按那一段的亮度选深字或浅字 */
export function inkFor(minutes: number, layout: SunsetLayout): string {
  const sky = skyAt(minutes);
  const under = layout === 'horizon' ? mix(sky.mid, sky.low, 0.7) : mix(sky.top, sky.mid, 0.35);
  return luminance(under) > 0.36 ? DARK_INK : LIGHT_INK;
}

/** 滑杆轨道：把整段时间的海平线颜色铺成一条 */
export function trackStops(count = 13): string[] {
  const { from, to } = sunsetPoster;
  return Array.from({ length: count }, (_, i) => {
    const sky = skyAt(from + ((to - from) * i) / (count - 1));
    return mix(sky.low, sky.mid, 0.35);
  });
}
