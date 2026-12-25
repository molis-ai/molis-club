import type { GalleryId } from '../../../../../content/site/work-story/home-gallery';
import * as contract from './contract';
import * as dinner from './dinner';
import * as florist from './florist';
import * as meetup from './meetup';
import * as research from './research';
import * as seating from './seating';
import * as sunset from './sunset';
import type { GalleryPluginView } from './types';
import * as vinyl from './vinyl';

/** 画廊插件登记表。陈列顺序看 content/site/work-story/home-gallery.ts 的 galleryCards。 */
export const galleryViews: Record<GalleryId, GalleryPluginView> = {
  florist,
  seating,
  contract,
  research,
  sunset,
  vinyl,
  meetup,
  dinner,
};
