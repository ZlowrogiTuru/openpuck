---
phase: 08-bluetooth-controllers-across-all-openpuck-modes
plan: "06"
status: complete
subsystem: firmware, usb, webusb
tags: [ble, diagnostics, horipad]
requirements-completed: []
completed: 2026-12-08
---

# Plan 08-06 Summary

Firmware records a saturating disconnect count and the last SoftDevice
reason for each BLE slot. WebUSB exposes the record through request
`0x32` and reply `0xB4`. A status capability bit prevents the
configurator from issuing the request to existing protocol 32 or 33
builds that do not support it. The reply uses the existing length byte,
for eight wire bytes including the header.

## Verification

- `make check` passed with clang-format 18.1.8.
- `g++ -std=c++17 -Wall -Wextra -Werror -I OpenPuck tests/native/ble_disconnect_log_test.cpp`
  and the resulting binary passed.
- `node --test tests/steam-rf-pairings.test.cjs` passed all 41 tests.
- `make uf2` passed from a clean snapshot with build ID `c19324fe`.
  UF2 SHA-256:
  `14d6eb180d32ba9bf65cb7b9d20bfd2be91a81f73ce606a7036a1bdf12c8f8e1`.
- Receiver `FXB996026BF27` reported build `c19324fe`, protocol 33 and
  both slots saved after flashing. Linux confirmed Xbox BLE and Steam
  BLE input in HORIPAD. Both Steam input trials completed without a
  spontaneous drop during capture.

| Observation | Slot 1 Steam BLE | Slot 2 Xbox BLE |
|---|---|---|
| First Steam input trial | Connected, count 0 | Connected, count 0 |
| Start of second trial, after the operator reported both pads disconnected during the wait | Connected, count 1, reason `0x13` | Connected, count 1, reason `0x13` |
| Controlled Steam power-off with the stick held off center | Waiting, count 2, reason `0x13`. Both held axes returned to 128. | Connected, count 1, reason `0x13` unchanged |

S140 defines `0x13` as Remote User Terminated Connection. The reason
does not identify the controller-side trigger for the earlier drops.
The controlled power-off produced both neutral axis events at
1796718450.726608, before the next diagnostic observation at
1796718450.848. See `08-BENCH.md` for device paths, hashes and captures.

## Mixed Steam RF and BLE labels

The bench has one Steam Controller. The second-controller precondition
for a simultaneous live RF/BLE test is unmet. The exact Wireless and
Bluetooth labels have fixture coverage. Live mixed labels and the
associated reconnect and neutral checks remain pending.

## Commits

- `c19324fe` implements BLE disconnect diagnostics.
- `4aa0bf5` records upload and build readback.
- `d07294c` records the second input trial and observed reason codes.
