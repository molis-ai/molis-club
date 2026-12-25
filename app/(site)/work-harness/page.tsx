import { pageMetadata } from '../../../lib/site';
import { HARNESS } from '../../_site/routes';
import { Frame } from './frame';
import { Gap } from './gap';
import { Letters } from './letters';
import { Matrix } from './matrix';
import { Pack } from './pack';
import { Slots } from './slots';
import { Tape } from './tape';
import { Tracks } from './tracks';
import './harness.css';
import './frame.css';
import './gap.css';
import './tape.css';
import './letters.css';
import './tracks.css';
import './pack.css';
import './matrix.css';
import './slots.css';

export const metadata = pageMetadata(
  'Work Harness 评测',
  '只看最后那份文件，测不出谁在返工。Molis AI 想推出 Work Harness Benchmark，为 AI 在团队中完成工作的能力建立一套评测标准。',
  HARNESS,
);

// 一篇可以亲手操作的方法说明，八屏：
// 取景框（图 1）→ 行业缺的那把尺子 → 走纸与四道刻度（图 2）→ 两种报错（图 3）
// → 两张表（图 4）→ 封存题包与复算（图 5）→ 2×2 与成本小票（图 6）→ 之后会放在这里。
// 评测体系仍在建设：全页没有跑分、排名和对比数字，所有情景都是示意。
export default function WorkHarnessPage() {
  return (
    <article className="m-wh">
      <Frame />
      <Gap />
      <Tape />
      <Letters />
      <Tracks />
      <Pack />
      <Matrix />
      <Slots />
    </article>
  );
}
