#!/bin/bash
# 画一张：./run.sh <views.json 里的名字> [额外设定，如 '"orig":"en"'] [输出名]。要先有 $S/poster（见 README）
v=$1; o=${3:-art-$v}; px=$(node -p "require('$PT/views.json').views['$v'].px"); g=$(node -p "const v=require('$PT/views.json').views['$v'];Math.round(v.px*v.h/v.n)"); m=$(node -p "JSON.stringify(require('$PT/views.json').base['$v'.split('-')[0]].mood)")
w=$((px/2)); d=$S/st-$o
blender -b --factory-startup --python $PT/studio.py -- "{\"out\":\"$d\",\"view\":\"$v\",\"w\":$w,\"poster\":\"$S/poster\"${2:+,$2}}" 2>&1 | grep -i "error\|line " 
node $PT/paint.mjs $d $px $g "{\"out\":\"$S/$o.png\",\"mood\":$m}" && echo "$o $px×$g"
