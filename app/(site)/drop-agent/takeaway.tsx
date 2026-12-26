'use client';

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  AlignLeft,
  Check,
  FileText,
  Folder,
  Paperclip,
  Plus,
  RotateCcw,
  Send,
} from 'lucide-react';
import { ActHead } from '../../_site/matrix/title';
import { carry, type Carry } from './carry';
import { still, wait } from './loop';
import { Preview } from './paper';
import { example, program } from './samples';

const result = example('translate');
const href = `/site/drop-agent/${result.file}`;

function Attached() {
  return (
    <a href={href} download={result.file} aria-label={`下载 ${result.file}`}>
      <i>MD</i>
      {result.file}
    </a>
  );
}

/** 第四屏：邮件写到一半，缺一份附件。结果就在手边的面板里，拖过去，这封信就能发了。 */
export function Takeaway() {
  const [attached, setAttached] = useState(false);
  const [sent, setSent] = useState(false);
  const [over, setOver] = useState(false);
  const [invite, setInvite] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLButtonElement>(null);
  const hand = useRef<HTMLDivElement>(null);
  const guide = useRef<HTMLSpanElement>(null);
  const mail = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const hands = useRef<Carry>(null);
  const touched = useRef(false);
  const press = useRef<{ id: number; x: number; y: number } | null>(null);
  const dragged = useRef(false);

  useEffect(() => {
    if (
      !stage.current ||
      !row.current ||
      !hand.current ||
      !guide.current ||
      !mail.current ||
      !slot.current
    )
      return;
    const c = carry(
      {
        stage: stage.current,
        row: row.current,
        hand: hand.current,
        guide: guide.current,
        mail: mail.current,
        slot: slot.current,
      },
      { over: setOver, land: () => setAttached(true) },
    );
    hands.current = c;
    let alive = true;
    async function demo() {
      // 先看清这封信缺了什么，再动手。
      await wait(1000);
      if (!alive || touched.current) return;
      if (still()) {
        setAttached(true);
        return;
      }
      await c.rehearse();
      if (alive && !touched.current) setInvite(true);
    }
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        void demo();
      },
      { threshold: 0.9 },
    );
    seen.observe(slot.current);
    return () => {
      alive = false;
      seen.disconnect();
      c.dispose();
      hands.current = null;
    };
  }, []);

  /** 附件要是演示放进去的，访客一上手就先拿出来，让他自己放一次。 */
  function takeOver() {
    if (!touched.current) setAttached(false);
    touched.current = true;
    setInvite(false);
    hands.current?.interrupt();
  }
  function down(e: ReactPointerEvent<HTMLElement>) {
    dragged.current = false;
    if (sent || !e.isPrimary || e.button !== 0) return;
    takeOver();
    press.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: ReactPointerEvent) {
    const c = hands.current;
    const from = press.current;
    if (!c || from?.id !== e.pointerId) return;
    const now = performance.now();
    if (!dragged.current) {
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < 4) return;
      dragged.current = true;
      c.begin(c.local(from.x, from.y), now);
    }
    c.move(c.local(e.clientX, e.clientY), now);
  }
  function up(e: ReactPointerEvent) {
    if (press.current?.id !== e.pointerId) return;
    press.current = null;
    if (!dragged.current) return;
    hands.current?.release(e.type === 'pointercancel');
    setTimeout(() => {
      dragged.current = false;
    });
  }
  function click(e: ReactMouseEvent) {
    e.preventDefault();
    // 拖完松手也会来一次点击，要跳过。键盘的点击 detail 是 0，照常算。
    if ((dragged.current && e.detail) || sent) return;
    takeOver();
    hands.current?.send();
  }
  function again() {
    takeOver();
    setAttached(false);
    setSent(false);
    row.current?.focus({ preventScroll: true });
  }

  return (
    <section className="dp-away m-wrap">
      <ActHead title="邮件写到一半，" rest="不用停下来找文件。" />
      <div className="dp-hold">
        <div className="dp-scene dp-stage" ref={stage} data-over={over}>
          <div className="dp-dock">
            <div className="dp-panel-top">
              <i aria-hidden="true">D</i>
              <strong>DropAgent</strong>
              <span>生成结果</span>
            </div>
            <div className="dp-list">
              <p>
                <Folder aria-hidden="true" data-tone="ochre" />
                材料
              </p>
              <div className="dp-row" data-on="true">
                <FileText aria-hidden="true" data-tone="clay" />
                <span>{program.file}</span>
              </div>
              <p>
                <AlignLeft aria-hidden="true" data-tone="slate" />
                生成结果
              </p>
              <button
                type="button"
                className="dp-row dp-take"
                ref={row}
                data-on="true"
                data-pick="true"
                data-invite={invite}
                aria-label={`${result.file}，拖进邮件，或按回车放进附件`}
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={up}
                onClick={click}
              >
                <AlignLeft aria-hidden="true" data-tone="slate" />
                <span>{result.file}</span>
              </button>
            </div>
            <div className="dp-view">
              <Preview result={result} />
            </div>
          </div>

          <div className="dp-mail" ref={mail} data-sent={sent}>
            <div className="dp-mail-top">
              <span aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <strong>新邮件</strong>
              {sent && (
                <button type="button" onClick={again}>
                  <RotateCcw aria-hidden="true" />
                  再来一次
                </button>
              )}
              <button
                type="button"
                className="dp-send"
                disabled={!attached || sent}
                onClick={() => {
                  touched.current = true;
                  setInvite(false);
                  setSent(true);
                }}
              >
                {sent ? (
                  <Check aria-hidden="true" />
                ) : (
                  <Send aria-hidden="true" />
                )}
                {sent ? '已发送' : '发送'}
              </button>
            </div>
            <dl>
              <div>
                <dt>收件人</dt>
                <dd>放映小组</dd>
              </div>
              <div>
                <dt>主题</dt>
                <dd>周六的海边放映</dd>
              </div>
            </dl>
            <div className="dp-letter">
              <p>大家好，</p>
              <p>周六傍晚，灯塔草坪见。</p>
              <p>
                中文版放映单见附件。
                {!sent && <u aria-hidden="true" />}
              </p>
              <div className="dp-slot" ref={slot} data-full={attached}>
                {attached ? (
                  <Attached />
                ) : (
                  <>
                    <span>
                      <Paperclip aria-hidden="true" />
                      附件
                    </span>
                    <noscript>
                      <style>
                        {
                          '.dp-slot>span{display:none!important}.dp-slot{outline-color:transparent!important}.dp-letter u{display:none!important}.dp-mail-top .dp-send{background:var(--mist)!important;color:#fff!important}'
                        }
                      </style>
                      <Attached />
                    </noscript>
                  </>
                )}
              </div>
            </div>
          </div>

          <div
            className="dp-tag-carried"
            ref={hand}
            data-on="false"
            aria-hidden="true"
          >
            <span>
              <i>MD</i>
              {result.file}
              <Plus />
            </span>
          </div>
          <span className="dp-cursor dp-guide" ref={guide} aria-hidden="true">
            <svg viewBox="0 0 16 22">
              <path d="M1.5 1.2v15.6l3.7-3.5 2.4 5.8 2.7-1.1-2.4-5.7h5.2Z" />
            </svg>
          </span>
          <span className="mx-sample">示意</span>
        </div>
      </div>
    </section>
  );
}
