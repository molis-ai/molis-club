// 画廊 · 花艺配单台。周六一场小型婚礼的桌花：换一枝主花，构图、枝数和报价一起变。示例数据。

export type FloristMainId = 'peony' | 'rose' | 'hydrangea';
export type FloristExtraId = 'lisianthus' | 'delphinium' | 'daisy' | 'eucalyptus' | 'dusty';
export type FloristStemId = FloristMainId | FloristExtraId;

export interface FloristStem {
  readonly id: FloristStemId;
  readonly name: string;
  readonly kind: 'main' | 'fill' | 'leaf';
  /** 每枝售价 */
  readonly price: number;
  /** 每枝进价 */
  readonly cost: number;
  /** 周六前能到的库存 */
  readonly stock: number;
  /** 每组最多放几枝 */
  readonly max: number;
  /** 主花撑起一组轮廓要几枝：花头越大越少 */
  readonly fit: number;
}

export const floristStems: Record<FloristStemId, FloristStem> = {
  peony: { id: 'peony', name: '芍药', kind: 'main', price: 28, cost: 15, stock: 40, max: 7, fit: 5 },
  rose: { id: 'rose', name: '奶油玫瑰', kind: 'main', price: 12, cost: 5.5, stock: 200, max: 12, fit: 9 },
  hydrangea: { id: 'hydrangea', name: '绣球', kind: 'main', price: 38, cost: 22, stock: 12, max: 4, fit: 3 },
  lisianthus: { id: 'lisianthus', name: '洋桔梗', kind: 'fill', price: 9, cost: 4, stock: 60, max: 6, fit: 0 },
  delphinium: { id: 'delphinium', name: '小飞燕', kind: 'fill', price: 8, cost: 3.6, stock: 40, max: 6, fit: 0 },
  daisy: { id: 'daisy', name: '洋甘菊', kind: 'fill', price: 4, cost: 1.5, stock: 200, max: 8, fit: 0 },
  eucalyptus: { id: 'eucalyptus', name: '尤加利', kind: 'leaf', price: 6, cost: 2.2, stock: 80, max: 6, fit: 0 },
  dusty: { id: 'dusty', name: '银叶菊', kind: 'leaf', price: 5, cost: 2, stock: 50, max: 5, fit: 0 },
};

export const floristMains: readonly FloristMainId[] = ['peony', 'rose', 'hydrangea'];
export const floristExtras: readonly FloristExtraId[] = [
  'lisianthus',
  'delphinium',
  'daisy',
  'eucalyptus',
  'dusty',
];

export const floristBrief = {
  title: '周六婚礼 · 桌花',
  groups: 6,
  minGroups: 2,
  maxGroups: 10,
  /** 每组的包装与手工 */
  labor: 38,
  /** 每组的花泥、花器押金等耗材成本 */
  supplies: 12,
  source: '花市周四到货单',
} as const;

export interface FloristRecipe {
  readonly main: FloristMainId;
  readonly mainCount: number;
  readonly extras: Readonly<Record<FloristExtraId, number>>;
}

export const floristDefault: FloristRecipe = {
  main: 'peony',
  mainCount: floristStems.peony.fit,
  extras: { lisianthus: 4, delphinium: 3, daisy: 0, eucalyptus: 4, dusty: 2 },
};

/** 换主花：枝数跟着花头大小重配，配花和叶材不动 */
export function floristSwapMain(recipe: FloristRecipe, main: FloristMainId): FloristRecipe {
  return { ...recipe, main, mainCount: floristStems[main].fit };
}

/** 调某一种的枝数，夹在 0（主花 1）到上限之间 */
export function floristSetCount(
  recipe: FloristRecipe,
  id: FloristStemId,
  count: number,
): FloristRecipe {
  const stem = floristStems[id];
  if (stem.kind === 'main') {
    if (id !== recipe.main) return recipe;
    return { ...recipe, mainCount: Math.min(stem.max, Math.max(1, Math.round(count))) };
  }
  const next = Math.min(stem.max, Math.max(0, Math.round(count)));
  return { ...recipe, extras: { ...recipe.extras, [id]: next } };
}

export interface FloristRow {
  readonly id: FloristStemId;
  readonly name: string;
  readonly kind: FloristStem['kind'];
  readonly perGroup: number;
  readonly total: number;
  readonly price: number;
  readonly subtotal: number;
  readonly stock: number;
  /** 缺几枝；够用为 0 */
  readonly short: number;
  /** 按现有库存，每组最多能放几枝 */
  readonly canPerGroup: number;
}

export interface FloristQuote {
  readonly rows: readonly FloristRow[];
  readonly stems: number;
  readonly flowers: number;
  /** 每组报价 */
  readonly perGroup: number;
  readonly total: number;
  readonly costPerGroup: number;
  readonly margin: number;
  readonly profit: number;
  readonly shortage: FloristRow | null;
}

export function floristQuote(recipe: FloristRecipe, groups: number): FloristQuote {
  const lines: [FloristStemId, number][] = [
    [recipe.main, recipe.mainCount],
    ...floristExtras.map((id): [FloristStemId, number] => [id, recipe.extras[id]]),
  ];
  const rows: FloristRow[] = lines
    .filter(([, n]) => n > 0)
    .map(([id, n]) => {
      const stem = floristStems[id];
      const total = n * groups;
      return {
        id,
        name: stem.name,
        kind: stem.kind,
        perGroup: n,
        total,
        price: stem.price,
        subtotal: n * stem.price,
        stock: stem.stock,
        short: Math.max(0, total - stem.stock),
        canPerGroup: Math.floor(stem.stock / groups),
      };
    });
  const retail = rows.reduce((sum, r) => sum + r.subtotal, 0);
  const cost =
    rows.reduce((sum, r) => sum + r.perGroup * floristStems[r.id].cost, 0) + floristBrief.supplies;
  const perGroup = retail + floristBrief.labor;
  return {
    rows,
    stems: rows.reduce((sum, r) => sum + r.perGroup, 0),
    flowers: rows.filter((r) => r.kind !== 'leaf').reduce((sum, r) => sum + r.perGroup, 0),
    perGroup,
    total: perGroup * groups,
    costPerGroup: Math.round(cost * 10) / 10,
    margin: (perGroup - cost) / perGroup,
    profit: Math.round((perGroup - cost) * groups),
    shortage: rows.find((r) => r.short > 0) ?? null,
  };
}

/** AI 的一句话。缺货时说清差多少、怎么补。 */
export function floristNote(recipe: FloristRecipe, groups: number): string {
  const q = floristQuote(recipe, groups);
  const s = q.shortage;
  if (s) {
    const fix =
      s.canPerGroup >= 1
        ? `每组减到 ${s.canPerGroup} 枝就够`
        : `这个组数下一枝都配不齐，换一种或减组数`;
    return `${s.name}周六前只到 ${s.stock} 枝，${groups} 组要 ${s.total} 枝，差 ${s.short} 枝。${fix}。`;
  }
  const main = floristStems[recipe.main];
  if (recipe.mainCount === main.fit) {
    return `${main.name}花头${main.fit <= 3 ? '大' : main.fit >= 9 ? '小' : '适中'}，${main.fit} 枝撑起轮廓。每组 ${q.stems} 枝，库存都够。`;
  }
  return `每组 ${q.stems} 枝，库存都够。`;
}
