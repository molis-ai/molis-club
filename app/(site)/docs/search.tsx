/* oxlint-disable jsx-a11y/prefer-tag-over-role -- 边输入边选的列表框，结果里有加亮和分组，原生 datalist 和 select 放不下。 */
import {
  useId,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react';
import { CornerDownLeft, Search } from 'lucide-react';
import { guides, type Guide } from '../../../content/site/handbooks';
import type { Block, Screen } from '../../../content/site/handbooks/types';
import { Picture } from './figure';
import { useGlide } from './glide';
import { ProductGlyph } from './glyphs';
import { rememberTerm, useMemory } from './memory';
import {
  highlight,
  isStepped,
  locate,
  lookup,
  shelve,
  type Hit,
} from './outline';
import { Rich } from './rich';
import { Terminal } from './terminal';
import { Dismiss, Overlay, useCopy } from './tools';

const short: Record<Guide['id'], string> = {
  work: 'Work Desktop',
  cli: 'Work CLI',
  'molis-link': 'Molis Link',
  'drop-agent': 'Drop Agent',
};
const ideas = ['回访', 'plugin dev', '扫码', '提取文字'];
// 还没输入时摆出来的几条命令，仍从手册里查，地址和原文不另抄一份。
const frequent = [
  'plugin create',
  'plugin dev',
  'plugin pack',
  'service status',
].map((term) => lookup(term)[0]);

function Marked({ text, term }: { text: string; term: string }) {
  return highlight(text, term).map((part, i) =>
    i % 2 ? <mark key={i}>{part}</mark> : part,
  );
}

/** 右侧预览：命中命令就给出那一块终端，可以当场复制；否则是正文和截图。 */
function Preview({ hit, open }: { hit: Hit; open: () => void }) {
  const { guide, lesson, section } = locate(hit.id);
  const isPicture = (block: Block): block is Screen =>
    typeof block === 'object' && 'image' in block;
  const picture = (section ? [section] : lesson.sections)
    .flatMap(({ blocks }) => blocks)
    .find(isPicture);
  if (!section)
    return (
      <div className="hb-preview" key={hit.id}>
        <small>{guide.name}</small>
        <h3>{lesson.title}</h3>
        <p>
          <Rich text={lesson.lead} />
        </p>
        <ol>
          {lesson.sections.map(({ key, title }, i) => (
            <li key={key}>
              {isStepped(lesson) && <i aria-hidden>{i + 1}</i>}
              {title}
            </li>
          ))}
        </ol>
        {picture && <Picture screen={picture} enlarge={open} />}
      </div>
    );
  const blocks = section.blocks;
  const isCommand = (block: Block) =>
    typeof block === 'object' &&
    'copy' in block &&
    block.shell &&
    block.copy.split('\n').includes(hit.line.text);
  const command = hit.line.code ? blocks.find(isCommand) : undefined;
  const words =
    blocks.find(
      (block) => typeof block === 'string' && block.includes(hit.line.text),
    ) ?? blocks.find((block) => typeof block === 'string');
  return (
    <div className="hb-preview" key={hit.id}>
      <small>{lesson.title}</small>
      <h3>
        {isStepped(lesson) && (
          <i aria-hidden>{lesson.sections.indexOf(section) + 1}</i>
        )}
        {section.title}
      </h3>
      {typeof command === 'object' && 'copy' in command && (
        <Terminal example={command} />
      )}
      {typeof words === 'string' && (
        <p>
          <Rich text={words} />
        </p>
      )}
      {!command && picture && <Picture screen={picture} enlarge={open} />}
    </div>
  );
}

type Shelf = { guide?: Guide['id']; product: string; hits: Hit[] };
/** 还没输入时：四本手册的入口，加几条命令。 */
const opening: Shelf[] = [
  {
    product: '四本手册',
    hits: guides.map((guide) => ({
      guide: guide.id,
      product: guide.name,
      title: guide.name,
      id: guide.id,
      section: '',
      direct: true,
      line: { text: guide.lessons[0].title, code: false },
    })),
  },
  { product: '常用命令', hits: frequent },
];

export function SearchBox({
  close,
  go,
}: {
  close: () => void;
  go: (id: string) => void;
}) {
  const [term, setTerm] = useState('');
  const [only, setOnly] = useState<Guide['id'] | null>(null);
  const [active, setActive] = useState(0);
  const { terms } = useMemory();
  const [copied, copy] = useCopy();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const query = term.trim();

  const found = useMemo(() => (query ? lookup(query) : []), [query]);
  const has = (guide: Guide['id']) => found.some((hit) => hit.guide === guide);
  const filter = only && has(only) ? only : null;
  const shelves: Shelf[] = query
    ? shelve(filter ? found.filter((hit) => hit.guide === filter) : found)
    : opening;
  const hits = shelves.flatMap((shelf) => shelf.hits);
  const chosen = hits[Math.min(active, hits.length - 1)];
  useGlide(list, '[aria-selected="true"]', chosen);

  function type(value: string) {
    setTerm(value);
    setActive(0);
    list.current?.scrollTo({ top: 0, behavior: 'instant' });
    input.current?.focus();
  }
  function choose(hit: Hit) {
    if (query) rememberTerm(query);
    close();
    go(hit.id);
  }
  function move(e: KeyboardEvent) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape' && term) {
      // 有字先清空，再按一次才关
      e.preventDefault();
      type('');
      return;
    }
    if (!chosen) return;
    if (e.key === 'Enter' && e.target === input.current) {
      e.preventDefault();
      choose(chosen);
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const step = e.key === 'ArrowDown' ? 1 : -1;
    const next = (hits.indexOf(chosen) + step + hits.length) % hits.length;
    setActive(next);
    list.current
      ?.querySelectorAll('[role="option"]')
      [next]?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  // ⌘C：没有选中文字时，复制当前结果里的那条命令。
  function copyChosen(e: ClipboardEvent) {
    const box = input.current;
    const selecting =
      document.activeElement === box
        ? box!.selectionStart !== box!.selectionEnd
        : !!window.getSelection()?.toString();
    if (selecting || !chosen?.line.code) return;
    e.preventDefault();
    e.clipboardData.setData('text/plain', chosen.line.text);
    void copy(chosen.line.text, null);
  }

  return (
    <Overlay
      label="搜索产品文档"
      onDismiss={close}
      onKeyDown={move}
      variant="find"
    >
      <div className="hb-find-body" onCopy={copyChosen}>
        <div className="hb-find-box">
          <Search size={20} aria-hidden />
          <input
            ref={input}
            type="text"
            role="combobox"
            aria-expanded={!!hits.length}
            aria-controls={id}
            aria-activedescendant={chosen && id + chosen.id}
            aria-autocomplete="list"
            aria-label="搜索产品文档"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="go"
            placeholder="搜索四本手册、步骤或命令"
            value={term}
            onChange={(e) => type(e.target.value)}
          />
          {term && (
            <button type="button" className="hb-clear" onClick={() => type('')}>
              清空
            </button>
          )}
          <Dismiss close={close} />
        </div>
        <output className="sr-only">
          {query
            ? found.length
              ? '找到 ' + found.length + ' 个章节'
              : '没有匹配的章节'
            : ''}
        </output>
        {!!query && !!found.length && (
          <fieldset className="hb-chips" aria-label="只看一件产品">
            <button
              type="button"
              aria-pressed={!filter}
              onClick={() => {
                setOnly(null);
                setActive(0);
              }}
            >
              全部
            </button>
            {guides.map((guide) => (
              <button
                key={guide.id}
                type="button"
                disabled={!has(guide.id)}
                aria-pressed={filter === guide.id}
                onClick={() => {
                  setOnly(guide.id);
                  setActive(0);
                }}
              >
                {short[guide.id]}
              </button>
            ))}
          </fieldset>
        )}
        {!query && !!terms.length && (
          <fieldset className="hb-chips" aria-label="最近搜过">
            <span>最近搜过</span>
            {terms.map((old) => (
              <button key={old} type="button" onClick={() => type(old)}>
                {old}
              </button>
            ))}
          </fieldset>
        )}
        {hits.length ? (
          <div className="hb-found">
            <div
              ref={list}
              id={id}
              className="hb-options"
              role="listbox"
              aria-label="匹配的文档章节"
              tabIndex={-1}
            >
              <i className="hb-glide" aria-hidden />
              {shelves.map((shelf) => (
                <div
                  key={shelf.product}
                  role="group"
                  aria-label={shelf.product}
                >
                  <p aria-hidden>
                    {shelf.guide && <ProductGlyph id={shelf.guide} />}
                    {shelf.product}
                  </p>
                  {shelf.hits.map((hit) => (
                    <a
                      key={hit.id}
                      id={id + hit.id}
                      role="option"
                      aria-selected={hit === chosen}
                      tabIndex={-1}
                      href={'#' + hit.id}
                      onPointerMove={() => setActive(hits.indexOf(hit))}
                      onClick={(e) => {
                        e.preventDefault();
                        choose(hit);
                      }}
                    >
                      <b>
                        <Marked text={hit.section || hit.title} term={query} />
                      </b>
                      <span data-code={hit.line.code || undefined}>
                        <Marked text={hit.line.text} term={query} />
                      </span>
                    </a>
                  ))}
                </div>
              ))}
            </div>
            {chosen && <Preview hit={chosen} open={() => choose(chosen)} />}
          </div>
        ) : (
          <div className="hb-nothing">
            <p>没有找到「{query}」。试试这几个词：</p>
            <div className="hb-chips">
              {ideas.map((idea) => (
                <button key={idea} type="button" onClick={() => type(idea)}>
                  {idea}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="hb-keys" aria-hidden>
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd>选择
          </span>
          <span>
            <kbd>
              <CornerDownLeft size={11} />
            </kbd>
            打开
          </span>
          {chosen?.line.code && (
            <span data-done={copied === 'done' || undefined}>
              <kbd>⌘</kbd>
              <kbd>C</kbd>
              {copied === 'done' ? '命令已复制' : '复制这条命令'}
            </span>
          )}
          <span>
            <kbd>/</kbd>或<kbd>⌘</kbd>
            <kbd>K</kbd>随时呼出
          </span>
        </div>
      </div>
    </Overlay>
  );
}
