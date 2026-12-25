# Drop Agent 的画

2026-12-25。负责人看过第一阶段后定了「就用这幅」，已经写进页面。

题材是一间安静的画室。放映单原件装框挂在墙上，画架上是正在临摹的副本。从清晨到夜里，原件一直没人碰，画架上那张从铅笔稿变成中文版，夜里被拿走了，灯还照着原件。墙用灰蓝，接住这一页原来的颜色，也和 Tool 的米色窗边分开。

| 屏 | 时辰 | 画和内容怎么合上 |
| --- | --- | --- |
| 1 | 清晨 | 真的放映单放在墙上的框里。拎到画架前，轮盘在画布上张开 |
| 2 | 上午 | 换一件麻烦，画架上那张跟着变 |
| 3 | 午后 | 左边是框里的原件，右边在画架上画。印记做成墙上的展签 |
| 4 | 傍晚 | 画架上已经是中文版，同一份正拖进邮件 |
| 5 | 夜里 | 画架空了，灯照着原件。参数直接写在纸上 |

网页上的纸盖着画里同一块白纸的光，所以窗影会落在真的放映单上。放映单和网页材料里的配图也是程序画的，不再用照片。

第一阶段给负责人看的图在 [stage1/](stage1)：[画的定稿](stage1/boards/画的定稿.jpg)、[四页缩到 300 宽](stage1/boards/四页-缩到300宽.png) 和三张并排图。之后傍晚调亮了，画架的影子不再压在原件上。

## 画和页面怎么对上

每张画要把原件和副本留在哪，写在 [painter/views.json](painter/views.json)，单位是舞台宽的几分之一（宽屏 1300、平板 900、手机 358）。页面样式里的 `--x --y --w` 是同一组数字，`tests/matrix.test.mjs` 会核对。改位置要两处一起改，再重画那一张。

| 文件 | 做什么 |
| --- | --- |
| `sea.py` | 搭海边和灯塔 |
| `poster.mjs` | 把海边排成放映单的四种样子 |
| `studio.py` | 照 views.json 搭画室 |
| `strokes.js`、`paint.mjs` | 一笔一笔画，和 Link、Tool 同一套，只换了底稿那段 |
| `pack.mjs` | 收成 webp，放进 `public/site/drop-agent/` |

`kit.py` 取自 Tool 的 `table.py`。

## 重跑

先设好 `S`（临时目录）、`PT`（painter 目录）、`PLAYWRIGHT_MODULE`、`CHROMIUM_PATH`、`JOST`（Jost 的 woff2），再依次：

```bash
blender -b --factory-startup --python sea.py -- "{\"out\":\"$S/sea\"}"
```

```bash
node paint.mjs $S/sea 1420 1000 "{\"out\":\"$S/sea/full.png\",\"seed\":3,\"mood\":{\"uLo\":[0.95,0.92,0.85],\"uHi\":[0.7,0.78,0.81]}}" "{\"out\":\"$S/sea/loose.png\",\"seed\":3,\"loose\":1,\"mood\":{\"uLo\":[0.95,0.92,0.85],\"uHi\":[0.7,0.78,0.81]}}"
```

```bash
node poster.mjs $S/sea $S/poster
```

```bash
for v in hero turn copy away night hero-m turn-m copy-m away-m hero-s turn-s copy-s away-s night-s; do ./run.sh $v; done
```

```bash
node pack.mjs $S
```

灯塔那张：`sea.py` 加 `"scene":"coast"`，画成 960×640，存成 `$S/coast.png`。
