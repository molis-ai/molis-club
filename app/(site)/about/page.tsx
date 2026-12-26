import { pageMetadata } from '../../../lib/site';
import { nav } from '../../../content/site/nav';
import { studio } from '../../../content/site/studio';
import { ABOUT } from '../../_site/routes';
import { Books } from './books';
import { Boughs, grow } from './boughs';
import { Desk } from './desk';
import { TreeEnd } from './end';
import { Hero } from './hero';
import { Knot } from './knot';
import { Makers } from './makers';
import './desk.css';

const shade = grow(5, 'desk');
const low = grow(4, 'low');

export const metadata = pageMetadata(nav.about, studio.one, ABOUT);

export default function AboutPage() {
  return (
    <div className="an">
      <Hero />
      <Knot />
      <Makers />
      {/* 做出过什么、在想什么：同一张桌子接着往下 */}
      <div className="dk" data-tone="paper">
        <div className="dk-shade" aria-hidden="true">
          <Boughs branches={shade} />
        </div>
        <div className="dk-shade" data-low="" aria-hidden="true">
          <Boughs branches={low} />
        </div>
        <Desk />
        <Books />
      </div>
      <TreeEnd />
    </div>
  );
}
