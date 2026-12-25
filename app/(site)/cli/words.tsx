import { Fragment } from 'react';

/** 折行只落在参数之间，不把 --name 拆成两截。 */
export function Words({ text }: { text: string }) {
  return text.split(' ').map((word, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span className="cl-word">{word}</span>
    </Fragment>
  ));
}
