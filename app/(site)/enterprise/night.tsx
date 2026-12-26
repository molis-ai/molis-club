'use client';

import { useRef, useState } from 'react';
import { enterprise } from '../../../content/site/enterprise';
import { ContactForm } from '../../_site/contact-form';
import { inquiry } from '../pricing/plan';
import { useChoice } from '../pricing/use-choice';
import type { Vars } from '../../_site/ui';
import { Scene, place, useStage } from './room';
import { deskOf } from './views';

// ⑦ 夜里的报名表。来意固定为企业合作，提交契约不变（/api/join，见 app/_site/contact-form.tsx）。
// 人数写进留言的第一句：访客先写字再选人数，也不会丢。方案页选过的接入方式照旧预填。

const { night } = enterprise;

/**
 * 夜里的屋子：人都走了，屏幕还亮着，东西还在慢慢递。访客开始填表，一张桌子亮起台灯；发出去以后，几盏都亮。
 * 亮不亮由样式看表单的状态决定（enterprise.css 的 .en-night:has(…)）。
 */
export function NightSky() {
  const stage = useStage('night', 0.15);
  return (
    <div className="en-sky">
      <Scene view="night" stage={stage}>
        {(['me', 'lin', 'zhou', 'su'] as const).map((person, index) => (
          <i
            key={person}
            className="en-lamp"
            style={
              { ...place('night', deskOf(person)), '--order': index } as Vars
            }
            aria-hidden="true"
          />
        ))}
      </Scene>
    </div>
  );
}
const lead = new RegExp(
  `^(?:${night.sizes.map((size) => night.count(size)).join('|')})\\n?`,
);

export function NightForm() {
  const choice = useChoice();
  const card = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState('');

  const pick = (next: string) => {
    setSize(next);
    const field = card.current?.querySelector('textarea');
    if (!field) return;
    const rest = field.value.replace(lead, '');
    // 走原生赋值再派发 input，表单组件才会当作访客写的字收下
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      'value',
    )!.set!.call(field, `${night.count(next)}\n${rest}`);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  };

  return (
    <div className="en-form" ref={card}>
      <fieldset>
        <legend>{night.size}</legend>
        {night.sizes.map((item) => (
          <label key={item}>
            <input
              type="radio"
              name="en-size"
              value={item}
              checked={size === item}
              onChange={() => pick(item)}
            />
            <span>{item}</span>
          </label>
        ))}
      </fieldset>
      <ContactForm
        fixed="enterprise"
        titleAs="h3"
        idPrefix="ent"
        seed={inquiry(choice)}
      />
    </div>
  );
}
