---
phase: 08-bluetooth-controllers-across-all-openpuck-modes
plan: "01"
status: complete
subsystem: firmware, configurator
tags: [ble, hogp, rf, usb, webusb]
provides: [generic BLE input routing in receiver modes 0–14, shared S140 radio scheduling]
affects: [08-02]
commits: 1
plan_head_before: 7699e22
plan_head_after: ab936c875f39b087271a711d8932c62fd1eb1011
completed: 2026-12-07
---

# Phase 08 Plan 01: Generic BLE input summary

The receiver maps Bluetooth input through the selected USB presentation. The
shared S140 loop polls Steam RF, handles deferred pairing writes and services
dynamic USB mounting. The two BLE sources have separate volatile input indices.
The physical Steam RF slot map and both on-disk bond formats retain their layout.

| Modes | Input route |
| --- | --- |
| 0 Steam | Existing puck report path on an unbonded HID interface. Desktop fallback uses the Lizard mapper. |
| 1 Xbox 360 | Dedicated Bluetooth XInput route alongside the Steam RF route. |
| 2, 4–8, 11–12 | Existing stream builders and dynamic USB mount budget. |
| 3 Lizard | Existing shared desktop keyboard and mouse mapper. |
| 9, 10, 13 | Existing single-controller presentation, with BLE available when RF is idle. |
| 14 BLE | Existing two Bluetooth and one Steam RF generic HID interfaces. |

Clean PlayStation modes take saved BLE slots from a WebUSB-capable mode.
BLE reconnect uses the existing finite scan window. Physical mode changes,
power cycling, console enumeration and generic input in the expanded modes
remain pending hardware verification.

## Observed Xbox coexistence

The 2026-12-07 entry in [STATE.md](../../STATE.md) records receiver
FXB996026BF27, Xbox mode and WebUSB protocol 30. Linux captured Steam RF on
event9 and Xbox BLE on event10. Steam RF neutralized at 33.0 s and Xbox BLE
delivered deliberate input afterward. In the follow-up capture, Xbox BLE
neutralized at 25.9 s and Steam RF delivered all three requested A presses at
37.4–38.2 s. Exact controller firmware revisions were absent from the Xbox
coexistence record.

## Verification

- `make check CLANG_FORMAT=/tmp/openpuck-format18/clang_format/data/bin/clang-format` passed using clang-format 18.1.8.
- `PATH="$PWD/.venv-openpuck/bin:$PATH" XDG_CACHE_HOME=/tmp/openpuck-phase08-cache make build` passed on Adafruit Feather nRF52840. The existing Arduino cache location was read-only in the sandbox.
- `node --test tests/steam-rf-pairings.test.cjs tests/steam-rf-batch-firmware.test.cjs tests/ble-usb-mount.test.cjs tests/mode-switch-persistence.test.cjs` passed. The mode-switch fixture was already present in the working tree.
- `python3 tools/test-xinput.py` passed with UBSan, including dual-route input and neutral reports.

## Implementation decisions and pending verification

- Normal boots share the radio through S140. The one-shot puck CDC debug boot retains exclusive RF diagnostics. WebUSB protocol 31 exposes the staged-write restriction while S140 owns flash. The bootloader remains the firmware installation route in those sessions. Hardware testing should include radio timing with multiple connected slots.
- Firmware changes for the resumed tracer and the expanded routing were recorded in the same scoped implementation commit. The pre-existing Phase 06 and mode-switch edits were excluded.
- Plan 08-02 uses the measured [Steam BLE descriptor and report capture](08-STEAM-BLE-CAPTURE.md). Host recognition through OpenPuck remains pending.

## Self-Check: PASSED

The implementation commit is reachable, verification commands passed, and the Phase 08 capture is present.
