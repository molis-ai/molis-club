'use client';

import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  ChartNoAxesCombined,
  CheckCheck,
  ChevronRight,
  CircleCheck,
  ClipboardCheck,
  FileSpreadsheet,
  FileText,
  Headphones,
  Inbox,
  Landmark,
  LockKeyhole,
  Mail,
  MessagesSquare,
  MessageSquareText,
  PackagePlus,
  RotateCcw,
  Play,
  ScatterChart,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { memo, type ReactNode } from 'react';
import {
  accounts,
  examples,
  projection,
  topics,
  type Example,
} from '../../../content/site/work-desktop';
import { Papers } from './work-art';
import type { MapView } from './feedback-map';
import type { Assumptions } from './forecast';

const sources = {
  feedback: [MessagesSquare, Inbox, Headphones],
  forecast: [Landmark, FileSpreadsheet, Mail],
};

export const Brief = memo(function Brief({
  example,
  source,
  inspect,
}: {
  example: Example;
  source: number | null;
  inspect: (i: number | null) => void;
}) {
  const sample = examples[example];
  const selected = source === null ? null : sample.sources[source];
  const map = example === 'feedback';
  return (
    <div className="m-d-brief" data-open={!!selected}>
      <div className="m-d-notes">
        <div className="m-d-byline">
          <CalendarDays />4 月 20 日，周一<span>09:30</span>
        </div>
        <h3>{sample.title}</h3>
        <p>{sample.answer}</p>
        <div className="m-d-evidence">
          {sample.sources.map((item, i) => {
            const Icon = sources[example][i];
            return (
              <button
                type="button"
                key={item.file}
                aria-pressed={source === i}
                aria-label={'查看依据，' + item.title}
                onClick={() => inspect(source === i ? null : i)}
              >
                <Icon />
                <b>{item.title}</b>
                <span>{item.info}</span>
                <CircleCheck className="m-d-checked" />
                <ChevronRight />
              </button>
            );
          })}
        </div>
      </div>
      <div className="m-d-origin">
        {selected ? (
          <article className="m-d-original" key={selected.file}>
            <header>
              <FileText />
              {selected.file}
              <time>{selected.time}</time>
              <button
                type="button"
                onClick={() => inspect(null)}
                aria-label="收起依据"
              >
                <X />
              </button>
            </header>
            <blockquote>
              {selected.before}
              <mark>{selected.quote}</mark>
              {selected.after}
            </blockquote>
            <div className="m-d-insight">
              <CheckCheck />
              {map ? '已核对原始记录' : '已与台账核对'}
            </div>
          </article>
        ) : (
          <Papers map={map} />
        )}
      </div>
    </div>
  );
});

export function ToolRequest({ example }: { example: Example }) {
  const sample = examples[example];
  return (
    <div className="m-d-request">
      <div>
        <span className="m-d-byline">
          <span className="m-d-me">M</span>我的要求
        </span>
        <p data-request="">{sample.prompt}</p>
      </div>
      <div>
        <span className="m-d-byline">
          <PackagePlus />
          创作助理
        </span>
        <p>{sample.design}</p>
      </div>
    </div>
  );
}

export function Builder({
  example,
  draft,
  ready,
  installed,
  install,
  generate,
  replay,
  children,
}: {
  example: Example;
  draft: boolean;
  ready: boolean;
  installed: boolean;
  install: () => void;
  generate: () => void;
  replay: () => void;
  children: ReactNode;
}) {
  const sample = examples[example];
  const Icon = example === 'feedback' ? ScatterChart : ChartNoAxesCombined;
  return (
    <div className="m-d-builder" data-draft={draft} data-ready-tool={ready}>
      <div className="m-d-tool-top">
        <h3>
          <Icon />
          {sample.tool}
        </h3>
        <span>
          {draft
            ? '设计草稿'
            : installed
              ? sample.reuse
              : ready
                ? '安装后，下次可以接着用'
                : '沙箱预览'}
        </span>
        <div className="m-d-tool-actions">
          {draft ? (
            <button className="m-d-install" type="button" onClick={generate}>
              <Play />
              生成预览
            </button>
          ) : (
            <>
              <button
                type="button"
                className="m-d-replay"
                title="重看生成过程"
                aria-label="重看生成过程"
                onClick={replay}
              >
                <RotateCcw />
              </button>
              {installed ? (
                <output className="m-d-installed">
                  <CircleCheck />
                  已安装到项目
                </output>
              ) : (
                <button type="button" className="m-d-install" onClick={install}>
                  <PackagePlus />
                  安装到项目
                </button>
              )}
            </>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}

export function planFor(example: Example, view: MapView, terms: Assumptions) {
  const item = topics[view.topic];
  const n = view.returning ? item.returning : item.count;
  const group = view.returning ? '老客户' : '客户';
  const { total, verdict, due } = projection(terms.rate, terms.early);
  const feedback = example === 'feedback';
  const summary = feedback
    ? n +
      ' 条' +
      group +
      '反馈提到「' +
      item.name +
      '」。建议' +
      item.task +
      '。'
    : '已到账 68 万。按本月余款到账 ' +
      terms.rate +
      '%' +
      (terms.early ? '，下月提前到账 ' + terms.early + ' 万' : '') +
      ' 计算，月底预计 ' +
      total +
      ' 万，' +
      verdict +
      '。';
  const unconfirmed = Math.max(0, due - accounts.confirmed) + terms.early;
  const safe = feedback
    ? '已隐去姓名和联系方式'
    : unconfirmed
      ? '其中 ' + unconfirmed + ' 万待确认，未计入实收'
      : '预测金额未计入实收';
  return {
    prefix: feedback ? '优先处理「' : '本月预计回款 ',
    finding: feedback ? item.name : total + ' 万',
    suffix: feedback ? '」' : '',
    basis: feedback
      ? group + '反馈 · ' + n + ' 条'
      : '已收 68 万 · 预计再收 ' + (due + terms.early) + ' 万',
    safe,
    rows: [
      {
        icon: feedback ? ClipboardCheck : FileText,
        title: feedback ? '创建跟进任务' : '更新经营周报',
        target: feedback ? '客户体验 · 项目清单' : '经营周会 · 4 月周报',
        detail: feedback
          ? n +
            ' 条' +
            group +
            '反馈提到这个问题。' +
            item.task +
            '，下周一复盘。'
          : summary,
        note: feedback
          ? '仅项目成员可见，可撤回'
          : '只更新预测栏，保留原始台账',
      },
      {
        icon: Users,
        title: '同步给项目组',
        target: '项目群 · 8 位成员',
        detail: summary,
        note: '仅内部成员可见',
      },
      {
        icon: feedback ? MessageSquareText : Mail,
        title: feedback ? '回复客户' : '发送付款提醒',
        target: feedback ? '客户服务群 · 外部群聊' : '客户财务 · 1 封邮件',
        detail: feedback
          ? '关于您提到的「' +
            item.name +
            '」问题，我们已记录。感谢反馈，有进展会及时同步给您。'
          : terms.early
            ? '您好，本月剩余 16 万的付款有进展吗？下月的款项能否提前支付 ' +
              terms.early +
              ' 万？'
            : '您好，请帮忙确认本月剩余 16 万的付款安排，方便我们更新回款计划。谢谢。',
        note: '对外发送，发出后无法撤回',
      },
    ],
  };
}

export function Review({
  plan,
  mask,
  toggle,
  focus,
  inspect,
  done,
}: {
  plan: ReturnType<typeof planFor>;
  mask: number;
  toggle: (i: number) => void;
  focus: number;
  inspect: (i: number) => void;
  done: boolean;
}) {
  const item = plan.rows[focus];
  const allowed = (i: number) => Boolean(mask & (1 << i));
  return (
    <div className="m-d-review">
      <div className="m-d-checklist">
        <div className="m-d-byline">
          <ShieldCheck />
          {done ? '模拟完成' : '操作前核对'}
          <span>{plan.basis}</span>
        </div>
        <h3>
          {plan.prefix}
          <span data-decision="">{plan.finding}</span>
          {plan.suffix}
        </h3>
        {plan.rows.map(({ title, icon: Icon }, i) => (
          <div key={title} className="m-d-action" data-current={focus === i}>
            <label>
              <input
                type="checkbox"
                checked={allowed(i)}
                aria-label={title}
                disabled={done}
                onChange={() => toggle(i)}
              />
            </label>
            <button
              type="button"
              aria-label={'预览，' + title}
              aria-pressed={focus === i}
              onClick={() => inspect(i)}
            >
              <Icon />
              {title}
              <span>
                {done
                  ? allowed(i)
                    ? '已模拟执行'
                    : '已跳过'
                  : i === 2
                    ? '外部'
                    : '内部'}
              </span>
              <ChevronRight />
            </button>
          </div>
        ))}
        <p className="m-d-no-write">演示不会改动资料或发出消息。</p>
      </div>
      <article className="m-d-proof" key={focus}>
        <header>
          <item.icon />
          {item.target}
        </header>
        <p>{item.detail}</p>
        <div className="m-d-security">
          {done ? (
            <span>
              <BadgeCheck />
              {allowed(focus) ? '已模拟执行' : '未获授权，已跳过'}
            </span>
          ) : (
            <span>
              <CheckCheck />
              {plan.safe}
            </span>
          )}
          <span data-risk={focus === 2}>
            <LockKeyhole />
            {item.note}
          </span>
        </div>
        {!done && (
          <button
            type="button"
            className="m-d-follow"
            onClick={() => inspect((focus + 1) % 3)}
          >
            查看下一项
            <ArrowRight />
          </button>
        )}
      </article>
    </div>
  );
}
