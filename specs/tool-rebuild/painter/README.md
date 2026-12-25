# 画是怎么画出来的

一间房、一张桌子、一片花园，全部由脚本建出来，没有外来的模型、贴图和素材。`table.py` 在 Blender 里搭场景、出光和颜色，`strokes.js` 在 WebGL 里一笔一笔铺上去，`ship.mjs` 收成页面用的图。

一张 2600 宽的画，机器空闲时约 20 秒，内存吃紧时要四五分钟，所以一次只跑一张。

```bash
S=/tmp/tool-paint
```

先出花园，印到桌上那张明信片里（只做一次）：

```bash
node card.mjs $S/f-sill/full.png $S/postcard.raw
```

搭场景、下笔、收图，三步一张：

```bash
blender -b --factory-startup --python table.py -- '{"out":"/tmp/tool-paint/f-bench","view":"bench","w":2600,"spp":40,"bench":true,"card":"/tmp/tool-paint/postcard.raw"}'
```

```bash
node paint.mjs $S/f-bench 2600 1400 '{"out":"/tmp/tool-paint/f-bench/full.png"}' '{"out":"/tmp/tool-paint/f-bench/loose.png","loose":1}'
```

```bash
node ship.mjs $S/f-bench bench
```

`paint.mjs` 需要 `PLAYWRIGHT_MODULE` 和 `CHROMIUM_PATH` 两个环境变量。

## 页面上的七幅

| 名字 | 取景（`view`） | 其他参数 | 用在哪 |
| --- | --- | --- | --- |
| table | hero | | 首屏 |
| desk | desk | | 第二幕 |
| garden | sill | | 第三幕，也是明信片 |
| bench | bench | `bench`、`card` | 第四幕，平板上写着 12 |
| pots | pots | `card` | 第五幕 |
| lamp / lamp-off | hero | `hour:"evening"`、`card`、`lamp:2` / `lamp:1` | 第六幕，灯亮、灯灭 |
| dusk / dusk-off | dusk | 同上 | 结尾 |

傍晚的画下笔时加 `"evening":1`，不出大笔的那张。收图时把灯灭的那张作为第三个参数：`node ship.mjs $S/f-lampon lamp $S/f-lampoff`，会同时去一层灰、把灯光提暖。
