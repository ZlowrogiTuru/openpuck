---
phase: 08-bluetooth-controllers-across-all-openpuck-modes
reviewed: 2026-12-07T12:13:59Z
depth: standard
status: issues_found
findings:
  critical: 0
  warning: 3
  info: 0
---

# Phase 08 Code Review

Reviewed the committed implementation delta from `7699e22` through `bb44193`. These findings are scope and capacity gaps that require a decision before changing the console-facing USB topology.

## Warnings

### WR-01 — Four clean modes have no in-mode BLE pairing or transport labels

`OpenPuck/OpenPuck.ino:189–208,262` skips the WebUSB interface when `modeIsCleanPS` is true. That includes PS5 game, DS4 game, PS3, and PS5 console authentication. A saved BLE controller can reconnect there, but pairing commands and live transport labels require a different mode. Establish an in-mode management path that preserves clean enumeration or record a user-approved scope decision.

### WR-02 — Three single-controller modes suppress BLE while RF is active

`OpenPuck/mode_xbox_og.cpp:780–798` publishes BLE only when the RF slot is idle. `OpenPuck/mode_ps3.cpp:107–115` and `OpenPuck/mode_ps5_auth.cpp:142–150` likewise select live RF first. This contradicts simultaneous RF and BLE output in every shipped mode. Preserve the existing single-controller console presentation while resolving whether these three modes require independent input or an approved fallback.

### WR-03 — Four saved RF bonds exhaust the Steam BLE USB report positions

`OpenPuck/puck_hid.cpp:1137–1154` assigns BLE input only to unused RF positions. With all four RF bond records occupied, the allocator skips every interface and suppresses BLE USB reports even when the RF pads are offline. The configurator can still display Bluetooth Connected, as status reflects the BLE link. Specify and test the behavior at that capacity without deleting either type of pairing.
