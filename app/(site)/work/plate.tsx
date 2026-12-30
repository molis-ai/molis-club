import { plate } from '../../../content/site/work-season';
import { workHero } from '../../../content/site/work';
import { WORK_BUILD, WORK_GITHUB } from '../../../content/site/products';
import { contactHref, DOCS } from '../../_site/routes';
import { Btn, More } from '../../_site/ui';
import { ActHead } from './frame';
import { WorkLicense } from './license';

const CLI_SOURCE = `${WORK_GITHUB}/tree/main/tooling/plugin-cli`;

/** 收尾：克制大字、两个行动入口与诚实铭牌（含 CLI 开发者入口） */
export function Plate() {
  return (
    <footer className="wo-plate m-wrap">
      <div className="wo-last">
        <ActHead id="wo-close" name="close" />
        <span className="mx-actions">
          <Btn href={contactHref('work')}>{workHero.go}</Btn>
          <More href={WORK_BUILD} external>
            从源码构建
          </More>
        </span>
      </div>
      <dl>
        {plate.map(([term, line]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>
              {line}
              {term === '扩展' && (
                <span className="wo-plate-links">
                  <a href={`${DOCS}#cli`}>插件开发手册</a>
                  <a href={CLI_SOURCE} target="_blank" rel="noreferrer">
                    命令行源码
                  </a>
                </span>
              )}
            </dd>
          </div>
        ))}
        <div>
          <dt>许可</dt>
          <dd>
            <WorkLicense />
          </dd>
        </div>
      </dl>
    </footer>
  );
}
