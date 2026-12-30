import {
  changes,
  type Progress,
  type Release,
} from '../../../content/site/resources';

/** 能筛选的产品（覆盖四条活跃产品线；私有仓条目不挂源码链接） */
export const products = [
  ['work', 'Molis Work'],
  ['molis-read', 'Molis Read'],
  ['molis-link', 'Molis Link'],
  ['drop-agent', 'Drop Agent'],
] as const;
export type ProductFilter = (typeof products)[number][0] | null;

export const pickProduct = (value: unknown): ProductFilter => {
  if (value === 'cli') return 'work';
  return products.find(([id]) => id === value)?.[0] ?? null;
};

export const releases = changes.filter((c): c is Release => !!c.version);
const progress = changes.filter((c): c is Progress => !c.version);

const DAY = 86_400_000;
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);
/** 周一到周日，按 GitHub 的 UTC 日期分 */
function monday(date: string) {
  const time = Date.parse(date);
  return time - ((new Date(time).getUTCDay() + 6) % 7) * DAY;
}

export type Week = { start: string; end: string; entries: Progress[] };
/** 开发中的条目按周成组，从新到旧。最近一周只写到最后一条的日期，不写还没到的日子 */
export const weeks: Week[] = [];
for (const entry of progress) {
  const from = monday(entry.date);
  const start = iso(from);
  const last = weeks.at(-1);
  if (last?.start === start) last.entries.push(entry);
  else
    weeks.push({
      start,
      end: weeks.length ? iso(from + 6 * DAY) : entry.date,
      entries: [entry],
    });
}

/** 2026-12-05 → 12.5，版面上的短日期 */
export const short = (date: string) =>
  `${Number(date.slice(5, 7))}.${Number(date.slice(8))}`;
/** 2026-12-05 → 12 月 5 日 */
export const spoken = (date: string) =>
  `${Number(date.slice(5, 7))} 月 ${Number(date.slice(8))} 日`;
