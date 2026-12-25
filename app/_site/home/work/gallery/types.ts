import type { ComponentType } from 'react';

/**
 * 画廊里一件插件要交出的两样东西。
 * Thumb：陈列时的缩略画面，静态、不可操作，铺满父元素（父元素约 4:3，宽 280–420px），一眼看出是什么。
 * Panel：展开后的可操作界面，铺满工作台正文（逻辑尺寸 1264×668；手机上宽度 100%、高度随内容）。
 */
export interface GalleryPluginView {
  Thumb: ComponentType;
  Panel: ComponentType;
}
