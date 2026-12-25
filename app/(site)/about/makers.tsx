import { makers } from '../../../content/site/about';
import { pieces } from '../../../content/site/exhibit';
import { studio } from '../../../content/site/studio';
import { Label } from '../../_site/exhibit/exhibit';
import { mediaOf, Phrases, type Vars } from '../../_site/ui';
import { MakersPainting } from './makers-painting';
import { MakersPin } from './makers-pin';
import { Switches } from './switches';
import './makers.css';

// 第三屏「怎么做事」：《黑客与画家》。宽屏钉住，跟着滚动讲三拍（makers-pin.tsx）：
//   0 「写代码、做设计、讲故事，都是同一种创造。」，画从赭红的底稿色慢慢上色；
//   1 推近她身后的杜松，典故一段话，指纹那句晚一点浮出；
//   2 画退开，「没人细看的地方，也一样认真。」当标题，四张手稿一张张落下、从淡淡的底稿描到定稿，
//     下面是同一只开关的三稿，可以自己拨（switches.tsx）。
// 手机和减少动态时不钉住，依次排下来。

type Craft = {
  name: Parameters<typeof mediaOf>[0] & Parameters<typeof Label>[0]['piece'];
  /** 摊在桌上歪的角度 */
  tilt: string;
};

/** 四张手稿，顺序同 makers.crafts */
const crafts: Craft[] = [
  { name: 'sketch-design', tilt: '-1.4deg' },
  { name: 'sketch-code', tilt: '1deg' },
  { name: 'sketch-film', tilt: '0.8deg' },
  { name: 'sketch-story', tilt: '-0.9deg' },
];

/** 底稿原句里点到的两处，轻轻描一笔 */
const MARKS = /(有点别扭|来早了些)/;

export function Makers() {
  return (
    <section className="an-makers" id="makers" aria-labelledby="makers-title">
      <MakersPin>
        <div className="mk-open">
          <h2 className="mk-title" id="makers-title">
            {/* 「讲故事，」后面断开，三件事在一行里 */}
            {studio.makers.split(/(?<=，)/).map((line) => (
              <span key={line} className="mk-title-line">
                {line}
              </span>
            ))}
          </h2>
          <p className="mk-say">
            <Phrases text={studio.drafts} />
          </p>
        </div>
        <MakersPainting />
        <p className="mk-line">
          <Phrases text={makers.line} />
        </p>
        <ul className="mk-crafts" data-reveal>
          {crafts.map(({ name, tilt }, index) => {
            const image = mediaOf(name);
            return (
              <li
                key={name}
                className="mk-sheet"
                style={
                  {
                    '--i': index,
                    '--tilt': tilt,
                    '--avg': image.avg,
                  } as Vars
                }
              >
                <figure className="mk-craft">
                  <span className="mk-paper">
                    <img
                      src={image.src}
                      srcSet={image.srcset
                        .map(([src, w]) => `${src} ${w}w`)
                        .join(', ')}
                      sizes="(max-width: 900px) 50vw, 24vw"
                      width={image.width}
                      height={image.height}
                      alt={pieces[name].alt}
                      loading="lazy"
                      decoding="async"
                    />
                  </span>
                  <figcaption className="mk-craft-name">
                    {makers.crafts[index]}
                  </figcaption>
                </figure>
              </li>
            );
          })}
        </ul>
        <div className="mk-feel">
          <div className="mk-feel-text">
            <p>
              {studio.polish
                .split(MARKS)
                .map((part) =>
                  MARKS.test(part) ? <mark key={part}>{part}</mark> : part,
                )}
            </p>
            <p className="mk-crafts-label">
              <Label piece="sketch-design" />
            </p>
          </div>
          <Switches />
        </div>
      </MakersPin>
    </section>
  );
}
