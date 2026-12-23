'use client';

import { useState, type ReactNode } from 'react';
import {
  AlignLeft,
  ExternalLink,
  FileText,
  Folder,
  Image as Picture,
  Link,
  Plus,
  SquareCheck,
} from 'lucide-react';
import './capture.css';

const intake = [
  {
    label: '当前网页',
    key: 'W',
    title: '把网页连同出处带走。',
    text: '在 Safari、Chrome 或 Edge 前台抓取当前页，链接、正文和窗口截图放在一起。拖出时，它们装在同一个文件夹里。',
    caveat: '需要相应的系统权限。遇到登录限制，可能只拿到链接。',
  },
  {
    label: '选中文件',
    key: 'A',
    title: '文件不必先搬到一起。',
    text: '在桌面或访达里选中几份文件，一起加入。也可以直接把文件拖到菜单栏图标，或拖进打开的面板。',
    caveat: '原件留在原处，架子上放的是副本。',
  },
  {
    label: '剪贴板',
    key: 'D',
    title: '刚才复制的那句，还在。',
    text: '打开面板，在剪贴板历史里点一下，只预览那条文字。决定用它，再加入材料。',
    caveat: '⌘ V 粘贴的是当前剪贴板。复制本地文件时，文件会直接上架。',
  },
];
export function Capture({ picture }: { picture: ReactNode }) {
  const [mode, setMode] = useState(0);
  const item = intake[mode];
  return (
    <section className="m-pocket-section m-pocket-spread m-da-intake">
      <figure
        className="m-instrument m-pocket-plate m-da-keyboard"
        aria-label="从不同应用收集材料示意"
      >
        <div className="m-da-objects m-matrix-enter" key={mode}>
          {mode === 0 ? (
            <>
              <article>
                <span>
                  <Link size={13} /> 在野 · 观影指南
                </span>
                {picture}
                <b>沿着海岸走到灯塔</b>
              </article>
              <div className="m-da-object-files">
                <strong>
                  <Folder />
                  观影指南
                </strong>
                <span>
                  <ExternalLink />
                  网页链接
                </span>
                <span>
                  <FileText />
                  page.md
                </span>
                <span>
                  <Picture />
                  窗口截图
                </span>
              </div>
            </>
          ) : mode === 1 ? (
            <>
              <article>
                <span>
                  <Folder size={15} />
                  访达
                </span>
                <b>
                  <SquareCheck />
                  放映单.pdf
                </b>
                <b>
                  <SquareCheck />
                  场地通知.png
                </b>
              </article>
              <div className="m-da-object-files">
                <strong>
                  <Folder />
                  材料
                </strong>
                <span>
                  <FileText />
                  放映单.pdf
                </span>
                <span>
                  <Picture />
                  场地通知.png
                </span>
              </div>
            </>
          ) : (
            <>
              <article>
                <span>
                  <AlignLeft size={15} />
                  剪贴板历史
                </span>
                <b>返程提醒</b>
                <b>观影须知</b>
              </article>
              <div className="m-da-object-files">
                <strong>返程提醒</strong>
                <p>最后一班车 21:10 从北门发车。</p>
                <span>
                  <Plus />
                  加入材料
                </span>
              </div>
            </>
          )}
        </div>
        <div className="m-da-chord" aria-label={'Control Option ' + item.key}>
          <kbd>
            ⌃<span>control</span>
          </kbd>
          <kbd>
            ⌥<span>option</span>
          </kbd>
          <kbd key={item.key}>{item.key}</kbd>
        </div>
        <figcaption>示意</figcaption>
      </figure>
      <div className="m-pocket-copy" aria-live="polite">
        <fieldset className="m-pocket-switch" aria-label="收集材料的方式">
          {intake.map(({ label }, i) => (
            <button
              key={label}
              type="button"
              aria-pressed={mode === i}
              onClick={() => setMode(i)}
            >
              {label}
            </button>
          ))}
        </fieldset>
        <h2>{item.title}</h2>
        <p>{item.text}</p>
        <p>{item.caveat}</p>
      </div>
    </section>
  );
}
