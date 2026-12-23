'use client';

import { useState } from 'react';
import { Check, Copy, Terminal as TerminalIcon } from 'lucide-react';
import './terminal.css';

// 示例仅摘录关键字段，保留同一个插件 ID。命令由用户自行复制，网页不执行命令。
const uuid = '91b88828-522f-44b0-9571-294719a79213';
const steps = [
  {
    label: '创建',
    command: 'create tide --name "潮汐笔记"',
    note: '在新目录里生成插件模板和独立的标识。',
    result: {
      created: true,
      directory: '/Users/demo/Studio/tide',
      plugin_id: uuid,
    },
  },
  {
    label: '试跑',
    command: 'dev tide --locale zh',
    note: '配好 SDK 后，用临时目录试跑，核对语言和运行状态。',
    result: {
      locale: 'zh',
      health: { ok: true, status: 'healthy' },
      poll: { ok: true },
    },
  },
  {
    label: '打包',
    command: 'pack tide tide.json',
    note: '检查清单、文件和翻译，把插件打成一个包。',
    result: {
      packed: true,
      plugin_id: uuid,
      output: '/Users/demo/Studio/tide.json',
    },
  },
  {
    label: '安装',
    command: 'install tide.json personal',
    note: '登录并运行本地服务后，将插件装进个人空间。',
    result: { installed: { plugin_id: uuid } },
  },
] as const;

function Command({ step }: { step: (typeof steps)[number] }) {
  const [copied, setCopied] = useState<'idle' | 'done' | 'manual'>('idle');
  const command = `molis-work plugin ${step.command}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied('done');
    } catch {
      setCopied('manual');
    }
  };
  return (
    <div className="m-cli-body m-matrix-enter">
      <div className="m-cli-command">
        <code>
          <span aria-hidden="true">❯ </span>
          {command}
        </code>
        <button
          type="button"
          aria-label="复制命令"
          onClick={copy}
          title="复制命令"
        >
          {copied === 'done' ? <Check size={16} /> : <Copy size={16} />}
        </button>
      </div>
      <code className="m-cli-result">
        {'{'}
        {Object.entries(step.result).map(([key, value], index, all) => (
          <span key={key}>
            {JSON.stringify(key)}: <b>{JSON.stringify(value)}</b>
            {index + 1 < all.length ? ',' : ''}
          </span>
        ))}
        {'}'}
      </code>
      <p className="m-cli-cursor" aria-hidden="true">
        ❯ <i />
      </p>
      <output className="m-cli-feedback">
        {copied === 'done' && '命令已复制'}
        {copied === 'manual' && '请选中命令手动复制'}
      </output>
    </div>
  );
}

export function Terminal() {
  const [selected, setSelected] = useState(0);
  const current = steps[selected];
  return (
    <div className="m-cli">
      <div className="m-cli-head">
        <span className="m-matrix-traffic" aria-hidden="true">
          <i />
        </span>
        <span>
          <TerminalIcon size={14} aria-hidden="true" /> Studio — zsh
        </span>
        <small>输出节选</small>
      </div>
      <div aria-live="polite">
        <Command key={selected} step={current} />
        <p className="m-cli-note">{current.note}</p>
      </div>
      <fieldset className="m-cli-select" aria-label="插件开发命令">
        {steps.map((step, i) => (
          <button
            type="button"
            key={step.label}
            aria-pressed={selected === i}
            onClick={() => setSelected(i)}
          >
            {step.label}
          </button>
        ))}
      </fieldset>
    </div>
  );
}
