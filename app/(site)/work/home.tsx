import { saturday, sites, kept } from '../../../content/site/work-season';
import { Glyph, type GlyphName } from '../../_site/brand-icons';

const turn: readonly { icon: GlyphName; name: string; note: string }[] = [
  { icon: 'route', name: '砍哪儿', note: '六场留四场，海岸图上点一下' },
  { icon: 'send', name: '给沈岚的回信', note: '写好了，等你看过再发' },
];
const moving: readonly (readonly [string, string])[] = [
  ['报价表', '数据 Agent · 照四场重算'],
  ['方案第 7 页', '小林 · 换图'],
  ['合同付款', '老周 · 改成三期'],
  ['上会讲稿', '文案 Agent · 压到 12 分钟'],
];

/** 放映季的项目主页：等你的在最上面，其余在往前走 */
export function SeasonHome() {
  return (
    <div className="wo-home">
      <header>
        <img src="/site/work/coast/bay-day.webp" width={2200} height={920} alt="" loading="lazy" decoding="async" />
        <h3>夏日放映季</h3>
        <p>周一 10:00 上会</p>
      </header>
      <div>
        <h4>等你定</h4>
        {turn.map((item) => (
          <p key={item.name} data-turn="">
            <Glyph name={item.icon} size={15} />
            <b>{item.name}</b>
            {item.note}
          </p>
        ))}
        <h4>在往前走</h4>
        {moving.map(([name, note]) => (
          <p key={name}>
            <i />
            <b>{name}</b>
            {note}
          </p>
        ))}
      </div>
      <aside>
        <h4>场次</h4>
        {kept.map((id, i) => (
          <p key={id}>
            <time>{saturday(i)}</time>
            {sites.find((site) => site.id === id)?.name}
          </p>
        ))}
      </aside>
    </div>
  );
}
