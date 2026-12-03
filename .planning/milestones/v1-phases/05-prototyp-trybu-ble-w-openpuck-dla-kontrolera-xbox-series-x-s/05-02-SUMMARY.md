---
phase: 05-prototyp-trybu-ble-w-openpuck-dla-kontrolera-xbox-series-x-s
plan: "02"
status: complete
requirements-completed: [BLE-02, BLE-03]
completed: 2026-12-02
---

# Plan 05-02 Summary

Two Xbox Series X|S 1914 pads and one Steam Controller ran concurrently
on the same nRF52840. The Xbox pads reported USB bcdDevice 5.0d during
Plan 05-01. Their full Xbox Accessories firmware versions were not
recorded.

- The deployed app-only firmware `0a046d0d` uses Adafruit nRF52 1.7.0,
  Feather nRF52840 and S140 6.1.1 on a nice!nano. The implementation
  gained separate USB joystick interfaces and persisted identities for
  both Xbox slots. Steam RF continues to use bounded S140 grants in
  BLE mode.
- Linux 7.2.11-arch1-1 recorded input on all three devices in a
  30-minute session. All 61 sampled statuses showed three live links.
  Steam RF had 76,043 unanswered polls out of 349,211 (21.8%) and
  zero radio-grant budget faults. The previous one-Xbox checkpoint
  established smooth Steam input with a connected Xbox and with BLE
  rescanning. The 30-minute trace measures poll loss and observed
  input events.
- Each interface returned its held trigger to zero on link loss and
  delivered fresh input after reconnecting. All three links returned
  without pairing across three physical USB replug cycles.
- Chromium confirmed both slot-specific BLE Forget operations.
  The other Xbox and Steam reconnected with each tested slot empty.
  Removing one inactive Steam record preserved both BLE links and the
  active Steam link. The original Steam record was restored byte for
  byte. Both Xbox slots were paired again and the prior boot-mode
  setting was restored.
- clang-format 18.1.8, trailing-comment lint, the Feather/S140 build,
  JavaScript syntax, the HOGP fixture and the native XInput regression
  suite passed.

[Bench measurements and hardware evidence](05-02-BENCH.md)
