# OpenPuck

## What This Is

OpenPuck is receiver firmware for the nRF52840 that connects Steam Controllers wirelessly and exposes their inputs to a USB host. Its WebUSB configurator manages device settings and pairing transfers. An optional BLE mode exposes one Steam Controller over RF and up to two Xbox Series X|S 1914 pads over BLE as independent USB inputs.

## Core Value

A paired controller reconnects reliably whenever OpenPuck powers on.

## Requirements

### Validated

- ✓ Receive Steam Controller input over RF and forward it to a USB host in supported controller modes.
- ✓ Pair Steam Controllers and store bond records on the receiver.
- ✓ Configure OpenPuck through the WebUSB interface in supported modes.
- ✓ Run separate Steam RF and Xbox BLE inputs concurrently and manage their saved pairings independently — Phase 5.

- ✓ Migrate pairings from an original puck and reconnect after power loss — Phase 1.
- ✓ Document Xbox Elite wireless feasibility by model and transport — Phase 2.

- ✓ View, confirm, and remove individual Steam RF pairings while preserving other saved data (PAIR-03–PAIR-06).
- ✓ Remove selected Steam RF pairings atomically and recover interrupted operations using original-receiver readback (PAIR-07–PAIR-09).

### Active

Requirements for the next milestone are pending definition.

## Current State

v1.1 closed on 2026-12-04. The operator accepted all 17 UAT cases for
individual and batch Steam RF pairing removal. See the
[v1.1 archive](milestones/v1.1-ROADMAP.md) and
[milestone audit](milestones/v1.1-MILESTONE-AUDIT.md).

## Next Milestone Goals

Define the next milestone's scope and requirements. Bluetooth input across
OpenPuck modes remains in the roadmap backlog.

<details>
<summary>Original v1.1 scope</summary>

## Current Milestone: v1.1 Usuwanie pojedynczych parowań

**Goal:** Free an occupied pairing slot on a connected OpenPuck from the WebUSB configurator.

**Target features:**

- Identify the occupied slot and confirm deletion.
- Show the slot as free after the receiver acknowledges the deletion.
- Preserve other pairings and receiver settings so the freed slot can be reused.

</details>

## Context

Phase 1 verified pairing migration and reconnect after physically power-cycling OpenPuck. Phases 6 and 7 added individual and batch Steam RF removal to the same configurator.

The browser configurator is in `docs/index.html`. Firmware handling for WebUSB, bond storage, and the RF link is in `OpenPuck/webusb_config.cpp`, `OpenPuck/bonds.cpp`, and `OpenPuck/rf_link.cpp`.

## Constraints

- Verify recovery on hardware with an original puck, OpenPuck, and a Steam Controller.
- Follow the repository's Linux kernel style and clang-format 18 checks for firmware changes.
- The exact Xbox Elite model is unconfirmed. Identify which models each finding applies to.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Prioritize pairing transfer and reconnect | Both symptoms block migration from the original puck | Verified on hardware in Phase 1 |
| Limit Xbox Elite work to feasibility documentation | Documentation is sufficient for the milestone | Scope approved |
| Share the nRF52840 radio in BLE mode | S140 timeslots let Steam RF coexist with two BLE links on one receiver | Verified on Linux with three controllers |

## Evolution

After each phase, update requirement status, record decisions, and refresh the project description if it has drifted. At each milestone boundary, review the core value, scope, and current context.

---
*Last updated: 2026-12-04 after v1.1 closeout*
