---
phase: 08-bluetooth-controllers-across-all-openpuck-modes
plan: "04"
---

# Plan 08-04 Summary

## Task 1 — Operator decision

- Gate 1: `handover`. The incumbent remains active until disconnect. A second pad can connect and wait.
- Gate 2: inapplicable because the operator selected handover.
- Accepted BLE-01 narrowing: Narrowed for modes 9, 10 and 13 (option handover): Steam RF and BLE controllers do not contribute to the same console report at the same time. Each report comes from one active source, and the other source takes over on disconnect.
