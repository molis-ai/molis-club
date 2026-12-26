import Link from 'next/link';
import { ArrowRight, Mail, MessageSquareText, UserRound } from 'lucide-react';
import { pageMetadata, siteUrl } from '../../../lib/site';
import { privacy, privacyTable } from '../../../content/site/privacy';
import { CONTACT, PRIVACY } from '../../_site/routes';
import { pad, Phrases, type Vars } from '../../_site/ui';
import { SectionIndex } from './section-index';
import './privacy.css';

export const metadata = pageMetadata(
  privacy.kicker,
  `${privacy.title}${privacy.lead}`,
  PRIVACY,
);

const marks = [Mail, UserRound, MessageSquareText];

// 隐私说明：标题问的三件事先用一张对照表答完，下面是正文（阅读栏 40rem、--t-read 字号、行距 2），左边是各节索引。
// 只写现在真的会发生的事；核对依据写在 content/site/privacy.ts 开头。打印时链接后面写出完整地址。
export default function PrivacyPage() {
  return (
    <article className="m-privacy">
      <header className="m-wrap m-top m-privacy-head">
        <p className="m-head-meta m-rise">
          <span className="m-kicker">{privacy.kicker}</span>
        </p>
        <h1 className="m-rise" style={{ '--delay': '80ms' } as Vars}>
          <Phrases text={privacy.title} />
        </h1>
        <p
          className="m-privacy-lead m-rise"
          style={{ '--delay': '160ms' } as Vars}
        >
          {privacy.lead}
        </p>
      </header>

      {/* 每格都是正文里的原话；窄屏改成一项一张 */}
      <div className="m-wrap">
        <table
          className="m-privacy-table m-rise"
          style={{ '--delay': '240ms' } as Vars}
          aria-label={privacy.title}
        >
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">哪类资料</span>
              </th>
              {privacyTable.columns.map((name) => (
                <th key={name} scope="col">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {privacyTable.rows.map(({ name, section, cells }, row) => {
              const Mark = marks[row];
              return (
                <tr key={name}>
                  <th scope="row">
                    <a href={`#privacy-${section}`}>
                      <span aria-hidden="true">
                        <Mark size={18} strokeWidth={1.5} />
                      </span>
                      {name}
                    </a>
                  </th>
                  {cells.map((quotes, column) => (
                    <td
                      key={privacyTable.columns[column]}

                      data-label={privacyTable.columns[column]}
                    >
                      {quotes.map(({ text }) => (
                        <p key={text}>{text}</p>
                      ))}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="m-wrap m-privacy-body">
        <nav className="m-privacy-index m-noprint" aria-label="本页各节">
          <SectionIndex
            items={privacy.sections.map(({ title }, index) => ({
              id: `privacy-${index + 1}`,
              label: title,
            }))}
          />
        </nav>
        <div>
        {privacy.sections.map((section, index) => {
          const id = `privacy-${index + 1}`;
          return (
            <section key={section.title} aria-labelledby={id}>
              <span className="m-privacy-no num" aria-hidden="true">
                {pad(index + 1)}
              </span>
              <h2 id={id}>{section.title}</h2>
              {section.paragraphs.map((text) => (
                <p key={text}>{text}</p>
              ))}
              {section.link ? (
                <p>
                  <Link
                    className="m-link"
                    data-dir="right"
                    href={CONTACT}
                    data-url={`${siteUrl}${CONTACT}`}
                  >
                    {section.link}
                    <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                </p>
              ) : null}
            </section>
          );
        })}
        </div>
      </div>
    </article>
  );
}
