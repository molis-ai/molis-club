import { matrix } from '../../../content/site/matrix';
import { Photo } from '../../_site/matrix/photo';
import { ActHead, MatrixTitle, matrixMetadata } from '../../_site/matrix/title';
import { Btn, More } from '../../_site/ui';
import { Carry } from './carry';
import { Devices } from './devices';
import { Guest } from './guest';
import { Homes } from './homes';
import { Journey } from './journey';
import { Board } from './next/board';
import { Meeting } from './next/meeting';
import { Pact } from './next/pact';
import { Pot } from './next/pot';
import { Rest } from './next/rest';
import { Relay } from './relay';
import { Scan } from './scan';
import './journey.css';
import './acts.css';
import './now.css';
import './next/next.css';

export const metadata = matrixMetadata('link');

export default function LinkPage() {
  const { primary, secondary, more, plate, close } = matrix.link;
  return (
    <article>
      <div className="lk-open" data-tone="light">
        <Journey />
        <MatrixTitle id="link">
          <Btn href={primary[1]} external>
            {primary[0]}
          </Btn>
          <Btn href={secondary[1]} external line>
            {secondary[0]}
          </Btn>
        </MatrixTitle>
      </div>
      <Devices />
      <Carry />
      <Scan desk={<Photo name="enterprise-desk" sizes="100vw" />} />
      <Relay />
      <Homes
        wallpaper={
          <Photo name="wall-noon" sizes="(max-width: 900px) 100vw, 720px" />
        }
        small={<Photo name="wall-noon" sizes="700px" />}
        poster={<Photo name="life-shore" sizes="420px" />}
      />
      <Guest
        screen={
          <Photo name="work-stage" sizes="(max-width: 900px) 100vw, 860px" />
        }
        poster={
          <Photo name="life-shore" sizes="(max-width: 900px) 70vw, 560px" />
        }
      />
      <section className="lk-turn">
        <Photo name="home-close" sizes="100vw" />
        <div>
          <ActHead
            title="有一天，这些桌子也能连起来呢？"
            rest="下面五幕是设想，还没有上线。"
          />
        </div>
      </section>
      <Pot />
      <Board />
      <Meeting />
      <Pact />
      <Rest />
      <footer className="lk-plate m-wrap">
        <div className="lk-under">
          <i aria-hidden="true" />
          <i aria-hidden="true" />
          <i aria-hidden="true" />
          <i aria-hidden="true" />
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
      </footer>
    </article>
  );
}
