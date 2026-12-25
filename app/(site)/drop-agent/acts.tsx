'use client';

import {
  Fragment,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  FileText,
  Folder,
  Globe,
  Image as Picture,
  Laptop,
  Quote,
  SquareTerminal,
} from 'lucide-react';
import { still } from '../../_site/matrix/spring';
import { ActHead } from '../../_site/matrix/title';
import { program } from './samples';
import { claims, hands } from './story';

/** 第二幕：同一份确认单，换一个执行者，四行事实跟着变。没确认的就写没确认。 */
export function Scope() {
  const [who, setWho] = useState(2);
  const { facts, makes, title } = hands[who];
  return (
    <section className="dp-scope m-wrap">
      <ActHead
        title="动手之前，先看清。"
        rest="从面板开始的动作，先摊开这四行。没确认过的，就写未确认。"
      />
      <div className="dp-sheetbox">
        <fieldset aria-label="由谁处理">
          {hands.map((hand, i) => (
            <button
              key={hand.name}
              type="button"
              aria-pressed={who === i}
              onClick={() => setWho(i)}
            >
              {i === 0 ? (
                <Laptop aria-hidden="true" />
              ) : (
                <SquareTerminal aria-hidden="true" />
              )}
              {hand.name}
            </button>
          ))}
        </fieldset>
        <div className="dp-slip" aria-live="polite">
          <header>
            <strong>{title}</strong>
            <span>将生成 {makes}。原文件保持不变。</span>
          </header>
          <dl key={who}>
            {facts.map(([term, value, sure]) => (
              <div key={term} data-sure={sure}>
                <dt>{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <span className="mx-sample">示意</span>
    </section>
  );
}

/** 第三幕：点整合稿里的一句，连到它出自的那一行。对不上的旧说法划掉。 */
export function Brief({ cover }: { cover: ReactNode }) {
  const [on, setOn] = useState(1);
  const root = useRef<HTMLDivElement>(null);
  const [path, setPath] = useState('');
  const all = claims.flat();
  const active = all[on];

  useEffect(() => {
    const draw = () => {
      const box = root.current?.getBoundingClientRect();
      const from = root.current
        ?.querySelector('[data-claim][aria-pressed=true]')
        ?.getClientRects()[0];
      const line = root.current?.querySelector('[data-line][data-on=true]');
      const to = line?.getClientRects()[0];
      // 线停在那一段的边上，不从字上穿过去。
      const edge = line?.closest('p, b')?.getBoundingClientRect();
      if (!box || !from || !to || !edge || box.width < 860) return setPath('');
      const left = to.x < from.x;
      const ax = (left ? from.left - 6 : from.right + 6) - box.x;
      const ay = from.y + from.height / 2 - box.y;
      const bx = (left ? edge.right + 6 : edge.left - 4) - box.x;
      const by = to.y + to.height / 2 - box.y;
      const bend = Math.max(50, Math.abs(bx - ax) * 0.55) * (left ? -1 : 1);
      setPath(
        `M${ax.toFixed(1)},${ay.toFixed(1)} C${(ax + bend).toFixed(1)},${ay.toFixed(1)} ${(bx - bend).toFixed(1)},${by.toFixed(1)} ${bx.toFixed(1)},${by.toFixed(1)}`,
      );
    };
    const frame = requestAnimationFrame(draw);
    const size = new ResizeObserver(draw);
    if (root.current) size.observe(root.current);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
    };
  }, [on]);

  const line = (id: string, text: string) => (
    <span
      data-line={id}
      data-on={active.from === id}
      data-stale={active.stale === id}
    >
      {text}
    </span>
  );
  return (
    <section className="dp-brief">
      <div className="m-wrap">
        <ActHead
          title="两份材料对不上，合成一份说清楚的。"
          rest="放映单写着草坪，群里说改到灯塔二楼。"
        />
        <div className="dp-papers" ref={root}>
          <article className="dp-source" lang="en" aria-label="放映单.pdf">
            {cover}
            <strong>{program.title}</strong>
            <b>
              {line('when', 'Saturday')} · {line('place', 'West Lighthouse')}
            </b>
            <p>
              {line('meet', 'Meet on the lawn at 18:30.')}{' '}
              {line('films', 'Two short films start at 19:00.')}{' '}
              {line('bring', 'Bring a blanket.')}
            </p>
            <span className="dp-label">
              <FileText aria-hidden="true" />
              放映单.pdf
            </span>
          </article>
          <article className="dp-source dp-chatshot" aria-label="场地通知.png">
            <small>现场组　14:06</small>
            <p>
              {line('wind', '海风太大，')}
              {line('move', '周六的放映从草坪改到灯塔二楼。')}
            </p>
            <p>{line('door', '时间不变，入口在北侧。')}</p>
            <span className="dp-label">
              <Picture aria-hidden="true" />
              场地通知.png
            </span>
          </article>
          <article className="dp-merged">
            <span className="dp-label">brief.md</span>
            <h3>海边放映会</h3>
            {claims.map((sentence) => (
              <p key={sentence[0].text}>
                {sentence.map((claim) => {
                  const i = all.indexOf(claim);
                  return (
                    <Fragment key={claim.text}>
                      <button
                        type="button"
                        data-claim
                        aria-pressed={on === i}
                        onClick={() => setOn(i)}
                        onPointerEnter={(e) =>
                          e.pointerType === 'mouse' && setOn(i)
                        }
                        onFocus={() => setOn(i)}
                      >
                        {claim.text.trimEnd()}
                      </button>
                      {claim.text.endsWith(' ') && ' '}
                    </Fragment>
                  );
                })}
              </p>
            ))}
          </article>
          <svg aria-hidden="true">
            <path key={path} d={path} pathLength="1" />
          </svg>
        </div>
        <span className="mx-sample">示意 · 连线只作讲解</span>
      </div>
    </section>
  );
}

const chords = [
  { keys: ['⌃', '⌥', 'A'], code: 'KeyA', name: '选中的文件' },
  { keys: ['⌃', '⌥', 'W'], code: 'KeyW', name: '当前网页' },
  { keys: ['⌘', 'V'], code: 'KeyV', name: '剪贴板' },
];

/** 第四幕：三组键帽。按下去，东西就落到架子上。 */
export function Keys({ picture }: { picture: ReactNode }) {
  const [landed, setLanded] = useState([0, 1, 2]);
  const [down, setDown] = useState(-1);
  const root = useRef<HTMLElement>(null);
  const touched = useRef(false);
  const timers = useRef<number[]>([]);
  function press(i: number) {
    setDown(i);
    // 已经在架子上的，拿起来再放一次。
    setLanded((old) => old.filter((x) => x !== i));
    timers.current.push(
      window.setTimeout(() => setLanded((old) => [...old, i]), 90),
      window.setTimeout(() => setDown(-1), still() ? 0 : 170),
    );
  }
  const clear = useEffectEvent(() => {
    if (!touched.current && !still()) setLanded([]);
  });
  const demo = useEffectEvent(() => {
    if (still()) return;
    chords.forEach((_, i) =>
      timers.current.push(
        window.setTimeout(() => {
          if (!touched.current) press(i);
        }, i * 620),
      ),
    );
  });
  const chord = useEffectEvent((e: KeyboardEvent) => {
    const el = document.activeElement;
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)
      return;
    const i = chords.findIndex((c) => c.code === e.code);
    if (i < 0 || e.repeat) return;
    if (i === 2 ? !e.metaKey : !(e.ctrlKey && e.altKey)) return;
    touched.current = true;
    press(i);
  });
  useEffect(() => {
    const queue = timers;
    let seen = false;
    let inside = false;
    const start = window.setTimeout(() => clear());
    // 只在这一幕看得见时认这几组键。不读剪贴板。
    const watch = new IntersectionObserver(
      ([entry]) => {
        inside = entry.isIntersecting;
        if (!inside || seen) return;
        seen = true;
        queue.current.push(window.setTimeout(() => demo(), 700));
      },
      { threshold: 0.5 },
    );
    const key = (e: KeyboardEvent) => inside && chord(e);
    if (root.current) watch.observe(root.current);
    addEventListener('keydown', key);
    return () => {
      clearTimeout(start);
      queue.current.forEach(clearTimeout);
      watch.disconnect();
      removeEventListener('keydown', key);
    };
  }, []);
  return (
    <section className="dp-keys m-wrap" ref={root}>
      <ActHead
        title="手边有什么，按一下就进来。"
        rest="先放着也行，想好了再处理。"
      />
      <div className="dp-rack">
        <div className="dp-slot" data-on={landed.includes(0)}>
          <div>
            <span>
              <FileText aria-hidden="true" />
              放映单.pdf
            </span>
            <span>
              <Picture aria-hidden="true" />
              场地通知.png
            </span>
          </div>
        </div>
        <div className="dp-slot dp-slot-web" data-on={landed.includes(1)}>
          <div>
            {picture}
            <strong>沿着海岸走到灯塔</strong>
            <span>
              <Folder aria-hidden="true" />
              链接、正文、窗口截图
            </span>
          </div>
        </div>
        <div className="dp-slot dp-slot-clip" data-on={landed.includes(2)}>
          <div>
            <Quote aria-hidden="true" />
            <p>最后一班车 21:10 从北门发车。</p>
          </div>
        </div>
      </div>
      <div className="dp-caps">
        {chords.map(({ keys, name }, i) => (
          <button
            key={name}
            type="button"
            data-down={down === i}
            aria-label={`${name}，快捷键 ${keys.join(' ')}`}
            onClick={() => {
              touched.current = true;
              press(i);
            }}
          >
            <span aria-hidden="true">
              {keys.map((k) => (
                <kbd key={k} data-key={k}>
                  {k}
                </kbd>
              ))}
            </span>
            <span aria-hidden="true">
              {i === 1 && <Globe />}
              {name}
            </span>
          </button>
        ))}
      </div>
      <span className="mx-sample">示意</span>
    </section>
  );
}
