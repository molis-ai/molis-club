/** 正文里的两种强调：「界面上的字」加重，`命令和文件名` 用等宽。 */
export function Rich({ text }: { text: string }) {
  return text
    .split(/(「[^」]+」|`[^`]+`)/)
    .map((part, i) =>
      i % 2 ? (
        part[0] === '`' ? (
          <code key={i}>{part.slice(1, -1)}</code>
        ) : (
          <strong key={i}>{part}</strong>
        )
      ) : (
        part
      ),
    );
}
