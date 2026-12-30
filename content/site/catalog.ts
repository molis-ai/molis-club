// 官网五个主产品，顺序同时用于产品菜单、页尾与「关注某件产品」。
export const catalog = [
  { id: 'work', name: 'Molis Work' },
  { id: 'molis-read', name: 'Molis Read' },
  { id: 'molis-link', name: 'Molis Link' },
  { id: 'drop-agent', name: 'Drop Agent' },
  { id: 'tool', name: 'Molis Tool' },
] as const;

export type CatalogId = (typeof catalog)[number]['id'];
/** 有产品手册的几件。Molis Read 和 Molis Tool 还在开发，没有手册 */
export type ManualId = Exclude<CatalogId, 'molis-read' | 'tool'>;
