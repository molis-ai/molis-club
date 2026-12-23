import { pageMetadata } from '../../../lib/site';
import { CHANGELOG } from '../../_site/routes';
import { Journal } from './journal';
import '../docs/reading.css';

export const metadata = pageMetadata(
  '更新日志',
  '浏览 Molis 产品的公开版本和主线开发进展，查看版本说明、使用指南和源代码。',
  CHANGELOG,
);

export default function ChangelogPage() {
  return <Journal />;
}
