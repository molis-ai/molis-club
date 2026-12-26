import { Fragment } from 'react';
import { hero } from '../../../content/site/about';
import { studio } from '../../../content/site/studio';
import { Phrases } from '../../_site/ui';
import { HeroLight } from './hero-light';
import { Typewriter } from './typewriter';
import './hero.css';

// 第一屏「你们是谁」：一间有天光的屋子，门口有个人正往外走。
// 先是字标、一句话、右下两行画外音；往下滚，「技术，回到人的尺度」从约 15 人高缩到和门口那个人一样高，
// 两根细线把字的头脚和人的头脚对齐，右边出现工作室想做的事。
// 位置全在 hero.css 里按照片坐标算：照片怎么裁，字就跟到哪。进度 --pin 来自全站的 [data-scene]。
// 减少动态、没有 JS：不钉住，直接是字和人等高的那一刻，几句话都在。

/** 竖排两列，第二列六个字正好是一个人高 */
const columns = ['技术，', '回到人的尺度'];

export function Hero() {
  return (
    <header className="an-hero" data-scene>
      <div className="an-hero-stick" data-tone="film">
        <HeroLight>
          <p className="an-scale">
            <span className="sr-only">{studio.vision}</span>
            <span className="an-scale-word" aria-hidden="true">
              {columns.map((text) => (
                <span key={text}>{text}</span>
              ))}
            </span>
            <i className="an-gauge an-gauge-head" aria-hidden="true" />
            <i className="an-gauge an-gauge-feet" aria-hidden="true" />
          </p>
        </HeroLight>
        <div className="an-hero-body">
          <h1 className="an-mark" lang="en">
            {hero.mark}
          </h1>
          <Typewriter
            start={1500}
            between={700}
            lines={[
              { text: hero.sub, as: 'p', className: 'an-sub', pace: 70 },
              {
                text: studio.voice[0],
                as: 'p',
                className: 'an-voice an-voice-a',
                pace: 90,
              },
              {
                text: studio.voice[1],
                as: 'p',
                className: 'an-voice an-voice-b',
                pace: 60,
              },
            ]}
          />
        </div>
        <div className="an-aim">
          <p className="an-aim-big">
            {studio.aim.split('，').map((part, index, all) => (
              <Fragment key={part}>
                {index ? <br /> : null}
                {part}
                {index < all.length - 1 ? '，' : ''}
              </Fragment>
            ))}
          </p>
          <p className="an-aim-own">
            <Phrases text={studio.own} />
          </p>
        </div>
      </div>
    </header>
  );
}
