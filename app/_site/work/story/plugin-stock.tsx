'use client';
import { useState } from 'react';
import { yuan } from '../../../../content/site/work-story/home-work';
import {
  RESTOCK_DAYS,
  STOCK_SPAN_DAYS,
  stockCopy,
  stockOptions,
  stockView,
  type StockSize,
} from '../../../../content/site/work-story/home-project';
import { AiLine, Crumb, HomeButton, RedoButton, Settled, Steps, SuggestedPill } from './plugin-parts';

// 插件三：首批备货。进来就是数据 Agent 按当前定价算好的三档：现金占用、卖完的时间、首月净赚同时可见。
// 人只做一件事：选一档。

export function StockPlugin({
  pick,
  decided,
  price,
  priceDecided,
  onPick,
  onDecide,
  onRedo,
  onHome,
}: {
  pick: StockSize;
  decided: boolean;
  /** 定价插件里当前的价；还没定就是建议价 */
  price: number;
  priceDecided: boolean;
  onPick: (size: StockSize) => void;
  onDecide: () => void;
  onRedo: () => void;
  onHome: () => void;
}) {
  const [fresh, setFresh] = useState(false);
  const copy = stockCopy;
  const views = stockOptions.map((option) => ({ option, view: stockView(option.size, price) }));
  const maxCash = Math.max(...views.map((v) => v.view.cash));
  const maxNet = Math.max(...views.map((v) => v.view.monthNet));
  const current = stockView(pick, price);
  const [doLabel, doSize, doUnit] = copy.decide(pick);

  return (
    <div className="m-wsp-plug m-wsp-stocking">
      <Crumb name={copy.name} source={copy.source(price, priceDecided)} onHome={onHome} />

      <div className="m-wsp-opts">
        {views.map(({ option, view }) => {
          const fill = Math.min(1, view.days / STOCK_SPAN_DAYS) * 100;
          const gap = Math.min(100 - fill, (RESTOCK_DAYS / STOCK_SPAN_DAYS) * 100);
          return (
            <button
              key={option.size}
              type="button"
              className="m-wsp-opt"
              data-on={option.size === pick || undefined}
              aria-pressed={option.size === pick}
              disabled={decided}
              onClick={() => onPick(option.size)}
            >
              <span className="m-wsp-opt-h">
                <span className="m-wsp-opt-n">
                  <span className="num">{option.size}</span>
                  <i>盒</i>
                </span>
                {option.suggested ? (
                  <SuggestedPill>{option.tag}</SuggestedPill>
                ) : (
                  <span className="m-wsp-pill">{option.tag}</span>
                )}
              </span>

              <span className="m-wsp-opt-r">
                <span className="m-wsp-m-l">{copy.cash}</span>
                <span className="m-wsp-opt-v num">{yuan(view.cash)}</span>
                <span className="m-wsp-bar">
                  <i style={{ width: `${(view.cash / maxCash) * 100}%` }} />
                </span>
              </span>

              <span className="m-wsp-opt-r">
                <span className="m-wsp-m-l">{copy.sellOut}</span>
                <span className="m-wsp-opt-v num">{view.when}</span>
                <span className="m-wsp-line" data-early={view.early || undefined}>
                  <i className="m-wsp-line-f" data-left={view.left > 0 || undefined} style={{ width: `${fill}%` }} />
                  {view.early && <i className="m-wsp-line-g" style={{ left: `${fill}%`, width: `${gap}%` }} />}
                </span>
                <span className="m-wsp-line-t num">
                  <span>{copy.axis[0]}</span>
                  {view.early && (
                    <span className="m-wsp-line-gap" style={{ left: `${fill + gap / 2}%` }}>
                      {copy.gap}
                    </span>
                  )}
                  <span>{copy.axis[1]}</span>
                </span>
              </span>

              <span className="m-wsp-opt-r">
                <span className="m-wsp-m-l">{copy.monthNet}</span>
                <span className="m-wsp-opt-v num">{yuan(view.monthNet)}</span>
                <span className="m-wsp-bar" data-tone="sage">
                  <i style={{ width: `${(view.monthNet / maxNet) * 100}%` }} />
                </span>
                {view.early && view.missed >= 50 && (
                  <span className="m-wsp-opt-sub num">{copy.missed(view.missed)}</span>
                )}
              </span>

              <span className="m-wsp-opt-risk">{view.risk}</span>
            </button>
          );
        })}
      </div>

      <div className="m-wsp-foot">
        {decided ? (
          <>
            <Settled>{copy.settled(pick)}</Settled>
            <Steps items={copy.after(pick)} play={fresh} />
            <span className="m-wsp-gap" />
            <RedoButton
              onRedo={() => {
                setFresh(false);
                onRedo();
              }}
            />
            <HomeButton onHome={onHome} />
          </>
        ) : (
          <>
            <AiLine>{current.remark}</AiLine>
            <button
              type="button"
              className="m-ws-btn"
              onClick={() => {
                setFresh(true);
                onDecide();
              }}
            >
              {doLabel} <span className="num">{doSize}</span> {doUnit}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
