import { pageMetadata } from '../../../lib/site';
import { contactPage } from '../../../content/site/contact';
import { CONTACT } from '../../_site/routes';
import { Phrases, mediaOf, type Vars } from '../../_site/ui';
import { ContactLetter } from './letter';
import './contact.css';

const c = contactPage;
const photo = mediaOf('contact-door');

export const metadata = pageMetadata(c.title, c.description, CONTACT);

// 联系：递一张纸条（负责人 2026-12-25 看过草图后同意）。左边门洞的照片整屏高，门里的光铺到右边；
// 右边是标题和一张纸条，按下火漆，纸条对折滑进门里，原地留一张回执。
// 照片上的光、纸条的落点都按照片的百分比摆（.m-contact-scene），照片怎么缩放都对得上。
// 地址栏 ?topic= 预选来意（见 content/site/contact.ts），提交后给「回到来处」的路。
export default function ContactPage() {
  return (
    <div className="m-contact m-wrap" data-tone="light">
      <div className="m-contact-door">
        <div className="m-contact-scene">
          <img
            src={photo.src}
            srcSet={photo.srcset.map(([src, w]) => `${src} ${w}w`).join(', ')}
            sizes="(max-width: 900px) 112vw, 74vh"
            width={photo.width}
            height={photo.height}
            alt={c.alt}
            loading="eager"
            decoding="async"
            fetchPriority="high"
          />
          <i className="m-contact-spill" aria-hidden="true" />
          <i className="m-contact-glow" aria-hidden="true" />
          <i className="m-contact-flare" aria-hidden="true" />
          <i className="m-contact-halo" aria-hidden="true" />
          <i className="m-contact-beam" aria-hidden="true">
            <i />
          </i>
          <i className="m-contact-rest" data-spot="floor" aria-hidden="true" />
          <i className="m-contact-spot" data-spot="door" aria-hidden="true" />
        </div>
        <p className="m-contact-caption m-caption" lang="en">
          {c.caption}
        </p>
      </div>
      <div className="m-contact-main">
        <header className="m-contact-head">
          <h1
            className="m-contact-title"
            data-reveal
            style={{ '--delay': '80ms' } as Vars}
          >
            <Phrases text={c.heading} />
          </h1>
        </header>
        <div
          className="m-contact-form"
          data-reveal
          style={{ '--delay': '220ms' } as Vars}
        >
          <ContactLetter />
        </div>
      </div>
    </div>
  );
}
