'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { useRef, type SubmitEvent } from 'react';
import { workEnd, workHero } from '../../../content/site/work';
import { saveDraft } from '../../_site/contact-draft';
import { contactHref } from '../../_site/routes';
import { Phrases, Status } from '../../_site/ui';
import { WorkLicense } from './license';

// 收尾：一句「你想先拿哪件事来试」（代入）→ 信念与阶段说明。
// 输入框里写下的话只放进这个标签页的 sessionStorage，带到联系页的留言框，不进地址栏，也不在这里提交。
// 没有 JS：表单用 GET 去联系页，只带上 topic=work。

export function Closing() {
  const router = useRouter();
  const field = useRef<HTMLInputElement>(null);
  const href = contactHref('work');
  const go = (event?: SubmitEvent<HTMLFormElement>) => {
    event?.preventDefault();
    saveDraft(field.current?.value.trim() ?? '');
    if (event) router.push(href);
  };
  return (
    <section className="wk-end wk-wrap" aria-labelledby="wk-end-title">
      <form className="wk-try" action="/contact" onSubmit={go}>
        <input type="hidden" name="topic" value="work" />
        <label id="wk-end-title" htmlFor="wk-try-field">
          {workEnd.ask}
        </label>
        <input
          id="wk-try-field"
          ref={field}
          type="text"
          maxLength={1200}
          placeholder={workEnd.hint}
          autoComplete="off"
          enterKeyHint="go"
        />
        <Link className="m-btn" href={href} data-dir="right" onClick={() => go()}>
          {workHero.go}
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </form>

      <div className="wk-belief">
        <p>
          <Phrases text={workEnd.belief} />
        </p>
        <ul>
          {workEnd.hopes.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>

      <div className="wk-release">
        <Status>
          {workHero.name} · {workHero.stage}
        </Status>
        <p>{workEnd.release}</p>
        <p>{workEnd.own}</p>
        <WorkLicense />
      </div>
    </section>
  );
}
