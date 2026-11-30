# SenseCAP Watcher UI simulation

Run the capture from the repository root with a C compiler, CMake, Make, curl, tar, sha256sum and Python 3 with Pillow installed.

```sh
bash projects/watcher-factory-demo/simulation/capture.sh /tmp/watcher-capture
```

The capture starts the original Watcher `ui_init()` with its vendored LVGL on a 412 × 412 software framebuffer. It verifies the initial battery view, then renders the original home, settings, network status and live-camera guide screens. The LCD's circular outline is applied when writing the PNGs. See [capture.log](capture.log) for the run output.

The host selects screens directly and stubs the UI callbacks that would call device services. The camera guide uses the illustration embedded in Seeed's UI. The test does not exercise the live camera, audio, Bluetooth, cloud authentication, Wi-Fi or PMIC.
