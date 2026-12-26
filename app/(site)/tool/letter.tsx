import type { ReactNode } from 'react';
import { letter } from '../../../content/site/tool';

/** 那封信。每一段是一个完整的文字节点，取景框才能按词、按句量出位置 */
export function Letter({
  className = '',
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  return (
    <article className={`tl-win ${className}`} data-letter lang="en">
      <header lang="zh-CN">{letter.app}</header>
      <div className="tl-mail">
        <div className="tl-mail-in">
          <p className="tl-subject">{letter.subject[0]}</p>
          <p className="tl-from">
            <i aria-hidden="true">{letter.from[0]}</i>
            <span>{letter.from}</span>
            <time lang="zh-CN">{letter.time}</time>
          </p>
          <p>{letter.hello[0]}</p>
          {letter.paragraphs.map((sentences) => (
            <p key={sentences[0]![0]}>
              {sentences.map(([en]) => en).join(' ')}
            </p>
          ))}
          <table>
            <tbody>
              {letter.rows.map((row) => (
                <tr key={row.en}>
                  <td>{row.en}</td>
                  <td>{row.pots}</td>
                  <td>{row.price.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>{letter.closing[0]}</p>
          <p>{letter.from}</p>
          {children}
        </div>
      </div>
    </article>
  );
}
