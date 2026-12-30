import { readMeta, readPlate } from '../../../content/site/molis-read';
import { contactHref } from '../../_site/routes';
import { ActHead } from '../../_site/matrix/title';
import { Btn } from '../../_site/ui';

/** 第五幕：收尾与事实铭牌（严格诚实呈现开发中状态与真实边界） */
export function ReadPlate() {
  return (
    <footer className="rd-plate m-wrap">
      <div className="rd-last">
        <ActHead title={readPlate.close[0]} rest={readPlate.close[1]} />
        <span className="mx-actions">
          <Btn href={contactHref('read')}>{readMeta.closeCta}</Btn>
        </span>
      </div>
      <dl className="rd-facts">
        {readPlate.facts.map(([term, detail]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
    </footer>
  );
}
