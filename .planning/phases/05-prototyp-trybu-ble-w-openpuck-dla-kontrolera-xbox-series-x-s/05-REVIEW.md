---
phase: 05-prototyp-trybu-ble-w-openpuck-dla-kontrolera-xbox-series-x-s
reviewed: 2026-12-02T14:04:00Z
depth: standard
files_reviewed: 9
files_reviewed_list:
  - OpenPuck/OpenPuck.ino
  - OpenPuck/ble_hogp.cpp
  - OpenPuck/ble_hogp.h
  - OpenPuck/mode_ble.cpp
  - OpenPuck/mode_ble.h
  - OpenPuck/radio.cpp
  - OpenPuck/rf_link.cpp
  - OpenPuck/webusb_config.cpp
  - docs/index.html
findings:
  critical: 0
  warning: 2
  info: 0
  total: 2
  necessity: 0
status: issues_found
---

# Phase 5 code review

## Narrative findings

### WR-01: Failed reconnect setup requires a receiver restart

In `OpenPuck/mode_ble.cpp`, a setup timeout or GATT discovery error
moves a saved slot to Error. The scanner only attempts saved slots
in Reconnecting. Normal link loss returns Ready to Reconnecting, which
worked on the bench. A future retry policy could distinguish temporary
setup failures from authentication failures that require pairing again.

### WR-02: An index-write failure can follow successful key deletion

In `OpenPuck/mode_ble.cpp`, Forget removes the Bluefruit key before
persisting the slot index. If the second operation fails, the
configurator reports failure even though the pad has already lost its
key. Startup ignores the stale index entry when the key is absent.
A future UI can report this partial outcome separately.
