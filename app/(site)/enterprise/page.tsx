import { ArrowDown, ChevronDown } from 'lucide-react';
import { pageMetadata } from '../../../lib/site';
import { enterprise } from '../../../content/site/enterprise';
import {
  enterpriseReport,
  pilotCopy,
} from '../../../content/site/enterprise-report';
import { ReviewSwitch } from '../../_site/review/comparison';
import { ENTERPRISE, PRICING, TEAM, productHref } from '../../_site/routes';
import { Btn, mediaOf, More, Phrases, Window, type Vars } from '../../_site/ui';
import { BusinessNeeds, PilotForm } from './pilot';
import { Explore } from './explore';
import { People } from './people';
import { Carry, EnterpriseForm, PickProvider, Slips } from './pick';
import { Route } from './course';
import { Stages } from './stages';
import { Vista } from './vista';
import { Why } from './why';
import { WeeklyReport } from './report';
import './enterprise.css';
import './line.css';
import './pilot.css';

const e = enterprise;

export const metadata = pageMetadata(
  e.metaTitle,
  `${e.title}${enterpriseReport.lead}`,
  ENTERPRISE,
);

// 以下六屏是旧版（/enterprise?study=current 对照用，负责人看过后删）：
// 企业合作（负责人 2026-10-15 定的六屏）：一张满幅照片开场，之后是纸面；每屏一句主句，不放「展开看全文」。
// ① 满幅照片：挂满小画的白色长廊，尽头一扇亮窗；一句标题、一行往下读的钩子。
// ② 你们卡在哪：五张纸条，每张一幅会动的小图；选一张，页面回一句「你们希望……」和建议起点。
// ③ 合作路线：开头一屏配图（一双手在做一件小工具）；四站一条线，宽屏钉住，点沿线走，「留在团队手里」的架子一件件摆满。
// ④ 做这件事的人：满幅的白墙转角，墙脚四张卡写团队的四项能力（不按人分）。⑤ 我们也在亲自探索：三栏，盖章「不是客户案例」。
// ⑥ 窗边的书桌与表单：选过的问题已经写在第一行。
// （路线之后原有一屏柱廊照片，负责人 2026-10-15 删去。）
// 首屏照片很亮，字用墨色，顶栏透明（data-tone="light"）。
//
// 默认页以两周周报、具体问题、共建范围和咨询为主线。两条 ?study= 路径保留原先的展示。
// 企业合作原主线（D1，负责人 2026-10-19 通过样张后切成默认）。旧的六屏暂留对照：
// /enterprise?study=current 是旧版，/enterprise?study=line 是带比较条的新版；不带参数时没有比较条。主线：
// 长廊 → 你们卡在哪（五张纸条只做开场，选一张只带进末尾的表单，往下读时那张纸条留在左下角；不再有「都看看」）
// → 满幅的一张图，开场第三段原句一拍一拍浮上来（vista.tsx）
// → 合作路线：四站竖排成四列、业务团队 / 一起 / Molis 横排成三条道，底下是动画演出来的产出，仍在一屏（stages.tsx）
// → 为什么我们可以：四个位置四条道、九股经历横跨它们的覆盖图（why.tsx）→ 内部探索 → 表单。
// 负责人 2026-10-19 删去：「都看看」、合作路线前那双手与 5.2 开头那句、路线后 5.4 那句与「聊聊企业合作」那一屏、墙上的示意动画。
// 首屏去掉四个服务名，路线不再有横线与编号，不说「起点」，问题与站不一一对应（原文没有这层对应）。

/** 满幅照片：铺满一屏，载入前铺平均色，极慢地推近 */
function Plate({
  name,
  alt,
  focus,
  eager = false,
}: {
  name: 'enterprise-gallery';
  alt: string;
  focus: string;
  eager?: boolean;
}) {
  const image = mediaOf(name);
  return (
    <div className="m-plate" style={{ '--avg': image.avg } as Vars}>
      <img
        src={image.src}
        srcSet={image.srcset.map(([src, w]) => `${src} ${w}w`).join(', ')}
        sizes="100vw"
        width={image.width}
        height={image.height}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        decoding="async"
        style={{ objectPosition: focus }}
      />
    </div>
  );
}

function Pilot() {
  return (
    <section className="m-pilot-open" aria-labelledby="pilot-title">
      <header>
        <h1 id="pilot-title">
          <Phrases text={e.title} />
        </h1>
        <p>
          <Phrases text={enterpriseReport.lead} />
        </p>
        <div className="m-actions">
          <Btn href={PRICING}>{pilotCopy.compare}</Btn>
          <a href="#talk" className="m-btn m-btn-line" data-dir="down">
            {e.talk.title}
            <ArrowDown aria-hidden="true" size={14} />
          </a>
        </div>
      </header>
      <div className="m-pilot-stage">
        <Plate name="enterprise-gallery" alt="" focus="50% 46%" eager />
        <WeeklyReport />
      </div>
      <div className="m-pilot-caption">
        <p>{enterpriseReport.caption}</p>
        <More href={productHref.work}>了解 Molis Work</More>
      </div>
    </section>
  );
}

function ProjectScope() {
  return (
    <section
      className="m-pilot-scope"
      id="path"
      aria-labelledby="pilot-scope-title"
    >
      <div>
        <h2 id="pilot-scope-title">{pilotCopy.project}</h2>
        <p>{pilotCopy.projectLead}</p>
        <div className="m-pilot-services">
          {Object.values(e.path.stations).map((station) => (
            <details key={station.id} id={`station-${station.id}`}>
              <summary>
                <span>{station.word}</span>
                {station.leaves.join('、')}
                <ChevronDown size={17} aria-hidden="true" />
              </summary>
              <p>{station.does}</p>
            </details>
          ))}
        </div>
        <p className="m-pilot-handover">{e.path.stages[2].paragraphs[1]}</p>
      </div>
      <div>
        <Window
          name="enterprise-vista"
          alt={e.vista.alt}
          ratio="3 / 2"
          focus={e.vista.focus}
        />
        <div className="m-pilot-team">
          <More href={TEAM}>{pilotCopy.people}</More>
          <details id="explore">
            <summary>
              {pilotCopy.research}
              <ChevronDown size={16} aria-hidden="true" />
            </summary>
            <p>{pilotCopy.researchNote}</p>
            {e.explore.rows.map((row) => (
              <div key={row.name}>
                <h3>
                  {row.name} · {row.stage}
                </h3>
                <p>
                  {row.question}
                  {row.paragraphs[1]}
                </p>
              </div>
            ))}
          </details>
        </div>
      </div>
    </section>
  );
}

export default async function EnterprisePage({
  searchParams,
}: {
  searchParams: Promise<{ study?: string }>;
}) {
  const { study } = await searchParams;
  const sample = study !== 'current';
  const review = study === 'line' || study === 'current';
  const [titleA, titleB] = e.title.split('，');

  const hero = (
    <header className="m-ent-hero" data-tone="light">
      <Plate name="enterprise-gallery" alt={e.hero.alt} focus="50% 46%" eager />
      <div className="m-ent-hero-body">
        {/* 样张（D1）：顶栏已经亮着「企业合作」，首屏不再放眉题（2026-10-22） */}
        {sample ? null : (
          <p className="m-tagline m-rise">
            <b>{e.hero.kicker}</b>
            {e.tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </p>
        )}
        <h1
          className="m-ent-title m-rise"
          style={{ '--delay': '120ms' } as Vars}
        >
          <span>{titleA}，</span>
          <span>{titleB}</span>
        </h1>
      </div>
    </header>
  );

  const where = (
    <section
      className="m-ent-where m-wrap"
      id="where"
      aria-labelledby="ent-where-title"
    >
      <header className="m-ent-where-head" data-reveal>
        <h2 className="m-ent-ask" id="ent-where-title">
          {e.hook.ask}
        </h2>
      </header>
      <Slips lean={sample} />
    </section>
  );

  const talk = (
    <section
      className="m-ent-talk m-wrap"
      id="talk"
      aria-labelledby="ent-talk-title"
    >
      <Window
        className="m-ent-talk-window"
        name="enterprise-desk"
        ratio="4 / 5"
        focus="40% 62%"
        sizes="(max-width: 900px) 100vw, 40vw"
        alt={e.talk.alt}
      />
      <div className="m-ent-talk-body">
        <header className="m-ent-talk-head" data-reveal>
          <h2 className="m-ent-talk-title" id="ent-talk-title">
            {e.talk.title}
          </h2>
          {/* 样张（D1）：标题下面是 5.3 开头那句，来聊之前知道要讲什么（2026-10-24） */}
          {sample ? (
            <p className="m-ent-talk-lead">
              <Phrases text={e.talk.lead} />
            </p>
          ) : null}
        </header>
        {review ? <EnterpriseForm /> : <PilotForm />}
      </div>
    </section>
  );

  if (!review) {
    return (
      <div className="m-ent m-pilot-page" data-study="line">
        <Pilot />
        <BusinessNeeds />
        <ProjectScope />
        {talk}
      </div>
    );
  }

  const switcher = (
    <ReviewSwitch
      label="企业合作"
      variant={sample ? 'sample' : 'current'}
      currentHref={`${ENTERPRISE}?study=current`}
      sampleHref={`${ENTERPRISE}?study=line`}
    />
  );

  if (sample)
    return (
      <div className="m-ent" data-study="line">
        <PickProvider>
          {hero}

          {/* 你们卡在哪：只做开场，选一张只带进末尾的表单 */}
          {where}

          {/* 满幅的一张图，开场第三段原句一拍一拍浮上来 */}
          <Vista />

          {/* 合作路线：四站四列、三个角色三条道，底下是产出（stages.tsx） */}
          <Stages />
          {/* 路线读完的出口：书架右下角一颗按钮去末尾的表单，不必等到页尾（2026-10-24）；
              只是一颗按钮，不占一屏（负责人 2026-10-19 删过路线后「聊聊企业合作」那一屏） */}
          <p className="m-ent-exit m-wrap">
            <a className="m-link" href="#talk" data-dir="down">
              {e.hook.go}
              <ArrowDown size={13} aria-hidden="true" />
            </a>
          </p>

          {/* 为什么我们可以（why.tsx） */}
          <Why />
          <Explore lean />
          {/* 选过的纸条：读路线、「为什么」和内部探索时留在左下角，回指表单 */}
          <Carry />
          {talk}
        </PickProvider>
        {switcher}
      </div>
    );

  return (
    <div className="m-ent">
      <PickProvider>
        {/* ① 首屏 */}
        {hero}

        {/* ② 你们卡在哪 */}
        {where}

        {/* ③ 合作路线 */}
        <section
          className="m-ent-path"
          id="path"
          aria-labelledby="ent-path-title"
        >
          {/* 路线开头单独一屏：左边那一句，右边一双手在做一件小工具 */}
          <header className="m-ent-path-head m-wrap">
            <div className="m-ent-path-copy" data-reveal>
              <p className="m-kicker">{e.path.kicker}</p>
              <h2 className="m-ent-path-line" id="ent-path-title">
                <Phrases text={e.path.line} />
              </h2>
            </div>
            <Window
              className="m-ent-path-window"
              name="enterprise-hands"
              ratio="3 / 2"
              focus="50% 45%"
              sizes="(max-width: 900px) 100vw, 56vw"
              alt={e.path.alt}
            />
          </header>
          <Route />
        </section>

        {/* ④ 做这件事的人 */}
        <People />

        {/* ⑤ 我们也在亲自探索 */}
        <Explore />

        {/* ⑥ 聊聊：窗边的书桌，表单第一行写着选过的问题 */}
        {talk}
      </PickProvider>
      {switcher}
    </div>
  );
}
