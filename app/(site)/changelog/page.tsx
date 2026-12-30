import { pageMetadata } from '../../../lib/site';
import { CHANGELOG } from '../../_site/routes';
import { Journal } from './journal';
import { pickProduct } from './weeks';

export const metadata = pageMetadata(
  '更新日志',
  '现在能下载的版本，和 Molis Work、Molis Read、Molis Link、Drop Agent 持续推进的产品变化。每一条都能点开看说明。',
  CHANGELOG,
);

export default async function ChangelogPage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string | string[] }>;
}) {
  return <Journal product={pickProduct((await searchParams).p)} />;
}
