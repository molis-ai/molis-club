import { DROPAGENT_REPO } from '../community';
import { at, links, section, shot, type Jump, type Manual } from './types';

const release = DROPAGENT_REPO + '/releases/tag/v0.2.0';
const download: Jump = ['获取 Mac 版 v0.2.0', release];
const image: Jump = [
  '下载场地回访截图',
  '/site/handbooks/work-venues.png',
  'work-venues.png',
];

export const drop: Manual = {
  sources: [
    download,
    ['此版本使用说明', DROPAGENT_REPO + '/tree/v0.2.0#readme'],
  ],
  credit: '截图取自 v0.2.0 的原生工作台。内置 PDF 与场地回访截图仅作示意。',
  lessons: [
    {
      id: 'drop-agent',
      group: '开始使用',
      label: '提取第一份 PDF',
      title: '把一份 PDF 变成可以编辑的文字',
      lead: '先用内置示例做一遍。完成后，你会拿到一份叫 `pdf.md` 的新文件，原始 PDF 还在。文字提取在 Mac 本机完成，不用安装 Agent。',
      actions: [download],
      sections: [
        section(
          'install',
          '从菜单栏打开工作台',
          '这个版本需要 Apple 芯片的 Mac 和 macOS 14 或更新系统。在发布页下载 `DropAgent-v0.2.0-macos-arm64.zip`，解压后把 `DropAgent.app` 拖进「应用程序」再打开。',
          '点菜单栏的 DropAgent 图标。看到「放入材料，生成新文件」后，点「试用示例 PDF」。已经跳过引导，可以从「设置」里的「使用指南」再试一次。',
          shot(
            'drop-begin',
            '第一次打开工作台时，示例 PDF 的入口就在「选择文件」旁边。',
            at([22.9, 40.3, 11.8, 9.3]),
          ),
          links(['系统提示无法打开？', '#drop-agent-help-open']),
        ),
        section(
          'choose',
          '选中 PDF，点「提取文字」',
          '在左侧「材料」里找到 `DropAgent Sample.pdf`，确认右边预览的就是它。点底部的「提取文字…」。',
          shot(
            'drop-action',
            '看到「示例已添加」后，从这一行的右侧进入确认步骤。',
            at([79.1, 36, 13.4, 52]),
          ),
        ),
        section(
          'confirm',
          '看清处理范围再开始',
          '检查标题是「提取 PDF 文字」，读取 1 份材料副本，写入仅限任务目录，网络为关。确认后点「开始提取」。',
          shot(
            'drop-confirm',
            '确认面板写明会生成 `pdf.md`。选错文件时，点「返回」重新选。',
            at([1.4, 20, 11, 13.4], [13, 71.8, 6.7, 20.6]),
          ),
        ),
        section(
          'result',
          '核对并拿走新文件',
          '在左侧「生成结果」里点 `pdf.md`。右侧应当能读到「周五工作备忘」和「客户反馈」。点「对照原文」可以把 PDF 和文字放在一起检查。',
          shot(
            'drop-result',
            '左侧保留了原始 PDF 和新生成的 `pdf.md`。右上角可以复制文件或把它用作材料。',
            at([3.7, 23.3, 17.4, 25.9]),
            at([77.9, 14.6, 17.9, 7.8]),
          ),
          '从「生成结果」把 `pdf.md` 拖到 Finder 中的文件夹，或点「复制文件」，到目标文件夹按 ⌘V。打开保存的文件检查文字，然后回到工作台点「完成引导」。',
        ),
      ],
    },
    {
      id: 'drop-agent-ocr',
      group: '开始使用',
      label: '识别图片里的文字',
      title: '从截图里提取场地名单',
      lead: '这张练习图来自 Molis Work 里的场地回访记录。用图片识字生成 `ocr.md`，再对照原图检查场地名称和人数。',
      actions: [image],
      sections: [
        section(
          'input',
          '把图片拖到材料区',
          '下载练习图 `work-venues.png`，打开工作台，拖进左侧「材料」。也可以点左上角「＋」选择本机图片。点图片名称，检查右侧的预览。',
          shot(
            'drop-image',
            '确认预览标题是「春季展览 · 场地回访」。只有选中了图片，才会出现相应的文字提取动作。',
            at([34, 34.8, 18.4, 7.4]),
            at([34.2, 85.2, 7.8, 6.6]),
          ),
        ),
        section(
          'language',
          '选择识别语言',
          '点底部「提取文字」。这张图以中文为主，可以保留「中英」。确认只读取这一份副本，点「开始提取」。',
          shot(
            'drop-image-check',
            '图片提取的结果叫 `ocr.md`。语言可选「中英」「中文」或 English。',
            at([1.5, 17.4, 11.4, 11.4], [1.5, 39.2, 19.2, 20.2]),
          ),
        ),
        section(
          'compare',
          '对照原图检查结果',
          '在「生成结果」里点 `ocr.md`，再点「对照原文」。先核对五个场地的名字，再核对容量、日期和否定词。',
          shot(
            'drop-compare',
            '左边是原始截图，右边是本次实际识别出的文字。',
            at([22.4, 33.3, 35.2, 44.6]),
            at([59.9, 33.1, 35.6, 24.6]),
          ),
          '这次识别在「松林书屋」后多出了「（待确认）」。原图只说它在工作日开放。你的结果可能不同，交给别人之前请按原图校对。',
          '需要修正时，先把 `ocr.md` 拖到自己的文件夹，再用文本编辑器打开副本。',
        ),
      ],
    },
    {
      id: 'drop-agent-files',
      group: '接着做',
      label: '换材料和复用结果',
      title: '拿自己的文件继续做',
      lead: '工作台左侧分成材料、生成结果和剪贴板历史。先看清自己选中了哪一项，再决定要预览、处理还是拿走。',
      sections: [
        section(
          'add',
          '加入一份自己的材料',
          '把一份可选中文字的 PDF 拖到面板里。文件会出现在「材料」，此时还没有开始处理。点左侧名称，在右侧确认内容，再点「提取文字」。',
          '如果用的是「剪贴板历史」，点一条记录只会预览。先把要用的内容加入材料，再选动作。',
        ),
        section(
          'reuse',
          '把上次的结果用作材料',
          '点「生成结果」里的 `pdf.md`，再点右上角「用作材料」。左侧的「材料」里会多一份 `pdf.md`，上次的结果仍然保留。',
          shot(
            'drop-reuse',
            '上方的 `pdf.md` 是下一步的输入，下方的 `pdf.md` 仍是上一次的结果。',
            at([3.7, 28.1, 17.4, 6.4], [3.7, 48.5, 17.4, 6.4]),
          ),
        ),
        section(
          'agent',
          '需要总结或翻译时',
          '先在本机装好支持这类动作的终端 Agent，确认它能独立运行并已登录。回到工作台，在右上角选择对应的 Agent，选中材料后再点「总结」或「翻译」。',
          '确认面板会列出读取范围、写入位置、网络和隔离方式。只有这些条件符合你的要求才开始。若显示 Safe Copy，工具仍可能访问任务目录以外的位置。',
          '要得到文件，请从材料下方选择处理动作。点「对话」打开的是终端会话。',
        ),
      ],
    },
    {
      id: 'drop-agent-help',
      group: '常见问题',
      label: '打不开或提取不到文字',
      title: '从文件类型和所选动作排查',
      lead: '先用内置示例验证本机提取能否完成。示例能生成 `pdf.md`，再回到自己的文件排查。',
      sections: [
        section(
          'open',
          'macOS 提示无法打开',
          '先核对芯片、系统版本和下载来源。v0.2.0 是 Apple 芯片版本，使用临时签名，尚未经过 Apple 公证。无法确认来源时请停止安装。',
          links(
            ['核对原始发布页', release],
            ['查看 Apple 的安全提示', 'https://support.apple.com/zh-cn/102445'],
          ),
        ),
        section(
          'scan',
          '扫描件 PDF 没有文字',
          '用「预览」打开 PDF，试着选中一句话。如果整页都是图片，直接提取 PDF 文本层就拿不到正文。把需要的页面存成清晰图片，用图片文字提取，再逐页核对。',
          links(['练习图片识字', '#drop-agent-ocr']),
        ),
        section(
          'disabled',
          '动作是灰色的',
          '先点左侧「材料」里的单个 PDF 或图片。只选中剪贴板记录或生成结果时，先加入材料。文字提取无需辅助功能权限，也不需要终端 Agent。',
          '总结、翻译等动作需要支持后台执行的终端 Agent。能打开终端会话，不一定能执行这些动作。',
          links(['选择终端 Agent', '#drop-agent-files-agent']),
        ),
      ],
    },
  ],
};
