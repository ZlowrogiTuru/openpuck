# Phase 08 patterns

| Change | Existing pattern |
|---|---|
| BLE runtime and HOGP adapter | `OpenPuck/mode_ble.cpp` uses bounded setup steps, static slots, a mutex and pending input/neutral flags. `OpenPuck/ble_hogp.cpp` parses the report map and decodes input. |
| RF coexistence | `OpenPuck/OpenPuck.ino` pumps the existing BLE-mode shared RF path. `OpenPuck/radio.cpp` owns timeslot requests. `OpenPuck/rf_link.cpp` owns physical RF slot and link state. |
| USB dispatch and identity | `OpenPuck/controllers.h` defines presentation hooks. `OpenPuck/puck_hid.cpp` handles native Steam reports. `OpenPuck/usb_tx.cpp` pumps registered drains. |
| Configurator | `OpenPuck/webusb_config.cpp` and `docs/index.html` provide capability checks and per-device polling. `tests/steam-rf-pairings.test.cjs` exercises the browser logic with a synthetic transport. |
