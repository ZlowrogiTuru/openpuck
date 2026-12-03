# Project Research Summary

**Project** — OpenPuck v1.1\
**Domain** — Steam RF pairing management over WebUSB\
**Researched** — 2026-12-03\
**Confidence** — MEDIUM

## Executive Summary

OpenPuck v1.1 adds confirmed deletion of one occupied Steam RF pairing from the connected receiver's WebUSB configurator. The selected slot becomes available after the receiver acknowledges deletion. Other pairings retain their physical indices, and receiver settings are preserved. The existing bond export already provides authoritative slot occupancy, including saved controllers that are offline.

The reports recommend a dedicated firmware transaction on the existing WebUSB channel. Bind confirmation to the receiver, physical slot and observed bond, persist a single-entry change using the checked snapshot writer, and correlate the result with the originating session and request. The clone flow provides persistence and USB reply precedents. Xbox BLE Forget provides a confirmation precedent.

The key risks are deleting a replacement bond after a stale confirmation, allowing a concurrent writer to restore old data, losing an acknowledgment after commit, and leaving held input or stale RF state when deleting a connected controller. The wire format, supported modes and live deletion behavior remain decisions for planning. Hardware acceptance must establish persistence after physical power loss and reuse of the freed slot.

## Key Findings

### Recommended Stack

Use the existing stack and on-flash bond layout. The reports identify no new dependency or migration for v1.1. CI currently installs the Adafruit nRF52 core without a version pin. See [STACK.md](STACK.md).

**Core technologies**

- Plain HTML, CSS and JavaScript in the existing configurator for slot selection, confirmation and result handling.
- Arduino C++ on Adafruit nRF52, default FQBN `adafruit:nrf52:feather52840`, with the existing TinyUSB vendor interface and bulk framing.
- Adafruit InternalFileSystem, LittleFS and the FreeRTOS bond mutex for the four-entry snapshot transaction.
- Arduino CLI and Make for builds, with clang-format 18 for repository checks.

### Expected Features

**Must have**

- Identify the occupied physical slot accurately even with sparse occupancy or offline controllers. Confirm the selected receiver and slot, using the controller serial when available. Cancel sends no mutation.
- Keep the slot occupied while the request is pending. Show it as free after a matching firmware success acknowledgment. Gate the action on receiver support and refresh authoritative inventory before another attempt when the result is uncertain.
- Preserve the other Steam bonds at their original indices and preserve receiver settings and Xbox BLE peer records. Verify that surviving pairings reconnect and existing pairing or clone flows can reuse the freed slot.

**Should have within scope**

- Keep all four positions visible and show the freed slot in place. A pairing-management entry point near clone capacity guidance is an optional placement suggestion for the same action. [FEATURES.md](FEATURES.md)

**Outside v1.1**

- Batch deletion, slot compaction, factory reset, backup-based deletion, and changes to Xbox BLE Forget or ReversePuck removal.

### Architecture Approach

Use one receiver-scoped WebUSB mutation with a checked firmware commit and a session-scoped result. The existing `0x09` / `0xA7` bond export exposes the occupancy bitmap and records. The `0xA5` status count and link telemetry cannot resolve sparse offline occupancy. [ARCHITECTURE.md](ARCHITECTURE.md)

**Major components**

1. **Configurator** — Render authoritative occupancy, confirm the selected bond, and serialize the transaction with polling and other bulk traffic. Check transfer status, parse complete frames, and match the result by session, slot and request ID.
2. **WebUSB dispatcher and reply drain** — Advertise support, validate the fixed-length command, dispatch in loop context and retain the result through temporary TX backpressure. Discard replies when their USB session ends.
3. **Steam bond storage** — Validate index, occupancy and the stale-selection guard under the mutation lock. Copy the four entries, clear the target, save through `saveBondSnapshot()`, and publish after success. Serialize competing writers across snapshot and save.
4. **RF and Steam HID** — Retire slot-owned live state, release held input and deliver the host disconnect in supported modes. Reset slot state for reuse while preserving other slots.

### Critical Pitfalls

1. **Wrong slot** — Use firmware occupancy and a guard tied to the observed bond. A visible serial alone cannot distinguish every replacement pairing.
2. **Success before durable commit** — Use the checked snapshot writer and audit legacy import, HID and deferred save paths. A stale snapshot can overwrite a committed deletion. Legacy import reports generic status and its save wrapper discards the persistence result.
3. **Stuck input or stale RF state** — Steam HID skips unused slots before its normal disconnect edge. Check active-slot selection, pending queries, cached input, session addressing and relay traffic as part of retirement.
4. **Lost or misattributed reply** — Keep one bulk IN read in flight, account for outstanding reads on timeout, and reconcile with fresh inventory after uncertainty. USB OUT completion confirms delivery only.
5. **Compatibility errors** — Gate before sending any command bytes. Older parsers can resynchronize through an unknown command's payload. Review opcode allocation across device types and test the exact 256-byte boundary if extending the current 255-byte status frame. [PITFALLS.md](PITFALLS.md)

## Implications for Roadmap

These are suggested work groupings for the confirmed milestone.

### Phase 1 — Receiver contract and durable deletion

Define authoritative inventory, support gating, stale-selection validation and the result contract before browser integration. Deliver a serialized one-slot save and queued reply using the existing firmware stack. Verify invalid, empty and stale requests, save failures, and competing bond writes. This establishes accurate targeting and preservation of other bonds and settings.

### Phase 2 — Slot retirement and reuse

Build on the committed mutation to retire the selected slot in supported modes. Verify offline, active and last-slot deletion, released input, host disconnect and clean slot reuse. Resolve whether deletion can be live and which modes advertise support before exposing it in the configurator.

### Phase 3 — Configurator integration and hardware acceptance

Use the established receiver contract to render four slots, confirm one pairing and show the acknowledged result. Exercise cancellation, sparse occupancy, unsupported firmware, and reply loss followed by reconciliation. Use an original puck, OpenPuck and a Steam Controller to verify recovery. Compare retained records and settings through a physical power cycle, reconnect a surviving controller and refill the freed slot. Where Steam RF deletion is advertised in BLE mode, verify that Xbox BLE peers remain paired.

### Phase Ordering Rationale

- The inventory and mutation contract determines what the UI can safely confirm and what a success acknowledgment means.
- Slot retirement builds on that transaction and must be ready before exposing deletion of connected pairings.
- End-to-end acceptance exercises the same browser and receiver paths users will rely on after power loss or a lost reply.

### Research Flags

- **Phase 1** — Do focused protocol and writer review. Settle the inventory frame, stale-bond guard and command/reply allocation, then test parser behavior and FIFO limits.
- **Phase 2** — Do focused RF/HID investigation and receiver validation. Host disconnect, held input and mode-specific behavior require hardware evidence.
- **Phase 3** — Use existing clone transport and BLE confirmation patterns. A separate research phase is unnecessary. Hardware acceptance remains required.

## Confidence Assessment

| Area | Confidence | Notes |
|---|---|---|
| Stack | HIGH | Repository build and firmware sources establish the toolchain, storage and transport. |
| Features | HIGH | The milestone defines the action and preservation requirements. UI placement is optional. |
| Architecture | MEDIUM | The repository establishes the component boundaries and precedents. The deletion contract and runtime transition are proposals. |
| Pitfalls | HIGH | Inspection establishes occupancy ambiguity, writer ordering, shared endpoint behavior and the HID disconnect gap. Proposed mitigations still need execution and hardware checks. |

**Overall confidence** — MEDIUM. The repository supports the implementation direction. End-to-end deletion and recovery remain unverified.

### Gaps to Address

- **Wire contract** — Prefer reusing the existing export where it meets inventory and identity needs. Confirm whether to use that path, extend status, or add a compact pairing-status reply. Protocol v28, opcode `0x2E`, an appended mask and a bond-table revision are research candidates. Confirm identifiers, frame lengths, capability signaling and the identity guard during planning.
- **Supported modes and live behavior** — Prefer targeted live retirement. Confirm the advertised mode matrix and validate host disconnect and input release. If validation requires a reboot-based flow, confirm its user-visible behavior and acknowledgment before detach.
- **Failure and recovery** — Verify save failure, a dropped reply after commit, physical power-cycle persistence, reconnection of retained pairings and slot reuse on the receiver.

## Sources

### Primary (HIGH confidence)

- Scope and hardware recovery context. [PROJECT.md](../../PROJECT.md)
- Browser and wire behavior. [Configurator](../../../docs/index.html), [OpenPuck dispatcher](../../../OpenPuck/webusb_config.cpp), [ReversePuck dispatcher](../../../ReversePuckFirmware/webusb_ctrl.cpp)
- Bond layout, write ordering and runtime ownership. [Bond storage](../../../OpenPuck/bonds.cpp), [Bond layout](../../../OpenPuck/bonds.h), [Main loop](../../../OpenPuck/OpenPuck.ino), [Steam HID](../../../OpenPuck/puck_hid.cpp), [RF link](../../../OpenPuck/rf_link.cpp)
- Build, browser and host prerequisites cited by the stack report. [Build workflow](../../../.github/workflows/build.yml), [Makefile](../../../Makefile), [WebUSB specification](https://wicg.github.io/webusb/), [Linux setup](../../../docs/WEBUSB_LINUX.md)

### Secondary (MEDIUM confidence)

- Interpretation and proposed implementation based on repository inspection. [STACK.md](STACK.md), [FEATURES.md](FEATURES.md), [ARCHITECTURE.md](ARCHITECTURE.md), [PITFALLS.md](PITFALLS.md)

### Tertiary (LOW confidence)

No tertiary sources were required for this synthesis.

---
*Research completed 2026-12-03*\
*Ready for roadmap planning*
