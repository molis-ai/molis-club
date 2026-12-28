import type { ReactNode, Ref } from 'react';
import { acts } from '../../../content/site/work-season';
import { Note, Phrases } from '../../_site/ui';

// 四个产品页共用的版式：两行标题，一幅画框，画框里按真实大小放窗口，下面一行是切换和一句话。
// 画是同一片海岸的不同机位和时辰，由脚本搭景、一笔一笔画成（和 Molis Link 同一套画法）。

export type Scene =
  | 'studio-day'
  | 'studio-dusk'
  | 'studio-night'
  | 'studio-morning'
  | 'bay-day'
  | 'bay-dusk'
  | 'bay-through'
  | 'town-morning';

export function Painting({ name, on = true, at }: { name: Scene; on?: boolean; at?: string }) {
  return (
    <img
      className="wo-paint"
      data-on={on || undefined}
      src={`/site/work/coast/${name}.webp`}
      width={2200}
      height={1095}
      alt=""
      loading="lazy"
      decoding="async"
      style={at ? { objectPosition: at } : undefined}
    />
  );
}

export function ActHead({ id, name, stage }: { id: string; name: keyof typeof acts; stage?: string }) {
  const [title, rest] = acts[name];
  return (
    <h2 className="mx-act" id={id + '-title'}>
      <span>
        <Phrases text={title} />
        {stage && <Note>{stage}</Note>}
      </span>{' '}
      <span>
        <Phrases text={rest} />
      </span>
    </h2>
  );
}

export function Act({
  id,
  name,
  stage,
  children,
}: {
  id: string;
  name: keyof typeof acts;
  stage?: string;
  children: ReactNode;
}) {
  return (
    <section className="wo-act m-wrap" id={id} aria-labelledby={id + '-title'}>
      <ActHead id={id} name={name} stage={stage} />
      {children}
    </section>
  );
}

export function Frame({
  className = '',
  children,
  frameRef,
  ...data
}: {
  className?: string;
  children: ReactNode;
  frameRef?: Ref<HTMLDivElement>;
  [key: `data-${string}`]: string | number | undefined;
}) {
  return (
    <div className={`wo-frame m-ws ${className}`} ref={frameRef} {...data}>
      {children}
      <span className="mx-sample">示意</span>
    </div>
  );
}

/** 画框下面那一行：左边切换，右边一句话 */
export function Foot<Id extends string>({
  items,
  active,
  onPick,
  line,
  children,
}: {
  items: readonly { id: Id; name: string }[];
  active: Id | null;
  onPick: (id: Id) => void;
  line: string;
  children?: ReactNode;
}) {
  return (
    <div className="wo-foot">
      <ol>
        {items.map((item) => (
          <li key={item.id}>
            <button type="button" aria-pressed={item.id === active} onClick={() => onPick(item.id)}>
              {item.name}
            </button>
          </li>
        ))}
      </ol>
      {children}
      <p aria-live="polite">{line}</p>
    </div>
  );
}
