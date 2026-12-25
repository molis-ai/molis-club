import type { ReactNode } from 'react';
import { program, type Result } from './samples';

/** 放映单。原件、手里的副本和墙里的副本，画的是同一张。 */
export function Paper({ cover }: { cover: ReactNode }) {
  return (
    <span className="dp-paper" lang="en">
      {cover}
      <b>{program.title}</b>
      <strong>{program.when}</strong>
      <span>{program.body}</span>
    </span>
  );
}

/** 面板右边的结果预览。 */
export function Preview({ result }: { result: Result }) {
  if (result.file.endsWith('.json')) return <pre>{result.text}</pre>;
  const [head, ...rest] = result.text.split('\n\n');
  const titled = head.startsWith('# ');
  return (
    <>
      {titled && <h2>{head.slice(2)}</h2>}
      {(titled ? rest : [head, ...rest]).map((line) => (
        <p key={line}>{line}</p>
      ))}
    </>
  );
}
