---
phase: 08-bluetooth-controllers-across-all-openpuck-modes
plan: "04"
status: complete
subsystem: firmware
tags: [ble, rf, usb, handover]
requires: [08-01, 08-02, 08-03]
provides: [single-controller handover, concurrency audit]
affects: [08-07]
requirements-completed: []
completed: 2026-12-07
commits: 3
plan_head_before: 4c1291d35beb5b44676df3270dd0a91cff802db2
plan_head_after: c6b3a36c74b106d77dd57852a753f8b67415aa7f
actuals:
  tokens: 7080
  tasks: 4
  commits: 3
---

# Plan 08-04 Summary

## Task 1 — Operator decision

- Gate 1: `handover`. The incumbent remains active until disconnect. A second pad can connect and wait.
- Gate 2: inapplicable because the operator selected handover.
- Accepted BLE-01 narrowing: Narrowed for modes 9, 10 and 13 (option handover): Steam RF and BLE controllers do not contribute to the same console report at the same time. Each report comes from one active source, and the other source takes over on disconnect.

## Task 4 — Read-only concurrency audit

Source hash before audit: 69353525aeeefc53eda6ecf1eca1a85c647f39a1eafd6a97d9fa5062c4fdf998

The dynamic mount path combines recently replying RF slots and connected
BLE inputs in one mask. It preserves surviving interface assignments, adds
new slots up to the budget, and commits each source index to `g_usbToBond`.
With the default `CFG_TUD_HID=6` and `NSLOT=4`, all four modes have four
controller interfaces available. The table describes selection within
that budget. Simultaneous new arrivals are considered in slot order when
capacity is exhausted (Makefile:32, OpenPuck/bonds.h:11,
OpenPuck/OpenPuck.ino:192–210, OpenPuck/usb_mount.cpp:30–40, 53–79, 89–113,
141–168).

| Mode | Dispatch (file, symbol) | Source selection (file, symbol) | Presentation | Reads RF | Reads BLE | Selects one source first | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 7 | controllers.cpp, `controllerFor` → `g_ps5Ctl` | mode_ps5.cpp, `Ps5Controller::task` | one interface per live source | yes | yes | no | [VALIDATED] controllers.cpp:39–42, mode_ps5.cpp:238–242, 265–283 |
| 8 | controllers.cpp, `controllerFor` → `g_hidGyroCtl` | mode_hidgyro.cpp, `HidGyroController::task` | one interface per live source | yes | yes | no | [VALIDATED] controllers.cpp:43–46, mode_hidgyro.cpp:200–204, 227–245 |
| 11 | controllers.cpp, `controllerFor` → `g_dinputCtl` | mode_dinput.cpp, `DInputController::task` | one interface per live source | yes | yes | no | [VALIDATED] controllers.cpp:49–50, mode_dinput.cpp:243–246, 267–287 |
| 12 | controllers.cpp, `controllerFor` → `g_sinputCtl` | mode_sinput.cpp, `SInputController::task` | one interface per live source | yes | yes | no | [VALIDATED] controllers.cpp:51–52, mode_sinput.cpp:334–337, 361–385 |

Operator gate required: none

Reconnect and USB enumeration timing require a physical host and pads.

## Implementation and verification

- `757e7b4` recorded the decision before firmware work.
- `cb1c0d4` implemented and tested Original Xbox handover. RF still builds
  from its raw 0x45/0x42 report, preserving pad coordinates and shortcut
  masking. BLE uses its existing synthetic 0x45 format through the shared
  conversion. A newly selected RF source supplies its own raw report.
- `c6b3a36` extended the policy to PS3 and PS5 authentication and closed
  WR-02. PS3 and PS5 retain the selected slot for their source-specific
  stick, motion, and touch handling. PS5 drains a signing response from
  a previous source without publishing it, preserving one report in
  flight and the existing authentication pipeline.
- The incumbent is retained while live. When there is no incumbent, the
  lowest live slot wins. RF liveness uses the existing 1,200 ms reply
  window. Rumble in modes 9, 10 and 13 uses the existing RF relay only
  while RF is the active source. A waiting RF pad receives no console
  rumble, and the existing paths provide no BLE rumble.
- Task 2, its automated tracer feedback gate, and Task 3 passed the
  clang-format 18.1.8 preflight, `make check`, the native C++17
  `single_pad_merge_test` compiled with `-Wall -Wextra -Werror`, and
  `make build` with `.venv-openpuck/bin` on PATH and
  `XDG_CACHE_HOME=/tmp/openpuck-wave3-cache`. The final working-tree
  build used 337,056 bytes of flash and 58,136 bytes of RAM. An initial
  tracer link failure was fixed by restoring the original
  `XboxOgController::usbIdentity` definition before rerunning the checks.
- A separate trailing-comment lint run reported two existing violations
  in `mode_ps3.cpp`. Both reproduce at the plan base.
- Task 4 passed the source hash, row count, status tag, and operator gate
  checks. The code review disposition and the approved requirements
  wording agree. USB descriptors, WebUSB registration, and the `psClean`
  expression were preserved.

## Physical verification pending

Use 08-07 Task 2 and 08-BENCH.md rows 9, 10, and 13. Test RF-first and
BLE-first, a waiting pad holding buttons and moving sticks, handover when
the incumbent disconnects, incumbent stability when the old pad returns,
and neutral with both pads disconnected. Verify RF rumble while RF is
active and its absence on a waiting RF pad, source-specific report
behavior, console enumeration, and the PS5 authentication and signing
round trip. No hardware was flashed during this plan.
