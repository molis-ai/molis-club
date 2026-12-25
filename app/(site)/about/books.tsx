import Link from 'next/link';
import {
  essayLength,
  essays,
  essaysTitle,
  essayUi,
  hooks,
  sectionCount,
} from '../../../content/site/essays';
import { essayHref } from '../../_site/routes';
import { Phrases } from '../../_site/ui';
import { Book } from '../essays/book';
import './books.css';

// 第五屏「在想什么」：同一张桌子接着往下，三本小书。停在上面封面微微翻开，露出正文第一页；整本是一个链接。
// 书封上不写作者名（负责人 2026-12-25：这一页不出现成员的姓名），署名在正文页。

export function Books() {
  return (
    <section className="dk-books" id="essays" aria-labelledby="essays-title">
      <h2 className="dk-title" id="essays-title">
        {essaysTitle.split(/(?<=，)(?=选择)/).map((line) => (
          <span key={line}>
            <Phrases text={line} />
          </span>
        ))}
      </h2>
      <ul className="dk-shelf">
        {essays.map((story) => (
          <li key={story.slug}>
            <Link className="bk-unit" href={essayHref(story.slug)}>
              <Book story={story} />
              <span className="bk-words">
                <span className="sr-only">《{story.title}》</span>
                <span className="bk-hook">
                  <Phrases text={hooks[story.slug]} />
                </span>
                <span className="bk-meta">
                  <span className="bk-go">{essayUi.open}</span>
                  <span className="num">
                    {essayUi.sections(sectionCount(story.body))} ·{' '}
                    {essayUi.minutes(essayLength(story.body).minutes)}
                  </span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
