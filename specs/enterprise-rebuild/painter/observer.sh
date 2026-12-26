#!/bin/bash
# observer.sh out目录：画企业页七个观察者机位（横幅、手机竖版）和屏幕露出来的遮罩
cd "$(dirname "$0")"; O=$1; mkdir -p "$O"
# 名字 机位 时辰 宽 高 竖版高 竖版广角
while read -r n c h w t th z; do
  if [ -z "$TALL" ]; then
  bash garden.sh "$O/$n.png" $c $h $w $t 1.; MASK=1 bash garden.sh "$O/$n-k.png" $c $h $((w/2)) $((t/2)) 1. ref; fi
  SK=0.,.6 bash garden.sh "$O/$n-t.png" $c $h 1000 $th $z; MASK=1 SK=0.,.6 bash garden.sh "$O/$n-tk.png" $c $h 1000 $th $z ref
done <<'L'
morning 6 0 1992 960 680 .80
command 11 0 1992 1200 680 .94
noon 7 1 1992 960 680 .84
board 8 2 1992 960 680 .86
desk 10 2 1992 960 680 .86
dusk 9 3 1992 960 680 .86
night 12 4 2160 1254 1500 .62
L
