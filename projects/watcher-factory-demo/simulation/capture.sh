#!/usr/bin/env bash
# Usage: bash simulation/capture.sh <scratch directory>
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$1" "$here/../images"
tmp=$(realpath "$1")
archive="$tmp/watcher.tar.gz"
url=https://codeload.github.com/Seeed-Studio/SenseCAP-Watcher-Firmware/tar.gz/8e37f7ccd3d836bb99f483e0f6e74e8252406644
if [[ ! -f "$archive" ]]; then
    curl -fsSL "$url" -o "$archive"
fi
echo "cb1feb9590e97ef87bf963519d8222d92cfe41ee61e80c4d0e15a5c0268d61e7  $archive" | sha256sum -c
mkdir -p "$tmp/upstream"
tar xzf "$archive" -C "$tmp/upstream" --strip-components=1
components="$tmp/upstream/components"
lvgl="$components/lvgl"
ui="$tmp/upstream/examples/factory_firmware/main/view/ui"
sed -e '0,/#if 0/s//#if 1/' \
    -e 's/#define LV_MEM_SIZE .*/#define LV_MEM_SIZE (2048U * 1024U)/' \
    -e 's/#define LV_FONT_MONTSERRAT_\([0-9][0-9]\) 0/#define LV_FONT_MONTSERRAT_\1 1/' \
    -e 's/#define LV_COLOR_16_SWAP 0/#define LV_COLOR_16_SWAP 1/' \
    -e 's/#define LV_USE_QRCODE 0/#define LV_USE_QRCODE 1/' \
    "$lvgl/lv_conf_template.h" > "$tmp/lv_conf.input"
cmp -s "$tmp/lv_conf.input" "$tmp/lv_conf.h" || cp "$tmp/lv_conf.input" "$tmp/lv_conf.h"
# The vendor rLottie source includes this ESP header even when rLottie is disabled.
: > "$tmp/esp_heap_caps.h"
cmake -S "$lvgl" -B "$tmp/build" -DCMAKE_C_FLAGS="-O2 -I$tmp -DLV_CONF_PATH=$tmp/lv_conf.h"
cmake --build "$tmp/build" --target lvgl --parallel 2
# The generated UI delegates device actions to these callbacks.
{
    echo '#include "ui.h"'
    sed -n -E 's/^void ([A-Za-z_0-9]+)\(lv_event_t \* e\);$/void \1(lv_event_t *e) { (void)e; }/p' "$ui/ui_events.h"
} > "$tmp/device_callbacks.c"
cc -std=gnu11 -O2 -I$tmp -DLV_CONF_PATH="$tmp/lv_conf.h" -I"$components" -I"$ui" \
    "$here/capture.c" "$tmp/device_callbacks.c" "$ui"/*.c "$ui"/{screens,fonts,images,components}/*.c \
    "$tmp/build/lib/liblvgl.a" -lm -Wl,--gc-sections -o "$tmp/capture"
cd "$tmp"
./capture
python3 - "$here/../images" <<'PY'
from pathlib import Path
import sys
from PIL import Image, ImageDraw
for name in ("cover", "settings", "network", "camera"):
    frame = Image.open(name + ".ppm").convert("RGBA")
    mask = Image.new("L", frame.size)
    ImageDraw.Draw(mask).ellipse((0, 0, frame.width - 1, frame.height - 1), fill=255)
    frame.putalpha(mask)
    frame.save(Path(sys.argv[1]) / (name + ".png"))
PY
