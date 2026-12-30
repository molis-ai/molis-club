import type { NextConfig } from 'next';

// 旧地址退役（specs/site-rebuild/spec.md 第 3 节）：线上旧版的根路径页面，以及 /atelier、/edition-c、/compare，
// 全部转到新页面里对应的位置。现在是私有试用，先用临时重定向（307），正式公开时再改成永久（308）。
// /demos/** 的评审页不受影响。
// 「关于」重做（负责人 2026-12-25）：文章列表和沿途并进这一页，各是一屏；页面不再单列团队，旧的团队地址都到这一页。
// 文章正文保留 /essays/:slug。
const moved: [string, string][] = [
  ['/products', '/#products'],
  ['/solutions', '/enterprise'],
  // 社区与方法目录已下线（负责人 2026-12-25），旧地址到「关于」里的沿途
  ['/wiki', '/about#along'],
  ['/wiki/:path*', '/about#along'],
  ['/essays', '/about#essays'],
  ['/perspectives', '/about#essays'],
  ['/journal', '/about#essays'],
  ['/story/:slug', '/essays/:slug'],
  ['/studio', '/about'],
  ['/team', '/about'],
  ['/creators', '/about'],
  ['/community/adeptify', '/about'],
  ['/community/yijun', '/about'],
  ['/community', '/about#along'],
  ['/community/:path*', '/about#along'],
  ['/join', '/contact'],
  ['/along-the-way', '/about#along'],
  ['/works', '/about#along'],
  ['/works/:slug', '/about#along'],
  ['/atelier', '/'],
  ['/atelier/:path*', '/'],
  ['/edition-c', '/'],
  ['/edition-c/:path*', '/'],
  ['/compare', '/'],
  // Molis Work CLI 已并入 Molis Work，旧 /cli 地址转到 /work
  ['/cli', '/work'],
  // 先不开放的产品详情页（负责人 2026-10-18）：页面代码留着，地址先转到首页产品区
  ['/life', '/#products'],
  ['/story', '/#products'],
  ['/world', '/#products'],
];

const nextConfig: NextConfig = {
  async redirects() {
    return moved.map(([source, destination]) => ({
      source,
      destination,
      permanent: false,
    }));
  },
};

export default nextConfig;
