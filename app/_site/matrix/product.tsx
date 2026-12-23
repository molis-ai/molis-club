import type { ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { matrix } from '../../../content/site/matrix';
import { pageMetadata } from '../../../lib/site';
import { CLI, DROP_AGENT, MOLIS_LINK } from '../routes';
import { Btn, mediaOf, More } from '../ui';
import './product.css';

const pages = { cli: CLI, link: MOLIS_LINK, drop: DROP_AGENT };

type Product = keyof typeof pages;

export function matrixMetadata(id: Product) {
  const { name, lead } = matrix[id];
  return pageMetadata(name, lead, pages[id]);
}

export function MatrixPage({
  id,
  children,
}: {
  id: Product;
  children: ReactNode;
}) {
  const { name, lead, primary, secondary, questions, guide, more } = matrix[id];
  return (
    <article className="m-matrix m-wrap">
      <header className="m-matrix-intro">
        <h1 lang="en">{name}</h1>
        <p>{lead}</p>
        <div>
          <Btn href={primary[1]} external>
            {primary[0]}
          </Btn>
          <Btn href={secondary[1]} external line>
            {secondary[0]}
          </Btn>
        </div>
      </header>
      {children}
      <section className="m-matrix-guide" aria-labelledby="matrix-guide">
        <div>
          <h2 id="matrix-guide">{guide}</h2>
          <More href={more[1]} external>
            {more[0]}
          </More>
        </div>
        <div>
          {questions.map(([question, answer], i) => (
            <details key={question} open={i === 0}>
              <summary>
                {question}
                <Plus size={18} aria-hidden="true" />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </article>
  );
}

export function MatrixProduct({
  id,
  children,
}: {
  id: 'cli';
  children: ReactNode;
}) {
  const background = mediaOf('ex-dawn-field');
  return (
    <MatrixPage id={id}>
      <figure
        className="m-matrix-stage"
        aria-label={`${matrix[id].name} 产品示意`}
        style={{ backgroundColor: background.avg }}
      >
        <img
          className="m-matrix-landscape"
          alt=""
          src={background.src}
          srcSet={background.srcset
            .map(([src, w]) => `${src} ${w}w`)
            .join(', ')}
          sizes="(min-width: 1440px) 1320px, 94vw"
          width={background.width}
          height={background.height}
          fetchPriority="high"
        />
        {children}
        <figcaption>示意</figcaption>
      </figure>
    </MatrixPage>
  );
}
