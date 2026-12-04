---
phase: 05-prototyp-trybu-ble-w-openpuck-dla-kontrolera-xbox-series-x-s
status: passed
score: 3/3
verified: 2026-12-02
covered_files:
  - .planning/phases/05-prototyp-trybu-ble-w-openpuck-dla-kontrolera-xbox-series-x-s/05-01-PLAN.md
  - .planning/phases/05-prototyp-trybu-ble-w-openpuck-dla-kontrolera-xbox-series-x-s/05-01-SUMMARY.md
  - .planning/phases/05-prototyp-trybu-ble-w-openpuck-dla-kontrolera-xbox-series-x-s/05-02-BENCH.md
  - .planning/phases/05-prototyp-trybu-ble-w-openpuck-dla-kontrolera-xbox-series-x-s/05-02-PLAN.md
  - .planning/phases/05-prototyp-trybu-ble-w-openpuck-dla-kontrolera-xbox-series-x-s/05-02-SUMMARY.md
  - OpenPuck/OpenPuck.ino
  - OpenPuck/ble_hogp.cpp
  - OpenPuck/ble_hogp.h
  - OpenPuck/mode_ble.cpp
  - OpenPuck/mode_ble.h
  - OpenPuck/radio.cpp
  - OpenPuck/rf_link.cpp
  - OpenPuck/webusb_config.cpp
  - docs/index.html
covered_digest: "v4:sha256:eb5ceceb2ba1ea6d99c90ba040408e1f5d4ef5993c079130e8efe760ad895843"
---

# Phase 5 verification

| Requirement | Result | Bench evidence |
| --- | --- | --- |
| BLE-01 | Passed | The configurator opened a bounded pairing window. Linux received reference Xbox 1914 sticks, independent triggers, D-pad and Share. |
| BLE-02 | Passed | Two Xbox pads and Steam RF produced input on three separate Linux evdev devices. The 30-minute run captured events on every interface. A held LT returned to zero only on the power-cycled controller, and fresh input followed reconnect. |
| BLE-03 | Passed | All three saved controllers reconnected after each of three physical USB power cycles. Both BLE Forget actions preserved the other Xbox and Steam. Removing an inactive Steam bond preserved both Xbox links. The original Steam inventory was restored. |

The S140 6.1.1 build, repository checks, JavaScript syntax check,
HOGP fixture and native XInput regressions passed. The planned security
mitigations cleared the L1 gate. The measured Steam loss rate was 21.8%
with two BLE links in the 30-minute session. All 61 link-status samples
showed three live links and zero radio-grant budget faults.

[Plan 05-01 evidence](05-01-SUMMARY.md) · [Plan 05-02 bench evidence](05-02-BENCH.md) · [Security assessment](05-SECURITY.md) · [Review disposition](05-REVIEW-DISPOSITION.md)
