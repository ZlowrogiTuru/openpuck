# Roadmap: OpenPuck

## Milestones

- ✅ **v1** completed Phases 1–5. [Archived roadmap](milestones/v1-ROADMAP.md)
- 🚧 **v1.1 Usuwanie pojedynczych parowań** covers Phases 6–8.

## v1.1 — Usuwanie pojedynczych parowań

Phase 6 promotes backlog item 999.1 and delivers individual Steam RF pairing removal on a connected OpenPuck through the WebUSB configurator.

## Phases

- [ ] **Phase 6: Clear individual pairing slots** - Confirm removal of one saved Steam RF pairing and reuse its slot.
- [ ] **Phase 7: Batch-remove Steam RF pairings while preserving slot assignments**
- [ ] **Phase 8: Bluetooth controllers across all OpenPuck modes**

## Phase Details

### Phase 6: Clear individual pairing slots

**Goal**: Users can free a selected Steam RF slot from the WebUSB configurator and reuse it while preserving other pairings and receiver settings.
**Depends on**: Nothing
**Requirements**: PAIR-03, PAIR-04, PAIR-05, PAIR-06
**Success Criteria**:

1. The configurator identifies all four physical Steam RF slots on the connected OpenPuck and shows the correct occupied and free positions, including occupied slots for offline controllers.
2. The user can confirm removal of the selected occupied slot. Canceling preserves all saved pairings and receiver settings.
3. When the receiver replies, the configurator shows the selected slot as free only after the receiver confirms that it saved the deletion. A failed save leaves the slot occupied.
4. If the reply is lost, a fresh read of the connected receiver resolves the slot's status. The configurator shows it as free only if that read confirms it is empty.
5. After a physical OpenPuck power cycle, the deleted slot is still free, retained Steam pairings keep their original slots and reconnect, and saved Xbox BLE pairings and receiver settings persist. In a hardware check with an original puck, OpenPuck, and a Steam Controller, users can refill the freed slot through pairing or pairing transfer.

**Plans:** 1/2 plans executed
**Wave 1**
- [x] 06-01-PLAN.md — Add Steam RF slot removal and verify persistence, reconnect recovery, and reuse.

**Wave 2**
- [x] 06-02-PLAN.md — Preserve Steam RF row focus through inventory polling (G-6-1).
**UI hint**: yes

### Phase 7: Batch-remove Steam RF pairings while preserving slot assignments

**Goal:** Remove selected saved Steam RF pairings in a single transaction through the OpenPuck WebUSB configurator while preserving all other physical slot assignments, Xbox BLE pairings, and receiver settings.
**Requirements**: PAIR-07, PAIR-08, PAIR-09
**Depends on:** Phase 6
**Plans:** 1/1 plans executed

**Success Criteria** (what must be TRUE):
1. Users can select individual occupied physical slots and review the current connection state and disconnect warning for each selected slot before confirming. Cancel retains the selection and a changed pairing invalidates its confirmation.
2. A confirmed save frees exactly the selected physical slots and reports how many pairings were removed. An acknowledged save failure keeps the original pairings and allows a new confirmation.
3. If the reply is lost, the configurator classifies the outcome from fresh readback of the original receiver and offers a read-only retry if readback fails. Other receivers remain independently manageable.
4. A power cycle preserves unselected physical slot assignments, Xbox BLE pairings, and receiver settings. Freed slots can be reused.

**Wave 1**
- [x] 07-01-PLAN.md — Implement atomic batch removal and read-only recovery, then verify preservation of physical slot assignments.

### Phase 8: Bluetooth controllers across all OpenPuck modes

**Goal:** Pair, reconnect, and use Bluetooth controllers in every OpenPuck mode that presents the configurator, and in clean PlayStation modes 7, 8, 9 and 13 only as recorded for chord-labels-webusb. Bluetooth is an input transport available alongside Steam RF so multiple controllers can share one puck. A Steam Controller connected over Bluetooth appears to the host as a Steam Controller. For each connected Steam Controller, the configurator displays the actual active transport as `Wireless` for Steam RF or `Bluetooth` for BLE, in every OpenPuck mode that presents the configurator, and not in clean PlayStation modes 7, 8, 9 and 13 (chord-labels-webusb). Other Bluetooth controllers use the selected OpenPuck mode's output mapping. Saved Bluetooth pairings remain available when switching modes.
**Depends on:** Phase 7
**Requirements:** BLE-01, BLE-02, BLE-03, BLE-04
**Plans:** 4/7 plans executed (gap closure 08-03 to 08-07 planned)
**UI hint:** yes

**Success Criteria**:

1. Every shipped receiver mode can pair and reconnect supported BLE controllers while Steam RF continues to work concurrently. Narrowed for modes 9, 10 and 13 (option handover): Steam RF and BLE controllers do not contribute to the same console report at the same time. Each report comes from one active source, and the other source takes over on disconnect.
2. Steam Controllers retain native identity in Steam mode. In all other modes, each supported controller follows the selected USB presentation. In Steam mode (yield-to-offline), native Steam BLE can borrow an unused or offline RF position within the four HID positions. Live RF and connected BLE incumbents keep their routes. A returning RF controller uses a free position or waits without losing its pairing.
3. The configurator labels each connected Steam Controller by its active transport and exposes available BLE pairing controls in every OpenPuck mode that presents the configurator, and not in clean PlayStation modes 7, 8, 9 and 13 (chord-labels-webusb). Narrowed for clean PlayStation modes 7, 8, 9 and 13 (chord-labels-webusb): transport labels and BLE pairing controls appear only when the configurator connects from a WebUSB-capable mode, and clean modes have no configurator.
4. Saved BLE and Steam RF pairings survive mode switches and power cycles.

**Wave 1**
- [x] 08-01-PLAN.md — Verify concurrent RF and BLE through the production input and configurator paths, then extend them across receiver modes.

**Wave 2**
- [x] 08-02-PLAN.md — Deliver Steam Controller identity and transport reporting. Remaining hardware matrix checks are tracked in 08-07.

**Gap closure (from 08-VERIFICATION.md and 08-REVIEW.md)**

**Gap closure, wave 3**
- [x] 08-03-PLAN.md — Shared BLE pairing and saved-device search shortcut, with clean PlayStation WebUSB scope recorded.

**Gap closure, wave 4**
- [x] 08-04-PLAN.md — Single-controller handover in modes 9, 10 and 13. Physical acceptance is tracked in 08-07.

**Gap closure, wave 5**
- [ ] 08-05-PLAN.md — Steam BLE route at full RF bond capacity (WR-03): operator decision, allocation tracer, unrouted status and configurator note.

**Gap closure, wave 6**
- [ ] 08-06-PLAN.md — BLE disconnect reason record, HORIPAD bench row 2 reproduction, and live mixed-label confirmation.

**Gap closure, wave 7**
- [ ] 08-07-PLAN.md — Bench acceptance for rows 4 to 14, BLE persistence across mode changes and power cycle, and four-bond capacity.

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 6. Clear individual pairing slots | 2/2 | Hardware UAT passed | 2026-12-04 |
| 7. Batch-remove Steam RF pairings while preserving slot assignments | 1/1 | Hardware UAT passed | 2026-12-04 |
| 8. Bluetooth controllers across all OpenPuck modes | 4/7 | In Progress | — |

## Backlog

### Phase 999.2: Revisit native Xbox Wireless support (BACKLOG)

**Goal:** Determine whether OpenPuck can receive input from the target Xbox controller over Xbox Wireless as the original Microsoft adapter does. Use the connected Microsoft adapter (USB ID `045e:02fe`, `XBOX ACC`) as a reference. Record the controller model and firmware, verify pairing, live input and reconnect with the original adapter, and assess whether OpenPuck can support the same transport directly or by integrating the adapter. Revisit the findings from Phases 3 and 4 using that hardware evidence.
**Requirements:** TBD
**Plans:** 0 plans

Plans:
- [ ] TBD (promote with $gsd-review-backlog when ready)
