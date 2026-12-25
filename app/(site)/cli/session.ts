// 输出摘自真实运行（Node 24.15.0，2026-12-24 的 molis-work 源码构建），只改了目录名。
// 安装一行沿用 /docs#cli 手册里的实测截图。网页不执行命令。
export const FALLBACK = '潮汐笔记';
const id = '16b89b2d-24fe-492b-8bfc-dee128112137';

export const steps = [
  {
    command: 'molis-work plugin create tide --name',
    tail: '--source local-results',
    output: `{"created":true,"directory":"/Users/demo/Studio/tide","plugin_id":"${id}"}`,
  },
  {
    command: 'molis-work plugin dev tide --locale zh',
    output:
      '{"health":{"ok":true,"status":"connected",…},"poll":{"ok":true,…},"locale":"zh",…}',
  },
  {
    command: 'molis-work plugin pack tide tide.json',
    output: `{"packed":true,"plugin_id":"${id}","output":"…/Studio/`,
    parcel: 'tide.json',
    rest: '",…}',
  },
  {
    command: 'molis-work plugin install tide.json personal',
    output: `{"installed":{"plugin_id":"${id}"}}`,
  },
] as const;

/** 双引号里会被 shell 解释的字符改用单引号包住，复制出去的命令粘贴后仍是原来的名字。 */
export function quote(name: string) {
  return /["$`\\!]/.test(name)
    ? `'${name.replaceAll("'", String.raw`'\''`)}'`
    : `"${name}"`;
}

export function clean(name: string) {
  return (
    Array.from(name)
      .filter((c) => c >= ' ' && c !== '\u007f')
      .join('')
      .trim() || FALLBACK
  );
}

export const createCommand = (name: string) =>
  `${steps[0].command} ${quote(name)} ${steps[0].tail}`;

/** 周六的潮位（米）。示意数据：半日潮，满潮 18:52，低潮 12:40。 */
const HIGH = 18 + 52 / 60;
export const tide = (hour: number) =>
  1.6 + 1.2 * Math.cos((2 * Math.PI * (hour - HIGH)) / 12.42);

export const clock = (hour: number) => {
  const minutes = Math.round(hour * 60);
  return `${Math.floor(minutes / 60) % 24}:${String(minutes % 60).padStart(2, '0')}`;
};

/** 语言文件里的那一条，和 pack 的真实判断：键要在，参数要和默认语言一样。 */
export const phrase = {
  key: 'main.rise',
  zh: '{hours} 点开始，海面一路上涨',
  en: 'The water rises from {hours}:00',
  ja: '{hours} 時から潮が満ちていきます',
};
export type Verdict = {
  ok: boolean;
  code?: string;
  reason?: string;
  fix?: string;
};
export function inspect(text: string): Verdict {
  if (!text.trim())
    return {
      ok: false,
      code: 'ui.locale_missing_key',
      reason: 'ja 还没有这个键，会显示默认语言的文字',
      fix: '补上译文',
    };
  const names = [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
  if (names.length !== 1 || names[0] !== 'hours')
    return {
      ok: false,
      code: 'ui.locale_args',
      reason: `参数和默认语言不一样：locales/ja.json 用 ${names.join('、') || '没有参数'}，默认语言 en 的 locales/en.json 用 hours`,
      fix: '两个文件写一样的参数，改写错的那一边',
    };
  return { ok: true };
}
