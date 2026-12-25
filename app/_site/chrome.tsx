import { changes } from '../../content/site/resources';
import { SiteHeader } from './shell/header';

export { Footer } from './shell/footer';

// 站点外壳的入口：顶栏与页尾，部件在 app/_site/shell/。
// 这一层留在服务端：更新日志只取最新一条的日期和标题递给顶栏，日志全文不进每一页的脚本。
const { date, title } = changes.reduce((a, b) => (b.date > a.date ? b : a));

export function Header() {
  return <SiteHeader latest={{ date, title }} />;
}
