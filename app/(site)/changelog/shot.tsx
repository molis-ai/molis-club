'use client';

import { useRef, type CSSProperties } from 'react';
import { X, ZoomIn } from 'lucide-react';
import screens from '../../../content/site/handbooks/screens.json';

/** 真机截图。台上按版面裁着放，点开看完整一张，点窗外、按 Esc 或右上角关闭；没有 JavaScript 时直接打开原图 */
export function Shot({
  image,
  alt,
  hidden,
  eager,
  style,
}: {
  image: keyof typeof screens;
  alt: string;
  hidden?: boolean;
  eager?: boolean;
  style?: CSSProperties;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [width, height] = screens[image];
  const src = `/site/handbooks/${image}.webp`;
  return (
    <>
      <a
        className="cl-shot"
        href={src}
        aria-label={'看完整截图。' + alt}
        aria-hidden={hidden || undefined}
        tabIndex={hidden ? -1 : undefined}
        data-off={hidden || undefined}
        style={style}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          dialog.current?.showModal();
        }}
      >
        <img
          src={src}
          width={width}
          height={height}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
        />
        <span className="cl-tag">
          真机截图
          <ZoomIn size={13} aria-hidden />
        </span>
      </a>
      <dialog
        ref={dialog}
        className="cl-dialog"
        aria-label="完整截图"
        closedby="any"
      >
        <button
          type="button"
          aria-label="关闭"
          onClick={() => dialog.current?.close()}
        >
          <X size={18} aria-hidden />
        </button>
        <div>
          <img
            src={src}
            width={width}
            height={height}
            alt={alt}
            loading="lazy"
            decoding="async"
          />
        </div>
      </dialog>
    </>
  );
}
