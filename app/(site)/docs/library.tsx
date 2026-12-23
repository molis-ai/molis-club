'use client';

import {
  memo,
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  Link2,
  List,
  Search,
} from 'lucide-react';
import { guides, type Guide } from '../../../content/site/handbooks';
import type {
  Block,
  Jump,
  Lesson,
} from '../../../content/site/handbooks/types';
import { catalogHref, CHANGELOG } from '../../_site/routes';
import { locate } from './outline';
import { CopyBlock, Dismiss, Overlay, Picture, SearchBox } from './tools';

function observeHash(notify: () => void) {
  window.addEventListener('hashchange', notify);
  window.addEventListener('popstate', notify);
  return () => {
    window.removeEventListener('hashchange', notify);
    window.removeEventListener('popstate', notify);
  };
}
const hash = () => window.location.hash.slice(1);
const serverHash = () => null;

function Products({ guide, close }: { guide?: Guide; close?: () => void }) {
  return (
    <nav aria-label="选择产品" className="hb-products">
      {guides.map((item) => (
        <a
          key={item.id}
          href={'#' + item.id}
          aria-current={item === guide ? 'page' : undefined}
          onClick={close}
        >
          {item.name}
        </a>
      ))}
    </nav>
  );
}

function Chapters({
  guide,
  lesson,
  close,
}: {
  guide: Guide;
  lesson?: Lesson;
  close?: () => void;
}) {
  return (
    <nav aria-label={guide.name + ' 章节'} className="hb-chapters">
      {guide.lessons.map((item, i) => (
        <div key={item.id}>
          {item.group !== guide.lessons[i - 1]?.group && <p>{item.group}</p>}
          <a
            href={'#' + item.id}
            aria-current={lesson === item ? 'page' : undefined}
            onClick={close}
          >
            {item.label}
          </a>
        </div>
      ))}
      <div className="hb-related">
        <a href={catalogHref[guide.id]}>
          产品介绍 <ArrowUpRight size={14} aria-hidden />
        </a>
        <a href={CHANGELOG}>
          更新日志 <ArrowUpRight size={14} aria-hidden />
        </a>
      </div>
    </nav>
  );
}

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
          <a href={href} key={text} download={filename}>
            {text}
            <Icon aria-hidden size={16} />
          </a>
        );
      })}
    </div>
  );
}

function Content({ item }: { item: Block }) {
  if (typeof item === 'string')
    return (
      <p>
        {item
          .split(/(「[^」]+」)/)
          .map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}
      </p>
    );
  if ('image' in item) return <Picture screen={item} />;
  if ('copy' in item) return <CopyBlock example={item} />;
  if ('note' in item) return <p className="hb-note">{item.note}</p>;
  return <Actions items={item.links} />;
}

function Steps({ lesson }: { lesson: Lesson }) {
  const [current, setCurrent] = useState('');
  useEffect(() => {
    const anchors = lesson.sections.map(({ key }) =>
      document.getElementById(lesson.id + '-' + key)!,
    );
    const topBar = document.querySelector('.hb-bar')!;
    const update = () => {
      const top = topBar.getBoundingClientRect().bottom + 64;
      let active = anchors[0];
      for (const item of anchors) {
        if (item.getBoundingClientRect().top > top) break;
        active = item;
      }
      setCurrent(active.id);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [lesson]);
  return (
    <nav aria-label="本文目录" className="hb-steps">
      <p>本文目录</p>
      {lesson.sections.map(({ key, title }) => {
        const id = lesson.id + '-' + key;
        return (
          <a
            key={id}
            href={'#' + id}
            aria-current={current === id ? 'location' : undefined}
          >
            {title}
          </a>
        );
      })}
    </nav>
  );
}

const Article = memo(function Article({
  guide,
  lesson,
}: {
  guide: Guide;
  lesson: Lesson;
}) {
  const i = guide.lessons.indexOf(lesson);
  const prev = guide.lessons[i - 1];
  const next = guide.lessons[i + 1];
  return (
    <article
      className="hb-lesson"
      id={lesson.id}
      tabIndex={-1}
      aria-labelledby={lesson.id + '-title'}
    >
      <header>
        <p className="hb-edition">
          {guide.name}
          <span>{guide.edition}</span>
        </p>
        <h2 id={lesson.id + '-title'}>{lesson.title}</h2>
        <p className="hb-lead">{lesson.lead}</p>
        {lesson.actions && <Actions items={lesson.actions} />}
      </header>
      {lesson.sections.map(({ key, title, blocks }, index) => {
        const id = lesson.id + '-' + key;
        return (
          <section
            key={id}
            id={id}
            tabIndex={-1}
            aria-labelledby={id + '-heading'}
          >
            <h3 id={id + '-heading'}>
              {lesson.group !== '常见问题' && (
                <span className="hb-no">{index + 1}</span>
              )}
              <a href={'#' + id}>
                {title}
                <Link2 size={17} aria-label="本节链接" />
              </a>
            </h3>
            {blocks.map((item, j) => (
              <Content item={item} key={j} />
            ))}
          </section>
        );
      })}
      <footer>
        {lesson.sections.some((s) =>
          s.blocks.some((b) => typeof b !== 'string' && 'image' in b),
        ) && <p className="hb-credit">{guide.credit}</p>}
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
    </article>
  );
});

export function Library() {
  const address = useSyncExternalStore(observeHash, hash, serverHash);
  const { guide, lesson } = locate(address || '');
  const [panel, setPanel] = useState<'search' | 'contents' | null>(null);
  const close = () => setPanel(null);

  // 直接打开带锚点的地址、从更新日志跳转和浏览器后退都要等相应章节可见再定位。
  useLayoutEffect(() => {
    if (!address) return;
    const target = document.getElementById(address);
    if (!target?.closest('.hb-lesson')) return;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: 'instant' });
  }, [address]);

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === 'k' &&
        !event.isComposing &&
        !document.querySelector('dialog[open]')
      ) {
        event.preventDefault();
        setPanel('search');
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  return (
    <div className="hb" data-ready={address !== null || undefined}>
      <header className="hb-bar">
        <div className="hb-size">
          <h1>
            <BookOpen aria-hidden size={20} />
            产品文档
          </h1>
          <Products guide={address === null ? undefined : guide} />
          <button
            className="hb-menu-button"
            type="button"
            aria-haspopup="dialog"
            onClick={() => setPanel('contents')}
          >
            <List size={18} aria-hidden />
            {guide.name}
            <ChevronDown size={15} aria-hidden />
          </button>
          <button
            className="hb-search-button"
            aria-label="搜索产品文档"
            aria-haspopup="dialog"
            onClick={() => setPanel('search')}
            type="button"
          >
            <Search aria-hidden size={17} />
            <span>搜索文档</span>
            <kbd>⌘ K</kbd>
          </button>
        </div>
      </header>
      <div className="hb-size hb-books">
        {guides.map((book) => (
          <div
            key={book.id}
            className="hb-book"
            hidden={address !== null && book !== guide}
          >
            <Chapters
              guide={book}
              lesson={address === null ? undefined : lesson}
            />
            <div className="hb-text">
              {book.lessons.map((chapter) => (
                <div
                  key={chapter.id}
                  className="hb-sheet"
                  hidden={address !== null && chapter !== lesson}
                >
                  <Article guide={book} lesson={chapter} />
                </div>
              ))}
            </div>
            {address !== null && book === guide && <Steps lesson={lesson} />}
          </div>
        ))}
      </div>
      {panel === 'search' && <SearchBox close={close} />}
      {panel === 'contents' && (
        <Overlay variant="contents" label="产品和章节" onDismiss={close}>
          <div className="hb-menu-heading">
            产品文档
            <Dismiss close={close} />
          </div>
          <Products guide={guide} close={close} />
          <Chapters guide={guide} lesson={lesson} close={close} />
        </Overlay>
      )}
    </div>
  );
}
