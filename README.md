# awesome-seeed-studio-sensecap

EspHub projects and firmware examples for the **Seeed Studio SenseCAP** series (`seeed-studio/sensecap-indicator-d1`, `seeed-studio/sensecap-indicator-d1l`, `seeed-studio/sensecap-indicator-d1l-for-meshtastic`, `seeed-studio/sensecap-indicator-d1pro`, `seeed-studio/sensecap-indicator-d1s`, `seeed-studio/sensecap-watcher-w1-a`).

## Supported Boards

| Board ID | Model | SoC | Flash | PSRAM |
|---|---|---|---|---|
| `seeed-studio/sensecap-indicator-d1` | Seeed Studio SenseCAP Indicator D1 | `esp32s3` | 8 MB (Quad) | — |
| `seeed-studio/sensecap-indicator-d1l` | Seeed Studio SenseCAP Indicator D1L | `esp32s3` | 8 MB (Quad) | — |
| `seeed-studio/sensecap-indicator-d1l-for-meshtastic` | Seeed Studio SenseCAP Indicator D1L for Meshtastic | `esp32s3` | 8 MB (Quad) | — |
| `seeed-studio/sensecap-indicator-d1pro` | Seeed Studio SenseCAP Indicator D1Pro | `esp32s3` | 8 MB (Quad) | — |
| `seeed-studio/sensecap-indicator-d1s` | Seeed Studio SenseCAP Indicator D1S | `esp32s3` | 8 MB (Quad) | — |
| `seeed-studio/sensecap-watcher-w1-a` | Seeed Studio SenseCAP Watcher W1-A | `esp32s3` | 32 MB (Quad) | Octal |

## Projects

| Slug | Name | Boards | EspHub Project ID |
|---|---|---|---|
| `backlight` | SenseCAP Indicator Backlight | `seeed-studio/sensecap-indicator-d1`, `seeed-studio/sensecap-indicator-d1l`, `seeed-studio/sensecap-indicator-d1pro`, `seeed-studio/sensecap-indicator-d1s` | `f500d64a-14f4-4e1d-ba28-c319a65fa916` |
| `chip-info` | SenseCAP Indicator D1L for Meshtastic Chip Info | `seeed-studio/sensecap-indicator-d1l-for-meshtastic` | `67ac00c3-b3af-4ca0-87c7-7a29ea1fd9d6` |
| `rgb-blink` | SenseCAP Watcher W1-A RGB Blink | `seeed-studio/sensecap-watcher-w1-a` | `a2b8ca15-fa2f-4389-8435-dbd08a414ce5` |

## Local Validation & Build

```bash
npm run validate
npm test
python3 scripts/build.py --all --out dist
```
