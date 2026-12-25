'use client';

import { CornerDownLeft, Search, Undo2 } from 'lucide-react';
import { at, Plate, Say, useScene } from './kit';
import { live } from './motion';

/** 图纸上能认出来的字，位置按纸面百分比 */
const notes = [
  { text: '扶手高一点', x: 65, y: 29 },
  { text: '椅背三根横档', x: 22, y: 3 },
  { text: '坐高 43', x: 6, y: 69 },
  { text: '扶手磨圆', x: 63, y: 74 },
];

/** 三样顺手的小工具，每张卡都能当场用一下。 */
export function Cards() {
  const root = useScene(tools);
  return (
    <div className="co-cards" ref={root}>
      <section>
        <div className="co-crop" data-crop="shop">
          <Plate name="shop-dusk" />
          <div className="co-found">
            <label>
              <Search aria-hidden="true" />
              <input type="text" defaultValue="扶手" aria-label="在这份 PDF 里搜" spellCheck={false} />
              <output data-hits>2 处</output>
            </label>
            <div className="co-scanned">
              <img src={at('chair')} alt="拍下来的椅子图纸" width={400} height={500} loading="lazy" draggable={false} />
              {notes.map((n) => (
                <span key={n.text} data-note={n.text} style={{ left: `${n.x}%`, top: `${n.y}%` }}>
                  {n.text}
                </span>
              ))}
            </div>
          </div>
          <span className="mx-sample co-mark">示意</span>
        </div>
        <Say as="h3" title="图纸拍一张，字就能搜。" rest="扫描成 PDF，直接放回 Mac 桌上。" />
      </section>
      <section>
        <div className="co-crop" data-crop="town">
          <Plate name="town-day" />
          <div className="co-chat">
            <header>老周</header>
            <p>幕布六点前能到吗？</p>
            <ul data-log aria-live="polite" />
            <div className="co-type">
              <span data-draft-in />
              <i data-caret />
              <button type="button" data-enter aria-label="回车，发送" disabled>
                <CornerDownLeft aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="co-draft">
            <textarea rows={2} defaultValue="能到，沙袋我带。" aria-label="草稿" />
            <button type="button" data-fill>
              填入 Mac
            </button>
          </div>
          <span className="mx-sample co-mark">示意</span>
        </div>
        <Say as="h3" title="话先送到，发不发你来按。" rest="手机上慢慢写，填进 Mac 的输入框就停。" />
      </section>
      <section>
        <div className="co-crop" data-crop="any">
          <Plate name="any-day" />
          <div className="co-shotting">
            <header>
              截图与标注
              <button type="button" data-undo aria-label="撤销上一笔">
                <Undo2 aria-hidden="true" />
              </button>
            </header>
            <div>
              <img src={at('wide-dusk')} alt="一帧傍晚的灯塔" loading="lazy" draggable={false} />
              {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- 要当场往里画，不能是图片 */}
              <svg viewBox="0 0 340 226" role="img" aria-label="画在截图上的标注">
                <path d="M232 66C262 56 300 74 298 104C296 134 246 140 228 118C214 100 216 72 240 62" />
              </svg>
            </div>
          </div>
          <span className="mx-sample co-mark">示意</span>
        </div>
        <Say as="h3" title="冻住这一帧，圈出要改的。" rest="截图、30 秒以内的短录屏，都在小工具里。" />
      </section>
    </div>
  );
}

function tools(root: HTMLElement) {
  const act = live(root);
  const { signal } = act;

  // 搜图纸上的字
  const find = act.need<HTMLInputElement>('.co-found input');
  const hits = act.need('[data-hits]');
  const labels = act.all('[data-note]');
  const look = () => {
    const word = find.value.trim();
    let n = 0;
    for (const el of labels) {
      const text = el.dataset.note ?? '';
      const i = word ? text.indexOf(word) : -1;
      if (i < 0) {
        el.textContent = text;
        continue;
      }
      n++;
      const mark = document.createElement('mark');
      mark.textContent = word;
      el.replaceChildren(text.slice(0, i), mark, text.slice(i + word.length));
    }
    hits.textContent = word ? `${n} 处` : '';
  };
  find.addEventListener('input', look, { signal });
  look();

  // 草稿填进输入框就停，回车由人按
  const draft = act.need<HTMLTextAreaElement>('.co-draft textarea');
  const field = act.need('[data-draft-in]');
  const enter = act.need<HTMLButtonElement>('[data-enter]');
  act.click(act.need('[data-fill]'), () => {
    const text = draft.value.trim();
    if (!text) return;
    field.textContent += text;
    draft.value = '';
    enter.disabled = false;
  });
  act.click(enter, () => {
    const line = document.createElement('li');
    line.textContent = field.textContent;
    act.need('[data-log]').replaceChildren(line);
    field.textContent = '';
    enter.disabled = true;
  });

  // 在截图上画
  const pad = act.need<SVGSVGElement>('.co-shotting > div svg');
  const spot = (e: PointerEvent) => {
    const box = pad.getBoundingClientRect();
    return `${(((e.clientX - box.left) / box.width) * 340).toFixed(1)} ${(((e.clientY - box.top) / box.height) * 226).toFixed(1)}`;
  };
  pad.addEventListener('pointerdown', (e) => {
    if (e.button || !e.isPrimary) return;
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    let d = `M${spot(e)}`;
    pad.appendChild(line);
    pad.setPointerCapture(e.pointerId);
    const off = new AbortController();
    const until = AbortSignal.any([off.signal, signal]);
    pad.addEventListener('pointermove', (m) => line.setAttribute('d', (d += `L${spot(m)}`)), { signal: until });
    const up = () => {
      off.abort();
      if (!d.includes('L')) line.remove();
    };
    pad.addEventListener('pointerup', up, { signal: until });
    pad.addEventListener('pointercancel', up, { signal: until });
  }, { signal });
  act.click(act.need('[data-undo]'), () => {
    pad.lastElementChild?.remove();
  });
  root.dataset.on = '';
  return () => act.dispose();
}
