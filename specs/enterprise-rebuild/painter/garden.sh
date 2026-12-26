#!/bin/bash
# 画企业页的一张底图：garden.sh 输出.png 机位 时辰 宽 高 广角(如 1.) [paint|ref]
# 机位 6–12 见 garden.glsl.tpl 和 app/(site)/enterprise/views.ts；MASK=1 只画屏幕露出来的部分；SK 是移轴的比例（横,竖）。
# 需要 PLAYWRIGHT_MODULE（playwright-core 的入口文件）和 CHROMIUM_PATH。七个机位一次画完用 observer.sh。
: "${PLAYWRIGHT_MODULE:?请设为 playwright-core 的 index.mjs}" "${CHROMIUM_PATH:?请设为 Chromium 可执行文件}"
export PLAYWRIGHT_MODULE CHROMIUM_PATH
cd "$(dirname "$0")"
n=g_$(basename "$1" .png)
cx=$(python3 -c "print(round($4/$5/2,4))")
sed -e "s/@CAM@/$2/" -e "s/@HR@/$3/" -e "s/@MASK@/${MASK:-0}/" -e "s/@SK@/${SK:-1.,1.}/" -e "s/@CX@/$cx/" -e "s/@ZM@/$6/" garden.glsl.tpl > "$n.glsl"
node paint-room.mjs "$n" "$1" "$4" "$5" 0 0 1 -1 "${7:-paint}" 2>&1 | head -12
rm -f "$n.glsl"
