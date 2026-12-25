import { memo } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { guides, type Guide } from '../../../content/site/handbooks';
import screens from '../../../content/site/handbooks/screens.json';
import { ProductGlyph } from './glyphs';
import { useMemory } from './memory';
import { isStepped, locate } from './outline';

// 四张封面各取自本手册里的一张真机截图。Link 另叠一张手机的。
const covers: Record<Guide['id'], (keyof typeof screens)[]> = {
  work: ['work-return'],
  cli: ['cli-create'],
  'molis-link': ['link-mac-home', 'link-mobile-add'],
  'drop-agent': ['drop-result'],
};

function Resume({ guide }: { guide: Guide }) {
  const at = useMemory().at[guide.id];
  const { lesson, section } = locate(at ?? guide.id);
  // 记录停在第一课开头，等于还没读
  const started =
    !!at &&
    guide.lessons.includes(lesson) &&
    at !== guide.id &&
    !(lesson === guide.lessons[0] && section === lesson.sections[0]);
  return (
    <a
      className="hb-start"
      href={'#' + (started ? at : guide.id)}
      data-resume={started || undefined}
    >
      <span>{started ? '接着读：' + lesson.label : '从第一课开始'}</span>
      <i aria-hidden>
        <ArrowRight size={16} />
      </i>
      <span className="sr-only">，{guide.name}</span>
    </a>
  );
}

export const Cover = memo(function Cover({ search }: { search: () => void }) {
  return (
    <div className="hb-cover hb-size">
      <div className="hb-cover-head">
        <h2 tabIndex={-1}>四本手册，跟着界面做一遍</h2>
        <button
          type="button"
          className="hb-ask"
          aria-haspopup="dialog"
          onClick={search}
        >
          <Search size={20} aria-hidden />
          搜索四本手册、步骤或命令
          <kbd aria-hidden>/</kbd>
        </button>
      </div>
      <ul className="hb-shelf">
        {guides.map((guide) => (
          <li key={guide.id} data-guide={guide.id}>
            <a
              className="hb-cover-shot"
              href={'#' + guide.id}
              tabIndex={-1}
              aria-hidden
            >
              {covers[guide.id].map((image) => (
                <img
                  key={image}
                  src={'/site/handbooks/' + image + '.webp'}
                  width={screens[image][0]}
                  height={screens[image][1]}
                  alt=""
                  // 带锚点直接进阅读器时封面不显示，这几张也就不下载
                  loading="lazy"
                  decoding="async"
                />
              ))}
            </a>
            <h3>
              <a href={'#' + guide.id}>
                <ProductGlyph id={guide.id} />
                {guide.name}
              </a>
            </h3>
            <ol>
              {guide.lessons.map((lesson, i) => (
                <li key={lesson.id}>
                  <a href={'#' + lesson.id}>
                    <i aria-hidden>{isStepped(lesson) ? i + 1 : '?'}</i>
                    {lesson.label}
                  </a>
                </li>
              ))}
            </ol>
            <Resume guide={guide} />
          </li>
        ))}
      </ul>
    </div>
  );
});
