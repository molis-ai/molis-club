import type { Petal } from './samples';

type Glyph = Petal | 'redact' | 'brief';
/** 一件手边的麻烦：什么材料、选什么动作、拿到什么。 */
export type Wish = {
  id: 'translate' | 'summary' | 'redact' | 'brief' | 'web';
  trouble: string;
  action: string;
  glyph: Glyph;
  tone: 'slate' | 'blue' | 'clay' | 'plum' | 'ochre';
  from: string;
  makes: string;
  result: { title: string; lines: string[] };
};

/**
 * 五件麻烦，对应 DropAgent v0.2.0 的五个动作。结果的写法照 RecipeOptions.swift：
 * 脱敏替换成 [REDACTED]；整合遇到冲突，两种说法并列，标明来源，不替人拍板。
 */
export const wishes: Wish[] = [
  {
    id: 'translate',
    trouble: '英文的，看不懂。',
    action: '翻译',
    glyph: 'translate',
    tone: 'blue',
    from: '放映单.pdf',
    makes: 'translated.md',
    result: {
      title: '海边放映会',
      lines: [
        '周六 · 西岸灯塔',
        '18:30 在草坪集合，19:00 开始放映两部短片。记得带一条毯子。',
      ],
    },
  },
  {
    id: 'summary',
    trouble: '太长了，没空看。',
    action: '总结',
    glyph: 'summary',
    tone: 'slate',
    from: '周会记录.md',
    makes: 'summary.md',
    result: {
      title: '周六放映，还差三件事',
      lines: [
        '延长线：缺一根十米的，阿海明天去问。',
        '字幕：第一部有几处错，周四前改好。',
        '椅子：42 人报名，只有 30 把，请大家带毯子。',
        '下雨就改到灯塔二楼，最多坐 35 人。',
      ],
    },
  },
  {
    id: 'redact',
    trouble: '要发出去，里面有姓名和电话。',
    action: '脱敏',
    glyph: 'redact',
    tone: 'clay',
    from: '报名表.pdf',
    makes: 'redacted.md',
    result: {
      title: '志愿者报名',
      lines: [
        '[REDACTED]　[REDACTED]\n周六下午，搬设备',
        '[REDACTED]　[REDACTED]\n周六全天，签到',
        '[REDACTED]　[REDACTED]\n周六晚上，收场',
      ],
    },
  },
  {
    id: 'brief',
    trouble: '两份材料，说法对不上。',
    action: '整合',
    glyph: 'brief',
    tone: 'ochre',
    from: '放映单.pdf、场地通知.png',
    makes: 'brief.md',
    result: {
      title: '海边放映会',
      lines: [
        '周六 18:30 集合，19:00 放映两部短片。带一条毯子。',
        '集合地点有两种说法：',
        '草坪（放映单.pdf）\n灯塔二楼，从北侧进（场地通知.png）',
      ],
    },
  },
  {
    id: 'web',
    trouble: '网页太乱，只想要正文。',
    action: '转为 Markdown',
    glyph: 'convert',
    tone: 'plum',
    from: '网页，按 ⌃⌥W 抓进来',
    makes: 'converted.md',
    result: {
      title: '沿着海岸走到灯塔',
      lines: [
        '从北门下车，顺着石阶往下走，海就在右手边。',
        '走到第二个弯，能看见灯塔。风大的时候，靠里侧走。',
        '全程四十分钟，傍晚出发，正好赶上日落。',
      ],
    },
  },
];

/** 太长的那份。 */
export const minutes = [
  '阿海先说了场地。灯塔那边的草坪周六下午有别的活动，五点以后才空出来，搬设备最早只能从五点半开始。投影机借到了，还差一根十米的延长线，他明天去问。',
  '小林说报名的人比上次多，现在是四十二个，椅子只有三十把。大家讨论了要不要再租，后来觉得可以请来的人自己带毯子，坐在草地上更像看露天电影。',
  '两部短片加起来四十分钟，第一部的字幕有几处错，周四之前改好。片尾要不要加上名单，下次再定。',
  '如果下雨就挪到灯塔二楼，楼上最多坐三十五个人，到时候要先通知报名的人，按报名的先后来。',
  '最后说了收尾。结束以后留四个人收设备，十点前把灯塔的门锁好，钥匙放回值班室。下周二再碰一次，看照片，也算算这次花了多少。',
];
/** 报名表。号码是编的，中间四位都是零。 */
export const signups = [
  ['陈海', '138 0000 2716', '周六下午，搬设备'],
  ['林小满', '139 0000 4032', '周六全天，签到'],
  ['周远', '136 0000 8851', '周六晚上，收场'],
];
