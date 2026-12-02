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

### Active

- [ ] Fix the WebUSB pairing transfer from an original puck to OpenPuck, which currently stalls at `Read pairings`.
- [ ] Verify that the controller reconnects after OpenPuck is unplugged and plugged back in, without pairing again.
- [ ] Document whether Xbox Elite controllers can connect wirelessly to OpenPuck, with findings tied to the controller model and transport.

### Out of Scope

- Implementing an Xbox Elite receiver or prototype within Phase 2. Phase 3 will define a separate receiver prototype scope.

## Context

The reported transfer stalls as soon as the WebUSB interface reaches `Read pairings`. The user reports that the controller stops connecting when OpenPuck is unplugged and plugged back in. The relationship between the transfer stall and the reconnect failure is open.

The browser configurator is in `docs/index.html`. Firmware handling for WebUSB, bond storage, and the RF link is in `OpenPuck/webusb_config.cpp`, `OpenPuck/bonds.cpp`, and `OpenPuck/rf_link.cpp`.

## Constraints

- Verify recovery on hardware with an original puck, OpenPuck, and a Steam Controller.
- Follow the repository's Linux kernel style and clang-format 18 checks for firmware changes.
- The exact Xbox Elite model is unconfirmed. Identify which models each finding applies to.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Prioritize pairing transfer and reconnect | Both symptoms block migration from the original puck | Pending verification |
| Limit Xbox Elite work to feasibility documentation | Documentation is sufficient for the milestone | Scope approved |
| Share the nRF52840 radio in BLE mode | S140 timeslots let Steam RF coexist with two BLE links on one receiver | Verified on Linux with three controllers |

## Evolution

After each phase, update requirement status, record decisions, and refresh the project description if it has drifted. At each milestone boundary, review the core value, scope, and current context.

---
*Last updated: 2026-12-02 after Phase 5 verification*
