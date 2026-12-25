import { useRef, useState, type ReactNode } from 'react';
import { Check, Copy, SquareTerminal, TextSelect } from 'lucide-react';
import type { Example } from '../../../content/site/handbooks/types';
import { tokens } from './shell';
import { useCopy } from './tools';

const icons = { '': Copy, done: Check, manual: TextSelect };

function CommandLine({
  line,
  taken,
  onTaken,
}: {
  line: string;
  taken: boolean;
  onTaken: () => void;
}) {
  const code = useRef<HTMLElement>(null);
  const [state, copy] = useCopy();
  const Icon = icons[state];
  const label = { '': '复制这一行', done: '已复制', manual: '请手动复制' }[
    state
  ];
  return (
    <li data-taken={taken || undefined}>
      <code ref={code}>
        {tokens(line).map(([kind, text], i) => (
          <span key={i} data-t={kind || undefined}>
            {text}
          </span>
        ))}
      </code>
      <button
        type="button"
        className="hb-copy-line"
        data-state={state || undefined}
        title={label}
        onClick={async () => {
          if (await copy(line, code.current)) onTaken();
        }}
      >
        <Icon size={15} aria-hidden />
        <span className="sr-only" aria-live="polite">
          {label}
        </span>
      </button>
    </li>
  );
}

/** 终端命令。children 是紧跟在命令后面的真实输出，接成同一块。 */
export function Terminal({
  example,
  children,
}: {
  example: Example;
  children?: ReactNode;
}) {
  const lines = example.copy.split('\n');
  const list = useRef<HTMLOListElement>(null);
  const [taken, setTaken] = useState<ReadonlySet<number>>(new Set());
  const [state, copy] = useCopy();
  const Icon = icons[state];
  return (
    <div className="hb-term">
      {lines.length > 1 && (
        <div className="hb-term-head">
          <SquareTerminal size={16} aria-hidden />
          <button
            type="button"
            className="hb-copy-all"
            data-state={state || undefined}
            aria-live="polite"
            onClick={async () => {
              if (await copy(example.copy, list.current))
                setTaken(new Set(lines.keys()));
            }}
          >
            <Icon size={14} aria-hidden />
            {{ '': '复制全部', done: '已复制', manual: '请手动复制' }[state]}
          </button>
        </div>
      )}
      <ol className="hb-lines" ref={list}>
        {lines.map((line, i) => (
          <CommandLine
            key={i}
            line={line}
            taken={taken.has(i)}
            onTaken={() => setTaken((before) => new Set(before).add(i))}
          />
        ))}
      </ol>
      {children}
    </div>
  );
}

/** 要粘贴的提问和备注，不是命令，保持浅色。 */
export function Sample({ example }: { example: Example }) {
  const text = useRef<HTMLParagraphElement>(null);
  const [state, copy] = useCopy();
  const Icon = icons[state];
  return (
    <div className="hb-sample">
      <p ref={text}>{example.copy}</p>
      <button
        type="button"
        data-state={state || undefined}
        aria-live="polite"
        onClick={() => void copy(example.copy, text.current)}
      >
        <Icon size={15} aria-hidden />
        {{ '': '复制', done: '已复制', manual: '请手动复制' }[state]}
      </button>
    </div>
  );
}
