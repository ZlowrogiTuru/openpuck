---
status: complete
---

# 60-second BLE scan window

Saved Xbox controllers get a 60-second reconnect window when BLE initializes, when a saved slot resumes, or when WebUSB sends `0x2D`. WebUSB v27 reports state 7 for a saved slot waiting for another search. The RF bench opens a fresh window before the first scanner-on sample and before prompting for the final reconnect. It retains the v26 flow.

## Hardware evidence

- `8f9e8c0` records the [manual WebUSB search](../261203-g0p-verify-webusb-v27-ble-scan-window-on-har/SUMMARY.md). The scanner stopped between 59.903 and 60.155 s after `0x2D`. Steam RF and Xbox BLE 1 remained connected. A new search connected Xbox BLE 2.
- `6061a70` records the [automatic search after restart](../261203-g7x-verify-automatic-webusb-v27-ble-scan-win/SUMMARY.md). Xbox BLE 1 reconnected automatically. The scanner stopped between 63.461 and 63.662 s after the restart request. The firmware starts its timer at BLE initialization, so the restart-relative measurement includes startup time.

## Local verification

- `make check` passed with clang-format 18.1.8.
- Trailing-comment lint reported the same 125 violations as the parent tree, including five on untouched lines of `webusb_config.cpp`. The diff adds none.
- `node --check` passed for `run-bench.js` and the inline script in `docs/index.html`.
- `PATH="$PWD/.venv-openpuck/bin:$PATH" make uf2` generated `build/openpuck/OpenPuck.ino.uf2` (647,168 bytes). The build emitted a section-attributes warning for `.data.opk_ramfunc` and a Python escape-sequence warning from the core's UF2 converter.
- Hardware evidence comes from the two recorded tests. This task built the UF2 locally without flashing or rerunning the hardware bench.
