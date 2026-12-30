'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, ArrowUpRight, Check, Link2 } from 'lucide-react';
import type { Progress, Release } from '../../../content/site/resources';
import { WORK_GITHUB } from '../../../content/site/products';
import { CHANGELOG, DOCS, MOLIS_READ } from '../../_site/routes';
import { Btn, mediaOf } from '../../_site/ui';
import { Figure } from './figures';
import { Shot } from './shot';
import {
  pickProduct,
  products,
  releases,
  short,
  spoken,
  weeks,
  type ProductFilter,
  type Week,
} from './weeks';
import './changelog.css';
import './figures.css';

type Vars = CSSProperties & Record<`--${string}`, string | number>;

const label = Object.fromEntries(products) as Record<string, string>;
const addressOf = (product: ProductFilter) =>
  product ? `${CHANGELOG}?p=${product}` : CHANGELOG;

/** 莫奈一遍遍重画同一条河。每周取一幅，或者只取其中一片水面，当台子：[画, 取景, 放大] */
const walls = [
  ['wall-dusk', '50% 40%', 1],
  ['wall-noon', '46% 60%', 1],
  ['wall-morning', '60% 78%', 1],
  ['wall-dusk', '30% 100%', 2.1],
] as const;

function Wall({
  name,
  focus,
  zoom = 1,
  eager,
  sizes,
}: {
  name: (typeof walls)[number][0];
  focus: string;
  zoom?: number;
  eager?: boolean;
  sizes: string;
}) {
  const image = mediaOf(name);
  return (
    <img
      className="cl-wall"
      src={image.src}
      srcSet={image.srcset.map(([src, w]) => `${src} ${w}w`).join(', ')}
      sizes={sizes}
      width={image.width}
      height={image.height}
      style={
        {
          objectPosition: focus,
          transformOrigin: focus,
          '--zoom': zoom,
        } as Vars
      }
      alt=""
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  );
}

/* ---------- 可以下载 ---------- */

/** v0.2.0 的三处变化，每处配一张这一版的真机截图 */
const highlights = [
  {
    title: '左边找文件，右边直接看',
    text: '材料、结果、剪贴板分三组，点一行就能看内容。',
    image: 'drop-result',
    alt: 'Drop Agent 窗口：左侧列出材料、生成结果和剪贴板历史，选中的 pdf.md 在右侧显示正文。',
    x: 0,
  },
  {
    title: '结果和原文并排核对',
    text: '点「对照原文」，认错的字一眼就能找到。要改就改副本，原件不动。',
    image: 'drop-compare',
    alt: 'Drop Agent 窗口：点开「对照原文」后，左栏是原始截图，右栏是识别出的 ocr.md。',
    x: -0.235,
  },
  {
    title: '拖到面板哪里都能收',
    text: '从 Finder 拖进打开的面板，任意位置松手，就收进材料。',
    image: 'drop-begin',
    alt: 'Drop Agent 刚打开的窗口：左侧材料一组写着「拖入文件，或粘贴文字与链接」。',
    x: 0,
  },
] as const;

function Plate({ entry }: { entry: Release }) {
  const [active, setActive] = useState(0);
  return (
    <article className="cl-plate" id={entry.id}>
      <Wall
        name="wall-morning"
        focus="70% 52%"
        eager
        sizes="(max-width: 860px) 200vw, 1240px"
      />
      <div className="cl-slip">
        <p className="cl-get">
          可以下载
          <time dateTime={entry.date}>{entry.date.replaceAll('-', '.')}</time>
        </p>
        <h3>
          <span className="cl-ver">
            <b>Drop Agent</b> <i>{entry.version.slice(1)}</i>
          </span>
          {entry.title}
        </h3>
        <ul className="cl-points">
          {highlights.map((item, index) => (
            <li key={item.image} data-on={index === active || undefined}>
              <button
                type="button"
                aria-pressed={index === active}
                onClick={() => setActive(index)}
              >
                {item.title}
              </button>
              <div className="cl-fold">
                <p>{item.text}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="cl-dl">
          <Btn href={entry.links[0][1]} external>
            {entry.links[0][0]}
          </Btn>
          <p>
            需要 macOS 14 或更新、Apple 芯片，3.3 MB。
            <br />
            还没有经过 Apple 公证，
            <a className="m-inline" href={DOCS + '#drop-agent-help-open'}>
              打不开时这样放行
            </a>
          </p>
        </div>
      </div>
      <div className="cl-shots">
        {highlights.map((item, index) => (
          <Shot
            key={item.image}
            image={item.image}
            alt={item.alt}
            hidden={index !== active}
            eager={index === 0}
            style={{ '--x': item.x } as Vars}
          />
        ))}
      </div>
    </article>
  );
}

/** 旧版本收窄成一条。仓库里没有这一版的真机截图，右边画的是示意 */
function Earlier({ entry }: { entry: Release }) {
  return (
    <article className="cl-earlier" id={entry.id}>
      <h3>
        <span className="cl-ver">
          <b>Drop Agent</b> <i>{entry.version.slice(1)}</i>
        </span>
        {entry.title}
      </h3>
      <div>
        <p>{entry.summary}</p>
        <p className="cl-meta">
          <time dateTime={entry.date}>{entry.date.replaceAll('-', '.')}</time>
          <Source link={entry.links[0]} />
        </p>
      </div>
      <div className="cl-bar">
        <Figure id={entry.id} />
      </div>
    </article>
  );
}

/** 只看某件还没有安装包的产品：一句话说清，给一条能走的路 */
const unpacked = {
  work: ['Molis Work 还没有安装包。', '先看怎么试用', DOCS + '#work'],
  'molis-read': ['Molis Read 还没有公开安装包。', '先看产品介绍', MOLIS_READ],
  'molis-link': [
    'Molis Link 还没有公开安装包。',
    '先看产品文档',
    DOCS + '#molis-link',
  ],
} as const;

function Unpacked({ product }: { product: keyof typeof unpacked }) {
  const [text, action, href] = unpacked[product];
  return (
    <div className="cl-none">
      <Wall name="wall-morning" focus="50% 62%" sizes="1240px" />
      <p>
        {text}
        <a className="m-link" href={href} data-dir="right">
          {action}
          <ArrowRight size={13} aria-hidden />
        </a>
      </p>
    </div>
  );
}

/* ---------- 开发中 ---------- */

function Source({ link: [text, href] }: { link: [string, string] }) {
  return (
    <a className="cl-src" href={href} target="_blank" rel="noreferrer">
      {text}
      <ArrowUpRight size={13} aria-hidden />
    </a>
  );
}

function CopyLink({ id }: { id: string }) {
  const [done, setDone] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      className="cl-src cl-copy"
      onClick={async () => {
        const address = new URL(`${CHANGELOG}#${id}`, location.href);
        try {
          await navigator.clipboard.writeText(address.href);
        } catch {
          // 剪贴板不给用时，把锚点放进地址栏，照样能复制
          history.replaceState(history.state, '', address);
        }
        setDone(true);
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setDone(false), 1800);
      }}
    >
      <span aria-live="polite">{done ? '已复制' : '复制链接'}</span>
      {done ? <Check size={13} aria-hidden /> : <Link2 size={13} aria-hidden />}
    </button>
  );
}

function Row({
  entry,
  group,
  first,
  mixed,
}: {
  entry: Progress;
  group: string;
  first: boolean;
  /** 几件产品混着看时，标出命令行的条目 */
  mixed: boolean;
}) {
  return (
    <details className="cl-row" id={entry.id} name={group} open={first}>
      <summary>
        <h4>{entry.title}</h4>
        <span className="cl-when">
          {mixed && entry.guide?.[1].startsWith('/docs#cli') && <em>CLI</em>}
          <time dateTime={entry.date}>{short(entry.date)}</time>
        </span>
        <span className="cl-plus" aria-hidden />
      </summary>
      <div className="cl-body">
        <p>{entry.summary}</p>
        <div className="cl-meta">
          <span>{label[entry.product]}</span>
          {entry.guide && (
            <a className="cl-src" href={entry.guide[1]}>
              {entry.guide[0]}
              <ArrowRight size={13} aria-hidden />
            </a>
          )}
          {(entry.links ?? []).map((link) => (
            <Source key={link[1]} link={link} />
          ))}
          <CopyLink id={entry.id} />
        </div>
        <div className="cl-seat">
          <div className="cl-act">
            <Figure
              id={entry.id}
              entry={entry}
              productLabel={label[entry.product]}
            />
          </div>
        </div>
      </div>
    </details>
  );
}

function WeekBlock({
  week,
  index,
  product,
}: {
  week: Week;
  index: number;
  product: ProductFilter;
}) {
  const entries = product
    ? week.entries.filter((entry) => entry.product === product)
    : week.entries;
  if (!entries.length) return null;
  const [name, focus, zoom] = walls[index % walls.length];
  return (
    <section
      className="cl-week"
      data-few={entries.length < 3 || undefined}
      style={
        {
          '--wall': `url(${mediaOf(name).srcset[0][0]})`,
          '--focus': focus,
          '--cover': zoom === 1 ? 'cover' : `${zoom * 100}% auto`,
        } as Vars
      }
    >
      <h3>
        <time dateTime={week.start}>{short(week.start)}</time>
        <time dateTime={week.end}>
          <span className="sr-only">到</span>
          {short(week.end)}
        </time>
      </h3>
      <div className="cl-rows">
        {entries.map((entry, i) => (
          <Row
            key={entry.id}
            entry={entry}
            group={'cl-' + week.start}
            first={i === 0}
            mixed={!product}
          />
        ))}
      </div>
      <div className="cl-stage" aria-hidden>
        <Wall
          name={name}
          focus={focus}
          zoom={zoom}
          sizes={`(max-width: 1020px) 1px, ${Math.round(620 * zoom)}px`}
        />
      </div>
    </section>
  );
}

/** 打开带锚点的地址：那一条展开并滚到眼前 */
function reveal(id: string) {
  const target = id && document.getElementById(id);
  if (!target) return false;
  if (target instanceof HTMLDetailsElement) target.open = true;
  target.scrollIntoView({ block: 'start' });
  return true;
}

export function Journal({ product: initial }: { product: ProductFilter }) {
  const [product, setProduct] = useState(initial);

  useEffect(() => {
    const follow = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!id || reveal(id)) return;
      // 要看的那条被筛掉了：先放开筛选，下一帧再过去
      if (
        [...weeks.flatMap((w) => w.entries), ...releases].some(
          (e) => e.id === id,
        )
      ) {
        history.replaceState(history.state, '', `${CHANGELOG}#${id}`);
        setProduct(null);
        requestAnimationFrame(() => requestAnimationFrame(() => reveal(id)));
      }
    };
    const back = () =>
      setProduct(pickProduct(new URLSearchParams(location.search).get('p')));
    follow();
    window.addEventListener('hashchange', follow);
    window.addEventListener('popstate', back);
    return () => {
      window.removeEventListener('hashchange', follow);
      window.removeEventListener('popstate', back);
    };
  }, []);

  // 每周默认展开的那一条，等台子进了视口再开演，不在屏幕外白演一遍
  useEffect(() => {
    const seen = new IntersectionObserver(
      (items) => {
        for (const { isIntersecting, target } of items) {
          if (!isIntersecting) continue;
          target.setAttribute('data-seen', '');
          seen.unobserve(target);
        }
      },
      { threshold: 0.15 },
    );
    for (const act of document.querySelectorAll('.cl-act')) seen.observe(act);
    return () => seen.disconnect();
  }, [product]);

  const [latest, ...earlier] = releases;
  const downloads = !product || product === 'drop-agent';
  const visibleWeeks = weeks.filter((week) =>
    product ? week.entries.some((entry) => entry.product === product) : true,
  );
  const showWorkArchive = !product || product === 'work';

  return (
    <div className="m-reading cl">
      <header className="cl-head">
        <h1>更新日志</h1>
        <nav className="cl-filter" aria-label="按产品看">
          {([[null, '全部'], ...products] as const).map(([id, name]) => (
            <a
              key={name}
              href={addressOf(id)}
              aria-current={id === product ? 'true' : undefined}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                history.replaceState(history.state, '', addressOf(id));
                setProduct(id);
              }}
            >
              {name}
            </a>
          ))}
        </nav>
      </header>

      <div className="cl-swap" key={product}>
        <section aria-labelledby="cl-get">
          <h2 className="sr-only" id="cl-get">
            可以下载
          </h2>
          {downloads ? (
            <>
              <Plate entry={latest} />
              {earlier.map((entry) => (
                <Earlier key={entry.id} entry={entry} />
              ))}
            </>
          ) : (
            <Unpacked product={product} />
          )}
        </section>

        <section className="cl-dev" aria-labelledby="cl-dev">
          <header>
            <h2 id="cl-dev">开发中</h2>
            <p>
              {visibleWeeks.length === 0 && product === 'drop-agent'
                ? `${spoken(latest.date)}以后的改动，还没有整理到这里。`
                : '已经写进代码，还没有安装包。'}
            </p>
          </header>
          {visibleWeeks.length > 0 && (
            <div className="cl-line">
              {visibleWeeks.map((week, index) => (
                <WeekBlock
                  key={week.start}
                  week={week}
                  index={index}
                  product={product}
                />
              ))}
              {showWorkArchive && (
                <p className="cl-gap">
                  11 月 30 日以前的改动，还没有逐条整理。
                  <Source link={['看原始记录', WORK_GITHUB + '/commits/main']} />
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
