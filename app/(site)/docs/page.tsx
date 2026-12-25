import { pageMetadata } from '../../../lib/site';
import { DOCS } from '../../_site/routes';
import { Library } from './library';
import './handbook.css';
import './cover.css';
import './figure.css';
import './terminal.css';
import './search.css';

export const metadata = pageMetadata(
  '产品文档',
  '跟着界面截图学习使用 Molis Work Desktop、Molis Work CLI、Molis Link 和 Drop Agent，建立项目、试跑插件、连接 Mac 或提取文件文字。',
  DOCS,
);

export default function DocsPage() {
  return <Library />;
}
