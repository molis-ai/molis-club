// 画廊 · 海边汇合图：三个人从三个方向出发，拖动集合点，三条路线和到达时间重画。
// 地图是一张 800×520 的手绘小图，路网和各人的走法都在这里；路线用最短用时算。示例数据，地名是泛称。

export type SpotId = 'fish' | 'pier' | 'bridge' | 'reef' | 'light';
export type FriendId = 'ning' | 'man' | 'zhou';
export type RoadKind = 'rail' | 'main' | 'street' | 'coast';

export interface Point {
  x: number;
  y: number;
}

export const meetupMap = {
  width: 800,
  height: 520,
  /** 画布上 1 个单位合多少米 */
  metersPerUnit: 22,
  day: '周六下午',
  sunset: 17 * 60 + 48,
} as const;

/** 路口、三个出发点、五个候选地点 */
export const meetupNodes: Record<string, Point> = {
  north: { x: 140, y: 56 },
  west: { x: 52, y: 286 },
  south: { x: 236, y: 486 },
  a: { x: 140, y: 150 },
  b: { x: 300, y: 128 },
  c: { x: 468, y: 108 },
  d: { x: 640, y: 96 },
  e: { x: 200, y: 290 },
  f: { x: 360, y: 268 },
  g: { x: 522, y: 218 },
  h: { x: 326, y: 398 },
  fish: { x: 404, y: 452 },
  pier: { x: 478, y: 392 },
  bridge: { x: 562, y: 330 },
  reef: { x: 650, y: 262 },
  light: { x: 742, y: 178 },
};

export const meetupRoads: readonly (readonly [string, string, RoadKind])[] = [
  // 地铁：城北一路向东，只有坐车的人能走
  ['north', 'b', 'rail'],
  ['b', 'c', 'rail'],
  ['c', 'd', 'rail'],
  // 干道
  ['north', 'a', 'main'],
  ['a', 'b', 'main'],
  ['b', 'c', 'main'],
  ['c', 'd', 'main'],
  ['a', 'e', 'main'],
  ['west', 'e', 'main'],
  ['e', 'f', 'main'],
  ['f', 'g', 'main'],
  ['b', 'f', 'main'],
  ['c', 'g', 'main'],
  // 小路
  ['e', 'h', 'street'],
  ['f', 'h', 'street'],
  ['south', 'h', 'street'],
  ['h', 'fish', 'street'],
  ['f', 'pier', 'street'],
  ['g', 'bridge', 'street'],
  ['g', 'reef', 'street'],
  ['d', 'reef', 'street'],
  ['d', 'light', 'street'],
  // 沿海步道：只有骑车的人能走
  ['south', 'fish', 'coast'],
  ['fish', 'pier', 'coast'],
  ['pier', 'bridge', 'coast'],
  ['bridge', 'reef', 'coast'],
  ['reef', 'light', 'coast'],
];

/** 各种走法在各种路上的时速（公里）。0 表示走不了 */
const SPEED: Record<'transit' | 'car' | 'bike', Record<RoadKind, number>> = {
  transit: { rail: 42, main: 19, street: 12, coast: 0 },
  car: { rail: 0, main: 40, street: 24, coast: 0 },
  bike: { rail: 0, main: 14, street: 13, coast: 16 },
};

export interface Friend {
  id: FriendId;
  name: string;
  from: string;
  origin: string;
  mode: 'transit' | 'car' | 'bike';
  modeName: string;
  /** 出发时刻（从零点起的分钟数） */
  depart: number;
}

export const meetupFriends: readonly Friend[] = [
  { id: 'ning', name: '阿宁', from: '城北', origin: 'north', mode: 'transit', modeName: '地铁转公交', depart: 15 * 60 + 30 },
  { id: 'man', name: '小满', from: '西郊', origin: 'west', mode: 'car', modeName: '开车', depart: 15 * 60 + 35 },
  { id: 'zhou', name: '老周', from: '南岸', origin: 'south', mode: 'bike', modeName: '骑车', depart: 15 * 60 + 30 },
] as const;

export interface Spot {
  id: SpotId;
  name: string;
  /** 开车的人停好车再走过来要几分钟 */
  park: number;
  /** 这个地方的一句实情 */
  note: string;
}

/** 沿海岸从西南到东北 */
export const meetupSpots: readonly Spot[] = [
  { id: 'fish', name: '渔市口', park: 4, note: '离南岸最近，下午收摊后很清静。' },
  { id: 'pier', name: '老码头', park: 5, note: '有长椅，面朝正西。' },
  { id: 'bridge', name: '沙洲栈桥', park: 9, note: '车停在六百米外，要走一段。' },
  { id: 'reef', name: '礁石滩', park: 14, note: '退潮才露出来，车位少。' },
  { id: 'light', name: '东岸灯塔', park: 6, note: '看日落最好，也最远。' },
] as const;

export const meetupLabels = {
  meet: '碰头',
  wait: '先到的人等',
  light: '日落前还剩',
  recommended: '推荐',
  first: '先到',
  last: '最后到',
  back: (name: string) => `回到${name}`,
} as const;

/** 15:35 */
export function clock(minutes: number): string {
  const m = Math.round(minutes);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}

/** 2 小时 36 分 / 48 分钟 */
export function span(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} 分钟`;
  return m % 60 ? `${Math.floor(m / 60)} 小时 ${m % 60} 分` : `${m / 60} 小时`;
}

function length(a: string, b: string): number {
  const p = meetupNodes[a];
  const q = meetupNodes[b];
  return Math.hypot(p.x - q.x, p.y - q.y);
}

export interface Leg {
  /** 途经的节点，从出发点到集合点 */
  path: string[];
  /** 路上用时（分钟），开车的含停车 */
  minutes: number;
  arrive: number;
}

/** 一个人到一个地点：按他的走法找用时最短的路 */
export function routeFor(friend: Friend, spot: Spot): Leg {
  const speed = SPEED[friend.mode];
  const time: Record<string, number> = { [friend.origin]: 0 };
  const prev: Record<string, string> = {};
  const done = new Set<string>();
  for (;;) {
    let at: string | null = null;
    for (const key of Object.keys(time)) {
      if (!done.has(key) && (at === null || time[key] < time[at])) at = key;
    }
    if (at === null || at === spot.id) break;
    done.add(at);
    for (const [u, v, kind] of meetupRoads) {
      const next = u === at ? v : v === at ? u : null;
      if (!next || !speed[kind]) continue;
      const cost = ((length(u, v) * meetupMap.metersPerUnit) / 1000 / speed[kind]) * 60;
      if (time[at] + cost < (time[next] ?? Infinity)) {
        time[next] = time[at] + cost;
        prev[next] = at;
      }
    }
  }
  const path = [spot.id as string];
  while (prev[path[0]]) path.unshift(prev[path[0]]);
  const minutes = Math.round(time[spot.id] + (friend.mode === 'car' ? spot.park : 0));
  return { path, minutes, arrive: friend.depart + minutes };
}

export interface MeetPlan {
  spot: Spot;
  legs: Record<FriendId, Leg>;
  /** 最后一个人到的时刻，也就是碰头的时刻 */
  meet: number;
  first: FriendId;
  last: FriendId;
  /** 最早到的人要等多久 */
  wait: number;
  /** 碰头后离日落还有多久 */
  daylight: number;
}

export function planFor(spotId: SpotId): MeetPlan {
  const spot = meetupSpots.find((s) => s.id === spotId) ?? meetupSpots[0];
  const legs = Object.fromEntries(meetupFriends.map((f) => [f.id, routeFor(f, spot)])) as Record<
    FriendId,
    Leg
  >;
  const order = meetupFriends.map((f) => f.id).sort((p, q) => legs[p].arrive - legs[q].arrive);
  const first = order[0];
  const last = order[order.length - 1];
  const meet = legs[last].arrive;
  return {
    spot,
    legs,
    meet,
    first,
    last,
    wait: meet - legs[first].arrive,
    daylight: meetupMap.sunset - meet,
  };
}

/** 推荐的集合点：谁都不用等太久（到达时间差最小），一样时取碰头更早的 */
export function recommendedSpot(): SpotId {
  return meetupSpots
    .map((s) => planFor(s.id))
    .sort((p, q) => p.wait - q.wait || p.meet - q.meet)[0].spot.id;
}

const nameOf = (id: FriendId) => meetupFriends.find((f) => f.id === id)?.name ?? '';

/** 选中这个地点时，AI 的一句话 */
export function meetupAdvice(spotId: SpotId): { text: string; back: SpotId | null } {
  const best = planFor(recommendedSpot());
  const plan = planFor(spotId);
  if (plan.spot.id === best.spot.id) {
    return {
      text: `${plan.spot.name}：三个人到达只差 ${plan.wait} 分钟，${clock(plan.meet)} 就能碰上。`,
      back: null,
    };
  }
  return {
    text: `在${plan.spot.name}，${nameOf(plan.first)}要等 ${plan.wait} 分钟，${nameOf(plan.last)}最后到。${best.spot.name}只差 ${best.wait} 分钟。`,
    back: best.spot.id,
  };
}

/** 离画布上某一点最近的候选地点 */
export function nearestSpot(x: number, y: number): SpotId {
  let best: SpotId = meetupSpots[0].id;
  let min = Infinity;
  for (const s of meetupSpots) {
    const p = meetupNodes[s.id];
    const dist = Math.hypot(p.x - x, p.y - y);
    if (dist < min) {
      min = dist;
      best = s.id;
    }
  }
  return best;
}
