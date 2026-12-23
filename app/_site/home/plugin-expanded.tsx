'use client';

import {
  Check,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Sparkles,
  Sun,
  Unlock,
  Volume2,
  Waves,
} from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import type { CosmosCard, PluginId } from '../../../content/site/home-work';
import { LaunchDial } from './launch-dial';

/* ================= 1. 把日落调到六点半（实时时间轴与色温海报工作台） ================= */
function ExpandedPress() {
  const [minutes, setMinutes] = useState(90); // 0 = 17:00, 90 = 18:30, 180 = 20:00
  const t = minutes / 180;
  const hh = 17 + Math.floor(minutes / 60);
  const mm = String(minutes % 60).padStart(2, '0');
  const timeStr = `${hh}:${mm}`;
  const phase =
    t < 0.35 ? '金光余晖 · 适合室外迎宾' : t < 0.7 ? '珊瑚落日 · 最佳放映开场' : '暮蓝星夜 · 暖灯亮起';
  const sunTop = 24 + t * 56;
  const bg =
    t < 0.35
      ? 'linear-gradient(180deg, #5e84b8 0%, #e4b48a 58%, #f2d8b4 100%)'
      : t < 0.72
        ? 'linear-gradient(180deg, #2d3e6d 0%, #c66d52 54%, #efb478 100%)'
        : 'linear-gradient(180deg, #131c36 0%, #2a3358 60%, #7d535c 100%)';

  return (
    <div className="m-ex-grid">
      <div className="m-ex-stage is-press" style={{ background: bg }}>
        <span
          className="m-ex-sun"
          style={{
            top: `${sunTop}%`,
            opacity: Math.max(0.18, 1 - t * 0.72),
            transform: `translate(-50%, -50%) scale(${(1.06 - t * 0.18).toFixed(2)})`,
          }}
        />
        <div className="m-ex-press-copy">
          <span>AUTUMN OPEN-AIR SCREENING</span>
          <h3>海边秋日露天放映</h3>
          <p className="m-hw-num">10 月 24 日 · 映前光影 {timeStr}</p>
        </div>
        <div className="m-ex-press-sea" />
      </div>

      <div className="m-ex-panel">
        <div className="m-ex-block">
          <label className="m-ex-lbl" htmlFor="ex-press-time">
            <span>拖动校准日落时刻</span>
            <strong className="m-hw-num">{timeStr}</strong>
          </label>
          <input
            id="ex-press-time"
            type="range"
            className="m-ex-slider"
            min={0}
            max={180}
            step={5}
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
          />
          <div className="m-ex-scale m-hw-num">
            <span>17:00</span>
            <span>18:30</span>
            <span>20:00</span>
          </div>
          <p className="m-ex-note">{phase}</p>
        </div>

        <div className="m-ex-block">
          <span className="m-ex-k">实时提取海报色卡</span>
          <div className="m-ex-swatches">
            <span style={{ background: t < 0.35 ? '#5e84b8' : t < 0.72 ? '#2d3e6d' : '#131c36' }}>天幕</span>
            <span style={{ background: t < 0.35 ? '#e4b48a' : t < 0.72 ? '#c66d52' : '#7d535c' }}>霞光</span>
            <span style={{ background: t < 0.35 ? '#f2d8b4' : t < 0.72 ? '#efb478' : '#d6a47e' }}>水面</span>
          </div>
        </div>

        <div className="m-ex-presets">
          {[
            { lbl: '17:30 暖金', v: 30 },
            { lbl: '18:30 六点半', v: 90 },
            { lbl: '19:35 蓝调', v: 155 },
          ].map((p) => (
            <button
              key={p.lbl}
              type="button"
              className="m-ex-chip"
              data-on={Math.abs(minutes - p.v) <= 5 || undefined}
              onClick={() => setMinutes(p.v)}
            >
              {p.lbl}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ================= 2. 会开花的库存配单表（实时加减花材 + 自动长出花束） ================= */
const FLOWERS = [
  { id: 'tuberose', name: '晚香玉', unit: 18, stock: 34, color: '#f8f2e4', center: '#e5a84b' },
  { id: 'tulip', name: '橙色郁金香', unit: 18, stock: 26, color: '#ea8652', center: '#f9d49d' },
  { id: 'chamomile', name: '洋甘菊', unit: 14, stock: 42, color: '#f0c659', center: '#fff9e6' },
  { id: 'peony', name: '珊瑚芍药', unit: 28, stock: 12, color: '#de6f63', center: '#fbd1c6' },
  { id: 'eucalyptus', name: '银叶尤加利', unit: 12, stock: 50, color: '#6b9a78', center: '#9ec4a7' },
] as const;

function ExpandedFlorist() {
  const [counts, setCounts] = useState<Record<string, number>>({
    tuberose: 4,
    tulip: 5,
    chamomile: 3,
    peony: 2,
    eucalyptus: 4,
  });

  const total = FLOWERS.reduce((sum, f) => sum + f.unit * (counts[f.id] ?? 0), 0);
  const stems = FLOWERS.reduce((sum, f) => sum + (counts[f.id] ?? 0), 0);

  const adjust = (id: string, delta: number) => {
    setCounts((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(12, (prev[id] ?? 0) + delta)),
    }));
  };

  // 为每支在单花材生成对称分布的花朵坐标
  const blooms: { key: string; x: number; y: number; r: number; color: string; center: string; leaf?: boolean }[] = [];
  let idx = 0;
  for (const f of FLOWERS) {
    const n = Math.min(4, counts[f.id] ?? 0);
    for (let k = 0; k < n; k++) {
      const spread = (idx % 7) - 3;
      const tier = Math.floor(idx / 7);
      blooms.push({
        key: `${f.id}-${k}`,
        x: 150 + spread * 26 + (tier % 2 === 0 ? 6 : -6),
        y: 66 + tier * 26 + Math.abs(spread) * 6,
        r: f.id === 'eucalyptus' ? 9 : f.id === 'peony' ? 17 : 13,
        color: f.color,
        center: f.center,
        leaf: f.id === 'eucalyptus',
      });
      idx++;
    }
  }

  return (
    <div className="m-ex-grid">
      <div className="m-ex-panel is-left">
        <div className="m-ex-panel-hd">
          <b>秋日暖橙花束 · 配单表</b>
          <span className="m-hw-num">共 {stems} 支</span>
        </div>
        <div className="m-ex-fl-list">
          {FLOWERS.map((f) => {
            const n = counts[f.id] ?? 0;
            return (
              <div key={f.id} className="m-ex-fl-row">
                <i className="m-ex-fl-dot" style={{ background: f.color }} />
                <div>
                  <b>{f.name}</b>
                  <span className="m-hw-num">¥{f.unit}/支 · 库存 {f.stock}</span>
                </div>
                <div className="m-ex-stepper">
                  <button type="button" aria-label={`减少${f.name}`} onClick={() => adjust(f.id, -1)}>−</button>
                  <em className="m-hw-num">{n}</em>
                  <button type="button" aria-label={`增加${f.name}`} onClick={() => adjust(f.id, 1)}>+</button>
                </div>
                <strong className="m-hw-num">¥{n * f.unit}</strong>
              </div>
            );
          })}
        </div>
        <div className="m-ex-fl-total">
          <span>花材与包装合计</span>
          <strong className="m-hw-num">¥{total}</strong>
        </div>
      </div>

      <div className="m-ex-stage is-florist">
        <svg viewBox="0 0 300 280" className="m-ex-vase-svg" aria-hidden="true" fill="none">
          {blooms.map((b) => (
            <g key={b.key}>
              <path
                d={`M150 198 Q ${(150 + b.x) * 0.5} 152 ${b.x} ${b.y}`}
                stroke="#4d7b5d"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              {b.leaf ? (
                <ellipse
                  cx={b.x}
                  cy={b.y}
                  rx={12}
                  ry={6}
                  transform={`rotate(${b.x > 150 ? 28 : -28} ${b.x} ${b.y})`}
                  fill={b.color}
                />
              ) : (
                <>
                  <circle cx={b.x} cy={b.y} r={b.r} fill={b.color} stroke="rgb(30 26 20 / 0.08)" />
                  <circle cx={b.x} cy={b.y} r={b.r * 0.34} fill={b.center} />
                </>
              )}
            </g>
          ))}
          <path d="M108 184 L192 184 L178 258 Q150 268 122 258 Z" fill="#efe6d8" stroke="#d5c6b0" strokeWidth="1.5" />
          <ellipse cx="150" cy="184" rx="42" ry="8" fill="#dfd2be" />
        </svg>
        <p className="m-ex-stage-cap">点左侧「+ / −」增减花材，右边花束与报价实时联动</p>
      </div>
    </div>
  );
}

/* ================= 3. 三条音轨，一张唱片（可开关与混音的三黑胶工作台） ================= */
function ExpandedDisc() {
  const [playing, setPlaying] = useState(true);
  const [tracks, setTracks] = useState([
    { id: 'vocal', name: '人声 · Vocal', level: 78, on: true, tone: '#ea9260' },
    { id: 'guitar', name: '原声吉他 · Acoustic', level: 64, on: true, tone: '#5c7ec8' },
    { id: 'rain', name: '窗外雨声 · Ambient', level: 48, on: true, tone: '#4d9a7a' },
  ]);

  const toggle = (id: string) =>
    setTracks((list) => list.map((tr) => (tr.id === id ? { ...tr, on: !tr.on } : tr)));
  const setLvl = (id: string, level: number) =>
    setTracks((list) => list.map((tr) => (tr.id === id ? { ...tr, level, on: level > 0 } : tr)));

  return (
    <div className="m-ex-grid">
      <div className="m-ex-stage is-disc">
        <div className="m-ex-discs">
          {tracks.map((tr, i) => (
            <button
              key={tr.id}
              type="button"
              className={`m-ex-vinyl is-v${i + 1}${playing && tr.on ? ' is-spin' : ''}`}
              data-on={tr.on || undefined}
              aria-label={`切换${tr.name}音轨`}
              onClick={() => toggle(tr.id)}
            >
              <span className="m-ex-vinyl-label" style={{ borderColor: tr.tone }}>
                <b>{tr.name.split(' · ')[0]}</b>
                <em className="m-hw-num">{tr.on ? `${tr.level}%` : '静音'}</em>
              </span>
            </button>
          ))}
        </div>
        <svg viewBox="0 0 420 74" className="m-ex-wave-svg" aria-hidden="true" fill="none">
          {tracks.map((tr, i) => {
            if (!tr.on) return null;
            const amp = 8 + (tr.level / 100) * 24;
            const shift = i * 18;
            return (
              <path
                key={tr.id}
                d={`M0 37 Q${35 + shift} ${37 - amp} ${70 + shift} 37 T${140 + shift} 37 T${210 + shift} 37 T${280 + shift} 37 T${350 + shift} 37 T420 37`}
                stroke={tr.tone}
                strokeWidth="2"
                opacity="0.82"
              />
            );
          })}
        </svg>
      </div>

      <div className="m-ex-panel">
        <div className="m-ex-panel-hd">
          <b>今晚 Demo · 三轨混音台</b>
          <button type="button" className="m-ex-btn" onClick={() => setPlaying((v) => !v)}>
            {playing ? <Pause size={13} /> : <Play size={13} />}
            {playing ? '暂停转盘' : '继续播放'}
          </button>
        </div>
        <div className="m-ex-mix-list">
          {tracks.map((tr) => (
            <div key={tr.id} className="m-ex-mix-row">
              <div className="m-ex-mix-top">
                <button
                  type="button"
                  className="m-ex-chip"
                  data-on={tr.on || undefined}
                  onClick={() => toggle(tr.id)}
                >
                  <Volume2 size={12} /> {tr.name}
                </button>
                <span className="m-hw-num">{tr.on ? `${tr.level}%` : 'MUTE'}</span>
              </div>
              <input
                type="range"
                className="m-ex-slider"
                min={0}
                max={100}
                value={tr.on ? tr.level : 0}
                aria-label={`${tr.name} 音量`}
                onChange={(e) => setLvl(tr.id, Number(e.target.value))}
              />
            </div>
          ))}
        </div>
        <p className="m-ex-note">点唱片或拉动滑块，三条声部实时合成今晚的母带波形。</p>
      </div>
    </div>
  );
}

/* ================= 4. 撕下票根，定下场次（齿孔撕票交互） ================= */
function ExpandedStub() {
  const [slot, setSlot] = useState('周六 19:30 · 日落放映');
  const [seat, setSeat] = useState('B 排 07 座');
  const [torn, setTorn] = useState(false);

  return (
    <div className="m-ex-grid">
      <div className="m-ex-stage is-stub">
        <div className={`m-ex-ticket${torn ? ' is-torn' : ''}`}>
          <div className="m-ex-tk-left">
            <span className="m-ex-tk-k">MOLIS OPEN-AIR · ADMIT ONE</span>
            <h3>海边秋日露天放映</h3>
            <p>{slot} · {seat}</p>
            <div className="m-ex-tk-meta">
              <span>东岸灯塔草坪</span>
              <em>{torn ? '已锁定入场席位' : '未撕票 · 可改场次'}</em>
            </div>
          </div>
          <div className="m-ex-tk-perf" aria-hidden="true" />
          <div className="m-ex-tk-right">
            <span>副券 STUB</span>
            <b className="m-hw-num">NO.048</b>
            <small>{seat}</small>
          </div>
        </div>
        <div className="m-ex-tk-act">
          <button
            type="button"
            className="m-ex-pri"
            onClick={() => setTorn((v) => !v)}
          >
            {torn ? <RotateCcw size={13} /> : <Scissors size={13} />}
            {torn ? '恢复完整票面' : '沿虚线撕下票根 · 锁定场次'}
          </button>
        </div>
      </div>

      <div className="m-ex-panel">
        <div className="m-ex-block">
          <span className="m-ex-k">选择放映场次</span>
          <div className="m-ex-stack-btns">
            {['周五 19:30 · 首映场', '周六 19:30 · 日落放映', '周日 19:00 · 导演映后'].map((s) => (
              <button
                key={s}
                type="button"
                className="m-ex-chip is-wide"
                data-on={slot === s || undefined}
                onClick={() => {
                  setSlot(s);
                  setTorn(false);
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <div className="m-ex-block">
          <span className="m-ex-k">选择座位区</span>
          <div className="m-ex-presets">
            {['A 排 04 座', 'B 排 07 座', '草坪懒人沙发'].map((s) => (
              <button
                key={s}
                type="button"
                className="m-ex-chip"
                data-on={seat === s || undefined}
                onClick={() => {
                  setSeat(s);
                  setTorn(false);
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================= 5. 代码里的暮光纸灯（改参数实时塑形点亮百褶纸灯） ================= */
function ExpandedLumincode() {
  const [pleat, setPleat] = useState<'twist' | 'straight'>('twist');
  const [kelvin, setKelvin] = useState(2700);
  const [lit, setLit] = useState(true);

  const glowColor = kelvin <= 2700 ? '#f1a764' : kelvin <= 3400 ? '#f6cf94' : '#e6eefc';

  return (
    <div className="m-ex-grid is-dark">
      <div className="m-ex-panel is-dark-panel">
        <div className="m-ex-panel-hd">
          <b>lantern.params.ts</b>
          <button type="button" className="m-ex-chip is-dark" onClick={() => setLit((v) => !v)}>
            {lit ? '关闭电源' : '点亮纸灯'}
          </button>
        </div>
        <pre className="m-ex-code">
{`export const lantern = {
  material: 'washi-paper',
  pleat: '${pleat}',
  colorTemp: ${kelvin}, // K
  power: ${lit},
  ribs: ${pleat === 'twist' ? 18 : 14},
};`}
        </pre>
        <div className="m-ex-block">
          <span className="m-ex-k">切换百褶形态</span>
          <div className="m-ex-presets">
            <button type="button" className="m-ex-chip is-dark" data-on={pleat === 'straight' || undefined} onClick={() => setPleat('straight')}>
              直褶 Straight
            </button>
            <button type="button" className="m-ex-chip is-dark" data-on={pleat === 'twist' || undefined} onClick={() => setPleat('twist')}>
              旋褶 Twist
            </button>
          </div>
        </div>
        <div className="m-ex-block">
          <label className="m-ex-lbl" htmlFor="ex-lumi-k">
            <span>色温校准</span>
            <strong className="m-hw-num">{kelvin}K</strong>
          </label>
          <input
            id="ex-lumi-k"
            type="range"
            className="m-ex-slider"
            min={2400}
            max={4200}
            step={100}
            value={kelvin}
            onChange={(e) => setKelvin(Number(e.target.value))}
          />
        </div>
      </div>

      <div className="m-ex-stage is-lumi">
        <span
          className="m-ex-lumi-halo"
          style={{
            opacity: lit ? 0.92 : 0.06,
            background: `radial-gradient(circle, ${glowColor} 0%, transparent 68%)`,
          }}
        />
        <svg viewBox="0 0 220 260" className="m-ex-lumi-svg" aria-hidden="true" fill="none">
          <path
            d="M62 46 C36 104 36 168 62 206 L158 206 C184 168 184 104 158 46 Z"
            fill={lit ? glowColor : '#2c2f38'}
            opacity={lit ? 0.88 : 0.65}
          />
          {Array.from({ length: 7 }).map((_, i) => {
            const x = 68 + i * 14;
            const ctrl = pleat === 'twist' ? x + (i - 3) * 10 : x;
            return (
              <path
                key={i}
                d={`M${x} 46 Q${ctrl} 126 ${pleat === 'twist' ? x + 10 : x} 206`}
                stroke={lit ? '#ffffff' : '#585c68'}
                strokeWidth="1.2"
                opacity={lit ? 0.42 : 0.25}
              />
            );
          })}
          <rect x="78" y="206" width="64" height="12" rx="4" fill="#3a3632" />
        </svg>
      </div>
    </div>
  );
}

/* ================= 6. 雨天座位重排剧场（分两厅 / 加映一场实时重排） ================= */
function ExpandedRain() {
  const [plan, setPlan] = useState<'outdoor' | 'split' | 'encore'>('split');
  const note =
    plan === 'outdoor'
      ? '周六 19:00 降雨概率 82%，露天草坪 120 席面临淋雨风险，建议切换室内方案。'
      : plan === 'split'
        ? '已自动拆至室内 A 厅（64 席）与 B 厅（56 席），满座率 96%，同步导流短信已就绪。'
        : '原大厅加开 21:15 深夜场，每人可免费领热茶并一键选场，无退票损失。';

  return (
    <div className="m-ex-grid">
      <div className="m-ex-stage is-rain">
        <div className="m-ex-rain-top">
          <b>{plan === 'outdoor' ? '露天草坪原方案 · 降雨告警' : plan === 'split' ? '方案 A · 室内双厅同步放映' : '方案 B · 主厅加映 21:15 场'}</b>
          <span className="m-hw-num">120 席安置完毕</span>
        </div>
        <div className={`m-ex-halls-grid${plan === 'outdoor' ? ' is-single' : ''}`}>
          <div className="m-ex-hall-box">
            <small>{plan === 'outdoor' ? '东岸露天草坪（120 席）' : plan === 'split' ? '室内 A 厅（64 席）' : '室内主厅 19:00（64 席）'}</small>
            <div className="m-ex-seat-dots">
              {Array.from({ length: plan === 'outdoor' ? 48 : 32 }).map((_, i) => (
                <i key={i} data-warn={plan === 'outdoor' || undefined} />
              ))}
            </div>
          </div>
          {plan !== 'outdoor' ? (
            <div className="m-ex-hall-box">
              <small>{plan === 'split' ? '室内 B 厅（56 席）' : '室内主厅 21:15 加场（56 席）'}</small>
              <div className="m-ex-seat-dots">
                {Array.from({ length: 28 }).map((_, i) => (
                  <i key={i} />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="m-ex-panel">
        <div className="m-ex-block">
          <span className="m-ex-k">切换雨天应急预案</span>
          <div className="m-ex-stack-btns">
            {(
              [
                ['outdoor', '原露天草坪（降雨 82%）'],
                ['split', '方案 A · 分入 A/B 两室内厅'],
                ['encore', '方案 B · 同厅加映 21:15 场'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className="m-ex-chip is-wide"
                data-on={plan === k || undefined}
                onClick={() => setPlan(k)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
        <div className="m-ex-quote">
          <span>待发观众通知草稿</span>
          <p>{note}</p>
        </div>
      </div>
    </div>
  );
}

/* ================= 7. 开一盏晚灯 · 昼夜拉绳 ================= */
function ExpandedLamp() {
  const [night, setNight] = useState(true);
  return (
    <div className={`m-ex-lamp-room${night ? ' is-night' : ''}`}>
      <div className="m-ex-lamp-fixture">
        <span className="m-ex-lamp-wire" />
        <span className="m-ex-lamp-shade" />
        <span className="m-ex-lamp-beam" />
        <button
          type="button"
          className="m-ex-cord-btn"
          aria-pressed={night}
          onClick={() => setNight((v) => !v)}
        >
          <span className="m-ex-cord-line" />
          <span className="m-ex-cord-bead" />
          <em>{night ? '拉一下 · 切回白天' : '拉一下 · 点亮晚灯'}</em>
        </button>
      </div>
      <div className="m-ex-lamp-desk">
        <span className="m-ex-lamp-pill">{night ? '深夜专注中 · 非紧急消息已静音' : '白天工作态 · 常规通知已开启'}</span>
        <h3>{night ? '25:00 · 只留你正在写的一页稿纸' : '已切换明亮桌面 · 全部渠道恢复提醒'}</h3>
        <p>拉绳一动，整张工作台同步切色温、静音群聊，把注意力还给眼前的事。</p>
      </div>
    </div>
  );
}

/* ================= 8. 探索书架 · 私人藏品馆 ================= */
const BOOKS = [
  { id: 'b1', title: '设计中的设计', author: '原研哉', color: '#e8d7c5', note: '所谓「空」不是什么都没有，而是留出让使用者的感受能够住进来的容器。' },
  { id: 'b2', title: '黑客与画家', author: 'Paul Graham', color: '#cbd9e8', note: '好的软件更像亲手画出的画，细节里藏着作者的品味，而不是流水线拼接的零件。' },
  { id: 'b3', title: '色彩互动学', author: 'Josef Albers', color: '#e9c7ba', note: '颜色从来不是孤立存在的，它在邻色与光线里不断变化，设计也是如此。' },
  { id: 'b4', title: '建筑模式语言', author: 'Alexander', color: '#d1e1d4', note: '真正有生命力的空间，是人们在日常使用中一点点长出来、改顺手的。' },
  { id: 'b5', title: '看不见的城市', author: '卡尔维诺', color: '#dfd6ea', note: '记忆不是档案库，每一次回望都会根据此刻的问题重新织出新的地图。' },
] as const;

function ExpandedShelf() {
  const [cur, setCur] = useState<string>('b2');
  const book = BOOKS.find((b) => b.id === cur) ?? BOOKS[0];
  return (
    <div className="m-ex-grid">
      <div className="m-ex-stage is-shelf">
        <div className="m-ex-shelf-row">
          {BOOKS.map((b) => (
            <button
              key={b.id}
              type="button"
              className={`m-ex-spine${cur === b.id ? ' is-pulled' : ''}`}
              style={{ background: b.color }}
              onClick={() => setCur(b.id)}
            >
              <b>{b.title}</b>
              <span>{b.author}</span>
            </button>
          ))}
        </div>
        <div className="m-ex-shelf-ledge" />
      </div>

      <div className="m-ex-panel">
        <span className="m-ex-k">已抽出 · 读书摘录</span>
        <h3 className="m-ex-h3">{book.title}</h3>
        <p className="m-ex-sub">{book.author}</p>
        <blockquote className="m-ex-quote-big">「{book.note}」</blockquote>
        <p className="m-ex-note">点击左侧书脊即可抽出另一本藏书并调出你的历史批注。</p>
      </div>
    </div>
  );
}

/* ================= 9. 代码审查与实体发版闸 ================= */
function ExpandedGuard() {
  const [coverOpen, setCoverOpen] = useState(false);
  const [shipped, setShipped] = useState(false);

  return (
    <div className="m-ex-grid is-dark">
      <div className="m-ex-panel is-dark-panel">
        <div className="m-ex-panel-hd">
          <b>PR #418 · release-3.0</b>
          <span className="m-ex-ok-tag">CI 128/128 ✓</span>
        </div>
        <pre className="m-ex-code">
{`@@ release-page.tsx:86 @@
- features: ['offline-sync', 'instant'],
+ features: ['instant', 'v3.1-preview'],
  launchDate: '2026-04-18',`}
        </pre>
        <div className="m-ex-checks">
          <span><Check size={12} /> 沙箱隔离与凭据边界通过</span>
          <span><Check size={12} /> 移动端 390px 零折行回归通过</span>
          <span><Check size={12} /> 周远 + 2 路 AI 复核通过</span>
        </div>
      </div>

      <div className="m-ex-stage is-guard">
        <span className="m-ex-k">{shipped ? '已安全放行至生产环境' : coverOpen ? '安全罩已掀开 · 点击拉下发版闸' : '先掀开安全罩，防止误触发版'}</span>
        <div className="m-ex-guard-box">
          <button
            type="button"
            className="m-ex-chip is-dark"
            data-on={coverOpen || undefined}
            onClick={() => {
              setCoverOpen((v) => !v);
              if (coverOpen) setShipped(false);
            }}
          >
            {coverOpen ? <Unlock size={13} /> : <Lock size={13} />}
            {coverOpen ? '合上安全罩' : '第一步 · 掀开安全罩'}
          </button>
          <button
            type="button"
            className="m-ex-pri"
            disabled={!coverOpen}
            onClick={() => setShipped((v) => !v)}
          >
            {shipped ? <Check size={14} /> : <Sparkles size={14} />}
            {shipped ? 'v3.0.0 已放行（点此撤回）' : '第二步 · 推下发版闸'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ================= 10. 线上灰度与流量拨盘 ================= */
function ExpandedCanary() {
  const [pct, setPct] = useState(25);
  const latency = pct === 0 ? 28 : 32 + Math.round(pct * 0.14);
  return (
    <div className="m-ex-grid is-dark">
      <div className="m-ex-stage is-canary">
        <div className="m-ex-big-dial">
          <strong className="m-hw-num">{pct}%</strong>
          <span>{pct === 0 ? '已回滚至稳定版' : pct === 100 ? '全量流量已切新' : '灰度放量监控中'}</span>
        </div>
        <div className="m-ex-presets">
          {[0, 10, 25, 50, 100].map((v) => (
            <button
              key={v}
              type="button"
              className="m-ex-chip is-dark"
              data-on={pct === v || undefined}
              onClick={() => setPct(v)}
            >
              {v === 0 ? '0% 回滚' : `${v}%`}
            </button>
          ))}
        </div>
      </div>
      <div className="m-ex-panel is-dark-panel">
        <span className="m-ex-k">三区实时健康度</span>
        <div className="m-ex-metrics">
          <div><span>上海</span><b className="m-hw-num">{latency}ms · 0 err</b></div>
          <div><span>新加坡</span><b className="m-hw-num">{latency + 6}ms · 0 err</b></div>
          <div><span>法兰克福</span><b className="m-hw-num">{latency + 11}ms · 0 err</b></div>
        </div>
        <p className="m-ex-note">拨动左侧流量刻度，三区 P99 延迟实时联动；随时可一键拨回 0%。</p>
      </div>
    </div>
  );
}

/* ================= 11. 三层机芯 · 多 Agent 协同 ================= */
function ExpandedEscapement() {
  const [layer, setLayer] = useState<1 | 2 | 3>(2);
  const layers = [
    { id: 1 as const, name: 'L1 · 统一项目记忆层', desc: '8 份文档、PRD v6 与个人偏好记忆沉淀在底层，任何 Agent 换班都不丢上下文。' },
    { id: 2 as const, name: 'L2 · 4 Agents 并行执行轨', desc: '文案、设计、构建、客服 4 位 Agent 并行改版，互相读取最新进度而不踩踏彼此改动。' },
    { id: 3 as const, name: 'L3 · 人类拍板与权限闸门', desc: '对外发信、改价、删数据一律悬停在最顶层，等你点头才落锁生效。' },
  ];
  const cur = layers.find((l) => l.id === layer) ?? layers[1];
  return (
    <div className="m-ex-grid">
      <div className="m-ex-stage is-esc">
        {layers.map((l) => (
          <button
            key={l.id}
            type="button"
            className="m-ex-plate"
            data-on={layer === l.id || undefined}
            onClick={() => setLayer(l.id)}
          >
            <b>{l.name}</b>
            <span>{layer === l.id ? '检视中' : '点此聚焦'}</span>
          </button>
        ))}
      </div>
      <div className="m-ex-panel">
        <span className="m-ex-k">当前聚焦层级</span>
        <h3 className="m-ex-h3">{cur.name}</h3>
        <p className="m-ex-note">{cur.desc}</p>
      </div>
    </div>
  );
}

/* ================= 其余 13 张卡片的宽屏定制工作台（统一高质感双栏互动） ================= */
const GENERIC_SPECS: Partial<
  Record<
    PluginId,
    {
      subtitle: string;
      options: readonly { label: string; summary: string; metric: string }[];
      tone?: 'dark' | 'light' | 'warm';
    }
  >
> = {
  box: {
    subtitle: '把方案模块逐件装箱，毛利红线自动守护',
    options: [
      { label: '标准企业版', summary: '包含私有化部署 + 50 席位 + 1 次定制工作流，毛利 68%，可直接出单。', metric: '¥68,000' },
      { label: '深度共创版', summary: '叠加 3 个专属业务插件 + 2 周驻场陪跑，毛利 64%，满足华东客户诉求。', metric: '¥90,000' },
      { label: '集团年度框架', summary: '全集团无限项目空间 + 专属 SLA 值守 + 季度复盘，毛利 71%。', metric: '¥168,000' },
    ],
    tone: 'warm',
  },
  review: {
    subtitle: '设计稿像素批注直连代码行号，AI 现场修完对照 Diff',
    options: [
      { label: '#1 标题字重', summary: '由 600 调轻至 500，与全站思源柔黑大标题形成温和层级。', metric: '待林夏复核' },
      { label: '#2 卡片边距', summary: '顶部内边距由 18px 减至 14px，已派开发 Agent 提交修复补丁。', metric: '已生成补丁' },
      { label: '#3 移动端折行', summary: '390px 视口下的两行标题折行位置已对齐，零横向溢出。', metric: '已关闭 ✓' },
    ],
  },
  contract: {
    subtitle: '合同修订红绿对照，关键违约与付款边界停下等你签批',
    options: [
      { label: '第 7.2 条 · 违约上限', summary: '建议将「全部间接损失」修订为「不超过本年度合同总额」，苏禾已核。', metric: '高风险 · 待签' },
      { label: '第 4.1 条 · 验收节点', summary: '上线试运行 14 天无 P0 阻塞即视为验收通过，降低回款不确定性。', metric: '已对齐' },
      { label: '第 9.3 条 · 数据归属', summary: '明确客户业务数据与项目记忆 100% 归客户所有，支持随时完整导出。', metric: '法务已过 ✓' },
    ],
  },
  radar: {
    subtitle: '每一条竞品判断都挂着一手访谈与文档出处，点开就能复核',
    options: [
      { label: '人机同屏编辑', summary: '竞品多停留在侧边聊天框，Molis Work 让 AI 与人在同一份活文档与插件里协同 [出处 01]。', metric: '9.4 / 10' },
      { label: '插件沙箱安全', summary: '独立库与凭据隔离让企业客户采购评审周期缩短一半 [出处 04]。', metric: '9.6 / 10' },
      { label: '跨项目记忆', summary: '个人助理自动串联华东续约与 3.0 发版上下文，避免信息遗漏 [出处 11]。', metric: '9.2 / 10' },
    ],
    tone: 'dark',
  },
  glass: {
    subtitle: '磨砂玻璃棱镜琴键，轻触出声并折射一道纸面光斑',
    options: [
      { label: 'C4 · 海蓝棱镜', summary: '清澈长泛音，纸面散开一道淡淡的冰蓝折射光晕。', metric: '261.6 Hz' },
      { label: 'E4 · 暖杏棱镜', summary: '温和共鸣和弦，桌面浮现柔和的晨光杏色光斑。', metric: '329.6 Hz' },
      { label: 'G4 · 翠玉棱镜', summary: '明亮收尾音阶，与前两键叠合成松弛的自然三和弦。', metric: '392.0 Hz' },
    ],
  },
  cloth: {
    subtitle: '轻扯亚麻布艺画布，试看不同底色与字体的垂坠光影',
    options: [
      { label: 'Form · 亚麻米白', summary: '粗纺原麻质感，日光斜射时字迹微微随褶皱起伏。', metric: '240g 亚麻' },
      { label: 'Flow · 陶土日落', summary: '暖陶釉色印染，适合秋日展陈与温暖品牌海报。', metric: '植物染' },
      { label: 'Play · 海雾靛蓝', summary: '低饱和灰蓝布面配暖白细字，安静又有呼吸感。', metric: '水洗棉' },
    ],
  },
  proof: {
    subtitle: '柑橘气泡罐 3D 校样 + 印厂打样时间轴联动',
    options: [
      { label: '06.09 · 色稿打样', summary: 'Pantone 1505C 柑橘橙铝罐直印过审，金属光泽不发灰。', metric: '已通过 ✓' },
      { label: '06.14 · 批量试印', summary: '首批 2,000 罐冷链测试罐身防凝水覆膜，条码扫描 100% 通过。', metric: '进行中' },
      { label: '06.18 · 成品入库', summary: '按渠道装箱发往 12 家合作咖啡馆与线下快闪点。', metric: '待放行' },
    ],
    tone: 'warm',
  },
  gridfilm: {
    subtitle: '字形、画面、色块三轨节拍器，像鼓机一样编排动态展览海报',
    options: [
      { label: '轻盈呼吸 · 96 BPM', summary: '字形每 4 拍轻滑一次，保留大片暖白静止留白。', metric: '推荐展厅' },
      { label: '双拍切镜 · 120 BPM', summary: '画面与色块错峰切换，适合开幕酒会大屏循环。', metric: '现场主屏' },
      { label: '静帧印刷 · 导出', summary: '将当前这一拍直接导出为 300 DPI 海报 PDF 与 SVG。', metric: '可导出' },
    ],
  },
  starweek: {
    subtitle: '把月相、云量与光害数据揉进暗夜周历，挑出最佳拍星夜',
    options: [
      { label: '周六 4/18 · 22:30', summary: '新月期零月光干扰，云量仅 6%，山顶风速柔和，银河核心 01:10 升起。', metric: '★★★★★ 最佳' },
      { label: '周日 4/19 · 21:40', summary: '前半夜晴朗适合拍北极星轨，00:30 后高空薄云增多。', metric: '★★★★ 备选' },
      { label: '器材与同行清单', summary: '已自动同步 14mm 广角、赤道仪电池与 3 位同行好友集合时间。', metric: '准备 100%' },
    ],
    tone: 'dark',
  },
  island: {
    subtitle: '三位朋友从不同地铁口出发去海边，自动找到最从容的汇合点',
    options: [
      { label: '灯塔木栈桥（推荐）', summary: '三人到达时间差不超过 4 分钟，恰好在 18:10 日落前一起看海。', metric: '差 4 分钟' },
      { label: '礁石咖啡馆', summary: '室内避风但离东线地铁多走 9 分钟，适合起风备选。', metric: '差 11 分钟' },
      { label: '南湾防波堤', summary: '视野最开阔，满潮前 40 分钟光线最干净。', metric: '差 7 分钟' },
    ],
    tone: 'dark',
  },
  say: {
    subtitle: '散步语音一录完，自动析出标题、金句与待办并排成干净稿纸',
    options: [
      { label: '精简成稿', summary: '「别把发布会做成功能念稿会，直接现场演一次突发改动怎样被接住。」', metric: '142 字' },
      { label: '抽出的 2 条待办', summary: '1) 周五 15:00 后排测一次大屏字号；2) 准备 3 版预购补偿措辞。', metric: '可一键入库' },
      { label: '保留原声片段', summary: '保留 01:18 处语气停顿，方便后续写公众号首段时参考。', metric: '02:34' },
    ],
  },
  wind: {
    subtitle: '海边露营实时风向、潮汐与光线窗',
    options: [
      { label: '此刻 · 东南微风', summary: '风速 11 kt、体感 22°，天幕面向西南搭设最稳且不挡海景。', metric: '22° · 舒适' },
      { label: '傍晚 · 17:42 满潮', summary: '浪高 0.6m 平缓，适合在潮线外 30 米铺开野餐垫等日落。', metric: '浪高 0.6m' },
      { label: '入夜 · 降温提示', summary: '21:00 后海风转凉至 16°，提醒大家多带一件防风外套。', metric: '夜间 16°' },
    ],
  },
};

function ExpandedGeneric({ card }: { card: CosmosCard }) {
  const spec = GENERIC_SPECS[card.id];
  const [idx, setIdx] = useState(0);
  if (!spec) return null;
  const cur = spec.options[idx] ?? spec.options[0];
  const isDark = spec.tone === 'dark';

  return (
    <div className={`m-ex-grid${isDark ? ' is-dark' : ''}`}>
      <div className={`m-ex-stage is-generic${isDark ? ' is-dark-stage' : ''}`} data-tone={spec.tone}>
        <div className="m-ex-gen-badge">
          {card.id === 'wind' ? <Waves size={14} /> : card.id === 'glass' ? <Sun size={14} /> : <Sparkles size={14} />}
          <span>{card.tag} · 实景工作台</span>
        </div>
        <h3 className="m-ex-gen-title">{cur.label}</h3>
        <strong className="m-ex-gen-metric m-hw-num">{cur.metric}</strong>
        <p className="m-ex-gen-body">{cur.summary}</p>
      </div>
      <div className={`m-ex-panel${isDark ? ' is-dark-panel' : ''}`}>
        <span className="m-ex-k">{spec.subtitle}</span>
        <div className="m-ex-stack-btns">
          {spec.options.map((op, i) => (
            <button
              key={op.label}
              type="button"
              className={`m-ex-chip is-wide${isDark ? ' is-dark' : ''}`}
              data-on={idx === i || undefined}
              onClick={() => setIdx(i)}
            >
              <span>{op.label}</span>
              <em className="m-hw-num">{op.metric}</em>
            </button>
          ))}
        </div>
        <p className="m-ex-note">在 Molis Work 里，每一张卡片背后都是一个可以继续用自然语言改大改小的真实插件。</p>
      </div>
    </div>
  );
}

/** 点击任意插件宇宙卡片后，在同款 Molis Work 工作台外壳内无缝展开的完整可交互主体 */
export function ExpandedPluginWorkspace({ card }: { card: CosmosCard }) {
  switch (card.id) {
    case 'war':
      return (
        <div className="m-ex-war-wrap" style={{ height: '100%' } as CSSProperties}>
          <LaunchDial interactive />
        </div>
      );
    case 'press':
      return <ExpandedPress />;
    case 'florist':
      return <ExpandedFlorist />;
    case 'disc':
      return <ExpandedDisc />;
    case 'stub':
      return <ExpandedStub />;
    case 'lumincode':
      return <ExpandedLumincode />;
    case 'rain':
      return <ExpandedRain />;
    case 'lamp':
      return <ExpandedLamp />;
    case 'shelf':
      return <ExpandedShelf />;
    case 'guard':
      return <ExpandedGuard />;
    case 'canary':
      return <ExpandedCanary />;
    case 'escapement':
      return <ExpandedEscapement />;
    default:
      return <ExpandedGeneric card={card} />;
  }
}
