'use client';

import { useState } from 'react';
import {
  Check,
  CornerDownLeft,
  History,
  SquareTerminal,
  Trash2,
  Waves,
} from 'lucide-react';
import { ActHead } from '../../_site/matrix/title';
import { inspect, phrase, type Verdict } from './session';
import { Words } from './words';

/** 第二幕：整段就是终端。日语少一条，pack 停下来，把要改的地方说清楚。 */
export function Gate() {
  const [text, setText] = useState('');
  const [verdict, setVerdict] = useState<Verdict>(() => inspect(''));
  const [runs, setRuns] = useState(0);
  const pack = (value: string) => {
    setText(value);
    setVerdict(inspect(value));
    setRuns(runs + 1);
  };
  return (
    <section className="cl-gate" data-ok={verdict.ok}>
      <div className="m-wrap">
        <ActHead
          title="少一个词，它就不放行。"
          rest="哪个文件、哪一条、怎么改，pack 都写给你看。"
        />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            pack(text);
          }}
        >
          <div className="cl-strings">
            {(['zh', 'en'] as const).map((lang) => (
              <p key={lang}>
                <span>locales/{lang}.json</span>
                <span lang={lang}>{phrase[lang]}</span>
              </p>
            ))}
            <p data-gap={!verdict.ok}>
              <span>locales/ja.json</span>
              <span className="cl-gap">
                <input
                  aria-label="补上 main.rise 的日语译文"
                  lang="ja"
                  value={text}
                  maxLength={40}
                  spellCheck={false}
                  autoComplete="off"
                  enterKeyHint="go"
                  onChange={(e) => setText(e.target.value)}
                />
                {!verdict.ok && (
                  <button type="button" onClick={() => pack(phrase.ja)}>
                    补上译文
                  </button>
                )}
              </span>
            </p>
          </div>
          <div className="cl-run">
            <p>
              <b aria-hidden="true">❯</b> molis-work plugin pack tide tide.json
              <button type="submit" aria-label="运行 pack">
                <CornerDownLeft />
              </button>
            </p>
            <output key={runs}>
              {verdict.ok ? (
                <>
                  <span>{'{'}</span>
                  <span>
                    {'  '}&quot;packed&quot;: <em>true</em>,
                  </span>
                  <span>
                    {'  '}&quot;output&quot;: &quot;…/Studio/tide.json&quot;
                  </span>
                  <span>{'}'}</span>
                </>
              ) : (
                <>
                  <span>
                    {'{'} &quot;packed&quot;: <em>false</em>, &quot;code&quot;:
                    &quot;plugin.package_invalid&quot;,
                  </span>
                  <span>
                    {'  '}&quot;file&quot;: &quot;locales/ja.json&quot;,
                    &quot;code&quot;: &quot;{verdict.code}&quot;,
                  </span>
                  <span>
                    {'  '}&quot;reason&quot;: &quot;{verdict.reason}&quot;,
                  </span>
                  <span>
                    {'  '}&quot;fix&quot;: &quot;<strong>{verdict.fix}</strong>
                    &quot; {'}'}
                  </span>
                </>
              )}
            </output>
          </div>
        </form>
        <span className="mx-sample">示意 · 输出节选</span>
      </div>
    </section>
  );
}

/** 第三幕：动作声明里写上 mcp，再打开对外接入，AI 那边才看得见它。 */
export function Reach() {
  const [mcp, setMcp] = useState(true);
  const [open, setOpen] = useState(true);
  const seen = mcp && open;
  return (
    <section className="cl-reach m-wrap" data-seen={seen}>
      <ActHead
        title="多写一个词，AI 也能用。"
        rest="你点开看，它调用查，拿到的是同一个数。"
      />
      <p className="cl-line">
        <span>&quot;audiences&quot;: [&quot;user&quot;</span>
        <button
          type="button"
          aria-pressed={mcp}
          aria-label="对 AI 开放这个动作"
          onClick={() => setMcp(!mcp)}
        >
          , &quot;mcp&quot;
        </button>
        <span>]</span>
      </p>
      <div className="cl-pair">
        <figure aria-label="插件页面，示意">
          <figcaption>
            <Waves aria-hidden="true" />
            潮汐笔记
          </figcaption>
          <strong>18:52</strong>
          <p>周六满潮，2.8 米</p>
        </figure>
        <figure aria-label="Claude Code 会话，示意">
          <figcaption>
            <SquareTerminal aria-hidden="true" />
            Claude Code
            <label>
              对外接入
              <input
                type="checkbox"
                role="switch"
                checked={open}
                aria-checked={open}
                onChange={(e) => setOpen(e.target.checked)}
              />
              <i aria-hidden="true" />
            </label>
          </figcaption>
          <div className="cl-chat" aria-live="polite">
            <p>
              <b aria-hidden="true">›</b> 周六几点满潮？
            </p>
            {seen ? (
              <div key="yes">
                <p className="cl-call">
                  molis_work_v1_action_….tide.high
                  <span>{'{"time":"18:52","metres":2.8}'}</span>
                </p>
                <p>
                  周六 <strong>18:52</strong> 满潮，2.8 米。
                </p>
              </div>
            ) : (
              <div key="no">
                <p className="cl-call" data-off>
                  {mcp ? '这个空间没有开放对外接入' : '工具列表里没有潮汐动作'}
                </p>
                <p>我这边查不到潮位。</p>
              </div>
            )}
          </div>
        </figure>
      </div>
      <span className="mx-sample">示意</span>
    </section>
  );
}

const works = [
  '确认西岸灯塔的场地',
  '印好二十份放映单',
  '查周六傍晚几点涨潮',
  '约好投影师傅',
];
const TO = '~/Backups/saturday';
type Step = 'saved' | 'restored';

/** 第四幕：命令本身就是按钮。存一份，随手删掉几件，再换回来。 */
export function Keep() {
  // 一打开就已经存过一份，也已经少了一件事。
  const [step, setStep] = useState<Step>('saved');
  const [list, setList] = useState(works.filter((_, i) => i !== 1));
  const [kept, setKept] = useState<string[]>(works);
  const [out, setOut] = useState<string[]>(works);
  const snapshot = () => {
    setKept(list);
    setStep('saved');
  };
  const restore = () => {
    setOut(list);
    setList(kept);
    setStep('restored');
  };
  const sheet = (items: string[], live: boolean) => (
    <>
      <strong>夏日放映</strong>
      <ul>
        {works.map((work) => (
          <li key={work} data-gone={!items.includes(work)}>
            <span>{work}</span>
            {live && (
              <button
                type="button"
                aria-label={'删掉「' + work + '」'}
                disabled={!items.includes(work)}
                onClick={() => setList(list.filter((x) => x !== work))}
              >
                <Trash2 />
              </button>
            )}
          </li>
        ))}
      </ul>
    </>
  );
  return (
    <section className="cl-keep">
      <div className="m-wrap">
        <ActHead
          title="给工作台留一份底。"
          rest="放心试新插件，试坏了，整个换回来。"
        />
        <div className="cl-keep-body">
          <div className="cl-cmds">
            <p>
              <span>
                <b aria-hidden="true">❯</b> molis-work service status
              </span>
              <output>常驻服务正在运行，页面可以访问。</output>
            </p>
            <p>
              <button type="button" onClick={snapshot}>
                <b aria-hidden="true">❯</b>{' '}
                <Words text={`molis-work home snapshot --to ${TO}`} />
                <CornerDownLeft aria-hidden="true" />
              </button>
              <output>快照已保存。解密密钥与浏览器登录状态留在本机。</output>
            </p>
            <p>
              <button type="button" onClick={restore}>
                <b aria-hidden="true">❯</b>{' '}
                <Words
                  text={`molis-work service stop && molis-work home restore --from ${TO}`}
                />
                <CornerDownLeft aria-hidden="true" />
              </button>
              <output>
                {step === 'restored' &&
                  '已换回快照时的样子。换下来的原内容还留在 Home 里。'}
              </output>
            </p>
          </div>
          <div className="cl-stack" data-step={step}>
            <div className="cl-card cl-card-back" aria-hidden="true">
              <span>
                <History />
                {step === 'restored' ? '换下来的原内容' : '快照 · saturday'}
              </span>
              {sheet(step === 'restored' ? out : kept, false)}
            </div>
            <div className="cl-card">
              <span>
                <Check aria-hidden="true" />
                工作台
              </span>
              {sheet(list, true)}
            </div>
          </div>
        </div>
        <span className="mx-sample">示意</span>
      </div>
    </section>
  );
}
