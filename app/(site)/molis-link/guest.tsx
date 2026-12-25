'use client';

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { Eye, Lock, MousePointer2 } from 'lucide-react';
import { spring } from '../../_site/matrix/spring';
import { ActHead } from '../../_site/matrix/title';

type Visit = 'ask' | 'on' | 'over' | 'no';
const LONG = 30 * 60;
const clock = (s: number) =>
  `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** 四位核对码。数字在槽里滚到位，两边同时停在同一组。 */
function Code({ value }: { value: string }) {
  return (
    <>
      <span className="sr-only">核对码 {value}</span>
      <span className="lk-code" aria-hidden="true">
        {Array.from(value, (digit, i) => (
          <span key={i}>
            <span style={{ transform: `translateY(${-10 * Number(digit)}%)` }}>
              {Array.from({ length: 10 }, (_, n) => (
                <i key={n}>{n}</i>
              ))}
            </span>
          </span>
        ))}
      </span>
    </>
  );
}

const OPEN = 104;
/** 没点头之前，门只晃一晃。点了头才推得开，拉上门就是结束访问。 */
export function Guest({
  screen,
  poster,
}: {
  screen: ReactNode;
  poster: ReactNode;
}) {
  const [visit, setVisit] = useState<Visit>('ask');
  const [control, setControl] = useState(false);
  const [code, setCode] = useState('6382');
  const [left, setLeft] = useState(LONG);
  useEffect(() => {
    if (visit !== 'on') return;
    const timer = setInterval(
      () =>
        setLeft((s) => {
          if (s > 1) return s - 1;
          setVisit('over');
          return 0;
        }),
      1000,
    );
    return () => clearInterval(timer);
  }, [visit]);
  const right = control ? '允许操作' : '仅观看';
  const leaf = useRef<HTMLDivElement>(null);
  const hinge = useRef({ deg: 0, stop: () => {} });
  function push(to: number, velocity = 0) {
    hinge.current.stop();
    hinge.current.stop = spring(hinge.current.deg, to, swing, {
      stiffness: to ? 38 : 62,
      damping: to ? 8.5 : 11,
      velocity,
      rest: 0.05,
    });
  }
  function swing(deg: number) {
    hinge.current.deg = deg;
    leaf.current?.style.setProperty('--open', deg.toFixed(2));
  }
  const follow = useEffectEvent(() => push(visit === 'on' ? OPEN : 0));
  useEffect(() => {
    const h = hinge.current;
    follow();
    return () => h.stop();
  }, [visit]);
  function hold(e: ReactPointerEvent<HTMLElement>) {
    if (!e.isPrimary || e.button !== 0 || !leaf.current) return;
    e.preventDefault();
    hinge.current.stop();
    const [x, from, width] = [
      e.clientX,
      hinge.current.deg,
      leaf.current.offsetWidth,
    ];
    const off = new AbortController();
    const { signal } = off;
    const free = visit === 'on';
    addEventListener(
      'pointermove',
      (m) => {
        const pull = from + ((x - m.clientX) / width) * 100;
        // 锁着的门，使劲也只开一条缝。
        swing(
          free
            ? Math.max(0, Math.min(112, pull))
            : 5 * (1 - Math.exp(-Math.max(0, pull) / 26)),
        );
      },
      { signal },
    );
    const up = () => {
      off.abort();
      if (free && hinge.current.deg < 34) setVisit('over');
      else push(free ? OPEN : 0, free ? 0 : 60);
    };
    addEventListener('pointerup', up, { signal });
    addEventListener('pointercancel', up, { signal });
  }
  function invite() {
    setCode(String(1000 + Math.floor(Math.random() * 9000)));
    setLeft(LONG);
    setVisit('ask');
  }
  return (
    <section className="lk-guest" data-visit={visit}>
      <div className="m-wrap">
        <ActHead
          title="发一个链接，一起把问题解决。"
          rest="核对四位数，你点头，门才开。拉上门，就结束。"
        />
        <div className="lk-guest-body">
          <div className="lk-ask" aria-live="polite">
            <small>你的 Mac</small>
            {visit === 'ask' && (
              <>
                <strong>访客请求连接</strong>
                <Code value={code} />
                <p>
                  {right} · 接入后 30 分钟
                  {control && <em>对方能操作整台 Mac，只给可信的人开放。</em>}
                </p>
                <div>
                  <button type="button" onClick={() => setVisit('no')}>
                    拒绝
                  </button>
                  <button type="button" onClick={() => setVisit('on')}>
                    {control ? '允许操作' : '允许观看'}
                  </button>
                </div>
              </>
            )}
            {visit === 'on' && (
              <>
                <strong>访客已接入</strong>
                <time className="lk-left" aria-hidden="true">
                  {clock(left)}
                </time>
                <p>{right}</p>
                <div>
                  <button type="button" onClick={() => setVisit('over')}>
                    结束访问
                  </button>
                </div>
              </>
            )}
            {(visit === 'over' || visit === 'no') && (
              <>
                <strong>{visit === 'no' ? '已拒绝' : '本次访问已结束'}</strong>
                <p>这条链接已失效，再来要发新的。</p>
                <fieldset aria-label="访客权限">
                  <button
                    type="button"
                    aria-pressed={!control}
                    onClick={() => setControl(false)}
                  >
                    <Eye aria-hidden="true" />
                    仅观看
                  </button>
                  <button
                    type="button"
                    aria-pressed={control}
                    onClick={() => setControl(true)}
                  >
                    <MousePointer2 aria-hidden="true" />
                    允许操作
                  </button>
                </fieldset>
                <div>
                  <button type="button" onClick={invite}>
                    创建链接
                  </button>
                </div>
              </>
            )}
          </div>

          <figure className="lk-friend" aria-label="朋友的浏览器，示意">
            <figcaption>
              <i />
              <i />
              <i />
              <span>
                <Lock aria-hidden="true" />
                一次性访客链接
              </span>
            </figcaption>
            <div className="lk-shared">
              {screen}
              <div className="lk-shared-win" aria-hidden="true">
                {poster}
                <strong>海边放映会</strong>
                <span>周六 19:00　西岸灯塔</span>
              </div>
              {visit === 'on' && (
                <span className="lk-badge">
                  {control ? <MousePointer2 /> : <Eye />}
                  {right}
                </span>
              )}
              {visit === 'on' && control && (
                <MousePointer2 className="lk-cursor" aria-hidden="true" />
              )}
              <div className="lk-door" ref={leaf} data-locked={visit !== 'on'}>
                <div className="lk-door-face">
                  <div className="lk-door-plate">
                    {visit === 'ask' && (
                      <>
                        <Code value={code} />
                        <span>等对方同意</span>
                      </>
                    )}
                    {visit === 'on' && <span>已接入</span>}
                    {visit === 'over' && <span>访问已结束</span>}
                    {visit === 'no' && <span>对方没有同意</span>}
                  </div>
                  <i
                    className="lk-knob"
                    aria-hidden="true"
                    onPointerDown={hold}
                  />
                </div>
              </div>
            </div>
          </figure>
        </div>
      </div>
      <span className="mx-sample">示意</span>
    </section>
  );
}
