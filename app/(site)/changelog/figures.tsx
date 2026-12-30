import type { ReactNode } from 'react';
import type { Progress } from '../../../content/site/resources';
import {
  Bot,
  Calendar,
  Check,
  ChevronDown,
  Copy,
  Ellipsis,
  FileImage,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderOpen,
  GitBranch,
  House,
  Inbox,
  KeyRound,
  LayoutGrid,
  LockKeyhole,
  MousePointer2,
  RotateCw,
  Search,
  Send,
  Terminal,
  User,
  Wifi,
} from 'lucide-react';
import media from '../../_site/media.json';
import { Shot } from './shot';

// 每条开发中的进展配一幅画面。有真机截图的用截图；没有的照着界面的真实文案和排布画，标「示意」。
// 画里的文案取自各条改动的词条文件，人名、项目名、数字是示例。动作只在展开时演一次，由 figures.css 决定。

const dots = (
  <span className="f-dots">
    <i />
    <i />
    <i />
  </span>
);

const ProjectList = (
  <div className="fw f-list">
    <span className="f-find">
      找 <kbd>⌘K</kbd>
    </span>
    <ol>
      {[
        ['昨天 22:14', '春季展览'],
        ['前天', '个人空间'],
        ['3 天前', '纸船工作室'],
        ['12 月 16 日', '冬季片单'],
      ].map(([when, name]) => (
        <li key={name}>
          <span>{when}</span>
          <b>{name}</b>
        </li>
      ))}
    </ol>
    <p>在做「选出三处周六可用的场地」</p>
    <div className="f-say">
      <em>
        春季展览
        <ChevronDown size={11} />
      </em>
      想做什么？
      <Send size={13} />
    </div>
  </div>
);

const CredentialFiles = (
  <div className="f-pair">
    <div className="fw f-diff">
      <header>
        <User size={14} />你
        <span>
          <KeyRound size={12} />
          .env
        </span>
      </header>
      <p data-sign="-">TOKEN=mw_9f2c…</p>
      <p data-sign="+">TOKEN=mw_41be…</p>
      <p data-sign=" ">REGION=shanghai</p>
    </div>
    <div className="fw f-diff" data-shut>
      <header>
        <Bot size={14} />
        助理
        <span>
          <KeyRound size={12} />
          .env
        </span>
      </header>
      <p>•••••••••••••••••</p>
      <p>•••••••••••••••••</p>
      <p>••••••••••••</p>
      <strong>
        <LockKeyhole size={15} />
        读不到
      </strong>
    </div>
  </div>
);

const MacNotifications = (
  <div className="f-mac">
    <div className="f-menubar">
      <Wifi size={12} />
      <span>12 月 24 日 周四 20:41</span>
    </div>
    <div className="f-banner">
      <img
        src="/site/molis-logo-clear-96.png"
        width={36}
        height={36}
        alt=""
        loading="lazy"
      />
      <div>
        <b>报名页的日期，写成哪种格式？</b>
        <span>春季展览 · Coding · 问你一句</span>
      </div>
      <em>一小时后再说</em>
    </div>
    <div className="f-dock">
      <i data-c="1">
        <Folder size={20} />
      </i>
      <i data-c="2">
        <Calendar size={20} />
      </i>
      <i data-c="3">
        <Terminal size={20} />
      </i>
      <i data-app>
        <img
          src="/site/molis-logo-clear-96.png"
          width={30}
          height={30}
          alt=""
          loading="lazy"
        />
        <b>2</b>
      </i>
    </div>
  </div>
);

const GmailAttachments = (
  <div className="f-pile">
    <div className="fw f-mail">
      <header>
        <Inbox size={14} />
        <b>周六的场地可以用</b>
        <span>河畔展厅 · 09:26</span>
      </header>
      <p>
        周六下午两点以后都空着，能坐 50
        人。投影和椅子不另收费，搬运要自己安排。平面图和报价放在附件里，定下来以后回我一声。
      </p>
      <h5>附件</h5>
      <ul>
        <li>
          <FileText size={15} />
          场地平面图.pdf<small>1.2 MB</small>
          <em>打开</em>
          <em data-hot>问</em>
        </li>
        <li>
          <FileSpreadsheet size={15} />
          报价.xlsx<small>48 KB</small>
          <em>打开</em>
          <em>问</em>
        </li>
      </ul>
    </div>
    <div className="fw f-ask">
      <span>
        <FileText size={12} />
        场地平面图.pdf
      </span>
      <p>门口到展区有台阶吗？</p>
      <Send size={14} />
    </div>
  </div>
);

const GitApproval = (
  <div className="f-pile">
    <div className="fw f-git">
      <header>
        <GitBranch size={14} />
        spring-show
        <span>3 处改动</span>
      </header>
      <ul>
        <li>
          <i>M</i>venues.md
        </li>
        <li>
          <i>M</i>schedule.ts
        </li>
        <li>
          <i data-new>A</i>floor-plan.svg
        </li>
      </ul>
      <footer>
        <em>暂存</em>
        <em>提交</em>
        <em data-hot>推送</em>
      </footer>
      <MousePointer2 className="f-cursor" size={20} />
    </div>
    <div className="fw f-approve">
      <b>推送到 origin / spring-show</b>
      <p>1 个提交，3 个文件</p>
      <div>
        <em data-main>批准</em>
        <em>拒绝</em>
      </div>
    </div>
  </div>
);

const SignInFirst = (
  <div className="f-gate">
    <div className="fw f-behind">
      <header>
        {dots}
        <span>春季展览 · 工作摘要</span>
      </header>
      <h5>春季展览 · 工作摘要</h5>
      <p>河畔展厅，周六可用，能容纳 50 人。</p>
      <p>白塔仓库，周六可用，能容纳 80 人。</p>
      <p>东岸小楼，周六可用，能容纳 40 人。</p>
      <p>先给河畔展厅打电话问价。</p>
    </div>
    <div className="fw f-lock">
      <LockKeyhole size={18} />
      <b>登录</b>
      <span>邮箱或手机号</span>
      <em data-main>继续</em>
    </div>
  </div>
);

const DragToSplit = (
  <div className="fw f-bench f-drag">
    <header>
      {dots}
      <span>
        <House size={12} />
        项目主页
      </span>
      <span data-on>
        <FileText size={12} />
        工作摘要
      </span>
      <span data-lift>
        <FileText size={12} />
        场地回访
      </span>
    </header>
    <div className="f-panes">
      <article>
        <h5>春季展览 · 工作摘要</h5>
        <p>预计同时到场 30 人。</p>
        <p>只考虑周六能开放的场地。</p>
        <p>还没拿到的价格先留空。</p>
      </article>
      <div className="f-drop">
        <span>向右分屏</span>
      </div>
    </div>
    <div className="f-ghost">
      <FileText size={12} />
      场地回访
      <MousePointer2 size={18} />
    </div>
  </div>
);

const LayoutAfterRefresh = (
  <div className="fw f-bench f-kept">
    <header>
      {dots}
      <RotateCw className="f-spin" size={14} />
      <span data-on>
        <FileText size={12} />
        工作摘要
      </span>
      <span>
        <FileText size={12} />
        场地回访
      </span>
    </header>
    <div className="f-panes">
      <article>
        <h5>工作摘要</h5>
        <p>河畔展厅，周六可用。</p>
        <p>白塔仓库，周六可用。</p>
        <div className="f-reply">
          三处都在河的东岸，可以排在同一天看。
          <span>
            <Copy size={13} />
            <Ellipsis size={13} />
          </span>
        </div>
      </article>
      <article>
        <h5>
          <House size={14} />
          项目主页
        </h5>
        <p>接下来：给河畔展厅打电话</p>
        <p>最近：场地回访（昨天）</p>
      </article>
    </div>
  </div>
);

const Evaluation = (
  <div className="fw f-eval">
    <header>
      <b>评测</b>
      <em data-main>再做一遍</em>
    </header>
    <div className="f-tr" data-head>
      <span>题</span>
      <span>做对</span>
      <span>比上一版</span>
    </div>
    {[
      ['把活拆对', 6, 6, '一样'],
      ['写周报', 5, 6, '多对 1 题'],
      ['找对工具', 6, 6, '多对 2 题'],
      ['结果有依据', 4, 6, '多错 1 题'],
    ].map(([name, right, total, delta], i) => (
      <div className="f-tr" key={name} data-down={i === 3 || undefined}>
        <span>{name}</span>
        <span className="f-marks">
          {Array.from({ length: Number(total) }, (_, n) => (
            <i key={n} data-ok={n < Number(right) || undefined} />
          ))}
        </span>
        <span>{delta}</span>
      </div>
    ))}
    <p>只存在这台电脑，不上传，也不跟着同步走。</p>
  </div>
);

const SignInPage = (
  <div className="fw f-login">
    <div>
      <i />
      <b>
        Molis
        <br />
        Work
      </b>
      <span>Amplify Ideas</span>
    </div>
    <div>
      <b>欢迎回来</b>
      <div className="f-field">
        <small>邮箱</small>
        lin@example.com
      </div>
      <div className="f-field">
        <small>密码</small>
        ••••••••••<em>找回密码</em>
      </div>
      <strong>登录</strong>
      <span>其他登录方式</span>
      <p>
        <em>手机验证码</em>
        <em>GitHub</em>
        <em>Google</em>
      </p>
    </div>
  </div>
);

const picture = media['ex-field-grass'];
const ImageDraft = (
  <div className="fw f-image">
    <img
      src={picture.srcset[0][0] as string}
      width={picture.width}
      height={picture.height}
      alt=""
      loading="lazy"
    />
    <div>
      <p>
        雨后的草地，风从左边来，天压得很低。
        <span>前景再多一点白色的小花</span>
      </p>
      <footer>
        <FileImage size={13} />
        海报底图 · 副本
        <em>保存</em>
      </footer>
    </div>
  </div>
);

const SkillsFromFolder = (
  <div className="fw f-picker">
    <header>
      {dots}
      <span>选择技能目录</span>
    </header>
    <p>仅本次导入可读取，五分钟内有效</p>
    <div className="f-cols">
      <ul>
        <li>
          <Folder size={14} />
          文稿
        </li>
        <li data-on>
          <FolderOpen size={14} />
          策展方法
        </li>
        <li>
          <Folder size={14} />
          照片
        </li>
      </ul>
      <ul>
        <li>
          <FileText size={14} />
          写展签
          <Check size={13} />
        </li>
        <li>
          <FileText size={14} />
          排动线
          <Check size={13} />
        </li>
        <li>
          <FileText size={14} />
          做回访
          <Check size={13} />
        </li>
      </ul>
    </div>
    <footer>
      <em>取消</em>
      <em data-main>从目录导入</em>
    </footer>
  </div>
);

const UndoRoleMemory = (
  <div className="f-pile f-undo">
    <div className="fw f-role">
      <header>
        <span>
          <Bot size={17} />
        </span>
        <div>
          <b>策展助理</b>
          <small>你的原件 · 用在 2 个项目</small>
        </div>
      </header>
      <h5>做事方式</h5>
      <p>
        先列场地和时间，再谈费用。
        <mark>拿不准的数字标「待确认」，不要估。</mark>
      </p>
      <h5>能用什么</h5>
      <div>
        <em>Pages</em>
        <em>日历</em>
        <em>网页搜索</em>
      </div>
    </div>
    <div className="fw f-toast">
      <Check size={14} />
      角色已保存
      <b>撤销</b>
    </div>
  </div>
);

const OwnTools = (
  <div className="fw f-tool">
    <header>
      <Terminal size={17} />
      <b>GitHub</b>
    </header>
    <p>
      连 GitHub 要用它的官方命令行工具 gh：登录和读取都在你电脑上的 gh
      里完成，Molis Work 不经手你的密码。
    </p>
    <div>
      <span>
        <i />
        这台电脑上还没有 gh
      </span>
      <em>官方安装说明</em>
      <em data-main>装好了，再检查</em>
    </div>
  </div>
);

const WholeBackup = (
  <div className="fw f-term">
    <header>{dots}</header>
    <p data-cmd>molis-work home snapshot --to ~/Backups/1202</p>
    <p>
      共 1284 个文件，其中 9 个 SQLite
      库。密钥不在快照里，恢复时沿用这台机器上的。
    </p>
    <p data-cmd>ls ~/Backups/1202</p>
    <p>data&nbsp;&nbsp;&nbsp;manifest.json</p>
    <p data-cmd data-caret />
  </div>
);

const MenuBar = (
  <div className="f-drip">
    <div className="f-menubar">
      <span className="f-tray">
        <LayoutGrid size={12} />
      </span>
      <Search size={12} />
      <Wifi size={12} />
      <span>9 月 11 日 周五</span>
    </div>
    <span className="f-file">
      <FileText size={18} />
      场地回访.pdf
    </span>
  </div>
);

type Scene =
  | { alt: string; node: ReactNode }
  | { alt: string; shot: Parameters<typeof Shot>[0]['image']; zoom: number };

/** 键是 content/site/resources.ts 里的条目 id */
export const scenes: Record<string, Scene> = {
  'project-list': {
    alt: '项目名单：左边是上次打开的时间，右边是名字，最近的「春季展览」最清楚，下面一行写着它的近况。',
    node: ProjectList,
  },
  'credential-files': {
    alt: '同一份 .env 的前后两版：你能看到改动，助理那边全被遮住，写着读不到。',
    node: CredentialFiles,
  },
  'mac-notifications': {
    alt: '桌面右上角弹出一条横幅，可以选「一小时后再说」；Dock 上的图标记着 2。',
    node: MacNotifications,
  },
  'gmail-attachments': {
    alt: '一封来信的全文，下面列着两个附件，每个都有「打开」和「问」。点了「问」的平面图进了输入框。',
    node: GmailAttachments,
  },
  'git-approval': {
    alt: 'Git 页上点了「推送」，批准卡随即出现，可以批准或拒绝。',
    node: GitApproval,
  },
  'sign-in-first': {
    alt: '登录框挡在工作台前面，后面的内容看不清。',
    node: SignInFirst,
  },
  'drag-to-split': {
    alt: '一张标签正被拖到正文右侧，右半边先显出它要占的位置，写着向右分屏。',
    node: DragToSplit,
  },
  'layout-after-refresh': {
    alt: '刷新以后，左栏的工作摘要和右栏的项目主页都还在原位，回复旁有复制和更多操作。',
    node: LayoutAfterRefresh,
  },
  evaluation: {
    alt: '评测页：四组题各做对几道，和上一版比是多是少。',
    node: Evaluation,
  },
  'plugin-dev': {
    alt: '终端里运行 plugin dev：健康检查和轮询都为 true，语言是 zh，登记的页面是 workbench。',
    shot: 'cli-dev',
    zoom: 1.62,
  },
  'sign-in-page': {
    alt: '两栏登录页：左栏是 Molis Work 字标，右栏是邮箱、密码和其他登录方式。',
    node: SignInPage,
  },
  'image-draft': {
    alt: '一张图片的副本，旁边的描述正写到一半。',
    node: ImageDraft,
  },
  'plugin-translations': {
    alt: '终端里运行 plugin pack：检查通过，packed 为 true，生成了 tide.json。',
    shot: 'cli-pack',
    zoom: 1.5,
  },
  'skills-from-folder': {
    alt: '系统的文件夹选择器：选中「策展方法」，里面有三项技能，提示仅本次导入可读取，五分钟内有效。',
    node: SkillsFromFolder,
  },
  'undo-role-memory': {
    alt: '改好一个角色的做事方式，底部提示角色已保存，旁边有「撤销」。',
    node: UndoRoleMemory,
  },
  'own-tools': {
    alt: '连接 GitHub 的卡片：这台电脑上还没有 gh，给出官方安装说明和「装好了，再检查」。',
    node: OwnTools,
  },
  'whole-backup': {
    alt: '终端里运行 home snapshot，说明复制了多少文件，密钥不在快照里。',
    node: WholeBackup,
  },
  'plugin-uuid': {
    alt: '终端里核对插件身份：安装记录里的编号和 manifest.json 的 plugin_uuid 相同。',
    shot: 'cli-install',
    zoom: 1.5,
  },
  'drop-agent-0.1.0': {
    alt: '一份 PDF 正落进屏幕顶部的菜单栏。',
    node: MenuBar,
  },
};

export function Figure({
  id,
  entry,
  productLabel,
}: {
  id: string;
  entry?: Progress;
  productLabel?: string;
}) {
  const scene = scenes[id];
  if (scene) {
    if ('shot' in scene)
      return (
        <figure
          className="cl-real"
          style={{ ['--zoom' as string]: scene.zoom }}
        >
          <Shot image={scene.shot} alt={scene.alt} />
        </figure>
      );
    return (
      <figure className="cl-draw">
        <div aria-hidden>{scene.node}</div>
        <span className="cl-tag" data-sim aria-hidden>
          示意
        </span>
        <figcaption className="sr-only">示意图。{scene.alt}</figcaption>
      </figure>
    );
  }
  if (!entry) return null;
  const points = entry.highlights?.length ? entry.highlights : [entry.summary];
  const shortHash = entry.links
    ?.map(([, href]) => /\/commit\/([0-9a-f]{7})[0-9a-f]{33}$/.exec(href)?.[1])
    .find(Boolean);
  const name = productLabel ?? entry.product;
  return (
    <figure className="cl-brief">
      <div className="fw f-brief">
        <header className="f-brief-head">
          <span className="f-brief-prod">{name}</span>
          <time dateTime={entry.date}>{entry.date.replaceAll('-', '.')}</time>
        </header>
        <h5 className="f-brief-title">{entry.title}</h5>
        <ul className="f-brief-list">
          {points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
        <footer className="f-brief-foot">
          <span>开发中</span>
          {shortHash && <code>{shortHash}</code>}
        </footer>
      </div>
      <figcaption className="sr-only">
        {name} {entry.date} 更新摘要：{points.join('；')}
      </figcaption>
    </figure>
  );
}
