// 画廊 · 晚宴排座台。六张圆桌四十八位客人：挪走一位，整桌关系重排。人名与关系均为虚构的示例数据。

export type SeatGroupId = 'fam' | 'uni' | 'ex' | 'studio' | 'print' | 'band' | 'nb';

export const seatGroups: Record<SeatGroupId, { name: string; tone: string }> = {
  fam: { name: '家人', tone: '#d9a089' },
  uni: { name: '大学同学', tone: '#8fa8c9' },
  ex: { name: '老同事', tone: '#c9b07a' },
  studio: { name: '设计所', tone: '#9db39a' },
  print: { name: '印厂', tone: '#b9a3c4' },
  band: { name: '乐队朋友', tone: '#e0b48a' },
  nb: { name: '邻居', tone: '#a9b8b0' },
};

export type SeatDiet = '素食' | '海鲜过敏' | '不喝酒';

export interface SeatGuest {
  readonly id: string;
  readonly name: string;
  readonly group: SeatGroupId;
  readonly diet?: SeatDiet;
}

const g = (id: string, name: string, group: SeatGroupId, diet?: SeatDiet): SeatGuest =>
  diet ? { id, name, group, diet } : { id, name, group };

/** 数组顺序就是 AI 按回执排好的座位：每 8 位一桌，同桌内按顺时针 */
export const seatGuests: readonly SeatGuest[] = [
  // 1 桌：家人，加两位和家里熟的邻居
  g('f1', '周岚', 'fam'),
  g('f2', '周屿', 'fam'),
  g('f3', '许静仪', 'fam', '海鲜过敏'),
  g('f4', '许安', 'fam'),
  g('f5', '周一禾', 'fam'),
  g('f6', '姜可', 'fam'),
  g('n1', '陈姨', 'nb'),
  g('n2', '老吴', 'nb', '不喝酒'),
  // 2 桌：大学同学
  g('u1', '沈知远', 'uni'),
  g('u2', '陆蔓', 'uni', '素食'),
  g('u3', '何以宁', 'uni'),
  g('u4', '秦朗', 'uni'),
  g('u5', '宋词', 'uni'),
  g('u6', '白露', 'uni'),
  g('u7', '顾川', 'uni'),
  g('u8', '叶青', 'uni'),
  // 3 桌：老同事
  g('e1', '方棠', 'ex'),
  g('e2', '罗一鸣', 'ex'),
  g('e3', '邵云', 'ex'),
  g('e4', '梁宽', 'ex'),
  g('e5', '贺南', 'ex'),
  g('e6', '祝晴', 'ex', '不喝酒'),
  g('e7', '温予', 'ex'),
  g('e8', '钟离', 'ex'),
  // 4 桌：设计所，加印厂的对接人
  g('s1', '夏至', 'studio'),
  g('s2', '林樾', 'studio'),
  g('s3', '苗苗', 'studio'),
  g('s4', '高原', 'studio'),
  g('s5', '唐果', 'studio', '海鲜过敏'),
  g('s6', '莫问', 'studio'),
  g('s7', '向晚', 'studio'),
  g('p1', '老郑', 'print'),
  // 5 桌：印厂和邻居
  g('p2', '阿坤', 'print', '不喝酒'),
  g('p3', '丁师傅', 'print'),
  g('p4', '小满', 'print'),
  g('p5', '石磊', 'print'),
  g('n3', '吴桐', 'nb'),
  g('n4', '小麦', 'nb'),
  g('n5', '关关', 'nb'),
  g('n6', '景行', 'nb'),
  // 6 桌：乐队朋友和邻居
  g('b1', '阿澈', 'band'),
  g('b2', '鹿鸣', 'band'),
  g('b3', '大刘', 'band'),
  g('b4', '木子', 'band', '素食'),
  g('b5', '橙子', 'band'),
  g('b6', '南方', 'band'),
  g('n7', '安安', 'nb', '不喝酒'),
  g('n8', '岳叔', 'nb'),
];

export const SEATS_PER_TABLE = 8;
export const TABLE_COUNT = 6;

/** 不同组里互相认识的人（回执和往来邮件里读到的） */
export const seatKnows: readonly (readonly [string, string])[] = [
  ['n1', 'f1'],
  ['n1', 'f3'],
  ['n2', 'f2'],
  ['p1', 's1'],
  ['p1', 's4'],
  ['e5', 's2'],
  ['b2', 'u5'],
  ['n8', 'b3'],
];

/** 最好别挨着的两位。AI 没替你挪，留给你定 */
export const seatAvoid: readonly (readonly [string, string])[] = [['e4', 'e5']];

export const seatBrief = {
  title: '十周年答谢晚宴',
  receipts: 48,
  avoidNote: '梁宽和贺南都写了想和老同事坐。你备注过这两位最好别挨着，我没替你挪。',
} as const;

/** 初始座位：guestId 按座位号排，座位号 = 桌号 × 8 + 桌内位置 */
export const seatInitial: readonly string[] = seatGuests.map((guest) => guest.id);

const byId = new Map(seatGuests.map((guest) => [guest.id, guest]));
export function seatGuest(id: string): SeatGuest {
  const guest = byId.get(id);
  if (!guest) throw new Error(`unknown guest ${id}`);
  return guest;
}

const knowKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const knowSet = new Set(seatKnows.map(([a, b]) => knowKey(a, b)));

/** 两位客人是否认识：同组，或在往来里出现过 */
export function seatAcquainted(a: string, b: string): boolean {
  if (a === b) return false;
  return seatGuest(a).group === seatGuest(b).group || knowSet.has(knowKey(a, b));
}

export function seatSwap(seats: readonly string[], i: number, j: number): string[] {
  const next = [...seats];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export interface SeatTableReport {
  readonly table: number;
  readonly guests: readonly string[];
  /** 这桌里没有任何认识的人的客人 */
  readonly lonely: readonly string[];
  /** 挨着坐了的「最好别挨着」：桌内位置成对 */
  readonly conflicts: readonly (readonly [number, number])[];
  /** 不同组但认识的两位：桌内位置成对，画关系线用 */
  readonly links: readonly (readonly [number, number])[];
  readonly diet: readonly { label: SeatDiet; count: number }[];
}

export interface SeatReport {
  readonly tables: readonly SeatTableReport[];
  readonly lonely: readonly string[];
  readonly conflicts: number;
  /** 给后厨的一行行汇总 */
  readonly kitchen: readonly string[];
}

const DIETS: readonly SeatDiet[] = ['素食', '海鲜过敏', '不喝酒'];

export function seatReport(seats: readonly string[]): SeatReport {
  const tables: SeatTableReport[] = [];
  for (let t = 0; t < TABLE_COUNT; t++) {
    const guests = seats.slice(t * SEATS_PER_TABLE, (t + 1) * SEATS_PER_TABLE);
    const lonely = guests.filter((a) => !guests.some((b) => seatAcquainted(a, b)));
    const conflicts: [number, number][] = [];
    const links: [number, number][] = [];
    for (let i = 0; i < guests.length; i++) {
      for (let j = i + 1; j < guests.length; j++) {
        const a = guests[i];
        const b = guests[j];
        const adjacent = j - i === 1 || (i === 0 && j === guests.length - 1);
        if (adjacent && seatAvoid.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) {
          conflicts.push([i, j]);
        }
        if (seatGuest(a).group !== seatGuest(b).group && knowSet.has(knowKey(a, b))) {
          links.push([i, j]);
        }
      }
    }
    const diet = DIETS.map((label) => ({
      label,
      count: guests.filter((id) => seatGuest(id).diet === label).length,
    })).filter((d) => d.count > 0);
    tables.push({ table: t, guests, lonely, conflicts, links, diet });
  }
  return {
    tables,
    lonely: tables.flatMap((t) => t.lonely),
    conflicts: tables.reduce((sum, t) => sum + t.conflicts.length, 0),
    kitchen: tables
      .filter((t) => t.diet.length > 0)
      .map((t) => `${t.table + 1} 桌：${t.diet.map((d) => `${d.label} ${d.count}`).join('，')}`),
  };
}

/** AI 的一句话，跟着当前座位变 */
export function seatNote(seats: readonly string[]): string {
  const report = seatReport(seats);
  if (report.conflicts > 0) return seatBrief.avoidNote;
  if (report.lonely.length > 0) {
    const first = seatGuest(report.lonely[0]);
    const table = Math.floor(seats.indexOf(first.id) / SEATS_PER_TABLE) + 1;
    const rest = report.lonely.length > 1 ? `等 ${report.lonely.length} 位` : '';
    return `${first.name}${rest}在 ${table} 桌没有认识的人。挪一位熟人过去，或换回原桌。`;
  }
  return '没有挨着的冲突，也没有人落单。忌口已按桌汇总，可以发给后厨了。';
}
