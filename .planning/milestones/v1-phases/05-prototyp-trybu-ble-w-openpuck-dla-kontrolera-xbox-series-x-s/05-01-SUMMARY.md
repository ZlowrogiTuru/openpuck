---
phase: 05-prototyp-trybu-ble-w-openpuck-dla-kontrolera-xbox-series-x-s
plan: "01"
status: complete
requirements-completed: [BLE-01]
completed: 2026-12-02
---

# Plan 05-01 Summary

- The connected OpenPuck reports a nice!nano bootloader with S140 6.1.1. The application was built with Adafruit nRF52 1.7.0 for the Feather-compatible target. The original v23 application was read from the bootloader before flashing and verified against the app-only recovery UF2 under `build/recovery/`.
- Both Xbox Series controllers are model 1914. Both report USB `bcdDevice = 5.0d`. Full Xbox Accessories firmware versions remain unknown. The user approved proceeding with the Linux evidence.
- The tested image was `openpuck-05-01-ble-scan.uf2`, built from `e23cce31` plus the USB startup, reconnect and scan timeout fixes. Linux enumerated the joystick as `1209:4f51` on kernel `7.2.11-arch1-1`. A local udev rule provided WebUSB access on this host.
- `build/logs/05-01-xbox-ble-evtest.log` records four stick axes, independent `ABS_Z` and `ABS_RZ` trigger events, and the Share mapping reported as `BTN_START`. A separate inspection during the D-pad run recorded `ABS_HAT0X` and `ABS_HAT0Y` moving in both directions and returning to zero. A subsequent run replaced that D-pad log.
- `build/logs/05-01-xbox-ble-reconnect.log` records `BTN_SOUTH` and `BTN_TL2` returning to zero together after the controller was powered off while A was held. Linux kept the USB joystick connected. The user confirmed that the configurator returned to **Controller connected** after switching the pad back on normally.
- The user confirmed that the second Xbox controller did not connect during the one-pad isolation test. The user also confirmed the configurator showed **Pairing window expired** after about 30 seconds.

## HOGP capture

Five successive connections reported the same layout. Report ID 1 carries 16 bytes. The 283-byte Report Map is at `0x1c`, input value at `0x1e`, CCCD at `0x1f`, and Report Reference at `0x20`.

| Fields | Bit offsets |
| --- | --- |
| LX, LY, RX, RY | 0, 16, 32, 48 |
| LT, RT, hat | 64, 80, 96 |
| A, B, X, Y, LB, RB | 104, 105, 107, 108, 110, 111 |
| View, Menu, Xbox, LS, RS, Share | 114, 115, 116, 117, 118, 120 |

## Verification and follow-up

The one-pad checkpoint passed. The USB startup order, saved-key reconnect and S140 scan timeout were corrected during the bench session. The source additionally hides Steam RF recovery controls in BLE-only mode and refuses direct channel-retuning commands while the SoftDevice owns RADIO. This final guard was added after the tested image.

Plan 05-02 starts at the shared-radio gate. The source audit found direct RADIO access in Steam discovery, channel survey, channel handoff and connected exchanges. Connected exchanges also call logging and link-management code while the existing RX window is active. The shared-radio tracer needs to move the actual RF exchange and timing into a bounded S140 grant and process the captured reply in the firmware loop.
