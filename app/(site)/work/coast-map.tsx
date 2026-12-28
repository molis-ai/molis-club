import { count, saturday, sites, type SiteId } from '../../../content/site/work-season';

/** 方案里的海岸图：六个点，留下的连成一条线，砍掉的划去。给了 onPick 就能点 */
export function CoastMap({
  on,
  crossed = false,
  onPick,
}: {
  on: readonly SiteId[];
  /** 砍掉的点用修订的画法标出来；不然只是淡下去 */
  crossed?: boolean;
  onPick?: (id: SiteId) => void;
}) {
  const chosen = sites.filter((site) => on.includes(site.id));
  return (
    <svg className="wo-map" viewBox="0 0 520 250" data-crossed={crossed || undefined}>
      <title>{`${count(chosen.length)}个放映点`}</title>
      <path className="sea" d="M0 214C60 226 96 214 140 188S214 158 262 168s86 34 132 18 62-52 126-58V250H0Z" />
      <path className="shore" d="M0 214C60 226 96 214 140 188S214 158 262 168s86 34 132 18 62-52 126-58" />
      <path className="shore" d="M0 232C64 244 104 230 148 204S216 174 262 184s92 32 138 16 62-52 120-57" opacity=".4" />
      <path className="hill" d="M22 74l30-34 20 20 26-38 34 52M120 40l22-24 26 34M300 62l24-28 18 18 22-30 32 44" />
      <polyline points={chosen.map((site) => site.at.join(',')).join(' ')} />
      {sites.map((site) => {
        const index = chosen.indexOf(site);
        const [x, y] = site.at;
        return (
          <g
            key={site.id}
            data-off={index < 0 || undefined}
            {...(onPick && {
              role: 'button',
              tabIndex: 0,
              'aria-pressed': index >= 0,
              'aria-label': site.name,
              onClick: () => onPick(site.id),
              onKeyDown: (event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                onPick(site.id);
              },
            })}
          >
            <circle className="hit" cx={x} cy={y} r="26" />
            <circle cx={x} cy={y} r="8" />
            <text x={x} y={y - 16}>
              {site.name}
            </text>
            {index >= 0 && (
              <text className="day" x={x} y={y + 25}>
                {saturday(index)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
