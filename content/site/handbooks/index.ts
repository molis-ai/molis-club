import { catalog, type CatalogId } from '../catalog';
import { work } from './work';
import { cli } from './cli';
import { link } from './link';
import { drop } from './drop';
import type { Manual } from './types';

const manuals: Record<CatalogId, Manual> = {
  work,
  cli,
  'molis-link': link,
  'drop-agent': drop,
};
export const guides = catalog.map((item) => ({ ...item, ...manuals[item.id] }));
export type Guide = (typeof guides)[number];
