# Roadmap: OpenPuck

## Overview

Restore pairing migration from an original puck to OpenPuck and verify reconnect after power loss. Then document the feasibility of wireless Xbox Elite input.

## Phases

- [x] **Phase 1: Reliable pairing migration** (completed 2026-12-01)
- [x] **Phase 2: Xbox Elite feasibility** (completed 2026-12-01)
- [x] **Phase 3: Xbox Wireless receiver replacement** (completed 2026-12-01)
- [x] **Phase 4: Replacement receiver designs and OpenPuck Bluetooth** (completed 2026-12-02)
- [x] **Phase 5: Prototyp trybu BLE w OpenPuck dla kontrolera Xbox Series X|S 1914** (completed 2026-12-02)

## Phase Details

### Phase 1: Reliable pairing migration

**Goal:** A user can copy an existing Steam Controller pairing from an original puck and keep using it after power-cycling OpenPuck.
**Mode:** mvp
**Depends on:** Nothing (first phase)
**Requirements:** PAIR-01, PAIR-02
**Success Criteria:**

1. With an original puck selected, `Read pairings` detects an existing pairing and makes it available to copy.
2. A failed or stalled read ends with a clear error and the interface allows another attempt.
3. After copying the pairing, unplugging the original puck, and power-cycling OpenPuck, the controller reconnects without pairing again and its input reaches the host.

**Plans:** 1/1 plans complete
- [x] 01-01-PLAN.md — Confirm pairing migration and verify reconnect after power loss

### Phase 2: Xbox Elite feasibility

**Goal:** A reader can determine which wireless Xbox Elite connection options warrant investigation for OpenPuck.
**Mode:** mvp
**Depends on:** Nothing technical. Scheduled after Phase 1 to prioritize the pairing fix.
**Requirements:** COMP-01
**Success Criteria:**

1. The published note identifies the Xbox Elite models and wireless transports covered and cites the evidence for each finding.
2. The note records the relevant OpenPuck constraints and identifies claims still requiring hardware validation.

**Deliverable:** [Xbox Elite feasibility note](../../docs/XBOX_ELITE_FEASIBILITY.md)

### Phase 3: Xbox Wireless receiver replacement

**Goal:** Determine whether a reliable USB receiver can replace the failing Microsoft Xbox Wireless Adapter on Linux for the user's Series X|S controller. Compare OpenPuck, standalone ESP32 and another board or radio. Require Xbox Wireless to the receiver, USB input to Linux, Bluetooth for the second device and purchased parts below 60 PLN.
**Depends on:** Phase 2
**Requirements:** No formal requirement IDs. Phase 3 context decisions D-01–D-09 apply.
**Plans:** 1/1 plans complete
- [x] 03-01-PLAN.md — Verify the reference setup, assess receiver feasibility and define the conditional Linux prototype checks.

### Phase 4: Replacement receiver designs and OpenPuck Bluetooth

**Goal:** Investigate how to build a replacement receiver for the Series X|S pad on Linux and assess Bluetooth input as an optional OpenPuck feature.
**Depends on:** Phase 3
**Success Criteria:**

1. Compare buildable Xbox Wireless receiver architectures, including standalone hardware and an added radio or adapter. Document pairing, reconnect, Linux USB input, and purchased-parts cost against the Phase 3 limit of less than 60 PLN.
2. Assess Bluetooth/BLE controller input on the OpenPuck nRF52840, including bonding, reconnect, gamepad reports, and coexistence with Steam Controller RF. Identify whether a separate mode is needed and what switching to a second Bluetooth host would require.
3. Identify which design, if any, warrants a prototype, with concrete hardware and validation steps.

**Plans:** 1/1 plans complete
- [x] 04-01-PLAN.md — Compare receiver designs, assess Bluetooth input and recommend a prototype if supported.

### Phase 5: Prototyp trybu BLE w OpenPuck dla kontrolera Xbox Series X|S 1914

**Goal:** Enable an optional BLE mode in the OpenPuck configurator that exposes two Xbox BLE pads and one Steam RF controller as three independent Linux inputs.
**Requirements:** BLE-01, BLE-02, BLE-03
**Depends on:** Phase 4
**Success Criteria:**

1. Select the BLE mode in the configurator, open a pairing window and pair the reference Xbox 1914. Linux receives its controls including Share.
2. Two Xbox BLE pads and one Steam RF controller deliver independent input concurrently. A disconnected pad returns to neutral while the other devices continue working.
3. Stored controllers reconnect after receiver power loss. Configurator BLE bond removal preserves Steam bonds, and Steam bond management preserves BLE bonds.

**Plans:** 2/2 plans complete
**Wave 1**
- [x] 05-01-PLAN.md — Verify Xbox 1914 input through the configurator and Linux USB HID

**Wave 2**
- [x] 05-02-PLAN.md — Prove coexistence, isolated reconnect and independent bond management

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Reliable pairing migration | 1/1 | Complete    | 2026-12-01 |
| 2. Xbox Elite feasibility | — | Complete | 2026-12-01 |
| 3. Xbox Wireless receiver replacement | 1/1 | Complete    | 2026-12-01 |
| 4. Replacement receiver designs and OpenPuck Bluetooth | 1/1 | Complete    | 2026-12-02 |
| 5. Prototyp trybu BLE w OpenPuck dla kontrolera Xbox Series X\|S 1914 | 2/2 | Complete    | 2026-12-02 |

## Backlog

### Phase 999.1: Clear individual pairing slots (BACKLOG)

**Goal:** In the configurator, identify an occupied slot on the connected OpenPuck and remove its pairing after confirmation. Show the slot as free after the receiver confirms the change. Preserve all other pairings and receiver settings so the freed slot can be used to copy or pair another controller.
**Requirements:** TBD
**Plans:** 0 plans

Plans:
- [ ] TBD (promote with `$gsd-review-backlog` when ready)
