import type { Metadata } from 'next';
import { LostPage } from './_site/lost-page';
import './_site/site.css';
import './_site/not-found.css';

export const metadata: Metadata = {
  title: '这一页还在沿途上',
  robots: { index: false, follow: false },
};

// 404：一句干幽默，告诉访客输入了什么、最可能想去哪一页，旁边一扇只开了一条缝的窗。
// 找不到的地址落在站点外壳里（顶栏、页尾由 app/(site)/layout.tsx 给）。
export default function NotFound() {
  return (
    <div className="m-notfound m-lost m-wrap m-top">
      <div>
        <p className="m-kicker" lang="en">
          404
        </p>
        <h1>这一页还在沿途上。</h1>
        <p className="m-notfound-lead">
          可能是地址拼错了，也可能它还没被做出来。我们一般先做能用的，再做好看的，这一页两样都还没轮到。
        </p>
        <LostPage />
      </div>
      <div className="m-lost-window" aria-hidden="true">
        <img
          src="/site/home-sky-poster.webp"
          width={2560}
          height={1440}
          alt=""
          decoding="async"
        />
        <i />
        <i />
      </div>
    </div>
  );
}
