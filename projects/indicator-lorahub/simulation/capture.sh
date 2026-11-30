#!/usr/bin/env bash
# Usage: bash capture.sh <pinned upstream checkout> <scratch directory>
# Requires CMake, Ninja, a C compiler and Pillow.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
upstream=$(realpath "$1")
mkdir -p "$2"
temp=$(realpath "$2")
lvgl="$upstream/components/lvgl"
demo="$upstream/examples/indicator_lorahub/main"
ui="$demo/ui"
sed -e '0,/#if 0/s//#if 1/' -e 's/#define LV_MEM_SIZE .*/#define LV_MEM_SIZE (2048U * 1024U)/' -e 's/#define LV_FONT_MONTSERRAT_\(16\|20\|48\) 0/#define LV_FONT_MONTSERRAT_\1 1/' "$lvgl/lv_conf_template.h" > "$temp/lv_conf.input"
cmp -s "$temp/lv_conf.input" "$temp/lv_conf.h" || cp "$temp/lv_conf.input" "$temp/lv_conf.h"
cmake -G Ninja -S "$lvgl" -B "$temp/build" -DCMAKE_C_FLAGS="-DLV_CONF_PATH=$temp/lv_conf.h"
cmake --build "$temp/build" --target lvgl --parallel 3
cd "$temp"
cc -std=gnu11 -DLV_CONF_PATH="$temp/lv_conf.h" -I"$lvgl" -I"$upstream/components" -I"$demo" -I"$ui" -I"$here/stubs" "$here/capture.c" "$ui"/*.c "$ui"/{screens,fonts,images,components}/*.c "$temp/build/lib/liblvgl.a" -lm -o capture
./capture
mkdir -p "$here/../images"
python3 - "$here/../images" <<'END'
from pathlib import Path
import sys
from PIL import Image
for frame in Path('.').glob('*.ppm'):
    Image.open(frame).save(Path(sys.argv[1]) / (frame.stem + '.png'))
END
