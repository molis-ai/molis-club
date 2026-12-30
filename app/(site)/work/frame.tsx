import type { ReactNode, Ref } from 'react';
import { acts } from '../../../content/site/work-season';
import { Note, Phrases } from '../../_site/ui';

// 精简后的 /work 版式：两行标题、一幅电路河谷油画画框、框下一行克制状态或轻控制。
// 五幕依次对应同一条电路河谷的五个机位与天色（从清晨走到夜灯亮起）。

export function ActHead({
  id,
  name,
  stage,
}: {
  id: string;
  name: keyof typeof acts;
  stage?: string;
}) {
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

/** 画框下方的一行状态栏：左边进度/切换，右边一句克制说明 */
export function Foot<Id extends string>({
  items,
  active,
  onPick,
  line,
  children,
}: {
  items: readonly { id: Id; name: string }[];
  active: Id | null;
  /** 省略时不渲染成按钮，只作为安静的自动播放进度条 */
  onPick?: (id: Id) => void;
  line: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="wo-foot">
      <ol className={onPick ? undefined : 'wo-beats'}>
        {items.map((item) => (
          <li key={item.id} data-on={item.id === active || undefined}>
            {onPick ? (
              <button
                type="button"
                aria-pressed={item.id === active}
                onClick={() => onPick(item.id)}
              >
                {item.name}
              </button>
            ) : (
              <span>{item.name}</span>
            )}
          </li>
        ))}
      </ol>
      {children}
      <p aria-live="polite">{line}</p>
    </div>
  );
}
