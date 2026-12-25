import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { pageMetadata, siteUrl } from '../../../../lib/site';
import {
  authorOf,
  essayLength,
  essayUi,
  excerpts,
  findEssay,
  neighbours,
  splitTitle,
  type Story,
} from '../../../../content/site/essays';
import { ESSAYS, essayHref } from '../../../_site/routes';
import type { Vars } from '../../../_site/ui';
import { Book } from '../book';
import { Lamp } from '../lamp';
import { EssayBlocks, parseEssay } from '../markdown';
import { ReadingProgress } from '../progress';
import '../essays.css';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const story = findEssay(slug);
  if (!story) return { title: essayUi.notFound, robots: { index: false } };
  const { name } = authorOf(slug);
  const meta = pageMetadata(
    story.title,
    excerpts[slug] ?? story.title,
    essayHref(slug),
  );
  return {
    ...meta,
    authors: [{ name }],
    openGraph: { ...meta.openGraph, type: 'article', authors: [name] },
  };
}

function Title({ title, as: Tag }: { title: string; as: 'h1' | 'span' }) {
  const { main, sub } = splitTitle(title);
  return (
    <Tag className="m-essay-title">
      <span className="m-essay-main">{main}</span>
      {sub ? (
        <>
          <span className="sr-only">：</span>
          <span className="m-essay-sub">{sub}</span>
        </>
      ) : null}
    </Tag>
  );
}

function Beside({ story, way }: { story: Story; way: 'prev' | 'next' }) {
  return (
    <Link
      className="bk-unit es-beside"
      data-way={way}
      href={essayHref(story.slug)}
      rel={way}
    >
      <Book story={story} still />
      <span className="es-beside-words">
        <span className="es-beside-way">{essayUi[way]}</span>
        <Title title={story.title} as="span" />
      </span>
    </Link>
  );
}

// 文章正文页：从「关于」桌上那本书翻进来，扉页左边就是那本书。约 35 个汉字一行、行距 2，左边是贴着走的目录，
// 顶栏下一条细细的阅读进度线；没有配图、没有视差。
// 右上角垂着一根橙色的灯绳（lamp.tsx）：拉一下进「灯下」，纸变成暖黑，灯光落在正在读的那一段上，跟着往下走。
// 打印时只留标题与正文（署名跟着标题），不管开没开灯都是白纸黑字，链接后面写出地址。
export default async function EssayPage({ params }: Props) {
  const { slug } = await params;
  const story = findEssay(slug);
  if (!story) notFound();
  const { blocks, headings } = parseEssay(story.body);
  const { words, minutes } = essayLength(story.body);
  const { prev, next } = neighbours(slug);
  const author = authorOf(slug);
  const url = `${siteUrl}${essayHref(slug)}`;
  const publisher = { '@type': 'Organization', name: 'Molis AI', url: siteUrl };
  const structured = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: story.title,
    description: excerpts[slug],
    url,
    mainEntityOfPage: url,
    inLanguage: 'zh-CN',
    author: author.studio
      ? publisher
      : { '@type': 'Person', name: author.name },
    publisher,
  };

  return (
    <article className="m-essay" id="essay">
      <script
        type="application/ld+json"
        // oxlint-disable-next-line react/no-danger -- 本站自己的静态数据，转义了 <
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structured).replace(/</g, '\\u003c'),
        }}
      />
      <Lamp page="essay" body="essay-body" />
      <ReadingProgress target="essay-body" toc="essay-toc" />

      <header className="m-wrap m-top m-essay-head">
        <div className="m-essay-book m-rise m-noprint">
          <Book story={story} still />
        </div>
        <p className="m-essay-kicker m-rise m-noprint">
          <Link className="m-essay-back" href={ESSAYS}>
            {essayUi.back}
          </Link>
        </p>
        <div className="m-rise" style={{ '--delay': '80ms' } as Vars}>
          <Title title={story.title} as="h1" />
        </div>
        <p
          className="m-essay-byline m-rise"
          style={{ '--delay': '160ms' } as Vars}
        >
          <span>{author.name}</span>
          <span className="num m-noprint">{essayUi.words(words)}</span>
          <span className="num m-noprint">{essayUi.minutes(minutes)}</span>
        </p>
      </header>

      <div className="m-wrap m-essay-layout">
        {headings.length ? (
          <nav
            id="essay-toc"
            className="m-essay-toc m-noprint"
            aria-label={essayUi.toc}
          >
            <ol>
              {headings.map((heading) => (
                <li key={heading.id} data-back={heading.back || undefined}>
                  <a href={`#${heading.id}`}>{heading.text}</a>
                </li>
              ))}
            </ol>
          </nav>
        ) : null}
        <div id="essay-body" className="m-essay-body">
          <EssayBlocks blocks={blocks} />
        </div>
      </div>

      <footer className="m-wrap m-essay-end m-noprint">
        <nav className="es-besides" aria-label="另外几篇">
          {prev ? <Beside story={prev} way="prev" /> : null}
          {next ? <Beside story={next} way="next" /> : null}
        </nav>
        <Link className="m-essay-back" href={ESSAYS}>
          {essayUi.back}
        </Link>
      </footer>
    </article>
  );
}
