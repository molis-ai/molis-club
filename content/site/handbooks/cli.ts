import { WORK_GITHUB } from '../products';
import {
  at,
  commands,
  links,
  section,
  shot,
  terminal,
  type Jump,
  type Lesson,
} from './types';

const revision = 'b24a1bb3b62dceb66c21f0981e18039b7238a592';
const source = WORK_GITHUB + '/tree/' + revision;
const pluginDevDoc = `${WORK_GITHUB}/blob/main/docs/platform/PLUGIN-DEVELOPMENT.md`;
const cliDoc = `${WORK_GITHUB}/blob/main/docs/cli-and-development.md`;

export const cliSources: Jump[] = [
  ['插件开发手册', pluginDevDoc],
  ['本课源码', source],
];

export const cliLessons: Lesson[] = [
    {
      id: 'cli',
      group: '插件开发（CLI）',
      label: '试跑第一个插件',
      title: '在终端里跑通「潮汐笔记」',
      lead: '用本地示例建一个名为 `tide` 的插件，检查它能否生成并读回一条结果。全程在同一个终端窗口里操作，不用模型密钥，也不用登录工作台。',
      sections: [
        section(
          'build',
          '准备命令行工具',
          '以下命令适用于 macOS 的 zsh 或 Bash。先准备 Git、官方独立版 Node.js 24.15.x 和 pnpm 11.9.0。每段成功后再复制下一段。',
          commands('node -v', 'pnpm -v'),
          '在一个不含同名目录的工作目录里下载源码。这里固定到本课使用的版本，方便对照截图。已有同一版本的源码，可以直接进入仓库根目录。',
          commands(
            'git clone https://github.com/molis-ai/molis-work.git molis-work-lab',
            'cd molis-work-lab',
            'git switch --detach ' + revision,
          ),
          '在仓库根目录安装依赖并构建。若已完成构建，确认最后一行能列出命令入口即可。',
          commands(
            'pnpm install --frozen-lockfile',
            'pnpm build',
            'ls dist/cli/main.js',
          ),
          links(['检查开发环境', cliDoc]),
        ),
        section(
          'sdk',
          '把两个依赖放进练习目录',
          '先记住 CLI 的绝对路径，再在临时目录准备 Contracts 和 Plugin SDK。两个包都从刚才的源码构建，版本为 0.0.0。',
          commands(
            'work_cli="$PWD/dist/cli/main.js"',
            'plugin_dev_dir="$(mktemp -d /tmp/molis-plugin.XXXXXXXX)"',
            'pnpm --dir packages/contracts pack --pack-destination "$plugin_dev_dir" >/dev/null',
            'pnpm --dir packages/plugin-sdk pack --pack-destination "$plugin_dev_dir" >/dev/null',
            'cd "$plugin_dev_dir"',
            'ls -1',
          ),
          terminal(
            'cli-packages',
            '能看到 `contracts` 和 `plugin-sdk` 两个 `.tgz` 文件，就可以创建插件了。',
            at([1.7, 63.7, 43.8, 18.6]),
          ),
          {
            note: '练习目录会被系统清理。要长期保留源码，结束前把 `tide` 目录复制到自己的工作目录。',
          },
        ),
        section(
          'create',
          '创建 tide 并装好依赖',
          '用 `local-results` 作为练习数据来源。下面的命令在当前目录下创建 `tide`，文件夹必须为空或尚不存在。',
          commands(
            'node "$work_cli" plugin create tide --name "潮汐笔记" --source local-results',
            'ls -1 tide',
          ),
          terminal(
            'cli-create',
            '看到 `created` 为 `true`，目录里有 `manifest.json`、`index.mjs` 和 `client.mjs`。',
            at(
              [1.7, 12.8, 17.3, 6.8],
              [1.7, 33, 12.4, 13.4],
              [1.7, 53.3, 15.6, 6.8],
            ),
          ),
          '停留在 `tide` 的上一级，用刚生成的两个本地包安装依赖。',
          commands(
            'npm --prefix tide install --offline --ignore-scripts --no-audit --no-fund "$PWD/molis-ai-molis-work-contracts-0.0.0.tgz" "$PWD/molis-ai-molis-work-plugin-sdk-0.0.0.tgz"',
          ),
        ),
        section(
          'run',
          '试跑并读懂结果',
          '只运行自己信任的源码。试跑会在本机执行插件代码。这里把完整结果保存到 `result.json`，再取出需要检查的几项。',
          commands(
            'node "$work_cli" plugin dev tide --locale zh > result.json',
            `node -p 'const r=require("./result.json"); [r.health.ok, r.poll.ok, r.locale]'`,
            `node -p 'require("./result.json").pages'`,
          ),
          terminal(
            'cli-dev',
            '两个 `true` 表示健康检查和轮询成功，`zh` 是本次语言，`workbench` 是插件登记的页面。',
            at([1.7, 22.4, 22.6, 7.8], [15.6, 61.6, 12.8, 7.8]),
          ),
          '这时不会弹出浏览器。你已在本地跑完一次插件，想看实际页面还需要安装到工作台。',
          links(['打包并安装到工作台', '#cli-pack']),
        ),
      ],
    },
    {
      id: 'cli-state',
      group: '插件开发（CLI）',
      label: '检查两次运行的结果',
      title: '让第二次试跑接着上一次',
      lead: '默认每次试跑都从新的临时状态开始。要检查插件有没有记住上次的结果，可以给两次运行指定同一个练习目录。',
      sections: [
        section(
          'save',
          '指定一个新的状态目录',
          '继续在 `tide` 的上一级操作。先确认这里还没有名叫 `trial` 的目录。下面两条命令按顺序执行，等第一条结束后再执行第二条。',
          commands(
            'node "$work_cli" plugin dev tide --state ./trial --locale zh > run1.json',
            'node "$work_cli" plugin dev tide --state ./trial --locale zh > run2.json',
          ),
        ),
        section(
          'read',
          '比较生成的版本数',
          commands(
            `node -p 'require("./run1.json").artifacts.length'`,
            `node -p 'require("./run2.json").artifacts.length'`,
          ),
          '本课的 `local-results` 模板从空状态运行时，第一次输出 1，第二次输出 2。两个数字都为 1 时，检查两次命令是否使用了同一个 `--state` 路径。',
          '状态目录只用来存放试跑数据。不要把正式项目、个人工作台目录或插件源码目录传给 `--state`。',
        ),
      ],
    },
    {
      id: 'cli-pack',
      group: '插件开发（CLI）',
      label: '打包与安装',
      title: '把插件装进个人空间',
      lead: '先拿到可以保留的 `tide.json`，再决定是否安装。安装会改变所选空间的插件列表，只对已经核对过的代码执行。',
      sections: [
        section(
          'file',
          '生成插件包',
          '在练习目录中运行下面两条命令。打包时会检查插件清单和文件，输出名要选一个还不存在的名字。',
          commands(
            'node "$work_cli" plugin pack tide tide.json > pack.json',
            `node -p 'require("./pack.json").packed'`,
            'wc -c tide.json',
          ),
          terminal(
            'cli-pack',
            '`packed` 为 `true`，且 `tide.json` 的字节数大于零。',
            at([1.7, 37.2, 5.8, 12.4], [2.6, 62.9, 19.6, 12.4]),
          ),
          '要保留的是 `tide.json`。`pack.json` 只是这次命令的运行报告。如果报 `EEXIST`，请换一个新的输出名，例如 `tide-2.json`。后面的安装命令也要换成同一个文件名。',
        ),
        section(
          'install',
          '只在准备好的工作台安装',
          '先打开与你的 CLI 对应的 Molis Work 工作台并登录。初次练习建议使用专门的测试环境。确认要装到个人空间后再执行，命令会直接发起安装。',
          commands(
            'node "$work_cli" plugin install "$PWD/tide.json" personal > install.json',
          ),
          '如果出现 `actions.service_unavailable`，先检查登录和工作台服务。安装命令成功后，再比较安装记录和源码里的插件 ID。',
          commands(
            `node -p 'require("./install.json").installed'`,
            `node -p 'require("./tide/manifest.json").plugin_uuid'`,
          ),
          terminal(
            'cli-install',
            '安装记录中的 `plugin_id` 应当和 `manifest.json` 里的 `plugin_uuid` 相同。',
            at([15.6, 37.2, 41.2, 12.4], [1.7, 62.9, 39.4, 12.4]),
          ),
          links(['排查服务状态', '#cli-help-host']),
        ),
        section(
          'page',
          '在工作台打开插件',
          '进入同一账号的「个人空间」，点底部四格图标「插件」。在「在用的」一栏点「潮汐笔记」。插件多时，可以在上面的搜索框输入名字。',
          shot(
            'cli-dock',
            '安装完成后，「潮汐笔记」就在个人空间的插件菜单里。',
            at([73, 30.4, 10.4, 20.6]),
          ),
          '顶部会打开一个新标签。确认能看到插件名、已保存的结果数和来源。',
          shot(
            'cli-open-pane',
            '第一次打开显示「已保存 0 个结果」。工作台有自己的存储，试跑时生成的结果不会自动带进来。',
            at([0.9, 52.4, 18.8, 10]),
          ),
        ),
      ],
    },
    {
      id: 'cli-help',
      group: '常见问题',
      label: '找不到命令或目录',
      title: '从终端提示找回下一步',
      lead: '先检查正在使用的命令入口和所在目录。关闭过终端时，上一课的两个临时变量也会一起消失。',
      sections: [
        section(
          'path',
          '找不到 molis-work 或 tide',
          '如果安装过本地运行环境，命令通常在 `~/.molis-work/bin/molis-work`。只有源码时，先在构建完成的仓库根目录重新设置 `work_cli`。',
          commands('work_cli="$PWD/dist/cli/main.js"', 'ls "$work_cli"'),
          '回到保存 `tide` 的上一级，执行 `pwd` 和 `ls -1` 核对文件。安装版运行 `molis-work plugin dev tide` 时，部分版本从程序目录解析相对路径。传入完整路径更可靠。',
          commands('molis-work plugin dev "$PWD/tide" --locale zh'),
          '如果看到 `plugin.host_required`，请使用 Work 本体提供的命令。独立的 `molis-work-plugin` 不能执行 `dev` 或 `install`。',
        ),
        section(
          'occupied',
          '状态目录已被占用',
          '如果看到 `host.plugin_development_directory_occupied`，检查是否把 `--state` 指向了已经有文件的目录。',
          terminal(
            'cli-occupied',
            '把源码目录 `tide` 同时用作状态目录时，CLI 会拒绝运行。',
            at([38.8, 13.4, 16.2, 13.8], [1.7, 28.2, 75.2, 13.8]),
          ),
          '保留原来的文件，给 `--state` 换一个新的空目录，或去掉这个选项重新试跑。',
        ),
        section(
          'host',
          '打包成功，安装时却提示服务不可用',
          '`actions.service_unavailable` 表示命令没能连上已登录的工作台。确认已在正确的环境里启动并登录。安装过本地服务时，也可检查状态。',
          commands('molis-work service status'),
          links(
            [
              '查看安装与启动说明',
              WORK_GITHUB + '/blob/main/docs/installation.md',
            ],
            ['返回工作台手册', '#work'],
          ),
        ),
      ],
    },
];
