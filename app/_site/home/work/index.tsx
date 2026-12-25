import Link from 'next/link';
import { homeChapters, homeWorkMeta } from '../../../../content/site/home-work';
import { productHref } from '../../routes';
import { chapterViews } from './chapters';
import { Glyph } from './kit';

/** 首页的 Molis Work 段：按 homeChapters 的顺序排各章，段尾去产品页。 */
export function HomeWork() {
  return (
    <section id="molis-work" className="m-hw" data-tone="paper" aria-labelledby="m-hw-title">
      {homeChapters.map((chapter) => {
        const View = chapterViews[chapter.id];
        return <View key={chapter.id} />;
      })}
      <div className="m-hw-more m-hw-wrap">
        <p>{homeWorkMeta.subline}</p>
        <Link href={productHref.work} aria-label={homeWorkMeta.moreLabel}>
          {homeWorkMeta.moreLabel}
          <Glyph name="arrow-right" size={16} />
        </Link>
      </div>
    </section>
  );
}
