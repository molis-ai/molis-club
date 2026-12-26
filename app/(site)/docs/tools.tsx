import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import { X } from 'lucide-react';

export function Overlay({
  label,
  children,
  onDismiss,
  onKeyDown,
  variant,
}: {
  label: string;
  children: ReactNode;
  onDismiss: () => void;
  onKeyDown?: (event: React.KeyboardEvent) => void;
  variant: 'find' | 'picture' | 'contents';
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    el.querySelector('input')?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={'hb-dialog hb-' + variant}
      aria-label={label}
      closedby="any"
      onKeyDown={onKeyDown}
      onClose={(e: SyntheticEvent<HTMLDialogElement>) => {
        if (!e.currentTarget.open) onDismiss();
      }}
    >
      <div className="hb-dialog-inner">{children}</div>
    </dialog>
  );
}

export function Dismiss({ close }: { close: () => void }) {
  return (
    <button
      type="button"
      className="hb-round"
      aria-label="关闭"
      onClick={close}
    >
      <X size={19} />
    </button>
  );
}

/** 复制之后 2.5 秒内是 done；浏览器不让写剪贴板时选中原文，是 manual。 */
export function useCopy() {
  const [state, setState] = useState<'' | 'done' | 'manual'>('');
  useEffect(() => {
    if (!state) return;
    const timer = window.setTimeout(() => setState(''), 2500);
    return () => window.clearTimeout(timer);
  }, [state]);
  async function copy(text: string, source: HTMLElement | null) {
    try {
      await navigator.clipboard.writeText(text);
      setState('done');
      return true;
    } catch {
      const selection = window.getSelection();
      if (selection && source) {
        selection.selectAllChildren(source);
        setState('manual');
      }
      return false;
    }
  }
  return [state, copy] as const;
}
