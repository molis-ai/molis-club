'use client';
import Link from 'next/link';
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type SubmitEvent,
} from 'react';
import {
  contactPage,
  form,
  intents,
  letter,
} from '../../../content/site/contact';
import { ContactForm, type ContactModel } from '../../_site/contact-form';
import { HOME, PRIVACY } from '../../_site/routes';
import { depart, type Flight } from './flight';
import { Receipt, type Received } from './receipt';

// 递一张纸条（负责人 2026-12-25 同意的联系页）：和企业页、定价页是同一张表，字段、校验、提交内容都在
// contact-form.tsx，这里只换样子和发送那一下。
// 一次发送：校验 → 请求立刻发出，同时纸条对折滑到门口 → 等回音 →
//   收到了：进门，门里亮一下，原地打出回执；
//   没收到：原路滑回来展开，字都在，火漆旁边说清怎么了，再按一次还是同一个提交 id。
// 服务端没说收到之前，画面只会停在门口。减少动态时不折不滑，只淡出、淡入。

export function ContactLetter() {
  return <ContactForm idPrefix="contact" view={Letter} />;
}

const noSubscription = () => () => {};
const today = () => {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join(' · ');
};
const noDate = () => '';

type Field = keyof typeof letter.lack;
const fields = Object.keys(letter.lack) as Field[];

const inputOf = (node: HTMLFormElement, field: Field) => {
  const found = node.elements.namedItem(field);
  return (found instanceof RadioNodeList ? found[0] : found) as
    | HTMLInputElement
    | HTMLTextAreaElement
    | null;
};
/** 缺哪几栏：校验规则还是输入框上那几条（required、minLength、type），只是不弹浏览器的气泡 */
const lacking = (node: HTMLFormElement) =>
  fields.filter((field) => inputOf(node, field)?.validity.valid === false);

function explain(node: HTMLFormElement, lack: Field[]) {
  if (lack.length > 1)
    return letter.lacks(lack.map((field) => letter.lack[field].name));
  const [field] = lack;
  const wrong = !inputOf(node, field)?.validity.valueMissing;
  return wrong && (field === 'idea' || field === 'email')
    ? letter.wrong[field]
    : letter.lack[field].text;
}

type Phase = 'write' | 'sending' | 'landing' | 'returning' | 'done';

function Letter({
  id,
  ready,
  intent,
  setIntent,
  product,
  setProduct,
  options,
  selected,
  idea,
  setIdea,
  placeholder,
  sharing,
  send,
  back,
}: ContactModel) {
  const date = useSyncExternalStore(noSubscription, today, noDate);
  const [phase, setPhase] = useState<Phase>('write');
  const [slow, setSlow] = useState(false);
  const [creased, setCreased] = useState(false);
  const [lack, setLack] = useState<Field[]>([]);
  const [error, setError] = useState('');
  const [received, setReceived] = useState<Received | null>(null);
  const [held, setHeld] = useState(0);
  // 刚盖下去的那枚章：只有自己点的才有落章的动作，入口替你选好的那枚一来就在纸上
  const [stamped, setStamped] = useState<string | null>(null);

  const stage = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLFormElement>(null);
  const seal = useRef<HTMLButtonElement>(null);
  const flight = useRef<Flight | null>(null);
  const returned = useRef(false);
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      flight.current?.clear();
    };
  }, []);

  // 等得久了补一句，不让人对着空处猜
  useEffect(() => {
    if (phase !== 'sending') return;
    const timer = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(timer);
  }, [phase]);

  // 回来以后，焦点还给火漆，再按一次就能重发（藏着的时候给不了，等它露出来）
  useEffect(() => {
    if (phase !== 'write' || !returned.current) return;
    returned.current = false;
    seal.current?.focus();
  }, [phase]);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (phase !== 'write' || !ready) return;
    const node = event.currentTarget;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const missing = lacking(node);
    if (missing.length) {
      setLack(missing);
      setError(explain(node, missing));
      if (!still)
        node.animate(
          [0, -6, 5, -3, 0].map((x) => ({ translate: `${x}px 0` })),
          { duration: 260, easing: 'ease-out' },
        );
      inputOf(node, missing[0])?.focus();
      return;
    }

    const name = inputOf(node, 'name')?.value.trim() ?? '';
    setLack([]);
    setError('');
    setSlow(false);
    setHeld(node.offsetHeight);
    // 请求先走，动画陪着它
    const answer = send(node);
    const scene = stage.current?.closest('.m-contact');
    const door = scene?.querySelector<HTMLElement>('[data-spot="door"]');
    const floor = scene?.querySelector<HTMLElement>('[data-spot="floor"]');
    let trip: Flight | null = null;
    if (!still && stage.current && seal.current && door && floor) {
      trip = depart(stage.current, node, seal.current, { door, floor });
      flight.current = trip;
      // 写到底时门和纸条的上沿可能已经滚出去了：跟着纸条回到门口
      if (
        Math.min(
          door.getBoundingClientRect().top,
          stage.current.getBoundingClientRect().top,
        ) < 64
      )
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setPhase('sending');

    const [sent] = await Promise.all([answer, trip?.away]);
    if (gone.current) return;
    if (sent.ok) {
      setPhase('landing');
      await trip?.land();
      if (gone.current) return;
      const chosen = intents.find((item) => item.id === intent);
      setReceived({
        at: new Date(),
        stamp: chosen ? letter.stamps[chosen.id] : '',
        product: intent === 'follow' ? (selected?.name ?? '') : '',
        name,
      });
      setPhase('done');
    } else {
      setPhase('returning');
      await trip?.back();
      if (gone.current) return;
      returned.current = true;
      setCreased(true);
      setPhase('write');
      setError(
        sent.error ||
          (!sent.lost
            ? letter.failed
            : navigator.onLine
              ? letter.lost
              : letter.offline),
      );
    }
    trip?.clear();
    flight.current = null;
  }

  // 补上一栏，就把那一栏的标记和话一起收掉
  function recheck(node: HTMLFormElement) {
    if (!lack.length) return;
    const now = lacking(node);
    const left = lack.filter((field) => now.includes(field));
    if (left.length === lack.length) return;
    setLack(left);
    setError(left.length ? explain(node, left) : '');
  }
  const mark = (field: Field) =>
    lack.includes(field)
      ? { 'aria-invalid': true, 'aria-describedby': id('error') }
      : {};

  return (
    <div
      className="m-lt-stage"
      data-phase={phase}
      ref={stage}
      style={{ '--held': `${held}px` } as React.CSSProperties}
    >
      <span className="m-lt-tape" aria-hidden="true" />
      <span className="m-lt-curl" aria-hidden="true" />
      <output className="m-lt-status">
        {phase === 'sending' ? (
          <>
            <span>{form.sending}</span>
            {slow ? <span>{letter.slow}</span> : null}
          </>
        ) : null}
      </output>

      {phase === 'done' && received ? (
        <Receipt received={received} back={back} home={HOME} />
      ) : (
        <form
          className="m-lt"
          method="post"
          noValidate
          ref={note}
          data-creased={creased || undefined}
          onSubmit={submit}
          onChange={(event) => recheck(event.currentTarget)}
          aria-describedby={id('handling')}
        >
          <p className="m-lt-to">
            <span>{letter.to}</span>
            <time>{date}</time>
          </p>

          <fieldset
            className="m-lt-stamps"
            data-lack={lack.includes('intent') || undefined}
            aria-describedby={lack.includes('intent') ? id('error') : undefined}
          >
            <legend className="sr-only">{form.intentLegend}</legend>
            {intents.map((item) => (
              <label
                key={item.id}
                className="m-lt-stamp"
                data-fresh={stamped === item.id || undefined}
              >
                <input
                  type="radio"
                  name="intent"
                  value={item.id}
                  required
                  checked={intent === item.id}
                  onChange={() => {
                    setIntent(item.id);
                    setStamped(item.id);
                  }}
                />
                <span>{letter.stamps[item.id]}</span>
              </label>
            ))}
          </fieldset>

          {intent === 'follow' ? (
            <fieldset
              className="m-lt-stamps m-lt-products"
              data-lack={lack.includes('product') || undefined}
              aria-describedby={
                lack.includes('product') ? id('error') : undefined
              }
            >
              <legend className="sr-only">{form.productLegend}</legend>
              {options.map((item) => (
                <label
                  key={item.id}
                  className="m-lt-stamp"
                  data-fresh={stamped === item.id || undefined}
                >
                  <input
                    type="radio"
                    name="product"
                    value={item.id}
                    required
                    checked={product === item.id}
                    onChange={() => {
                      setProduct(item.id);
                      setStamped(item.id);
                    }}
                  />
                  <span lang="en">{item.name}</span>
                </label>
              ))}
              {selected?.stage ? (
                <span
                  className="m-status"
                  data-concept={!selected.href || undefined}
                >
                  {selected.stage}
                </span>
              ) : null}
            </fieldset>
          ) : null}

          <p
            className="m-lt-body"
            data-lack={lack.includes('idea') || undefined}
          >
            <label className="sr-only" htmlFor={id('idea')}>
              {form.idea}
            </label>
            <textarea
              id={id('idea')}
              name="idea"
              required
              minLength={5}
              maxLength={1200}
              rows={5}
              value={idea}
              onChange={(event) => setIdea(event.target.value)}
              placeholder={placeholder}
              {...mark('idea')}
            />
            <span className="m-lt-count num" aria-hidden="true">
              {idea.length} / 1200
            </span>
          </p>

          <div className="m-lt-sign">
            <p data-lack={lack.includes('name') || undefined}>
              <label htmlFor={id('name')}>
                <span aria-hidden="true">——</span>
                <span className="sr-only">{form.name}</span>
              </label>
              <input
                id={id('name')}
                name="name"
                required
                maxLength={40}
                autoComplete="name"
                placeholder={form.name}
                {...mark('name')}
              />
            </p>
            <p data-lack={lack.includes('email') || undefined}>
              <label htmlFor={id('email')}>
                {letter.reply}
                <span className="sr-only">（{form.email}）</span>
              </label>
              <input
                id={id('email')}
                name="email"
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                spellCheck={false}
                placeholder={form.emailPlaceholder}
                {...mark('email')}
              />
            </p>
          </div>

          <div className="m-lt-checks">
            <label
              className="m-lt-check"
              data-lack={lack.includes('consent') || undefined}
            >
              <input
                type="checkbox"
                name="consent"
                required
                {...mark('consent')}
              />
              <span>{form.consent}</span>
            </label>
            {sharing ? (
              <label className="m-lt-check">
                <input type="checkbox" name="allowDisplay" />
                <span>{form.allowDisplay}</span>
              </label>
            ) : null}
          </div>

          <div className="m-lt-foot">
            <p className="m-lt-error" role="alert" id={id('error')}>
              {error}
            </p>
            <div className="m-lt-fine">
              <h2 className="sr-only">{contactPage.handlingTitle}</h2>
              <p id={id('handling')}>
                {form.handling}
                {sharing ? form.shareHandling : null}
              </p>
              {contactPage.handling.map((line, index, all) => (
                <p key={line}>
                  {line}
                  {index === all.length - 1 ? (
                    <Link className="m-inline" href={PRIVACY}>
                      {contactPage.privacy}
                    </Link>
                  ) : null}
                </p>
              ))}
              <p className="m-form-nojs">{form.noScript}</p>
            </div>
            <button
              className="m-lt-seal"
              type="submit"
              disabled={!ready}
              ref={seal}
            >
              <span>{letter.send}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
