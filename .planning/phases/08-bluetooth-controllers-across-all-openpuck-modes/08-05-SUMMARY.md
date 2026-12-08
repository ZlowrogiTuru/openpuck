---
phase: 08-bluetooth-controllers-across-all-openpuck-modes
plan: "05"
status: complete
subsystem: firmware, usb, webusb
tags: [steam-controller, rf, ble, capacity]
requirements-completed: []
completed: 2026-12-08
---

# Plan 08-05 Summary

The operator approved `yield-to-offline` with incumbent priority. The four
Steam HID positions serve live controllers independently of the saved
pairings. A native Steam BLE controller can borrow an offline RF position.
A returning RF controller prefers its original position, uses another free
position when available, or waits at capacity. Allocation preserves all
bond records and the USB descriptors.

RF input, auxiliary reports, controller queries and output commands use
the current assignment. Receiver bond commands still address physical RF
slots. A retired interface drains its neutral and disconnect before
admitting another owner. WebUSB protocol 33 exposes the Steam HID waiting
mask. The configurator keeps the transport label and shows when a
controller is waiting for a position.

## Verification

- A clean archive of `8258760` passed `make check` with clang-format 18.1.8
  and `make build`. The build used 339,036 bytes of flash and 58,840 bytes
  of RAM.
- The native C++17 allocator test passed with warnings as errors. It
  covered native and generic BLE eligibility, full-capacity waiting,
  incumbent stability, fallback positions, and allocation around a
  retiring interface.
- The panel status fixture and the BLE USB mount, Steam BLE HOGP, Steam
  RF pairings, RF batch firmware and native XInput suites passed.
- Steam host identity, report delivery across the handover and the
  four-bond matrix remain pending in `08-07` Task 3 and `08-BENCH.md`.

## Commits

- `6c2147f` records the approved option and revised acceptance criteria.
- `8258760` implements runtime Steam HID allocation and WebUSB status.
