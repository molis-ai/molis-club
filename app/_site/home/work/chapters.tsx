import type { ComponentType } from 'react';
import type { ChapterId } from '../../../../content/site/home-work';
import { Arrival } from './arrival';
import { Assistant } from './assistant';
import { Builder } from './builder';
import { Gallery } from './gallery';
import { Ripple } from './ripple';

/**
 * 章节登记表。页面顺序由 content/site/home-work.ts 的 homeChapters 决定，这里只管哪一章用哪个组件。
 * 加一章：先在 homeChapters 加一项，再在这里登记组件；类型会提醒漏掉的那一边。
 */
export const chapterViews: Record<ChapterId, ComponentType> = {
  arrival: Arrival,
  ripple: Ripple,
  builder: Builder,
  gallery: Gallery,
  assistant: Assistant,
};
