import { matrix } from '../../../content/site/matrix';
import { ActHead, MatrixTitle, matrixMetadata } from '../../_site/matrix/title';
import { Btn, More } from '../../_site/ui';
import { Desk } from './desk';
import { Scrawl } from './scrawl';
import { Takeaway } from './takeaway';
import { Wishes } from './wish';
import './scene.css';
import './desk.css';
import './acts.css';
import './takeaway.css';
import './wish.css';

export const metadata = matrixMetadata('drop');

/** 放映单和网页材料里的画，和底图是同一支笔画的，见 specs/drop-agent-rebuild/unify。 */
function Picture({ name, eager }: { name: 'sea' | 'coast'; eager?: boolean }) {
  return (
    <img
      alt=""
      src={`/site/drop-agent/${name}.webp`}
      width={960}
      height={name === 'sea' ? 676 : 640}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
    />
  );
}
const mornings = [
  ['', '(min-width: 1081px)'],
  ['-m', '(min-width: 601px) and (max-width: 1080px)'],
  ['-s', '(max-width: 600px)'],
];

export default function DropPage() {
  const { lead, primary, secondary, more, plate, close } = matrix.drop;
  return (
    <article className="dp">
      {mornings.map(([size, media]) => (
        <link
          key={media}
          rel="preload"
          as="image"
          href={`/site/drop-agent/morning${size}.webp`}
          media={media}
          fetchPriority="high"
        />
      ))}
      <div className="dp-open m-wrap">
        <MatrixTitle id="drop">
          <p className="dp-lead">{lead}</p>
          <Btn href={primary[1]} external>
            {primary[0]}
          </Btn>
          <Btn href={secondary[1]} external line>
            {secondary[0]}
          </Btn>
        </MatrixTitle>
        <Desk cover={<Picture name="sea" eager />} />
      </div>
      <Wishes cover={<Picture name="sea" />} coast={<Picture name="coast" />} />
      <Scrawl cover={<Picture name="sea" />} />
      <Takeaway />
      <footer className="dp-plate m-wrap">
        <div className="dp-hold">
          <div className="dp-scene dp-night" aria-hidden="true" />
        </div>
        <div className="dp-last">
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
        <dl>
          {plate.map(([term, ...lines]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{lines.join('')}</dd>
            </div>
          ))}
        </dl>
      </footer>
    </article>
  );
}
