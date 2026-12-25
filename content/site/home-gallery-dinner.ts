// 画廊 · 家宴菜单：六个人的一桌菜，换一道，采购清单、预算和下锅顺序跟着改。
// 一位不吃辣，一位吃素。清单合并、预算、倒推的备菜时间都是纯函数。示例数据。

export type SlotId = 'cold1' | 'cold2' | 'main' | 'stir' | 'green' | 'soup' | 'staple' | 'sweet';
/** 做法决定它在时间条上怎么排：炒要守在锅边、最后做；蒸炖煮烤和冷藏不占手 */
export type CookKind = 'wok' | 'steam' | 'stew' | 'boil' | 'oven' | 'cold';
export type DishLook =
  | 'pile'
  | 'chunks'
  | 'slices'
  | 'rounds'
  | 'cubes'
  | 'block'
  | 'fish'
  | 'florets'
  | 'soup'
  | 'rice'
  | 'noodle'
  | 'bowl';
export type DinerId = 'zhou' | 'an';

export interface Dish {
  id: string;
  name: string;
  spicy?: boolean;
  /** 素食的人能不能吃 */
  veg?: boolean;
  kind: CookKind;
  /** 时间条上写的那个字 */
  verb: string;
  /** 切配要动手的分钟数 */
  prep: number;
  /** 上灶或冷藏的分钟数 */
  cook: number;
  look: DishLook;
  colors: readonly [string, string, string];
  needs: readonly (readonly [string, number])[];
}

export const dinnerMeta = {
  title: '周六家宴',
  people: 6,
  /** 开饭时刻（从零点起的分钟数） */
  serve: 18 * 60 + 30,
  swap: '换成',
  shopping: '采购清单',
  budget: '预算',
  order: '下锅顺序',
  more: '要多买',
  have: '家里有',
  dropped: '不用买了',
  prepStart: '开始备菜',
  /** 时间条的图例：切配、不占手的上灶、要守着的炒 */
  key: ['切配', '炖蒸冷藏', '守着炒'],
  serveAt: '开饭',
} as const;

export const dinnerDiners: readonly { id: DinerId; name: string; rule: string }[] = [
  { id: 'zhou', name: '小周', rule: '不吃辣' },
  { id: 'an', name: '安安', rule: '吃素' },
] as const;

export const dinnerSlots: readonly { id: SlotId; course: string; dishes: readonly Dish[] }[] = [
  {
    id: 'cold1',
    course: '凉菜',
    dishes: [
      { id: 'cucumber', name: '拍黄瓜', veg: true, kind: 'cold', verb: '腌', prep: 6, cook: 10, look: 'chunks', colors: ['#a8c686', '#d8e6b8', '#f1ead8'], needs: [['黄瓜', 3], ['蒜', 4], ['香醋', 1]] },
      { id: 'chicken', name: '口水鸡', spicy: true, kind: 'cold', verb: '冰镇', prep: 12, cook: 25, look: 'slices', colors: ['#ecd2aa', '#c0452f', '#7d9a57'], needs: [['鸡腿', 3], ['红油', 1], ['花生', 1], ['香菜', 1]] },
      { id: 'lotus', name: '桂花糯米藕', veg: true, kind: 'cold', verb: '焖', prep: 10, cook: 90, look: 'rounds', colors: ['#c98a6b', '#f3dfb4', '#e3b04b'], needs: [['莲藕', 2], ['糯米', 1], ['糖桂花', 1]] },
    ],
  },
  {
    id: 'cold2',
    course: '凉菜',
    dishes: [
      { id: 'fungus', name: '凉拌木耳', veg: true, kind: 'cold', verb: '拌', prep: 8, cook: 15, look: 'pile', colors: ['#4f433d', '#d9b36a', '#8fae6a'], needs: [['木耳', 1], ['洋葱', 1], ['香菜', 1]] },
      { id: 'beef', name: '卤牛腱', kind: 'cold', verb: '卤', prep: 8, cook: 100, look: 'slices', colors: ['#8a5a44', '#b9825f', '#f1ead8'], needs: [['牛腱', 600], ['卤料包', 1]] },
      { id: 'tofu-egg', name: '皮蛋豆腐', veg: true, kind: 'cold', verb: '拌', prep: 6, cook: 5, look: 'block', colors: ['#f6f1e4', '#56645b', '#8fae6a'], needs: [['内酯豆腐', 1], ['皮蛋', 2], ['葱', 1]] },
    ],
  },
  {
    id: 'main',
    course: '大菜',
    dishes: [
      { id: 'bass', name: '清蒸鲈鱼', kind: 'steam', verb: '蒸', prep: 12, cook: 12, look: 'fish', colors: ['#e3e6e0', '#8fae6a', '#e9a35c'], needs: [['鲈鱼', 1], ['蒸鱼豉油', 1], ['葱', 2], ['姜', 1]] },
      { id: 'pork-belly', name: '红烧肉', kind: 'stew', verb: '炖', prep: 15, cook: 70, look: 'cubes', colors: ['#9a4a33', '#c7714f', '#f1ead8'], needs: [['五花肉', 800], ['冰糖', 1], ['姜', 1]] },
      { id: 'boiled-fish', name: '水煮鱼', spicy: true, kind: 'wok', verb: '煮', prep: 20, cook: 15, look: 'soup', colors: ['#c0392b', '#f4e8d6', '#7d9a57'], needs: [['黑鱼片', 1], ['豆芽', 1], ['干辣椒', 1], ['花椒', 1]] },
    ],
  },
  {
    id: 'stir',
    course: '小炒',
    dishes: [
      { id: 'celery', name: '西芹百合炒腰果', veg: true, kind: 'wok', verb: '炒', prep: 10, cook: 5, look: 'pile', colors: ['#b9d39a', '#f6efdc', '#d9a868'], needs: [['西芹', 1], ['鲜百合', 2], ['腰果', 1]] },
      { id: 'twice-pork', name: '回锅肉', spicy: true, kind: 'wok', verb: '炒', prep: 12, cook: 8, look: 'pile', colors: ['#b5553a', '#8fae6a', '#e2b48c'], needs: [['五花肉', 400], ['青蒜', 1], ['豆瓣酱', 1]] },
      { id: 'mapo', name: '素麻婆豆腐', spicy: true, veg: true, kind: 'wok', verb: '烧', prep: 8, cook: 8, look: 'cubes', colors: ['#c44a32', '#f6f1e4', '#7d9a57'], needs: [['北豆腐', 2], ['豆瓣酱', 1], ['花椒', 1], ['香菇', 6]] },
    ],
  },
  {
    id: 'green',
    course: '时蔬',
    dishes: [
      { id: 'broccoli', name: '蒜蓉西兰花', veg: true, kind: 'wok', verb: '炒', prep: 6, cook: 4, look: 'florets', colors: ['#6f9a58', '#9dc07f', '#f6efdc'], needs: [['西兰花', 2], ['蒜', 6]] },
      { id: 'beans', name: '干煸四季豆', spicy: true, veg: true, kind: 'wok', verb: '煸', prep: 8, cook: 9, look: 'pile', colors: ['#7d9a57', '#c0452f', '#5a6e3c'], needs: [['四季豆', 500], ['干辣椒', 1], ['芽菜', 1]] },
      { id: 'three', name: '地三鲜', veg: true, kind: 'wok', verb: '炒', prep: 12, cook: 10, look: 'chunks', colors: ['#6b4a6e', '#d9b36a', '#7d9a57'], needs: [['茄子', 2], ['土豆', 2], ['青椒', 2]] },
    ],
  },
  {
    id: 'soup',
    course: '汤',
    dishes: [
      { id: 'rib-soup', name: '玉米排骨汤', kind: 'stew', verb: '炖', prep: 10, cook: 80, look: 'soup', colors: ['#f0e2b8', '#e9c46a', '#c98a6b'], needs: [['排骨', 600], ['甜玉米', 2], ['胡萝卜', 1], ['姜', 1]] },
      { id: 'tomato-soup', name: '番茄蛋花汤', veg: true, kind: 'wok', verb: '煮', prep: 5, cook: 8, look: 'soup', colors: ['#e2674a', '#f6d77a', '#f8ead9'], needs: [['番茄', 3], ['鸡蛋', 2], ['葱', 1]] },
      { id: 'mushroom-soup', name: '菌菇豆腐汤', veg: true, kind: 'stew', verb: '炖', prep: 8, cook: 25, look: 'soup', colors: ['#efe6d2', '#b79a7a', '#f6f1e4'], needs: [['鲜菌菇', 1], ['内酯豆腐', 1], ['姜', 1]] },
    ],
  },
  {
    id: 'staple',
    course: '主食',
    dishes: [
      { id: 'rice', name: '米饭', veg: true, kind: 'boil', verb: '煮', prep: 3, cook: 35, look: 'rice', colors: ['#fbf8f0', '#efe9da', '#ffffff'], needs: [['大米', 600]] },
      { id: 'noodle', name: '葱油拌面', veg: true, kind: 'wok', verb: '拌', prep: 8, cook: 6, look: 'noodle', colors: ['#e8cf9a', '#7d9a57', '#b98552'], needs: [['细面', 1], ['小葱', 2]] },
      { id: 'claypot', name: '腊味煲仔饭', kind: 'stew', verb: '煲', prep: 10, cook: 30, look: 'rice', colors: ['#f4ead4', '#a8483a', '#7d9a57'], needs: [['腊肠', 1], ['小油菜', 1], ['大米', 600]] },
    ],
  },
  {
    id: 'sweet',
    course: '甜品',
    dishes: [
      { id: 'mango', name: '杨枝甘露', veg: true, kind: 'cold', verb: '冷藏', prep: 15, cook: 60, look: 'bowl', colors: ['#f4c55c', '#f9e6ae', '#e98a6a'], needs: [['芒果', 3], ['西柚', 1], ['椰浆', 1], ['西米', 1]] },
      { id: 'dumpling', name: '酒酿圆子', veg: true, kind: 'wok', verb: '煮', prep: 3, cook: 8, look: 'bowl', colors: ['#f8f1e2', '#ffffff', '#e3b04b'], needs: [['小圆子', 1], ['酒酿', 1], ['糖桂花', 1]] },
      { id: 'apple', name: '烤苹果', veg: true, kind: 'oven', verb: '烤', prep: 8, cook: 40, look: 'rounds', colors: ['#c9573d', '#e9b36a', '#8a5a44'], needs: [['苹果', 6], ['肉桂粉', 1], ['黄油', 1]] },
    ],
  },
] as const;

export type Menu = Record<SlotId, string>;

/** AI 一开始配的那桌 */
export const dinnerDefault: Menu = {
  cold1: 'cucumber',
  cold2: 'fungus',
  main: 'bass',
  stir: 'celery',
  green: 'broccoli',
  soup: 'rib-soup',
  staple: 'rice',
  sweet: 'mango',
};

type Aisle = 'fresh' | 'veg' | 'dry';

/** 食材：单位、单价、在清单里归哪一栏；home 表示家里已经有 */
const GOODS: Record<string, { unit: string; price: number; aisle: Aisle; home?: boolean }> = {
  鸡腿: { unit: '只', price: 9, aisle: 'fresh' },
  牛腱: { unit: '克', price: 0.11, aisle: 'fresh' },
  内酯豆腐: { unit: '盒', price: 4, aisle: 'fresh' },
  北豆腐: { unit: '块', price: 3.5, aisle: 'fresh' },
  皮蛋: { unit: '个', price: 2.5, aisle: 'fresh' },
  鲈鱼: { unit: '条', price: 46, aisle: 'fresh' },
  五花肉: { unit: '克', price: 0.044, aisle: 'fresh' },
  黑鱼片: { unit: '份', price: 42, aisle: 'fresh' },
  排骨: { unit: '克', price: 0.07, aisle: 'fresh' },
  腊肠: { unit: '包', price: 28, aisle: 'fresh' },
  鸡蛋: { unit: '个', price: 1.2, aisle: 'fresh', home: true },
  黄瓜: { unit: '根', price: 2.5, aisle: 'veg' },
  香菜: { unit: '把', price: 3, aisle: 'veg' },
  莲藕: { unit: '节', price: 9, aisle: 'veg' },
  洋葱: { unit: '个', price: 2.5, aisle: 'veg' },
  豆芽: { unit: '袋', price: 3, aisle: 'veg' },
  西芹: { unit: '把', price: 6, aisle: 'veg' },
  鲜百合: { unit: '头', price: 7, aisle: 'veg' },
  青蒜: { unit: '把', price: 4, aisle: 'veg' },
  香菇: { unit: '朵', price: 1.2, aisle: 'veg' },
  西兰花: { unit: '颗', price: 6.5, aisle: 'veg' },
  四季豆: { unit: '克', price: 0.018, aisle: 'veg' },
  茄子: { unit: '根', price: 4, aisle: 'veg' },
  土豆: { unit: '个', price: 2, aisle: 'veg' },
  青椒: { unit: '个', price: 2, aisle: 'veg' },
  甜玉米: { unit: '根', price: 4, aisle: 'veg' },
  胡萝卜: { unit: '根', price: 1.5, aisle: 'veg' },
  番茄: { unit: '个', price: 3, aisle: 'veg' },
  鲜菌菇: { unit: '盒', price: 12, aisle: 'veg' },
  小葱: { unit: '把', price: 2.5, aisle: 'veg' },
  小油菜: { unit: '把', price: 4, aisle: 'veg' },
  芒果: { unit: '个', price: 9, aisle: 'veg' },
  西柚: { unit: '个', price: 8, aisle: 'veg' },
  苹果: { unit: '个', price: 4, aisle: 'veg' },
  蒜: { unit: '瓣', price: 0.3, aisle: 'veg', home: true },
  姜: { unit: '块', price: 1, aisle: 'veg', home: true },
  葱: { unit: '根', price: 0.5, aisle: 'veg', home: true },
  红油: { unit: '瓶', price: 16, aisle: 'dry' },
  花生: { unit: '包', price: 8, aisle: 'dry' },
  糯米: { unit: '袋', price: 12, aisle: 'dry' },
  糖桂花: { unit: '瓶', price: 18, aisle: 'dry' },
  木耳: { unit: '包', price: 15, aisle: 'dry' },
  卤料包: { unit: '包', price: 9, aisle: 'dry' },
  蒸鱼豉油: { unit: '瓶', price: 14, aisle: 'dry' },
  冰糖: { unit: '袋', price: 7, aisle: 'dry' },
  干辣椒: { unit: '包', price: 9, aisle: 'dry' },
  花椒: { unit: '包', price: 12, aisle: 'dry' },
  腰果: { unit: '包', price: 22, aisle: 'dry' },
  豆瓣酱: { unit: '瓶', price: 11, aisle: 'dry' },
  芽菜: { unit: '包', price: 5, aisle: 'dry' },
  细面: { unit: '包', price: 8, aisle: 'dry' },
  椰浆: { unit: '罐', price: 12, aisle: 'dry' },
  西米: { unit: '包', price: 6, aisle: 'dry' },
  小圆子: { unit: '袋', price: 9, aisle: 'dry' },
  酒酿: { unit: '盒', price: 8, aisle: 'dry' },
  肉桂粉: { unit: '瓶', price: 15, aisle: 'dry' },
  黄油: { unit: '块', price: 22, aisle: 'dry' },
  香醋: { unit: '勺', price: 0.5, aisle: 'dry', home: true },
  大米: { unit: '克', price: 0.008, aisle: 'dry', home: true },
};

const AISLE_ORDER: readonly Aisle[] = ['fresh', 'veg', 'dry'];

/** 18:30 */
export function clock(minutes: number): string {
  const m = Math.round(minutes);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}

export function dishIn(slot: SlotId, id: string): Dish {
  const found = dinnerSlots.find((s) => s.id === slot);
  return found?.dishes.find((d) => d.id === id) ?? dinnerSlots[0].dishes[0];
}

/** 这桌现在的八道菜，按上菜的类别顺序 */
export function dishesOf(menu: Menu): { slot: SlotId; course: string; dish: Dish }[] {
  return dinnerSlots.map((s) => ({ slot: s.id, course: s.course, dish: dishIn(s.id, menu[s.id]) }));
}

export function canEat(dish: Dish, diner: DinerId): boolean {
  return diner === 'zhou' ? !dish.spicy : !!dish.veg;
}

/** 这道菜谁吃不了 */
export function blockedFor(dish: Dish): DinerId[] {
  return dinnerDiners.map((d) => d.id).filter((id) => !canEat(dish, id));
}

/** 这桌里他还能吃几道 */
export function edibleCount(menu: Menu, diner: DinerId): number {
  return dishesOf(menu).filter((row) => canEat(row.dish, diner)).length;
}

function tally(menu: Menu): Map<string, number> {
  const need = new Map<string, number>();
  for (const { dish } of dishesOf(menu)) {
    for (const [item, qty] of dish.needs) need.set(item, (need.get(item) ?? 0) + qty);
  }
  return need;
}

export interface ShoppingLine {
  name: string;
  qty: number;
  unit: string;
  cost: number;
  /** 比 AI 配的那桌多出来的（新加的，或同一样要得更多） */
  more: boolean;
}

export interface Shopping {
  lines: ShoppingLine[];
  /** 用得到、但家里已经有的 */
  have: string[];
  /** 原来要买、现在不用了的 */
  dropped: string[];
  total: number;
  perHead: number;
  /** 比 AI 配的那桌贵多少（负数是省了） */
  delta: number;
}

function rawTotal(need: Map<string, number>): number {
  let sum = 0;
  for (const [item, qty] of need) if (!GOODS[item].home) sum += qty * GOODS[item].price;
  return sum;
}

/** 按食材合并出采购清单：家里有的单列，多出来的标出来 */
export function shoppingFor(menu: Menu): Shopping {
  const need = tally(menu);
  const base = tally(dinnerDefault);
  const lines: ShoppingLine[] = [];
  const have: string[] = [];
  for (const [name, qty] of need) {
    const good = GOODS[name];
    if (good.home) {
      have.push(name);
      continue;
    }
    lines.push({
      name,
      qty,
      unit: good.unit,
      cost: Math.round(qty * good.price * 10) / 10,
      more: qty > (base.get(name) ?? 0),
    });
  }
  lines.sort(
    (a, b) =>
      AISLE_ORDER.indexOf(GOODS[a.name].aisle) - AISLE_ORDER.indexOf(GOODS[b.name].aisle) ||
      Number(b.more) - Number(a.more),
  );
  const dropped = [...base.keys()].filter((name) => !need.has(name) && !GOODS[name].home);
  const total = Math.round(rawTotal(need));
  return {
    lines,
    have,
    dropped,
    total,
    perHead: Math.round(total / dinnerMeta.people),
    delta: total - Math.round(rawTotal(base)),
  };
}

/** 不占手的做法，各自要在开饭前多久做完 */
const FINISH_BEFORE: Record<Exclude<CookKind, 'wok'>, number> = {
  steam: 2,
  boil: 5,
  oven: 5,
  stew: 10,
  cold: 30,
};

export interface CookRow {
  slot: SlotId;
  dish: Dish;
  prep: readonly [number, number];
  cook: readonly [number, number];
  /** 上灶这一段要不要人守着 */
  tended: boolean;
}

export interface CookPlan {
  /** 按下锅（或进冰箱）的先后 */
  rows: CookRow[];
  /** 最早几点开始备菜 */
  start: number;
  serve: number;
  /** 最后守在锅边连着炒的那一段有多长 */
  wokMinutes: number;
}

/**
 * 从开饭时刻倒推。炒菜一道接一道排在最后，最快的一道最后出锅；
 * 蒸炖煮烤和冷藏各自提前做完、不占手。切配只有一双手，从后往前一件件排开。
 */
export function cookPlan(menu: Menu): CookPlan {
  const serve = dinnerMeta.serve;
  const picked = dishesOf(menu);
  const cookAt = new Map<string, readonly [number, number]>();

  let cursor = serve;
  const woks = picked.filter((row) => row.dish.kind === 'wok').sort((a, b) => a.dish.cook - b.dish.cook);
  for (const { dish } of woks) {
    cookAt.set(dish.id, [cursor - dish.cook, cursor]);
    cursor -= dish.cook;
  }
  const wokStart = cursor;
  for (const { dish } of picked) {
    if (dish.kind === 'wok') continue;
    const end = serve - FINISH_BEFORE[dish.kind];
    cookAt.set(dish.id, [end - dish.cook, end]);
  }

  const prepAt = new Map<string, readonly [number, number]>();
  let hands = wokStart;
  const byDeadline = [...picked].sort(
    (a, b) => (cookAt.get(b.dish.id)?.[0] ?? 0) - (cookAt.get(a.dish.id)?.[0] ?? 0),
  );
  for (const { dish } of byDeadline) {
    const end = Math.min(hands, cookAt.get(dish.id)?.[0] ?? hands);
    prepAt.set(dish.id, [end - dish.prep, end]);
    hands = end - dish.prep;
  }

  const rows = picked
    .map((row) => ({
      slot: row.slot,
      dish: row.dish,
      prep: prepAt.get(row.dish.id) ?? ([serve, serve] as const),
      cook: cookAt.get(row.dish.id) ?? ([serve, serve] as const),
      tended: row.dish.kind === 'wok',
    }))
    .sort((a, b) => a.cook[0] - b.cook[0] || a.prep[0] - b.prep[0]);
  return { rows, start: hands, serve, wokMinutes: serve - wokStart };
}

export interface DinnerAdvice {
  text: string;
  /** 值得一键换掉的那道：哪个位置换成哪道菜 */
  swap: { slot: SlotId; to: Dish } | null;
}

/** AI 的一句话：先看有没有人吃不上几道，再看开工是不是太早，都没有就报个平安 */
export function dinnerAdvice(menu: Menu): DinnerAdvice {
  for (const diner of dinnerDiners) {
    const count = edibleCount(menu, diner.id);
    if (count >= 5) continue;
    for (const slot of dinnerSlots) {
      const now = dishIn(slot.id, menu[slot.id]);
      if (canEat(now, diner.id)) continue;
      const to = slot.dishes.find(
        (d) => d.id !== now.id && dinnerDiners.every((other) => canEat(d, other.id)),
      );
      if (to) {
        return {
          text: `${diner.name}${diner.rule}，这桌只有 ${count} 道能动筷。把${now.name}换成${to.name}，两位都能吃。`,
          swap: { slot: slot.id, to },
        };
      }
    }
    return { text: `${diner.name}${diner.rule}，这桌只有 ${count} 道能动筷。`, swap: null };
  }
  const plan = cookPlan(menu);
  const shop = shoppingFor(menu);
  if (plan.wokMinutes > 30) {
    return {
      text: `最后要守在锅边连着炒 ${plan.wokMinutes} 分钟，客人到了你还在厨房。换一道能提前做的会从容些。`,
      swap: null,
    };
  }
  const [zhou, an] = dinnerDiners.map((d) => `${d.name}能吃 ${edibleCount(menu, d.id)} 道`);
  return {
    text: `${clock(plan.start)} 开始备菜来得及。${zhou}，${an}，每人 ¥${shop.perHead}。`,
    swap: null,
  };
}
