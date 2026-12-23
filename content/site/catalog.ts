// 官网四个主产品，顺序同时用于产品菜单、页尾与「关注某件产品」。
export const catalog = [
  { id: 'work', name: 'Molis Work Desktop' },
  { id: 'cli', name: 'Molis Work CLI' },
  { id: 'molis-link', name: 'Molis Link' },
  { id: 'drop-agent', name: 'Drop Agent' },
] as const;

export type CatalogId = (typeof catalog)[number]['id'];
