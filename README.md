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
| `indicator-basis` | SenseCAP Indicator Basis | `seeed-studio/sensecap-indicator-d1`, `seeed-studio/sensecap-indicator-d1l`, `seeed-studio/sensecap-indicator-d1pro`, `seeed-studio/sensecap-indicator-d1s` | `f500d64a-14f4-4e1d-ba28-c319a65fa916` |
| `indicator-lorahub` | SenseCAP Indicator LoRaWAN Gateway | `seeed-studio/sensecap-indicator-d1l-for-meshtastic` | `4fa9766f-c885-43d1-bee0-47d3814cceaf` |
| `knob-rgb` | SenseCAP Watcher Knob RGB | `seeed-studio/sensecap-watcher-w1-a` | `a2b8ca15-fa2f-4389-8435-dbd08a414ce5` |
| `watcher-factory-demo` | SenseCAP Watcher Factory Firmware | `seeed-studio/sensecap-watcher-w1-a` | `baa92c16-04e6-42b5-bb65-882fc182c20b` |
| `watcher-qrcode-reader` | SenseCAP Watcher QR Code Reader | `seeed-studio/sensecap-watcher-w1-a` | `c567ea1a-d0d1-4714-8a63-d81da84072da` |
| `watcher-speech-recognize` | SenseCAP Watcher Speech Recognize | `seeed-studio/sensecap-watcher-w1-a` | `4aa238ef-7ee2-4b77-8d16-84a3e91d8b87` |
| `xiaozhi` | XiaoZhi AI Voice Assistant | `seeed-studio/sensecap-watcher-w1-a` | `872e1afb-be9a-40ea-be63-17b84d357503` |

## Local Validation & Build

```bash
npm run validate
npm test
python3 scripts/build.py --all --out dist
```

## Return to EspHub Bootloader

Hold the listed button while powering on the board. Keep it pressed until the application samples it at startup.

| Board | Button |
|---|---|
| `seeed-studio/sensecap-indicator-d1` | Side User Button |
| `seeed-studio/sensecap-indicator-d1l` | Side User Button |
| `seeed-studio/sensecap-indicator-d1pro` | Side User Button |
| `seeed-studio/sensecap-indicator-d1s` | Side User Button |

For an in-app **Return to EspHub Bootloader** action, include `eh_agent.h` and call `eh_enter_bootloader()` after `eh_agent_start()` succeeds. The device restarts on success. If the call returns an error, report it in the application.

## Watcher factory firmware

The Watcher project keeps Seeed Studio's factory application together. Its custom flash layout includes an 8 MiB app slot, the upstream SPIFFS assets and the ESP-SR wake-word model image. Watcher settings use a dedicated NVS partition. Seeed's cloud and hosted voice features require per-device factory registration and credentials in `nvsfactory`. EspHub releases do not populate those credentials.

See the [host UI capture](projects/watcher-factory-demo/simulation/README.md) for the validation scope.
