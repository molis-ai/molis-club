import { pageMetadata } from '../../../lib/site';
import { CHANGELOG } from '../../_site/routes';
import { Journal } from './journal';
import { pickProduct } from './weeks';

export const metadata = pageMetadata(
  '更新日志',
  '现在能下载的版本，和 Molis Work、Drop Agent 每一周正在做的事。每一条都能点开看说明，也能找到原始改动。',
  CHANGELOG,
);

export default async function ChangelogPage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string | string[] }>;
}) {
  return <Journal product={pickProduct((await searchParams).p)} />;
}
