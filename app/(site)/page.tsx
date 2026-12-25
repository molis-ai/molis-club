import { pageMetadata } from '../../lib/site';
import { Closing } from '../_site/home/closing';
import { HomeTop } from '../_site/home/top';
import { HomeWork } from '../_site/home/work';
import '../_site/home/r8.css';
import '../_site/home/home.css';

export const metadata = pageMetadata(
  '技术，回到人的尺度',
  'Molis Work，一个人和 AI 共用的沉浸式工作空间。我们正在重新定义人和 AI 一起工作的方式。',
  '/',
);

export default function Home() {
  return (
    <div className="m-home">
      <HomeTop />
      <HomeWork />
      <Closing />
    </div>
  );
}
