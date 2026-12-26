import { memo, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Link2,
  SquareTerminal,
} from 'lucide-react';
import type { Guide } from '../../../content/site/handbooks';
import screens from '../../../content/site/handbooks/screens.json';
import type {
  Block,
  Jump,
  Lesson,
  Screen,
  Section,
} from '../../../content/site/handbooks/types';
import { isNarrow } from './focus';
import { Lightbox, Picture } from './figure';
import { useGlide } from './glide';
import { aliases, isStepped } from './outline';
import { Rich } from './rich';
import { Sample, Terminal } from './terminal';

function Actions({ items }: { items: Jump[] }) {
  return (
    <div className="hb-links">
      {items.map(([text, href, filename]) => {
        const Icon = filename
          ? ArrowDownToLine
          : href.startsWith('https:')
            ? ArrowUpRight
            : ArrowRight;
        return (
          <a
            href={href}
            key={text}
            download={filename}
            className={filename ? 'hb-file' : undefined}
          >
            {filename && (
              <i aria-hidden>{filename.split('.').at(-1)!.toUpperCase()}</i>
            )}
            {text}
            <Icon aria-hidden size={16} />
          </a>
        );
      })}
    </div>
  );
}

const isImage = (block: Block | undefined): block is Screen =>
  typeof block === 'object' && 'image' in block;
const picturesOf = (section: Section) => section.blocks.filter(isImage);

/** 命令后面紧跟终端截图时，截图收进命令那一块里，图注留在外面。 */
function Blocks({
  blocks,
  enlarge,
}: {
  blocks: Block[];
  enlarge: (screen: Screen) => void;
}) {
  return blocks.map((item, i) => {
    if (typeof item === 'string')
      return (
        <p key={i}>
          <Rich text={item} />
        </p>
      );
    if ('image' in item) {
      const before = blocks[i - 1];
      const joined =
        item.terminal &&
        typeof before === 'object' &&
        'copy' in before &&
        before.shell;
      return joined ? null : (
        <Picture key={i} screen={item} enlarge={enlarge} />
      );
    }
    if ('copy' in item) {
      if (!item.shell) return <Sample key={i} example={item} />;
      const after = blocks[i + 1];
      return (
        <Terminal key={i} example={item}>
          {isImage(after) && after.terminal && (
            <div className="hb-output">
              <span>应当看到</span>
              <Picture screen={after} enlarge={enlarge} />
            </div>
          )}
        </Terminal>
      );
    }
    if ('note' in item)
      return (
        <p key={i} className="hb-note">
          <Rich text={item.note} />
        </p>
      );
    return <Actions key={i} items={item.links} />;
  });
}

export const Article = memo(function Article({
  guide,
  lesson,
}: {
  guide: Guide;
  lesson: Lesson;
}) {
  const i = guide.lessons.indexOf(lesson);
  const prev = guide.lessons[i - 1];
  const next = guide.lessons[i + 1];
  const pictures = lesson.sections.flatMap(picturesOf);
  const [large, setLarge] = useState<Screen | null>(null);
  return (
    <article
      className="hb-lesson"
      id={lesson.id}
      tabIndex={-1}
      aria-labelledby={lesson.id + '-title'}
      data-stepped={isStepped(lesson) || undefined}
    >
      {!i && aliases[guide.id] && (
        <span id={aliases[guide.id]} className="hb-alias" />
      )}
      <header>
        <p className="hb-of">{guide.name}</p>
        <h2 id={lesson.id + '-title'}>{lesson.title}</h2>
        <p className="hb-lead">
          <Rich text={lesson.lead} />
        </p>
        {lesson.actions && <Actions items={lesson.actions} />}
      </header>
      {lesson.sections.map(({ key, title, blocks }, index) => {
        const id = lesson.id + '-' + key;
        const beside = blocks.some((b) => isImage(b) && isNarrow(b));
        return (
          <section
            key={id}
            id={id}
            tabIndex={-1}
            aria-labelledby={id + '-heading'}
          >
            <h3 id={id + '-heading'}>
              {isStepped(lesson) && <span className="hb-no">{index + 1}</span>}
              <a href={'#' + id}>
                {title}
                <Link2 size={17} aria-label="本节链接" />
              </a>
            </h3>
            <div
              className="hb-blocks"
              data-beside={beside || undefined}
              style={
                beside
                  ? ({ '--rows': blocks.length } as CSSProperties)
                  : undefined
              }
            >
              <Blocks blocks={blocks} enlarge={setLarge} />
            </div>
          </section>
        );
      })}
      <footer>
        {!!pictures.length && <p className="hb-credit">{guide.credit}</p>}
        <Actions
          items={guide.sources.filter(
            ([, href]) => !lesson.actions?.some(([, url]) => url === href),
          )}
        />
        <nav aria-label="相邻章节" className="hb-page-links">
          {prev && (
            <a href={'#' + prev.id}>
              <small>
                <ArrowLeft size={15} aria-hidden />
                上一章
              </small>
              {prev.label}
            </a>
          )}
          {next ? (
            <a href={'#' + next.id}>
              <small>
                下一章
                <ArrowRight size={15} aria-hidden />
              </small>
              {next.label}
            </a>
          ) : (
            <a href={'#' + guide.id}>
              <small>
                回到开头
                <ArrowRight size={15} aria-hidden />
              </small>
              {guide.lessons[0].label}
            </a>
          )}
        </nav>
      </footer>
      {large && (
        <Lightbox
          screens={pictures}
          first={large}
          close={() => setLarge(null)}
        />
      )}
    </article>
  );
});

const names = Object.keys(screens);
const COLUMNS = 6;
const ROWS = Math.ceil(names.length / COLUMNS);

/** 目录里的小截图取自 thumbs.webp。没有截图的步骤显示编号或终端。 */
function Thumb({ section, no }: { section: Section; no: string }) {
  const [picture] = picturesOf(section);
  if (picture) {
    const at = names.indexOf(picture.image);
    return (
      <span
        className="hb-thumb"
        data-picture
        style={{
          backgroundPosition: `${((at % COLUMNS) / (COLUMNS - 1)) * 100}% ${(Math.floor(at / COLUMNS) / (ROWS - 1)) * 100}%`,
        }}
      />
    );
  }
  const shell = section.blocks.some(
    (block) => typeof block === 'object' && 'copy' in block && block.shell,
  );
  return (
    <span className="hb-thumb" data-shell={shell || undefined}>
      {shell ? <SquareTerminal size={17} aria-hidden /> : no}
    </span>
  );
}

/** 本文目录。认界面比认标题快，所以每一项带着那一步的截图。 */
export const Steps = memo(function Steps({
  lesson,
  current,
  close,
}: {
  lesson: Lesson;
  current: number;
  close?: () => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  useGlide(list, '[aria-current]', current);
  return (
    <nav aria-label="本文目录" className="hb-steps">
      <p>本文目录</p>
      <div ref={list}>
        <i className="hb-glide" aria-hidden />
        {lesson.sections.map((section, i) => (
          <a
            key={section.key}
            href={'#' + lesson.id + '-' + section.key}
            aria-current={current === i ? 'location' : undefined}
            onClick={close}
          >
            <Thumb
              section={section}
              no={isStepped(lesson) ? String(i + 1) : '?'}
            />
            <span>
              {isStepped(lesson) && <small>{i + 1}</small>}
              {section.title}
            </span>
          </a>
        ))}
      </div>
    </nav>
  );
});
