import { matrix } from '../../../content/site/matrix';
import { ActHead, MatrixTitle, matrixMetadata } from '../../_site/matrix/title';
import { Btn, More } from '../../_site/ui';
import { Gate, Keep, Reach } from './acts';
import { Stage } from './stage';
import './cli.css';
import './acts.css';

export const metadata = matrixMetadata('cli');

export default function CliPage() {
  const { start, secondary, more, plate, close } = matrix.cli;
  return (
    <article className="cl">
      <div className="cl-open m-wrap">
        <MatrixTitle id="cli">
          <Btn href={start[1]}>{start[0]}</Btn>
          <Btn href={secondary[1]} external line>
            {secondary[0]}
          </Btn>
        </MatrixTitle>
        <Stage />
      </div>
      <Gate />
      <Reach />
      <Keep />
      <footer className="cl-plate m-wrap">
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
        <div>
          <ActHead title={close[0]} rest={close[1]} />
          <span className="mx-actions">
            <Btn href={start[1]}>{start[0]}</Btn>
            <More href={more[1]} external>
              {more[0]}
            </More>
          </span>
        </div>
      </footer>
    </article>
  );
}
