// 3D 流动插件宇宙里的 24 座万象插件工作台（10 座专业工作台 + 14 座创意/感官/生活破圈物件，全部可点击在同款工作台壳内展开）。
import type { ReactNode } from 'react';
import { builderCase, type PluginId } from '../../../content/site/home-work';

export type PluginSkin =
  | 'obsidian'
  | 'ink'
  | 'light'
  | 'editorial'
  | 'warm'
  | 'mint'
  | 'sky'
  | 'terracotta'
  | 'twilight';

const SKIN: Partial<Record<PluginId, PluginSkin>> = {
  war: 'editorial',
  escapement: 'light',
  guard: 'obsidian',
  florist: 'editorial',
  box: 'warm',
  rain: 'light',
  review: 'editorial',
  contract: 'editorial',
  canary: 'obsidian',
  radar: 'ink',
  disc: 'light',
  press: 'warm',
  stub: 'terracotta',
  lumincode: 'obsidian',
  glass: 'sky',
  cloth: 'editorial',
  proof: 'warm',
  gridfilm: 'light',
  starweek: 'twilight',
  island: 'twilight',
  shelf: 'editorial',
  lamp: 'obsidian',
  say: 'light',
  wind: 'sky',
};

export function skinOf(id: PluginId): PluginSkin {
  return SKIN[id] ?? 'light';
}

const visuals: Record<PluginId, () => ReactNode> = {
  /* =================================================================
     专业旗舰工作台（10 座 · 稳住中景生产力心智）
     ================================================================= */

  /* 1. Nova 3.0 发布彩排台（与场景 3a 1:1 匹配：暖陶时间轴盘 + 红弧感应 + 右侧阳极发布推子） */
  war: () => (
    <div className="pw-war">
      <div className="pw-war-deck">
        <div className="pw-war-top">
          <span className="pw-war-pill">4/16 撞期感应</span>
          <em className="m-hw-num">T−09d</em>
        </div>
        <div className="pw-war-rails">
          <svg viewBox="0 0 180 68" className="pw-war-arc" aria-hidden="true">
            <path d="M134 40 Q120 26 108 56" fill="none" stroke="#cf5345" strokeWidth="1.6" strokeDasharray="3 2.5" />
            <circle cx="134" cy="40" r="2.6" fill="#2d8a64" />
            <circle cx="108" cy="56" r="2.8" fill="#cf5345" />
          </svg>
          {[
            { n: '官网', w: '50%', t: 'blue' },
            { n: '商店', w: '72%', t: 'indigo' },
            { n: '客服', w: '84%', t: 'sage' },
            { n: '邮件', w: '66%', t: 'red' },
          ].map((r) => (
            <div key={r.n} className="pw-war-r">
              <span>{r.n}</span>
              <i>
                <b data-t={r.t} style={{ width: r.w }} />
              </i>
            </div>
          ))}
        </div>
        <div className="pw-war-dots">
          {builderCase.syncCells.map((c) => (
            <span key={c.name} data-s={c.state}>
              <i />
              {c.name}
            </span>
          ))}
        </div>
      </div>
      <div className="pw-war-console">
        <b className="m-hw-num">87%</b>
        <div className="pw-war-slot">
          <span className="pw-war-knob" />
        </div>
        <small>发布闸</small>
      </div>
    </div>
  ),

  /* 2. 三层机芯 · 多 Agent 协同（灵感：escapement） */
  escapement: () => (
    <div className="pw-esc">
      <div className="pw-esc-stack" aria-hidden="true">
        <div className="pw-esc-plate is-1">
          <span>L1 · 项目记忆</span>
          <i />
        </div>
        <div className="pw-esc-plate is-2">
          <span>L2 · 4 Agents 并行轨</span>
          <b>
            <u />
            <u />
            <u />
          </b>
        </div>
        <div className="pw-esc-plate is-3">
          <span>L3 · 人类拍板闸门</span>
          <em>1 待定</em>
        </div>
      </div>
      <div className="pw-mini-foot">
        <span>8/8 上下文锁定</span>
        <b>检视层叠</b>
      </div>
    </div>
  ),

  /* 3. 代码审查与实体发版闸（灵感：guard） */
  guard: () => (
    <div className="pw-guard">
      <div className="pw-guard-diff">
        <div className="pw-guard-hd">
          <span>PR #418</span>
          <em>CI 128/128 ✓</em>
        </div>
        <div className="pw-dl is-del">- features: [&apos;offline&apos;]</div>
        <div className="pw-dl is-add">+ features: [&apos;v3.1-next&apos;]</div>
      </div>
      <div className="pw-guard-lever">
        <span className="pw-guard-cover">安全罩 · 掀开</span>
        <div className="pw-guard-rail">
          <b />
        </div>
        <em>SHIP v3.0</em>
      </div>
    </div>
  ),

  /* 4. 会开花的库存配单表（灵感：florist） */
  florist: () => (
    <div className="pw-florist">
      <div className="pw-fl-tbl">
        <div className="pw-fl-r">
          <span>晚香玉</span>
          <em className="m-hw-num">×6</em>
          <b className="m-hw-num">¥108</b>
        </div>
        <div className="pw-fl-r">
          <span>橙郁金香</span>
          <em className="m-hw-num">×8</em>
          <b className="m-hw-num">¥144</b>
        </div>
        <div className="pw-fl-r">
          <span>尤加利叶</span>
          <em className="m-hw-num">×4</em>
          <b className="m-hw-num">¥48</b>
        </div>
        <div className="pw-fl-sum">
          <span>配单合计</span>
          <b className="m-hw-num">¥300</b>
        </div>
      </div>
      <div className="pw-fl-vase" aria-hidden="true">
        <svg viewBox="0 0 96 118" fill="none">
          <path d="M48 84 C44 64 34 46 28 32" stroke="#4d7a5c" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M48 84 C49 62 50 42 52 20" stroke="#3c694d" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M48 84 C54 66 64 52 72 36" stroke="#5b8868" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="32" cy="52" rx="7" ry="3.5" transform="rotate(-32 32 52)" fill="#78a683" />
          <ellipse cx="64" cy="56" rx="7" ry="3.5" transform="rotate(28 64 56)" fill="#6b9a78" />
          <circle cx="28" cy="30" r="9" fill="#ea8a58" />
          <circle cx="28" cy="30" r="3.6" fill="#f9d29d" />
          <circle cx="52" cy="20" r="10.5" fill="#f8f2e4" stroke="#e4d6be" strokeWidth="1.2" />
          <circle cx="52" cy="20" r="3.4" fill="#e6a84c" />
          <circle cx="72" cy="35" r="8" fill="#e4b657" />
          <circle cx="72" cy="35" r="3" fill="#fff7e2" />
          <path d="M32 76 L64 76 L58 108 Q48 112 38 108 Z" fill="#efe6d8" stroke="#d5c6b0" strokeWidth="1.2" />
          <ellipse cx="48" cy="76" rx="16" ry="3.5" fill="#dfd2be" />
        </svg>
      </div>
    </div>
  ),

  /* 5. 大客户报价拆箱台（灵感：box） */
  box: () => (
    <div className="pw-box">
      <div className="pw-box-stage">
        <div className="pw-box-crate">
          <span className="is-a">私有部署 · ¥48k</span>
          <span className="is-b">定制插件 ×3 · ¥24k</span>
          <span className="is-c">驻场陪跑 · ¥18k</span>
        </div>
      </div>
      <div className="pw-mini-foot">
        <span className="m-hw-num">合计 ¥90k · 毛利 64%</span>
        <b>锁价导出</b>
      </div>
    </div>
  ),

  /* 6. 雨天座位重排剧场（灵感：rain） */
  rain: () => (
    <div className="pw-rain">
      <div className="pw-rain-hd">
        <span className="pw-rain-badge">周六 19:00 · 转入室内</span>
        <em className="m-hw-num">120 席</em>
      </div>
      <div className="pw-rain-halls">
        <div className="pw-hall">
          <small>A 厅 · 64 席</small>
          <div className="pw-seats">
            {Array.from({ length: 18 }).map((_, idx) => (
              <i key={idx} className={idx < 16 ? 'is-on' : undefined} />
            ))}
          </div>
        </div>
        <div className="pw-hall">
          <small>B 厅 · 56 席</small>
          <div className="pw-seats">
            {Array.from({ length: 18 }).map((_, idx) => (
              <i key={idx} className={idx < 14 ? 'is-on' : undefined} />
            ))}
          </div>
        </div>
      </div>
      <div className="pw-mini-foot">
        <span>已备好改期短信</span>
        <b>一键切换</b>
      </div>
    </div>
  ),

  /* 7. 设计走查像素批注台 */
  review: () => (
    <div className="pw-review">
      <div className="pw-rev-frame">
        <div className="pw-rev-bar" />
        <div className="pw-rev-block is-a" />
        <div className="pw-rev-block is-b" />
        <span className="pw-pin" style={{ left: '24%', top: '34%' }}>1</span>
        <span className="pw-pin" style={{ left: '68%', top: '58%' }}>2</span>
        <em className="pw-rev-tag">#2 边距 −4px</em>
      </div>
      <div className="pw-mini-foot">
        <span>3 待修 · 9 已关</span>
        <b>派开发修</b>
      </div>
    </div>
  ),

  /* 8. 合同条款红绿审阅台 */
  contract: () => (
    <div className="pw-contract">
      <div className="pw-ct-card">
        <div className="pw-ct-meta">
          <span>第 7.2 条 · 违约上限</span>
          <em className="is-warn">高风险</em>
        </div>
        <p className="pw-ct-del">− 乙方承担全部间接及利润损失</p>
        <p className="pw-ct-add">+ 赔偿上限不超过本年度合同总额</p>
      </div>
      <div className="pw-mini-foot">
        <span>苏禾批注 · 1 处待签</span>
        <b>通过修订</b>
      </div>
    </div>
  ),

  /* 9. 线上灰度与流量拨盘 */
  canary: () => (
    <div className="pw-canary">
      <div className="pw-dial-wrap">
        <svg viewBox="0 0 100 100" className="pw-dial-svg" aria-hidden="true">
          <circle cx="50" cy="50" r="38" fill="none" stroke="rgb(255 255 255 / 0.1)" strokeWidth="7" strokeDasharray="175 240" strokeLinecap="round" transform="rotate(140 50 50)" />
          <circle cx="50" cy="50" r="38" fill="none" stroke="#ea9260" strokeWidth="7" strokeDasharray="68 240" strokeLinecap="round" transform="rotate(140 50 50)" />
          <circle cx="50" cy="50" r="24" fill="#1b202b" stroke="rgb(255 255 255 / 0.16)" strokeWidth="1.2" />
          <line x1="50" y1="50" x2="36" y2="38" stroke="#f6c198" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
        <div className="pw-dial-val">
          <b className="m-hw-num">25%</b>
          <span>灰度中</span>
        </div>
      </div>
      <div className="pw-canary-meta">
        <span>SLA 99.98%</span>
        <em>P99 · 36ms</em>
      </div>
    </div>
  ),

  /* 10. 竞品一手资料溯源台 */
  radar: () => (
    <div className="pw-radar">
      <svg viewBox="0 0 112 96" className="pw-radar-svg" aria-hidden="true">
        <polygon points="56,12 94,38 80,82 32,82 18,38" fill="none" stroke="rgb(255 255 255 / 0.12)" />
        <polygon points="56,28 79,44 70,70 42,70 33,44" fill="none" stroke="rgb(255 255 255 / 0.08)" />
        <polygon points="56,30 82,47 70,68 44,72 34,47" fill="rgb(110 168 254 / 0.22)" stroke="#6ea8fe" strokeWidth="1.2" />
        <polygon points="56,16 90,40 76,78 36,74 24,40" fill="rgb(234 146 96 / 0.28)" stroke="#ea9260" strokeWidth="1.5" />
      </svg>
      <div className="pw-radar-cite">
        <b>18 份一手原文</b>
        <span>人机同屏编辑优势 [1]</span>
        <span>沙箱隔离零凭据泄露 [2]</span>
      </div>
    </div>
  ),

  /* =================================================================
     创意、感官与生活破圈物件（14 座 · 源自视觉实验全集）
     ================================================================= */

  /* 11. 三条音轨，一张唱片（灵感：disc） */
  disc: () => (
    <div className="pw-disc">
      <div className="pw-disc-row" aria-hidden="true">
        <span className="pw-cd is-1">
          <i />
          <em>人声</em>
        </span>
        <span className="pw-cd is-2">
          <i />
          <em>吉他</em>
        </span>
        <span className="pw-cd is-3">
          <i />
          <em>雨声</em>
        </span>
      </div>
      <svg viewBox="0 0 210 38" className="pw-wave" aria-hidden="true">
        <path
          d="M4 20 Q18 6 32 20 T60 20 T88 20 T116 20 T144 20 T172 20 T206 20"
          fill="none"
          stroke="#ea9260"
          strokeWidth="2"
        />
        <path
          d="M4 20 Q22 30 40 20 T76 20 T112 20 T148 20 T184 20 T206 20"
          fill="none"
          stroke="#5c7ec8"
          strokeWidth="1.4"
          opacity="0.7"
        />
      </svg>
      <div className="pw-mini-foot">
        <span className="m-hw-num">88 BPM · 03:24</span>
        <b>试听混音</b>
      </div>
    </div>
  ),

  /* 12. 把日落调到六点半（灵感：press） */
  press: () => (
    <div className="pw-press">
      <div className="pw-press-poster">
        <span className="pw-sun" aria-hidden="true" />
        <div className="pw-press-type">
          <small>AUTUMN SCREENING</small>
          <b>日落场 · 18:30</b>
        </div>
      </div>
      <div className="pw-press-dial">
        <span className="m-hw-num">17:00</span>
        <div className="pw-press-rail">
          <i style={{ left: '54%' }} />
        </div>
        <span className="m-hw-num">20:00</span>
      </div>
    </div>
  ),

  /* 13. 撕下票根，定下场次（灵感：stub） */
  stub: () => (
    <div className="pw-stub">
      <div className="pw-stub-main">
        <span className="pw-stub-k">SATURDAY · 19:30</span>
        <b>海边露天放映</b>
        <em>B 排 07 座 · 含一杯热红酒</em>
      </div>
      <div className="pw-stub-tear" aria-hidden="true" />
      <div className="pw-stub-side">
        <span>撕下副券</span>
        <b className="m-hw-num">NO.048</b>
      </div>
    </div>
  ),

  /* 14. 代码里的暮光纸灯（灵感：lumincode） */
  lumincode: () => (
    <div className="pw-lumi">
      <div className="pw-lumi-code">
        <div><span>pleat:</span> &apos;twist&apos;</div>
        <div><span>temp:</span> 2700K</div>
        <div><span>glow:</span> 0.88</div>
      </div>
      <div className="pw-lumi-lamp" aria-hidden="true">
        <span className="pw-lumi-halo" />
        <svg viewBox="0 0 80 100" fill="none">
          <path d="M24 22 C16 44 16 66 24 80 L56 80 C64 66 64 44 56 22 Z" fill="url(#pw-lamp-g)" />
          <path d="M31 22 C26 44 26 66 31 80 M40 22 L40 80 M49 22 C54 44 54 66 49 80" stroke="#e49b5a" strokeWidth="1" opacity="0.55" />
          <rect x="30" y="80" width="20" height="5" rx="2" fill="#484038" />
          <defs>
            <radialGradient id="pw-lamp-g" cx="50%" cy="46%" r="55%">
              <stop offset="0%" stopColor="#fff3d6" />
              <stop offset="65%" stopColor="#f3be7e" />
              <stop offset="100%" stopColor="#cc7a43" />
            </radialGradient>
          </defs>
        </svg>
      </div>
    </div>
  ),

  /* 15. 一架光的琴（灵感：glass） */
  glass: () => (
    <div className="pw-glass">
      <div className="pw-prism-keys" aria-hidden="true">
        {[
          { h: '82%', c: '#7fb3f5' },
          { h: '94%', c: '#8ecae6' },
          { h: '76%', c: '#a3d9a5' },
          { h: '88%', c: '#f6d186' },
          { h: '96%', c: '#f3a683' },
          { h: '72%', c: '#c7a4e8' },
        ].map((k, idx) => (
          <span key={idx} className="pw-prism" style={{ height: k.h, '--prism-c': k.c } as React.CSSProperties} />
        ))}
      </div>
      <div className="pw-mini-foot">
        <span>C 大调 · 棱镜色散</span>
        <b>点按试音</b>
      </div>
    </div>
  ),

  /* 16. 扯动一张布艺海报（灵感：cloth） */
  cloth: () => (
    <div className="pw-cloth">
      <div className="pw-cloth-swatches">
        <div className="pw-drape is-1">
          <b>Form</b>
          <span>亚麻米白</span>
        </div>
        <div className="pw-drape is-2">
          <b>Flow</b>
          <span>陶土日落</span>
        </div>
        <div className="pw-drape is-3">
          <b>Play</b>
          <span>海雾靛蓝</span>
        </div>
      </div>
      <div className="pw-mini-foot">
        <span>物理褶皱 · 印染试样</span>
        <b>扯动试看</b>
      </div>
    </div>
  ),

  /* 17. 包装校样时间轴罐（灵感：proof） */
  proof: () => (
    <div className="pw-proof">
      <div className="pw-can" aria-hidden="true">
        <span className="pw-can-rim" />
        <div className="pw-can-body">
          <small>YUZU SODA</small>
          <b>夏柑气泡</b>
          <em>330ml</em>
        </div>
      </div>
      <div className="pw-proof-meta">
        <span>印厂色稿校样</span>
        <b className="m-hw-num">06.09 → 06.18</b>
        <div className="pw-proof-bar">
          <i style={{ width: '68%' }} />
        </div>
        <em>Pantone 1505C 通过</em>
      </div>
    </div>
  ),

  /* 18. 海报节奏循环台（灵感：gridfilm） */
  gridfilm: () => (
    <div className="pw-gridfilm">
      <div className="pw-gf-rows">
        {[
          { lbl: '字形', on: [1, 0, 1, 1, 0, 1], c: '#1e1d1b' },
          { lbl: '画面', on: [0, 1, 1, 0, 1, 0], c: '#d87a4a' },
          { lbl: '色块', on: [1, 1, 0, 1, 0, 1], c: '#4876c4' },
        ].map((r) => (
          <div key={r.lbl} className="pw-gf-r">
            <span>{r.lbl}</span>
            <div>
              {r.on.map((v, i) => (
                <i key={i} style={v ? { background: r.c } : undefined} data-on={v || undefined} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="pw-mini-foot">
        <span className="m-hw-num">6 拍循环 · 120 FPS</span>
        <b>编排节奏</b>
      </div>
    </div>
  ),

  /* 19. 把一场夜拍放进日历（灵感：starweek） */
  starweek: () => (
    <div className="pw-star">
      <div className="pw-star-sky" aria-hidden="true">
        <svg viewBox="0 0 210 66" fill="none">
          <path d="M18 58 A96 96 0 0 1 192 52" stroke="rgb(248 232 198 / 0.34)" strokeWidth="1.1" />
          <path d="M40 60 A72 72 0 0 1 170 56" stroke="rgb(176 208 255 / 0.44)" strokeWidth="1.2" />
          <path d="M68 62 A46 46 0 0 1 144 58" stroke="rgb(248 220 168 / 0.56)" strokeWidth="1.4" />
          <circle cx="152" cy="18" r="2" fill="#fff3d2" />
          <circle cx="62" cy="24" r="1.4" fill="#d9e7ff" />
          <circle cx="110" cy="14" r="1.5" fill="#fff7e6" />
        </svg>
        <span>云量 6% · 新月窗口</span>
      </div>
      <div className="pw-star-week">
        {['四', '五', '六', '日'].map((d, idx) => (
          <span key={d} className={idx === 2 ? 'is-best' : undefined}>
            {d}
            <b className="m-hw-num">{16 + idx}</b>
          </span>
        ))}
      </div>
    </div>
  ),

  /* 20. 让三条线在海边相遇（灵感：island） */
  island: () => (
    <div className="pw-island">
      <svg viewBox="0 0 210 124" className="pw-island-svg" aria-hidden="true" fill="none">
        <path d="M14 96 Q74 62 128 72 T198 54 L198 122 L14 122 Z" fill="#172844" />
        <path d="M10 88 Q70 52 132 62 T202 44" stroke="rgb(142 184 242 / 0.35)" strokeWidth="1.2" />
        <path d="M22 30 Q62 52 122 66" stroke="#f0a26c" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M188 22 Q154 44 122 66" stroke="#78b7ff" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M44 106 Q86 86 122 66" stroke="#75d4ad" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="122" cy="66" r="11" fill="rgb(240 162 108 / 0.22)" />
        <circle cx="122" cy="66" r="4.5" fill="#f7c48d" />
      </svg>
      <div className="pw-mini-foot is-dark">
        <span>3 条路线 · 18:10 汇合</span>
        <b>灯塔栈桥</b>
      </div>
    </div>
  ),

  /* 21. 探索书架 · 私人藏品馆（灵感：shelf） */
  shelf: () => (
    <div className="pw-shelf">
      <div className="pw-spines">
        {[
          { t: '设计中的设计', c: '#e8d7c5', h: '88%' },
          { t: '黑客与画家', c: '#cbd9e8', h: '96%', out: true },
          { t: '色彩互动学', c: '#e9c7ba', h: '82%' },
          { t: '建筑模式', c: '#d1e1d4', h: '92%' },
          { t: '看不见的城', c: '#dfd6ea', h: '85%' },
        ].map((b) => (
          <span
            key={b.t}
            className={`pw-book${b.out ? ' is-out' : ''}`}
            style={{ background: b.c, height: b.h }}
          >
            <em>{b.t}</em>
          </span>
        ))}
      </div>
      <div className="pw-mini-foot">
        <span>28 本藏书 · 94 条批注</span>
        <b>抽出翻页</b>
      </div>
    </div>
  ),

  /* 22. 开一盏晚灯 · 昼夜拉绳（灵感：lamp） */
  lamp: () => (
    <div className="pw-lamp">
      <div className="pw-lamp-vis" aria-hidden="true">
        <span className="pw-lamp-wire" />
        <span className="pw-lamp-shade" />
        <span className="pw-lamp-cone" />
        <span className="pw-lamp-cord">
          <i />
        </span>
      </div>
      <div className="pw-mini-foot is-dark">
        <span>夜间专注 · 免打扰</span>
        <b>拉绳开关</b>
      </div>
    </div>
  ),

  /* 23. 从声音到排版笔记（灵感：say） */
  say: () => (
    <div className="pw-say">
      <div className="pw-say-bars" aria-hidden="true">
        {[28, 62, 44, 88, 70, 38, 92, 54, 76, 40, 64, 30].map((h, i) => (
          <i key={i} style={{ height: `${h}%` }} />
        ))}
      </div>
      <div className="pw-say-note">
        <b>「把产品发布会做成一场彩排」</b>
        <span>已自动析出 3 条金句与 1 项待办</span>
      </div>
    </div>
  ),

  /* 24. 南风过境 · 海岸气象窗（灵感：wind） */
  wind: () => (
    <div className="pw-wind">
      <div className="pw-wind-top">
        <b className="m-hw-num">22°</b>
        <div>
          <span>东南微风 · 11 kt</span>
          <em>满潮 17:42 · 浪高 0.6m</em>
        </div>
      </div>
      <svg viewBox="0 0 210 42" className="pw-wind-svg" aria-hidden="true" fill="none">
        <path d="M4 22 C42 8 78 34 118 18 S178 10 206 24" stroke="#4d82c4" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M10 32 C54 20 96 38 144 28 S184 22 204 32" stroke="#7aa8dc" strokeWidth="1.2" opacity="0.6" />
      </svg>
      <div className="pw-mini-foot">
        <span>适合傍晚海岸露营</span>
        <b>实时风场</b>
      </div>
    </div>
  ),
};

export function PluginVisual({ id }: { id: PluginId }) {
  return visuals[id]();
}
