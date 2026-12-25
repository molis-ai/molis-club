import { catalog, type ManualId } from '../catalog';
import { work } from './work';
import { cli } from './cli';
import { link } from './link';
import { drop } from './drop';
import type { Manual } from './types';

const manuals: Record<ManualId, Manual> = {
  work,
  cli,
  'molis-link': link,
  'drop-agent': drop,
};
export const guides = catalog
  .filter((item) => item.id !== 'tool')
  .map((item) => ({ ...item, ...manuals[item.id] }));
export type Guide = (typeof guides)[number];
