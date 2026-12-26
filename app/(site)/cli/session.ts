/**
 * 五屏里出现的命令和输出。create、dev、pack、snapshot、restore、两份清单都在隔离目录里真跑过，
 * 这里是节选，省略处写成 …；右边的耗时也是那几次实测。install 的输出按源码的返回结构写。
 */

/** 第 1 屏：四步，把一件工具从空目录做到工作台上 */
export const steps = [
  {
    note: '新建',
    verb: 'create',
    rest: 'tide',
    time: '0.14s',
    out: '{"created":true,"directory":"~/plugins/tide",…}',
    said: '插件 tide 建好了。',
  },
  {
    note: '试跑',
    verb: 'dev',
    rest: 'tide',
    time: '4.3s',
    out: '{"health":{"ok":true,"status":"connected",…},…}',
    said: '试跑通过。',
  },
  {
    note: '打包',
    verb: 'pack',
    rest: 'tide',
    time: '0.93s',
    out: '{"packed":true,"output":"~/plugins/tide.json",…}',
    said: '打好了包 tide.json。',
  },
  {
    note: '装进工作台',
    verb: 'install',
    rest: 'tide.json',
    time: undefined,
    out: '{"preview":{…},"installed":{"plugin_id":"3fd727e5-…"}}',
    said: '装好了，工作台多了「潮汐笔记」。',
  },
] as const;

/** 第 2 屏：pack 挑出来的错，和 CLI 给的补法 */
export const refusal = [
  '{"packed":false,"code":"plugin.package_invalid",…',
  ' "file":"locales/ja.json",',
  ' "reason":"ja 还没有这个键，会显示默认语言的文字",',
] as const;

/** 第 3 屏：装第一次，和同一份内容再装一次 */
export const installed = [
  '{"preview":{…},"installed":{"plugin_id":"3fd727e5-…"}}',
  '{"preview":{"already_installed_here":true,…},…}',
] as const;

/** 第 4 屏：一次真实快照里的几个文件。最后一个 44 字节，改掉一个字节后的摘要也是算出来的 */
export const backup = [
  { path: 'home/home.db', size: '4.6 MB', sum: '3feb4dafa8d9' },
  { path: 'observation/observation.db', size: '233 KB', sum: '42cbeabd52d9' },
  { path: 'plugin-files/…/catalog.json', size: '1 KB', sum: '0cce7a706ea5' },
  {
    path: 'blobs/6a/6a562520-…',
    size: '44 B',
    sum: '92a3cdc99fc6',
    broken: '70d98125111c',
  },
] as const;

/** 第 5 屏：service install 会改的两样，和 uninstall 会移除的 */
export const changes = [
  {
    verb: 'create',
    target: '~/Library/LaunchAgents/com.molis.work.web.plist',
    note: '登录后自动运行',
  },
  { verb: 'start', target: 'com.molis.work.web', note: '关掉终端也不停' },
] as const;

export const removals = [
  '启动器 ~/.molis-work/bin/molis-work',
  '启动器 ~/.molis-work/bin/molis-work-mcp',
  '启动器 ~/.molis-work/bin/molis-work-web',
  '程序 ~/.molis-work/releases/molis-work-0.1.0',
] as const;
