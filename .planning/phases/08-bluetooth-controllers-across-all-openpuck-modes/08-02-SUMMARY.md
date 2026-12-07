---
phase: 08-bluetooth-controllers-across-all-openpuck-modes
plan: "02"
status: complete
subsystem: firmware, usb, ble
tags: [steam-controller, ble, usb, lizard, xinput]
requires:
  - phase: 08-01
    provides: Generic BLE routes and versioned transport status
provides:
  - Steam Controller BLE identity in Steam mode
  - Selected output presentation for BLE in alternate modes
  - Hardware evidence for Steam, Xbox 360 and Lizard modes
affects: [phase-08-verification]
actuals:
  tokens: 100
  tasks: 3
  commits: 4
tech-stack:
  added: []
  patterns: [Transport-qualified BLE status, mode-specific Steam puck HID presentation]
key-files:
  created: [.planning/phases/08-bluetooth-controllers-across-all-openpuck-modes/08-02-SUMMARY.md]
  modified: [OpenPuck/puck_hid.cpp, OpenPuck/mode_lizard.cpp, docs/index.html, OpenPuck/webusb_config.cpp]
key-decisions:
  - "The operator requires native Steam Controller identity exclusively in Steam mode. Other modes use their selected USB presentation."
  - "BLE transport labels describe the active transport independently of the USB presentation."
patterns-established:
  - "Steam mode uses the native Steam puck HID report descriptor. Lizard uses keyboard, mouse and consumer-control reports."
requirements-completed: []
coverage:
  - id: D1
    description: "Steam Controller BLE identity and input in Steam mode"
    requirement: BLE-02
    verification:
      - kind: manual_procedural
        ref: "08-BENCH.md, Steam mode Steam input test"
        status: pass
    human_judgment: true
    rationale: "Host recognition and controller input require physical receiver and Steam testing."
  - id: D2
    description: "BLE controllers use the selected USB presentation in alternate modes"
    requirement: BLE-01
    verification:
      - kind: manual_procedural
        ref: "08-BENCH.md, Xbox 360 XInput capture and Lizard keyboard events"
        status: pass
    human_judgment: true
    rationale: "Output mapping and multi-transport behavior require hardware input."
  - id: D3
    description: "BLE transport labels and RF/BLE bond persistence"
    requirement: BLE-03
    verification:
      - kind: unit
        ref: "tests/steam-rf-pairings.test.cjs"
        status: pass
      - kind: manual_procedural
        ref: "08-BENCH.md, persistence across mode changes and power cycle"
        status: unknown
    human_judgment: true
    rationale: "Physical labels and the complete mode matrix remain unverified."
duration: 165min
completed: 2026-12-07
---
# Phase 08 Plan 02 Summary

**Steam mode preserves native Steam identity while alternate modes present BLE controllers through the selected USB mapping**

## Performance

- **Duration:** 165 min across resumed sessions
- **Tasks:** 3 plan tasks, with hardware acceptance left open for unavailable matrix rows
- **Files modified:** Firmware presentation logic, plan scope, requirements, and bench evidence

## Accomplishments

- Added Steam Controller (2026) BLE identification and input in the Steam presentation.
- Revised Lizard HID descriptors so the mode presents mouse, keyboard and media controls. Linux observed BLE-triggered keyboard events on the keyboard interface.
- Verified Steam BLE input through XInput in Xbox 360 mode.
- Verified the two BLE bonds and saved RF bonds survive mode changes and a physical power cycle. BLE slot 2 reconnected without pairing after a power cycle and saved-device search.

## Verification

- make check with clang-format 18.1.8 passed.
- make build passed for Adafruit Feather nRF52840.
- Four Node regression suites passed: Steam RF pairings, RF batch firmware, Steam BLE HOGP, and BLE USB mount.
- Lizard firmware 88ee7d27 was installed and identified on the receiver.
- Earlier protocol-32 firmware captured XInput reports from Steam BLE in Xbox 360 mode.
- Lizard BLE input generated Linux keyboard events. Mouse movement was not independently captured.

## Hardware acceptance still open

The bench matrix lists a result for each mode ID. Modes 2 and 4–14, simultaneous Steam RF and BLE, physical Wireless and Bluetooth label display, and neutral-on-disconnect have not passed physical acceptance. Steam client listing under the revised Lizard firmware was not independently checked. See 08-BENCH.md.

## Decisions Made

The operator specified that controllers use the selected USB presentation in every mode. Native Steam identity is required only in Steam mode.

## Deviations from Plan

The Xbox 360 USB layout could not provide a separate native Steam identity. The operator clarified that identity in alternate modes is outside the intended behavior. The requirements and plan now reflect that scope.

## Next Phase Readiness

Automated checks pass. Phase 08 remains open until the pending hardware acceptance rows in 08-BENCH.md pass.

---
*Phase: 08-bluetooth-controllers-across-all-openpuck-modes*
*Completed: 2026-12-07*
