import { ArrowDown } from 'lucide-react';
import { pageMetadata } from '../../../lib/site';
import { enterprise } from '../../../content/site/enterprise';
import { ENTERPRISE, PRICING } from '../../_site/routes';
import { Btn, Note } from '../../_site/ui';
import { Board } from './board';
import { Command } from './command';
import { Desk } from './desk';
import { Dusk } from './dusk';
import { Morning } from './morning';
import { NightForm, NightSky } from './night';
import { Noon } from './noon';
import { Opening } from './parts';
import { ScreenDefs } from './room';
import './enterprise.css';
import './bench.css';

const e = enterprise;

export const metadata = pageMetadata(e.metaTitle, e.description, ENTERPRISE);

// Molis Work 团队与企业版：退后看一间院子里的工作室，从清晨到夜里，每屏讲一个核心亮点，也说清过去这要靠哪些人手。
// ① 清晨 五个人二十五个 Agent ② 上午 指挥室，二十四条线 ③ 中午 交接 ④ 下午 做法 ⑤ 下午 接系统、照自己的流程
// ⑥ 傍晚 谁能看、谁来批、谁做的 ⑦ 夜里 报名共创试点。
// 故事接着 /work 的「秋季礼盒上市」，工作台外壳也是同一份；个人怎么用在 /work 讲，这里只讲一支队伍。
// 底图由程序画（specs/enterprise-rebuild/painter/）；没有 JS、减少动态时每屏停在落定的样子。

export default function EnterprisePage() {
  return (
    <div className="en">
      <ScreenDefs />
      <section aria-labelledby="en-morning">
        <Opening
          id="en-morning"
          as="h1"
          title={e.morning.title}
          line={e.morning.line}
        >
          <div className="en-cta">
            <Note>{e.morning.stage}</Note>
            <a href="#talk" className="m-btn" data-dir="down">
              {e.apply}
              <ArrowDown aria-hidden="true" size={14} />
            </a>
            <Btn href={PRICING} line>
              {e.compare}
            </Btn>
          </div>
        </Opening>
        <Morning />
      </section>

      <section aria-labelledby="en-command">
        <Opening
          id="en-command"
          title={e.command.title}
          line={e.command.line}
        />
        <Command />
        <dl className="en-bounds">
          {e.command.seats.map(([who, line]) => (
            <div key={who}>
              <dt>{who}</dt>
              <dd>{line}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="en-noon">
        <Opening id="en-noon" title={e.noon.title} line={e.noon.line}>
          <Note>{e.noon.stage}</Note>
        </Opening>
        <Noon />
      </section>

      <section aria-labelledby="en-board">
        <Opening id="en-board" title={e.board.title} line={e.board.line} />
        <Board />
      </section>

      <section aria-labelledby="en-desk">
        <Opening id="en-desk" title={e.desk.title} line={e.desk.line} />
        <Desk />
      </section>

      <section aria-labelledby="en-dusk">
        <Opening id="en-dusk" title={e.dusk.title} line={e.dusk.line} />
        <Dusk />
      </section>

      <section
        className="en-night"
        id="talk"
        aria-labelledby="en-night"
        data-tone="film"
      >
        <NightSky />
        <div className="en-close">
          <div>
            <h2 id="en-night">{e.night.title}</h2>
            <p>{e.night.line}</p>
            <p>{e.night.logos}</p>
          </div>
          <NightForm />
          <ol>
            {e.night.steps.map(([name, line]) => (
              <li key={name}>
                <b>{name}</b>
                {line}
              </li>
            ))}
          </ol>
          <p className="en-honest">{e.night.honest}</p>
        </div>
      </section>
    </div>
  );
}
