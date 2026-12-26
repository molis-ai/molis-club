// 示例里的人物。头像在 app/_site/media.json 的 home-avatar-<id>。
export type PersonId = 'me' | 'lin' | 'zhou' | 'su' | 'chen';

export const people: Record<PersonId, { name: string }> = {
  me: { name: '我' },
  lin: { name: '林夏' },
  zhou: { name: '周远' },
  su: { name: '苏禾' },
  chen: { name: '陈默' },
};
