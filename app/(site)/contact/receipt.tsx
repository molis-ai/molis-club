'use client';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { form, letter } from '../../../content/site/contact';

export type Received = {
  at: Date;
  stamp: string;
  product: string;
  name: string;
};

const two = (n: number) => String(n).padStart(2, '0');
/** 回执一出来就把焦点移过去，读屏和键盘都从这里继续 */
const focusOnMount = (node: HTMLHeadingElement | null) =>
  node?.focus({ preventScroll: true });

// 回执：服务端说收到之后才画。上沿是撕票的齿边，右上角一枚邮戳写着这台设备上的收到时间。
export function Receipt({
  received: { at, stamp, product, name },
  back,
  home,
}: {
  received: Received;
  back: { href: string; label: string } | null;
  home: string;
}) {
  const day = `${at.getFullYear()}.${two(at.getMonth() + 1)}.${two(at.getDate())}`;
  const time = `${two(at.getHours())}:${two(at.getMinutes())}`;
  return (
    <div className="m-lt-receipt">
      <section className="m-lt-slip" aria-labelledby="contact-received">
        <p className="m-lt-slip-kind">
          {letter.receipt}
          <time className="sr-only" dateTime={at.toISOString()}>
            {day} {time}
          </time>
        </p>
        <Postmark day={day} time={time} />
        <h2
          id="contact-received"
          className="m-lt-slip-title"
          ref={focusOnMount}
          tabIndex={-1}
        >
          {form.success.title}
        </h2>
        <p className="m-lt-slip-text">{form.success.text}</p>
        <dl>
          <dt>{form.intentLegend}</dt>
          <dd>
            {stamp}
            {product ? <span lang="en">{product}</span> : null}
          </dd>
          <dt>{letter.from}</dt>
          <dd>{name}</dd>
        </dl>
        <p className="m-actions">
          {back ? (
            <Link className="m-btn" href={back.href} data-dir="right">
              {back.label}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          ) : null}
          <Link
            className={back ? 'm-link' : 'm-btn'}
            href={home}
            data-dir="right"
          >
            {form.back.home}
            <ArrowRight size={back ? 13 : 14} aria-hidden="true" />
          </Link>
        </p>
      </section>
    </div>
  );
}

function Postmark({ day, time }: { day: string; time: string }) {
  return (
    <svg className="m-lt-postmark" viewBox="0 0 190 104" aria-hidden="true">
      <defs>
        <path id="contact-mark" d="M103 52a35 35 0 0 1 70 0" />
      </defs>
      <g fill="none" stroke="currentColor">
        {[34, 44, 54, 64, 74].map((y) => (
          <path
            key={y}
            strokeWidth="1.5"
            d={`M4 ${y}q10-7 20 0t20 0t20 0t22 0`}
          />
        ))}
        <circle cx="138" cy="52" r="48" strokeWidth="2" />
        <circle cx="138" cy="52" r="31" strokeWidth="1.1" />
      </g>
      <g fill="currentColor" textAnchor="middle">
        <text className="m-lt-postmark-name">
          <textPath href="#contact-mark" startOffset="50%">
            MOLIS AI
          </textPath>
        </text>
        <text x="138" y="50" className="m-lt-postmark-day">
          {day}
        </text>
        <text x="138" y="65" className="m-lt-postmark-time">
          {time}
        </text>
      </g>
    </svg>
  );
}
