'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Pause, Play } from 'lucide-react';
import { useMemo, useRef, useState, type SubmitEvent } from 'react';
import { end } from '../../../content/site/about';
import { studio } from '../../../content/site/studio';
import { saveDraft } from '../../_site/contact-draft';
import { useVisible } from '../../_site/motion';
import { CONTACT, ENTERPRISE, HARNESS, PRODUCTS } from '../../_site/routes';
import { Phrases, type Vars } from '../../_site/ui';
import { Boughs, grow } from './boughs';
import { Typewriter } from './typewriter';
import './end.css';

// 第六屏「怎么找到你们」：整页从首屏的光开始，这里回到光里——墙上落着叶影，缓缓地晃，叶缝里漏下一块暖光。
// 滚到这里，首屏那台打字机打出「Same taste? Stay a while.」，打完，一张纸条浮上来，光标停在上面：Your turn.
// 纸条是真的输入框，写下的话按回车或点「带去聊一聊」，带到联系页的留言框里（sessionStorage，不进地址栏），不在这里提交；
// 带走时纸条往上一抽。下面三个去处是半透明的卡，透出后面的叶影；最后一行是落款。
// 叶影只动 transform，右下角可以暂停；减少动态时不晃。没有 JS：字直接在，纸条上只留「带去聊一聊」的链接。

const doors = [
  { ...end.doors.products, href: PRODUCTS },
  { ...end.doors.enterprise, href: ENTERPRISE },
  { ...end.doors.harness, href: HARNESS },
];

const FAR = grow(4, 'far');
const NEAR = grow(3, 'near');

export function TreeEnd() {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const seen = useVisible(box, 0.45);
  const [play, setPlay] = useState(false);
  const [typed, setTyped] = useState(false);
  const [still, setStill] = useState(false);
  const [sent, setSent] = useState(false);
  // 第一次滚到这里才开始打，之后不再重打
  if (seen && !play) setPlay(true);
  const typing = useMemo(
    () => [
      {
        text: end.title,
        as: 'h2' as const,
        id: 'doors-title',
        className: 'te-title',
        lang: 'en',
        pace: 105,
      },
    ],
    [],
  );

  const go = (event?: SubmitEvent<HTMLFormElement>) => {
    event?.preventDefault();
    saveDraft(field.current?.value.trim() ?? '');
    setSent(true);
    if (event) router.push(CONTACT);
  };

  return (
    <section className="an-end" id="stay" aria-labelledby="doors-title">
      <div className="te" ref={box} data-still={still || undefined}>
        <div className="te-light" aria-hidden="true">
          <div className="te-far">
            <Boughs branches={FAR} />
          </div>
          <div className="te-near">
            <Boughs branches={NEAR} />
          </div>
          <i className="te-fleck" />
        </div>

        <div className="te-body m-wrap">
          <Typewriter
            play={play}
            start={600}
            lines={typing}
            onDone={() => setTyped(true)}
          />
          <form
            className="te-say"
            action={CONTACT}
            data-on={typed || undefined}
            data-sent={sent || undefined}
            onSubmit={go}
          >
            <span className="te-field">
              <input
                ref={field}
                type="text"
                maxLength={1200}
                placeholder={end.say}
                aria-label={end.sayLabel}
                autoComplete="off"
                enterKeyHint="go"
              />
              <i className="te-caret" aria-hidden="true" />
            </span>
            <Link className="te-go" href={CONTACT} onClick={() => go()}>
              {end.go}
              <ArrowRight size={15} strokeWidth={1.6} aria-hidden />
            </Link>
          </form>
          <ul className="te-others">
            {doors.map((door, index) => (
              <li
                key={door.href}
                data-reveal
                style={{ '--delay': `${300 + index * 90}ms` } as Vars}
              >
                <Link
                  className="te-door"
                  href={door.href}
                  aria-label={door.label}
                >
                  <span className="te-door-head">{door.label}</span>
                  <span className="te-door-line">
                    <Phrases text={door.line} />
                  </span>
                  <span className="te-door-go" aria-hidden="true">
                    <ArrowRight size={14} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="te-sign" data-reveal>
            <Phrases text={studio.signature} />
          </p>
        </div>

        <button
          type="button"
          className="m-pause te-pause"
          aria-pressed={still}
          aria-label={still ? end.play : end.pause}
          onClick={() => setStill(!still)}
        >
          {still ? (
            <Play size={11} fill="currentColor" aria-hidden="true" />
          ) : (
            <Pause size={11} fill="currentColor" aria-hidden="true" />
          )}
        </button>
      </div>
    </section>
  );
}
