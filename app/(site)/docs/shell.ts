export type Token = [
  kind: 'name' | 'flag' | 'text' | 'value' | '',
  text: string,
];

// 只认手册里会出现的几样：命令名、参数、引号里的内容、变量赋值。各段拼回来必须与原文一字不差。
const pattern =
  /(^[A-Za-z_]\w*=)|('[^']*'|"[^"]*")|((?<=\s)--?[A-Za-z][\w-]*)|(^\S+)|(\s+|[^\s'"]+|['"])/g;

export function tokens(line: string): Token[] {
  const found: Token[] = [];
  for (const [text, variable, quoted, flag, name] of line.matchAll(pattern)) {
    const kind = variable
      ? 'value'
      : quoted
        ? 'text'
        : flag
          ? 'flag'
          : name
            ? 'name'
            : '';
    const last = found.at(-1);
    if (last && last[0] === kind) last[1] += text;
    else found.push([kind, text]);
  }
  return found;
}
