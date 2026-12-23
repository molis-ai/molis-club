'use client';

import { ArrowLeft, ArrowRight, Fingerprint, Plus } from 'lucide-react';
import { memo, type CSSProperties } from 'react';
import {
  examples,
  feedbackCount,
  feedbackOrigin,
  feedbackSource,
  topics,
} from '../../../content/site/work-desktop';
import type { Vars } from '../../_site/ui';
import { ToolRequest } from './work-scenes';

export type MapView = { returning: boolean; topic: number; point: number };
export function overview(returning: boolean): MapView {
  return { returning, topic: returning ? 1 : 0, point: 0 };
}

// 两个布局用同一批点。老客户居内，切换样本时其余点向外退去。
const places = [
  [
    [108, 161],
    [369, 184],
    [542, 79],
    [259, 64],
    [536, 222],
  ],
  [
    [105, 192],
    [319, 137],
    [518, 84],
    [136, 57],
    [489, 222],
  ],
];
const polar = (angle: number, radius: number, seed: number) => {
  const r =
    radius *
    (1 +
      0.08 * Math.cos(angle * 3 + seed) +
      0.045 * Math.sin(angle * 5 - seed));
  return [Math.cos(angle) * r * 1.12, Math.sin(angle) * r * 0.9];
};
function contour(r: number, seed: number) {
  return (
    Array.from({ length: 100 }, (_, i) => {
      const [x, y] = polar((2 * Math.PI * i) / 100, r, seed);
      return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }).join('') + 'Z'
  );
}

const contours = topics.map((_, id) =>
  [1.19, 1.08, 0.96, 0.78, 0.59].map((scale) => contour(80 * scale, id * 4)),
);

function Cloud({
  id,
  draft,
  selection,
  choose,
}: {
  id: number;
  draft: boolean;
  selection: MapView;
  choose: (value: MapView) => void;
}) {
  const { returning, topic, point } = selection;
  const entry = topics[id];
  const selected = id === topic;
  const count = returning ? entry.returning : entry.count;
  const [x, y] = places[Number(returning)][id];
  const step = returning ? 11.1 : 8.35;
  const radius = Math.sqrt(count) * step;
  const activate = (i: number) => choose({ returning, topic: id, point: i });
  return (
    <g
      tabIndex={draft ? -1 : 0}
      aria-hidden={draft}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- SVG 点簇可用键盘逐个选择，g 中不能嵌 HTML 控件。
      role="button"
      aria-label={entry.name + '，' + count + ' 条，查看原话'}
      aria-pressed={selected}
      className="m-d-cloud"
      style={{
        color: entry.color,
        transform: 'translate(' + x + 'px,' + y + 'px)',
      }}
      onClick={(event) => {
        const index = (event.target as SVGElement).getAttribute('data-index');
        activate(index === null ? 0 : Number(index));
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate(0);
        }
      }}
    >
      <defs>
        <radialGradient id={'work-density-' + id}>
          <stop stopColor={entry.color} stopOpacity={selected ? 0.3 : 0.16} />
          <stop offset="1" stopColor={entry.color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <g
        className="m-d-island"
        style={{ transform: 'scale(' + radius / 80 + ')' }}
      >
        <ellipse
          rx={120}
          ry={100}
          fill={'url(#work-density-' + id + ')'}
          pointerEvents="none"
        />
        {contours[id].map((path, i) => (
          <path
            key={i}
            d={path}
            fill="currentColor"
            fillOpacity={i === 0 ? 0.035 : 0.02}
            stroke="currentColor"
            strokeOpacity={selected ? 0.23 : 0.115}
            strokeWidth={i === 0 && selected ? 1.35 : 0.85}
          />
        ))}
      </g>
      {Array.from({ length: entry.count }, (_, i) => {
        const angle = i * 2.39996 + id;
        const gone = !draft && i >= count;
        // 一个点对应一条原话。简报按来源排，生成时同一个点移动到所属问题。
        const { group, order } = feedbackOrigin(id, i);
        const originX = 155 + (order % 32) * 14.8;
        const originY =
          44 + group * 98 + (Math.floor(order / 32) - (3 - group) / 2) * 14;
        const origin =
          'translate(' +
          (originX - x).toFixed(1) +
          'px,' +
          (originY - y).toFixed(1) +
          'px)';
        const [dx, dy] = polar(
          angle,
          gone ? radius + 8 : step * Math.sqrt(i),
          id * 4,
        );
        const chosen = !draft && selected && point === i;
        const style: Vars = {
          '--from': origin,
          transform: draft
            ? origin
            : 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)',
          opacity: gone ? 0 : 1,
          pointerEvents: gone || draft ? 'none' : 'auto',
          '--dot-order': (order % 32) * 4 + group * 43 + 'ms',
        };
        return (
          <g className="m-d-point" key={i} style={style}>
            {chosen && (
              <circle
                r={returning ? 11 : 9}
                fill="#fff"
                stroke="currentColor"
                strokeWidth={1.6}
                pointerEvents="none"
              />
            )}
            <circle
              r={
                draft
                  ? 4.1
                  : chosen
                    ? 5.7
                    : (returning ? 5 : 3.9) + (i % 4) * 0.25
              }
              fill="currentColor"
              opacity={
                chosen
                  ? 1
                  : 0.83 - (0.43 * i) / Math.max(i, count) + (i % 4) * 0.055
              }
              pointerEvents="none"
            />
            <circle data-index={i} r={returning ? 9 : 7} fill="transparent" />
          </g>
        );
      })}
      <rect
        x={-64}
        y={Math.round(radius * 0.89)}
        width={128}
        height={29}
        fill="transparent"
      />
      <text
        className="m-d-map-label"
        style={{
          transform: 'translate(0,' + Math.round(radius * 0.92 + 20) + 'px)',
        }}
        textAnchor="middle"
      >
        {entry.name}{' '}
        <tspan
          dx="2"
          fill={selected ? '#20252c' : '#575d65'}
          fontWeight={selected ? 650 : 450}
        >
          {count}
        </tspan>
      </text>
    </g>
  );
}

export const FeedbackMap = memo(function FeedbackMap({
  view,
  draft = false,
  refine,
  choose,
}: {
  view: MapView;
  draft?: boolean;
  refine?: () => void;
  choose: (v: MapView) => void;
}) {
  const { topic, returning, point } = view;
  const item = topics[topic];
  const count = returning ? item.returning : item.count;
  const record = feedbackSource(topic, point);
  const step = (by: number) =>
    choose({ ...view, point: (point + count + by) % count });
  return (
    <div
      className="m-d-tool-body m-d-feedback"
      style={{ '--topic': item.color } as CSSProperties}
    >
      <div className="m-d-map-stage">
        {draft ? (
          <div className="m-d-building-title">
            工作简报<span>286 条反馈</span>
          </div>
        ) : refine ? (
          <button type="button" className="m-d-upgrade" onClick={refine}>
            <Plus />
            增加老客户筛选
          </button>
        ) : (
          <fieldset className="m-d-filters" aria-label="按客户筛选">
            {[false, true].map((v) => (
              <button
                key={String(v)}
                type="button"
                aria-pressed={v === returning}
                onClick={() => choose(overview(v))}
              >
                {v ? '老客户' : '全部客户'} <span>{feedbackCount(v)}</span>
              </button>
            ))}
          </fieldset>
        )}
        <svg
          viewBox="0 0 650 294"
          aria-label="每个圆点对应一条客户反馈"
          className="m-d-clouds"
        >
          <g className="m-d-origin-labels" aria-hidden={!draft}>
            {examples.feedback.sources.map((item, i) => (
              <g
                key={item.title}
                transform={'translate(0 ' + (44 + i * 98) + ')'}
              >
                <text x={5} y={-4}>
                  {item.title}
                </text>
                <text x={5} y={19}>
                  {item.info}
                </text>
                <path d="M124 -25V25" stroke="#dfe4e9" strokeWidth="1.5" />
              </g>
            ))}
          </g>
          {topics.map((t, id) => (
            <Cloud
              key={t.name}
              id={id}
              draft={draft}
              selection={view}
              choose={choose}
            />
          ))}
        </svg>
      </div>
      {draft ? (
        <ToolRequest example="feedback" />
      ) : (
        <div className="m-d-topic" aria-live="polite">
          <div className="m-d-topic-head">
            <span>
              {returning ? '老客户' : '全部客户'}反馈 · 第{' '}
              {1 +
                topics.filter(
                  (t) => (returning ? t.returning : t.count) > count,
                ).length}{' '}
              位
            </span>
            <strong>
              <i />
              <span data-finding="">{item.name}</span>
              <small>{count} 条</small>
            </strong>
          </div>
          <div className="m-d-cite" key={record.id}>
            <span>
              <Fingerprint aria-hidden="true" />
              {record.source} · {record.customer} #
              {String(record.id).padStart(3, '0')}
            </span>
            <q>{record.quote}</q>
          </div>
          <div className="m-d-sample-nav">
            <button
              type="button"
              aria-label="上一条原话"
              onClick={() => step(-1)}
            >
              <ArrowLeft />
            </button>
            <span>
              {point + 1} / {count}
            </span>
            <button
              type="button"
              aria-label="下一条原话"
              onClick={() => step(1)}
            >
              <ArrowRight />
            </button>
          </div>
        </div>
      )}
    </div>
  );
});
