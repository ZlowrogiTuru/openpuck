---
gsd_state_version: "1.0"
milestone: v1.1
milestone_name: Usuwanie pojedynczych parowań
current_phase: 08
current_phase_name: Bluetooth controllers across all OpenPuck modes
status: In progress
stopped_at: Wave 6 complete, ready for Wave 7
last_updated: "2026-12-08T08:28:55Z"
last_activity: 2026-12-08
last_activity_desc: HORIPAD BLE input and Steam disconnect neutralization verified
state_head: d07294cd3b09f4e836fd1455304c94845348b2a3
progress:
  total_phases: 3
  completed_phases: 2
  total_plans: 10
  completed_plans: 9
  percent: 90
---

# Project State

## Project Reference

See .planning/PROJECT.md (updated 2026-12-03).

**Core value:** A paired controller reconnects reliably whenever OpenPuck powers on.
**Current focus:** Phase 08 — Bluetooth controllers across all OpenPuck modes

## Current Position

Phase: 08 (Bluetooth controllers across all OpenPuck modes) — IN PROGRESS
Plan: 08-06 complete, 08-07 next
Status: Ready for Wave 7. Mixed Steam RF/BLE labels still need a second Steam Controller.
Last activity: 2026-12-08 — HORIPAD BLE input and Steam disconnect neutralization verified

Progress: [█████████░] 90%

## Accumulated Context

### Decisions

- Organize phases by the outcome delivered to the user.
- Complete pairing migration before documenting Xbox Elite feasibility.
- Phase 4 selects a boot-selected OpenPuck BLE prototype. No Xbox Wireless replacement cleared the evidence and parts gates. Hardware checks remain pending.

### Roadmap Evolution

- Phase 4 added to investigate replacement receiver designs and optional Bluetooth input in OpenPuck.
- On 2026-12-02 the user confirmed the pad was paired. The transport, Linux input and reconnect results were not specified.
- Phase 5 added: Prototyp trybu BLE w OpenPuck dla kontrolera Xbox Series X|S 1914
- Phase 6 added after Phase 5: Backlog item 999.1 promoted into v1.1 as one phase for individual Steam RF pairing removal.
- Phase 7 added: Batch-remove Steam RF pairings while preserving slot assignments

### Blockers/Concerns

- The Phase 3 Series X|S controller model and firmware version are unconfirmed.

## Session Continuity

**Last session:** 2026-12-08T08:28:55Z
**Stopped at:** Wave 6 complete, ready for Wave 7

**Plan 08-01:** Generic BLE routing and the shared S140 loop passed the firmware build, formatting, WebUSB checks and native XInput tests. Physical mode changes, power cycling and console enumeration remain pending.

**Xbox bench evidence (2026-12-07):** On OpenPuck FXB996026BF27 with the Phase 08 candidate in Xbox 360 mode (WebUSB protocol 30), Linux exposed two XInput routes. Single-pad captures identified Steam RF on event9 and Xbox BLE on event10. The receiver reported saved BLE slot 2 connected before the 120-second capture. Both routes recorded deliberate input. Steam RF's left stick neutralized at 33.0 s and Xbox BLE recorded deliberate movement afterward. Xbox BLE neutralized at 51.1 s and Steam RF continued reporting axis changes through 120.0 s. Large Steam RF movements were last observed in the 45–50 s window. In a follow-up capture, BLE slot 2 was connected before the test, Xbox BLE neutralized at 25.9 s, and Steam RF delivered all three requested A presses at 37.4–38.2 s. The two captures demonstrate continued intentional input on the other route after neutralization in both directions.

**Steam BLE evidence (2026-12-07):** BlueZ paired directly with a Steam Controller (2026), read firmware revision `6ae90bc5`, PnP ID `28de:1303` and the 372-byte HID Report Map, and received 45-byte input reports. See `08-STEAM-BLE-CAPTURE.md` in the phase directory. Recognition through OpenPuck remains pending.

**Plan 08-02 Task 2 decision:** The operator chose to preserve the full native Steam identity scope. The stock Valve receiver was measured and Steam configured the RF controller. Direct BLE exposed a generic zero-ID Linux HID device and Steam logged no configuration for it. Wired USB enumerated as 28de:1302 under hid-steam, with the same report descriptor as direct BLE. Steam also configured the wired controller as product 1302 with firmware build 6AE90BC5. Candidate f52e7e6 built and passed static checks and both RF fixtures. The checksum-verified candidate was uploaded and both BLE slot records remain saved. With operator approval, Steam BLE slot 1 was paired again and slot 2 was preserved. Steam configured product 1303 with firmware build 6AE90BC5. The operator confirmed Steam input works. WebUSB confirms BLE slot 1 connected, both BLE slots saved and no live RF slots. The operator has one Steam Controller, so simultaneous Steam RF and Steam BLE acceptance is pending hardware. Continue with alternate-mode and single-controller persistence checks. See `08-BENCH.md`.

**Wave 2 resume checkpoint:** Steam configured product 1303 in Lizard and the operator confirmed button input. After a physical receiver power cycle, both BLE slots and RF slots 2 and 3 were present. Steam BLE reconnected after the operator restarted the controller during a saved-device search, without pairing again. The receiver is back in Steam mode. Automatic recovery with the controller left on, live reconnect of slot 2, pre/post RF inventory, mixed Steam RF/BLE and the remaining USB modes are open. See `08-BENCH.md`.

**Xbox topology checkpoint:** The protocol-32 receiver delivered Steam BLE button and axis input over the dedicated XInput interface. The measured Xbox USB configuration exposes no puck HID interface, so native Steam recognition is still open. After a physical replug the receiver returned to Steam, BLE slot 2 connected without pairing, and the saved BLE and RF masks matched the readings before the mode switch. The scope decision below resolves the topology question. Continue with the remaining physical rows. See `08-BENCH.md`.

**Scope decision (supersedes the previous identity decision):** The operator requires native Steam Controller identity exclusively in Steam mode. All other modes present supported RF and BLE controllers through the selected USB mode. Transport labels remain based on the live link. Firmware 88ee7d27 was installed on the receiver. In Lizard, Linux exposed mouse and keyboard interfaces and BLE input produced key events. Mouse motion and Steam client listing remain unverified.

**Wave 4:** The operator selected handover for modes 9, 10 and 13. The active input retains control until disconnect, then a waiting live source can take over. Firmware build, clang-format 18, native handover and XInput, and four BLE/RF/USB suites passed. Physical console acceptance remains pending for 08-07.

**Wave 5:** Steam HID positions follow live routes. Native Steam BLE can borrow an offline RF position, and incumbents keep their routes until disconnect. Firmware, allocator, WebUSB and regression checks passed. The full physical matrix remains pending in 08-07.

**Wave 6:** Build `c19324fe` passed HORIPAD Xbox BLE input, Steam BLE input and controlled Steam BLE neutralization. Both slots recorded `0x13` between trials. A controlled Steam power-off recorded slot 1 count 2 and `0x13`. Task 3 remains pending a second Steam Controller. See `08-BENCH.md`.

**Resume file:** .planning/phases/08-bluetooth-controllers-across-all-openpuck-modes/08-07-PLAN.md
**Resume command:** `$gsd-execute-phase 08 --wave 7`.

### Deferred Phase 06 hardware UAT

The G-6-1 focus gap was resolved in the physical Chromium retest. Remaining hardware UAT is deferred until further notice at operator request.

**Resume file:** .planning/phases/06-clear-individual-pairing-slots/06-UAT.md
**Resume command:** `$gsd-verify-work 06`.

### v1 handoff

On 2026-12-02 at 14:05:28 UTC, Phase 5 and all v1 phases were complete.

**Phase 5 verification:** .planning/milestones/v1-phases/05-prototyp-trybu-ble-w-openpuck-dla-kontrolera-xbox-series-x-s/05-VERIFICATION.md
**Plan 05-02 bench:** .planning/milestones/v1-phases/05-prototyp-trybu-ble-w-openpuck-dla-kontrolera-xbox-series-x-s/05-02-BENCH.md
**Plan 05-01 evidence:** .planning/milestones/v1-phases/05-prototyp-trybu-ble-w-openpuck-dla-kontrolera-xbox-series-x-s/05-01-SUMMARY.md
**Phase 4 evidence:** .planning/milestones/v1-phases/04-replacement-receiver-designs-and-openpuck-bluetooth/04-VERIFICATION.md
**Phase 3 evidence:** .planning/milestones/v1-phases/03-xbox-wireless-receiver-replacement/03-FEASIBILITY.md
**Phase 2 evidence:** docs/XBOX_ELITE_FEASIBILITY.md (reviewed against COMP-01)
**Phase 1 evidence:** .planning/milestones/v1-phases/01-reliable-pairing-migration/01-VERIFICATION.md

Task 1 commit: `72547f9`. Firmware build, clang-format 18, trailing-comment lint, and synthetic browser and firmware fixtures passed. The firmware fixture injected open, short write, sync, close, and rename failures. The previous bond file remained unchanged in each case.

Task 2 passed. The user confirmed that after physically unplugging and reconnecting OpenPuck, button input reached the host without pairing again in Steam and Lizard modes. Linux 7.2.11-arch1-1 and Chromium 158.0.8127.88 Omarchy were present on the host. The test image was built from the Task 1 implementation. All four slots were read back empty before copying on OpenPuck FXB996026BF27, which was connected when the user reported success.

Task 3 verification passed. `make check`, trailing-comment lint and `make build` passed. Synthetic fixtures covered cancelled and empty reads, malformed replies, stalled reads and cleanup, stale completions, legacy firmware, four-record batches, mixed or entirely duplicate records, insufficient capacity, missing or mismatched acknowledgments, retry after a save with a lost reply, and reboot failure after a confirmed save. During the hardware session the configurator was updated to defer background button-map reads while a copy is held and to show capacity details when a batch cannot fit.

Task 4 passed. The user confirmed host button input after all three physical reconnects without re-pairing, with the original puck unplugged. Xbox and Steam were reported working. The individual cycles were not assigned to a specific USB mode in the confirmation.

## Quick Tasks Completed

| # | Description | Date | Commit | Status | Directory |
| --- | ------------- | ------ | -------- | -------- | ----------- |
| 261203-g0p | Verify WebUSB v27 BLE scan window on hardware · Evidence: [Summary and raw capture](quick/261203-g0p-verify-webusb-v27-ble-scan-window-on-har/SUMMARY.md) | 2026-12-03 | — | — | — |
| 261203-g7x | Pomiar automatycznego okna skanowania BLE po restarcie WebUSB v27 | 2026-12-03 | 6061a70 | complete | [261203-g7x-verify-automatic-webusb-v27-ble-scan-win](./quick/261203-g7x-verify-automatic-webusb-v27-ble-scan-win/) |
| 261203-gic | Close the 60-second BLE scan window | 2026-12-03 | — | complete | [261203-gic-close-60-second-ble-scan-window](./quick/261203-gic-close-60-second-ble-scan-window/) |
