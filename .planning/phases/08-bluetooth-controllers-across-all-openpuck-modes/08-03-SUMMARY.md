---
phase: 08-bluetooth-controllers-across-all-openpuck-modes
plan: "03"
status: complete
subsystem: firmware, usb, ble
tags: [pairing, reconnect, steam-controller, xbox, playstation]
requirements-completed: []
completed: 2026-12-07
---

# Phase 08 Plan 03 Summary

The operator approved `chord-labels-webusb` and the BLE-03 scope for clean
PlayStation modes 7, 8, 9 and 13. The existing USB descriptors were preserved.
Transport labels and the pairing panel are available in WebUSB modes.

In every USB mode, hold all four Steam Controller rear paddles and Select
or Xbox BLE View, LT and RT for 1.5 seconds on one connected controller.
The receiver starts saved-device search and opens the pairing window for the
lowest free slot. With both slots saved, the receiver searches existing
bonds and flashes twice. The LED blinks during a pairing attempt and lights
for one second after success. Both Xbox triggers must reach approximately
75% travel. Each input has an independent hold timer and release re-arm.
Startup still starts saved-device recovery. A controller connected directly
to the computer over USB needs a host-side command path to invoke this
receiver action. A physical receiver button is deferred.

The plan originally described a pairing-only chord used in clean modes.
The operator extended it to a shared pairing and search action across
modes. This uses the shared RF decode and BLE input paths, including
the dedicated Xbox and BLE USB presentations.

## Verification

- Native C++17 hold fixture passed with `-Wall -Wextra -Werror`. It covered
  threshold, single-fire, release, independent inputs and clock wrap.
- `make check` passed with clang-format 18.1.8.
- `make build` passed on the working tree and on an archive of commit
  `05adb2f`, the latter with 336,504 bytes of flash and 58,128 bytes of RAM.
- The Steam RF pairings, RF batch firmware, Steam BLE HOGP and BLE USB
  mount Node suites passed.
- Physical shortcut, LED and console acceptance are pending for 08-07.
  The implementation was not flashed during this wave.

## Commits

- `66c7ab0` records the operator decision and scope.
- `05adb2f` implements the shared shortcut and regression fixture.

Next wave: `$gsd-execute-phase 08 --wave 4`.
