'use client';

import { Check, MessageSquare } from 'lucide-react';
import { still } from '../../_site/matrix/spring';
import { Plate, Say, Stage, useScene, Win } from './kit';
import { live, warm } from './motion';

const days = ['周三', '周四', '周五', '周六'];
const hours = [15, 16, 17, 18, 19, 20, 21];
/** 别的乐队已经订走的 */
const taken = new Set(['0-18', '0-19', '1-20', '1-21', '3-17', '3-18', '3-19', '2-16', '2-17']);
const others = [
  { who: '鼓手', did: '看见变绿，截图发给队友了', path: 'M150 60C110 90 128 128 128 150V172M128 172C150 190 190 178 214 120', ok: false },
  { who: '贝斯手', did: '停在这里，等确认短信', path: 'M60 70C90 110 120 130 128 150V172c2 10-4 14 2 18', ok: false },
  { who: '键盘手', did: '往下滚，找到了提交预约', path: 'M210 80C180 130 140 134 128 150V172C126 200 132 214 134 232', ok: true },
];

/** 请访客订一次排练室。绿了就以为订好的那个人，多半就是他自己。 */
export function Trial() {
  const root = useScene(book);
  return (
    <div className="co-trial" ref={root} data-step="try">
      <div className="co-says">
        <div data-when="try">
          <Say
            title="请一个人进来，只试五分钟。"
            rest="原型就跑在你的 Mac 上。对方点开链接就能用，用完就走。"
          />
        </div>
        <div data-when="look">
          <Say as="h3" title="他以为订好了，其实还差一步。" rest="绿色在设计的人眼里是「已选中」，在他眼里是「已订好」。" />
        </div>
      </div>
      <Stage mark="概念">
        <Plate name="town-blue" alt="入夜的镇子，窗都亮了" />
        <div className="co-wall">
          {others.map((o, i) => (
            <figure key={o.who} style={{ transitionDelay: `${0.12 * i + 0.25}s` }}>
              <div>
                <Mini path={o.path} ok={o.ok} />
              </div>
              <figcaption data-ok={o.ok || undefined}>
                <b>{o.who}</b>
                {o.did}
              </figcaption>
            </figure>
          ))}
          <p className="co-you">
            <b>你</b>
            <span data-mine>选好两格，就来说订好了</span>
          </p>
        </div>
        <div className="co-bubble">
          <small>
            <MessageSquare aria-hidden="true" />
            小满，排练室的负责人
          </small>
          <p data-ask>帮乐队订周五晚上七点到九点。你觉得订好了，就告诉我。</p>
          <button type="button" data-told>
            订好了
          </button>
        </div>
        <Win title="港口排练室" className="co-book" note={<em>跑在小满的 Mac 上</em>}>
          <div className="co-scroll" data-scroll>
            <div className="co-week">
              <span />
              {days.map((d) => (
                <strong key={d}>{d}</strong>
              ))}
              {hours.map((h) => (
                <Row key={h} hour={h} />
              ))}
            </div>
            <div className="co-rules">
              <strong>场地说明</strong>
              <p>鼓组、两只音箱和谱架都在屋里，琴自己带。</p>
              <p>开场前两小时以内取消，按半场收。</p>
              <p>最后一场请在 22:00 前离开，楼下住着人。</p>
              <button type="button" data-submit>
                提交预约
              </button>
            </div>
          </div>
          <div className="co-bar-new">
            <span data-count>还没有选时段</span>
            <button type="button" data-submit>
              提交预约
            </button>
          </div>
          <output className="co-got">
            <Check aria-hidden="true" />
            <strong>预约成功</strong>
            <span>编号 0719，周五 19:00 – 21:00</span>
          </output>
        </Win>
        <button type="button" className="co-pick" data-fix>
          <i aria-hidden="true" />
          <span aria-live="polite">改两处，请你再订一次</span>
        </button>
      </Stage>
    </div>
  );
}

function Row({ hour }: { hour: number }) {
  return (
    <>
      <span>{hour}:00</span>
      {days.map((d, i) => {
        const off = taken.has(`${i}-${hour}`);
        return (
          <button key={d} type="button" data-cell={`${i}-${hour}`} disabled={off} aria-pressed="false" aria-label={`${d} ${hour}:00${off ? '，已订出' : ''}`}>
            {off ? '已订出' : ''}
          </button>
        );
      })}
    </>
  );
}

/** 另外三个人走过的路，缩成一张小图 */
function Mini({ path, ok }: { path: string; ok: boolean }) {
  return (
    <svg viewBox="0 0 272 246" aria-hidden="true">
      <path fill="#fdfcfa" d="M0 0h272v246H0z" />
      <path fill="#f9f7f3" d="M0 0h272v15H0z" />
      <g fill="#dcd7cd">
        <circle cx="8" cy="7.5" r="2.1" />
        <circle cx="15" cy="7.5" r="2.1" />
        <circle cx="22" cy="7.5" r="2.1" />
      </g>
      <g fill="#6d6961" fontSize="5.6" textAnchor="middle">
        {days.map((d, c) => (
          <text key={d} x={66.5 + c * 57} y="31">
            {d}
          </text>
        ))}
        {hours.map((h, r) => (
          <text key={h} x="22" y={50 + r * 24}>
            {h}:00
          </text>
        ))}
      </g>
      <g fill="#ece8df">
        {[0, 1, 2, 3, 4, 5, 6].flatMap((r) =>
          [0, 1, 2, 3].map((c) => (
            <rect key={`${r}${c}`} x={40 + c * 57} y={38 + r * 24} width="53" height="20" rx="3" opacity={taken.has(`${c}-${15 + r}`) ? 1 : 0.5} />
          )),
        )}
      </g>
      <rect x="154" y="134" width="53" height="20" rx="3" fill="#5f9b74" />
      <rect x="154" y="158" width="53" height="20" rx="3" fill="#5f9b74" />
      {ok && <rect x="150" y="222" width="66" height="17" rx="5" fill="#24231f" />}
      <path d={path} transform="translate(52 0)" fill="none" stroke="#c8733f" strokeWidth="2" strokeLinecap="round" strokeDasharray="1 5" />
    </svg>
  );
}

function book(root: HTMLElement) {
  const act = live(root);
  const stage = act.need('.co-stage');
  const bubble = act.need('[data-ask]');
  const told = act.need<HTMLButtonElement>('[data-told]');
  const fix = act.need<HTMLButtonElement>('[data-fix]');
  const mine = act.need('[data-mine]');
  const count = act.need('[data-count]');
  const scroll = act.need('[data-scroll]');
  const cells = act.all<HTMLButtonElement>('[data-cell]');
  const second = act.need('[data-when=look] .co-say');
  const lines = Array.from(second.children) as HTMLElement[];
  type Step = 'try' | 'look' | 'again' | 'done';
  let step: Step = 'try';
  let submitted = false;
  const picked = () => cells.filter((b) => b.getAttribute('aria-pressed') === 'true');
  const right = () => {
    const now = picked().map((b) => b.dataset.cell);
    return now.length === 2 && now.includes('2-19') && now.includes('2-20');
  };

  function go(next: Step) {
    step = next;
    root.dataset.step = next;
    told.hidden = next !== 'try';
    act.need('.co-book').toggleAttribute('inert', next === 'look');
  }
  function wipe() {
    for (const b of cells) b.setAttribute('aria-pressed', 'false');
    tell();
  }
  function tell() {
    const n = picked().length;
    count.textContent = n ? `已选 ${n} 小时，尚未预约` : '还没有选时段';
  }
  cells.forEach((b) =>
    act.click(b, () => {
      b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
      tell();
    }),
  );
  function look() {
    mine.textContent = submitted ? '往下滚，找到了提交预约' : '看见变绿，就来说订好了';
    act.need('.co-you').toggleAttribute('data-ok', submitted);
    lines[0].textContent = submitted ? '你订上了，另外两个人没有。' : '你以为订好了，其实还差一步。';
    lines[1].textContent = submitted
      ? '他们看见格子变绿，就当成订好了，没人往下找「提交预约」。'
      : '绿色在设计的人眼里是「已选中」，四个人里有三个当成了「已订好」。';
    go('look');
  }
  act.click(told, () => {
    if (!submitted && !right()) {
      bubble.textContent = picked().length ? '是周五的 19:00 和 20:00 这两格。' : '先在右边选周五的 19:00 和 20:00。';
      return;
    }
    look();
  });
  act.all<HTMLButtonElement>('[data-submit]').forEach((b) =>
    act.click(b, () => {
      if (!right()) {
        count.textContent = '要的是周五 19:00 和 20:00';
        bubble.textContent = '是周五的 19:00 和 20:00 这两格。';
        return;
      }
      if (step === 'try') {
        submitted = true;
        look();
      } else if (step === 'again') {
        bubble.textContent = '收到，编号 0719。这次谁都不会弄错了。';
        go('done');
      }
    }),
  );
  act.click(fix, () => {
    if (step !== 'look') return;
    scroll.scrollTo({ top: 0, behavior: still() ? 'instant' : 'smooth' });
    wipe();
    bubble.textContent = '当场改好了：没提交之前不再是绿的，下面一直写着还差哪一步。再订一次？';
    go('again');
    // 改过的页面里，提交就在手边。
    act.later(() => cells.find((b) => b.dataset.cell === '2-19')?.focus({ preventScroll: true }), still() ? 0 : 700);
  });
  act.stage(stage, () => {});
  tell();
  go('try');
  act.near(() => warm(act.all<HTMLImageElement>('.co-plate-bg')));
  root.dataset.on = '';
  return () => act.dispose();
}
