import { matrix } from '../../../content/site/matrix';
import { Photo } from '../../_site/matrix/photo';
import { ActHead, MatrixTitle, matrixMetadata } from '../../_site/matrix/title';
import { Btn, More } from '../../_site/ui';
import { Brief, Keys, Scope } from './acts';
import { Tray } from './tray';
import './tray.css';
import './acts.css';

export const metadata = matrixMetadata('drop');

export default function DropPage() {
  const { primary, secondary, more, plate, close } = matrix.drop;
  return (
    <article>
      <div className="dp-open" data-tone="light">
        <MatrixTitle id="drop">
          <Btn href={primary[1]} external>
            {primary[0]}
          </Btn>
          <Btn href={secondary[1]} external line>
            {secondary[0]}
          </Btn>
        </MatrixTitle>
        <Tray cover={<Photo name="ex-shore-person" sizes="260px" eager />} />
      </div>
      <Scope />
      <Brief cover={<Photo name="ex-shore-person" sizes="290px" />} />
      <Keys picture={<Photo name="team-wind" sizes="400px" />} />
      <footer className="dp-plate">
        <div className="m-wrap">
          <div className="dp-info">
            <p aria-hidden="true">
              <i />
              <i />
              <i />
              <span>“DropAgent”简介</span>
            </p>
            <div>
              <i aria-hidden="true">D</i>
              <strong>DropAgent.app</strong>
            </div>
            <dl>
              {plate.map(([term, ...lines]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{lines.join('')}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <ActHead title={close[0]} rest={close[1]} />
            <span className="mx-actions">
              <Btn href={primary[1]} external>
                {primary[0]}
              </Btn>
              <More href={more[1]} external>
                {more[0]}
              </More>
            </span>
          </div>
        </div>
      </footer>
    </article>
  );
}
