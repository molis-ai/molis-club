'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  List,
  Search,
} from 'lucide-react';
import { guides, type Guide } from '../../../content/site/handbooks';
import type { Lesson } from '../../../content/site/handbooks/types';
import { catalogHref, CHANGELOG, DOCS } from '../../_site/routes';
import { openCover, useAddress } from './address';
import { Article, Steps } from './article';
import { Cover } from './cover';
import { useGlide } from './glide';
import { ProductGlyph } from './glyphs';
import { useMemory } from './memory';
import { aliases, isStepped, locate } from './outline';
import { useReading } from './reading';
import { SearchBox } from './search';
import { Dismiss, Overlay } from './tools';

function Products({ guide, close }: { guide?: Guide; close?: () => void }) {
  const list = useRef<HTMLElement>(null);
  useGlide(list, '[aria-current]', guide);
  return (
    <nav aria-label="选择产品" className="hb-products" ref={list}>
      {guides.map((item) => (
        <a
          key={item.id}
          href={'#' + item.id}
          aria-current={item === guide ? 'page' : undefined}
          onClick={close}
        >
          <ProductGlyph id={item.id} />
          <span data-name={item.name}>{item.name}</span>
        </a>
      ))}
      <i className="hb-glide" aria-hidden />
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
  const { done } = useMemory();
  return (
    <nav aria-label={guide.name + ' 章节'} className="hb-chapters">
      {guide.lessons.map((item, i) => (
        <div key={item.id}>
          {item.group !== guide.lessons[i - 1]?.group && <p>{item.group}</p>}
          <a
            href={'#' + item.id}
            aria-current={lesson === item ? 'page' : undefined}
            data-done={done.includes(item.id) || undefined}
            onClick={close}
          >
            <span data-name={item.label}>{item.label}</span>
            {done.includes(item.id) && <span className="sr-only">，读过</span>}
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

/** 手机底部：上一步、目录、下一步。到了一课的两头就接着翻到相邻的课。 */
function Pager({
  guide,
  lesson,
  step,
  open,
}: {
  guide: Guide;
  lesson: Lesson;
  step: number;
  open: () => void;
}) {
  const i = guide.lessons.indexOf(lesson);
  const at = (n: number) =>
    lesson.sections[n] && lesson.id + '-' + lesson.sections[n].key;
  const before =
    step > 0 ? at(step - 1) : step ? guide.lessons[i - 1]?.id : lesson.id;
  const after = at(step + 1) ?? guide.lessons[i + 1]?.id;
  return (
    <nav className="hb-pager" aria-label="翻到上一步或下一步">
      <a
        href={before && '#' + before}
        aria-disabled={!before || undefined}
        aria-label="上一步"
      >
        <ArrowLeft size={19} aria-hidden />
      </a>
      <button type="button" aria-haspopup="dialog" onClick={open}>
        <List size={17} aria-hidden />
        <span className="sr-only">目录，正在读</span>
        <span>
          {isStepped(lesson) && step >= 0 && <i>{step + 1}</i>}
          {lesson.sections[step]?.title ?? lesson.label}
        </span>
      </button>
      <a
        href={after && '#' + after}
        aria-disabled={!after || undefined}
        aria-label="下一步"
      >
        <ArrowRight size={19} aria-hidden />
      </a>
    </nav>
  );
}

// 页面还在下载时就要知道显示封面还是正文：等解析到那一课再切换，封面会先闪一下，
// 封面上的截图也白下载。这一小段排在封面之前，先记下地址是不是指向手册里的某一处。
const books = [...guides.map(({ id }) => id), ...Object.values(aliases), 'cli'];
const early = `if(/^#(${books.join('|')})(-|$)/.test(location.hash))document.documentElement.dataset.docs='reading';`;

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  !!target.closest('input, textarea, select, [contenteditable]');

export function Library() {
  const address = useAddress();
  const ready = address !== null;
  const reading = !!address;
  const { guide, lesson } = locate(address || '');
  const step = useReading(guide, reading ? lesson : null, address);
  const [panel, setPanel] = useState<'search' | 'contents' | 'books' | null>(
    null,
  );
  const root = useRef<HTMLDivElement>(null);
  const seen = useRef<string | null>(null);
  const close = () => setPanel(null);
  const search = useCallback(() => setPanel('search'), []);

  const show = useCallback((id: string) => {
    const target = document.getElementById(id);
    const article = target?.closest<HTMLElement>('.hb-lesson');
    if (!target || !article) return;
    // 短地址是课前的一个空锚点，焦点交给整篇课文
    (target.hasAttribute('tabindex') ? target : article).focus({
      preventScroll: true,
    });
    target.scrollIntoView({ behavior: 'instant' });
  }, []);

  // 直接打开带锚点的地址、从更新日志跳转和浏览器后退都要等相应章节可见再定位。
  useLayoutEffect(() => {
    const before = seen.current;
    seen.current = address;
    if (address) show(address);
    else if (before) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      root.current
        ?.querySelector<HTMLElement>('.hb-cover h2')
        ?.focus({ preventScroll: true });
    }
  }, [address, show]);

  /** 从搜索过来：到了那一节，标题底色亮一下，告诉读者落在哪里。 */
  function go(id: string) {
    if (window.location.hash === '#' + id) show(id);
    else window.location.hash = id;
    const target = document.getElementById(id);
    const heading = target?.querySelector('h3, h2');
    heading?.classList.remove('hb-landed');
    requestAnimationFrame(() => heading?.classList.add('hb-landed'));
  }

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (event.isComposing || document.querySelector('dialog[open]')) return;
      const combo =
        (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
      const slash =
        event.key === '/' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !typing(event.target);
      if (!combo && !slash) return;
      event.preventDefault();
      setPanel('search');
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  function home(e: MouseEvent) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    openCover();
  }

  return (
    <div
      ref={root}
      className="hb"
      data-ready={ready || undefined}
      data-reading={reading || undefined}
    >
      <script
        // 只在服务器返回的页面里执行一次；站内跳转过来时地址已经知道了
        type={ready ? 'text/plain' : undefined}
        // oxlint-disable-next-line react/no-danger -- 固定的一小段脚本，只含手册自己的编号
        dangerouslySetInnerHTML={{ __html: early }}
      />
      <header className="hb-bar">
        <div className="hb-size">
          <h1>
            <a href={DOCS} onClick={home}>
              <BookOpen aria-hidden size={20} />
              产品文档
            </a>
          </h1>
          <Products guide={reading ? guide : undefined} />
          <button
            className="hb-menu-button"
            type="button"
            aria-haspopup="dialog"
            onClick={() => setPanel('books')}
          >
            <ProductGlyph id={guide.id} />
            {guide.name}
            <ChevronDown size={15} aria-hidden />
          </button>
          <button
            className="hb-search-button"
            aria-label="搜索产品文档"
            aria-haspopup="dialog"
            onClick={search}
            type="button"
          >
            <Search aria-hidden size={17} />
            <span>搜索手册、步骤或命令</span>
            <kbd aria-hidden>/</kbd>
          </button>
        </div>
      </header>
      {!reading && <Cover search={search} />}
      <div className="hb-size hb-books" hidden={ready && !reading}>
        {guides.map((book) => (
          <div
            key={book.id}
            className="hb-book"
            hidden={reading && book !== guide}
          >
            <Chapters guide={book} lesson={reading ? lesson : undefined} />
            {book.lessons.map((chapter) => (
              <div
                key={chapter.id}
                className="hb-sheet"
                hidden={reading && chapter !== lesson}
              >
                <Article guide={book} lesson={chapter} />
                <Steps
                  lesson={chapter}
                  current={chapter === lesson ? Math.max(0, step) : 0}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
      {reading && (
        <Pager
          guide={guide}
          lesson={lesson}
          step={step}
          open={() => setPanel('contents')}
        />
      )}
      {panel === 'search' && <SearchBox close={close} go={go} />}
      {panel === 'books' && (
        <Overlay variant="contents" label="换一本手册" onDismiss={close}>
          <div className="hb-menu-heading">
            <a
              href={DOCS}
              onClick={(e) => {
                close();
                home(e);
              }}
            >
              <BookOpen aria-hidden size={19} />
              产品文档
            </a>
            <Dismiss close={close} />
          </div>
          <Products guide={guide} close={close} />
          <Chapters guide={guide} lesson={lesson} close={close} />
        </Overlay>
      )}
      {panel === 'contents' && (
        <Overlay variant="contents" label="目录" onDismiss={close}>
          <div className="hb-menu-heading">
            {lesson.label}
            <Dismiss close={close} />
          </div>
          <Steps lesson={lesson} current={Math.max(0, step)} close={close} />
          <Chapters guide={guide} lesson={lesson} close={close} />
          <Products guide={guide} close={close} />
        </Overlay>
      )}
    </div>
  );
}
