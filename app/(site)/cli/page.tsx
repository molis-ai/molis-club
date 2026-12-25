import { matrix } from '../../../content/site/matrix';
import { ActHead, MatrixTitle, matrixMetadata } from '../../_site/matrix/title';
import { Btn, More } from '../../_site/ui';
import { Backup } from './backup';
import { Both } from './both';
import { Consent } from './consent';
import { Make } from './make';
import { Trial } from './trial';
import './cli.css';
import './windows.css';

export const metadata = matrixMetadata('cli');

// 没有脚本：第 1 屏直接停在装好的画面，其余几屏停在各自的初始状态。
const NO_SCRIPT = `
.cl-make .cl-term :is([data-on], [data-done] :is(.cl-out, small)){visibility:visible!important}
.cl-make .cl-term [data-on] > .cl-cmd .cl-typed{animation:none!important}
.cl-make .cl-before{display:none!important}
.cl-make .cl-after{display:flex!important;visibility:visible!important;opacity:1!important}
`;

export default function CliPage() {
  const { start, secondary, more, plate, close } = matrix.cli;
  return (
    <article className="cl">
      <noscript>
        <style>{NO_SCRIPT}</style>
      </noscript>
      <div className="cl-open m-wrap">
        <MatrixTitle id="cli">
          <Btn href={start[1]}>{start[0]}</Btn>
          <Btn href={secondary[1]} external line>
            {secondary[0]}
          </Btn>
        </MatrixTitle>
        <Make />
      </div>
      <Trial />
      <Both />
      <Backup />
      <Consent />
      <footer className="cl-plate m-wrap">
        <div className="cl-last">
          <ActHead title={close[0]} rest={close[1]} />
          <span className="mx-actions">
            <Btn href={start[1]}>{start[0]}</Btn>
            <More href={more[1]} external>
              {more[0]}
            </More>
          </span>
        </div>
        <dl>
          {plate.map(([term, ...lines]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>
                {lines.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </footer>
    </article>
  );
}
