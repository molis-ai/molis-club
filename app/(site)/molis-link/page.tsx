import { matrix } from '../../../content/site/matrix';
import { matrixMetadata } from '../../_site/matrix/title';
import { Btn, More, Phrases } from '../../_site/ui';
import { Any } from './any';
import { Cards } from './cards';
import { Coastline } from './coastline';
import { Crossing } from './crossing';
import { Desks } from './desks';
import { Hero } from './hero';
import { Say } from './kit';
import { Light } from './light';
import { Pass } from './pass';
import { Rest } from './rest';
import { Trial } from './trial';
import { Two } from './two';
import { Visit } from './visit';
import './coast.css';
import './scenes.css';

export const metadata = matrixMetadata('link');

export default function LinkPage() {
  const { name, line, lead, primary, secondary, more, plate, close } =
    matrix.link;
  return (
    <article className="co-page">
      <section className="co-wrap co-first">
        <header>
          <div>
            <h1 className="co-say">
              <span lang="en">{name}</span>{' '}
              <span>
                <Phrases text={line} />
              </span>
            </h1>
            <p>{lead}</p>
          </div>
          <span className="mx-actions">
            <Btn href={primary[1]} external>
              {primary[0]}
            </Btn>
            <Btn href={secondary[1]} external line>
              {secondary[0]}
            </Btn>
          </span>
        </header>
        <Hero />
      </section>
      <section className="co-wrap co-act">
        <Say
          title="手边是什么，就用什么。"
          rest="手机、iPad、另一台电脑，打开浏览器，接着刚才那一行。"
        />
        <Any />
      </section>
      <section className="co-wrap co-act">
        <Say
          title="文件扔过去就到，半空按住就停。"
          rest="在手机和 Mac 之间直接走，松手接着传，不用从头来。"
        />
        <Pass />
      </section>
      <section className="co-wrap co-act">
        <Say
          title="从 Wi-Fi 换到 5G，点一下，画面不断。"
          rest="新的一路先有了画面，旧的才放手。没来得及点，就停在上一帧，接上再走。"
        />
        <Crossing />
        <p className="co-aside">
          有的网络不让两台设备直连。那时它会直说连不上，不走服务器中转。
        </p>
      </section>
      <section className="co-wrap co-act">
        <Say
          title="公司一台，家里一台，推过去就换。"
          rest="窗口都在你上次离开的地方。"
        />
        <Two />
      </section>
      <section className="co-wrap co-act">
        <Say
          title="发一个链接，请人来看一眼。"
          rest="四位数对上，你点头，对方才看得见。默认只能看，动不了。"
        />
        <Visit />
      </section>
      <section className="co-wrap co-act">
        <Cards />
      </section>
      <section className="co-wrap co-act">
        <Desks />
      </section>
      <section className="co-wrap co-act">
        <Say
          title="两家公司对时间，只露能定的那一格。"
          rest="光从两边都空着的钟点穿过来，别的安排谁也看不见。"
        />
        <Light />
      </section>
      <section className="co-wrap co-act">
        <Trial />
      </section>
      <section className="co-wrap co-act">
        <Rest />
      </section>
      <footer className="co-end">
        <dl className="co-wrap co-facts">
          {plate.map(([term, ...lines]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>
                {lines.map((text) => (
                  <span key={text}>{text}</span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
        <div className="co-wrap co-last">
          <h2>
            <Phrases text={close.join('')} />
          </h2>
          <span className="mx-actions">
            <Btn href={primary[1]} external>
              {primary[0]}
            </Btn>
            <More href={more[1]} external>
              {more[0]}
            </More>
          </span>
          <p>只装 Mac 这一端。手机上不用装，扫码打开网页就行。</p>
        </div>
        <Coastline />
      </footer>
    </article>
  );
}
