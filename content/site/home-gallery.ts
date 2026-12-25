// 首页「每个人的工作台」画廊：八件各不相同的插件，用独立案例，不进礼盒故事。
// prompt 是当初说出来的那句话，展开后显示在工作台输入条里。每件插件自己的数据在 home-gallery-<id>.ts。

export type GalleryId =
  | 'florist'
  | 'seating'
  | 'contract'
  | 'research'
  | 'sunset'
  | 'vinyl'
  | 'meetup'
  | 'dinner';

export interface GalleryCard {
  readonly id: GalleryId;
  readonly name: string;
  readonly tag: string;
  readonly prompt: string;
}

export const galleryCards: readonly GalleryCard[] = [
  {
    id: 'florist',
    name: '花艺配单台',
    tag: '花艺',
    prompt: '周六有场小型婚礼要配花。帮我做个换一枝花就能看到整束样子和报价的工具。',
  },
  {
    id: 'seating',
    name: '晚宴排座台',
    tag: '活动',
    prompt: '四十八位客人，谁和谁熟、谁不吃什么都在回执里。帮我排个座，我想自己再挪一挪。',
  },
  {
    id: 'sunset',
    name: '日落海报',
    tag: '海报',
    prompt: '露天放映想出一张海报。时间还没定，做个能拖着时间看天色和版式怎么变的。',
  },
  {
    id: 'contract',
    name: '合同审阅台',
    tag: '法务',
    prompt: '客户发来续约合同，三十多条。帮我标出改了哪里、哪几条有风险，我一条条过。',
  },
  {
    id: 'vinyl',
    name: '三轨唱片',
    tag: '音乐',
    prompt: '人声、吉他、雨声，我想自己拧一拧比例，看看今晚的小样长什么样。',
  },
  {
    id: 'research',
    name: '访谈溯源台',
    tag: '研究',
    prompt: '十二场用户访谈都转成文字了。帮我理出结论，每一条都要能点回原话。',
  },
  {
    id: 'meetup',
    name: '海边汇合图',
    tag: '出行',
    prompt: '周末三个人从不同地方出发去海边。帮我看看在哪儿碰头，谁都不用等太久。',
  },
  {
    id: 'dinner',
    name: '家宴菜单',
    tag: '生活',
    prompt: '周六六个人来家里吃饭，一位不吃辣，一位吃素。帮我配一桌菜，换一道我要能看到要多买什么。',
  },
] as const;
