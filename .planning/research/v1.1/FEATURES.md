# Feature Landscape

**Project** — OpenPuck v1.1\
**Domain** — Steam RF pairing management in the OpenPuck WebUSB configurator\
**Researched** — 2026-12-03

A user with a full receiver should be able to identify and forget one saved Steam Controller pairing, then use that capacity for another controller. The receiver must retain the other bond records in their original slots and preserve its settings across a power cycle.

## Table Stakes

| Feature | Why expected | Complexity | Repository evidence and v1.1 behavior |
|---|---|---|---|
| Accurate slot inventory | An offline controller still occupies capacity. The user must be able to distinguish all four physical slots. | Medium | The dashboard infers occupancy from the bonded count and link telemetry, so sparse offline layouts can show the wrong slot. The existing bond export already reports an authoritative per-slot used mask and record. Show free, occupied offline, and occupied online states using authoritative occupancy. |
| Confirm deletion of a specific pairing | The user needs to know which controller will require pairing again. | Low | Put the action beside the occupied slot. Use the slot label and stored controller serial when present, with the slot label as the fallback. Cancellation sends no request. The Xbox BLE cards already provide a nearby confirmation pattern. |
| Confirmed, durable deletion | USB delivery alone gives the user no evidence that the slot has been freed. | Medium | Keep the slot occupied while the request is pending. Apply the free state after a successful receiver reply tied to the selected device, slot, and request. Give clear feedback for rejection, persistence failure, timeout, and disconnect. On an uncertain outcome, refresh the inventory before retrying. |
| Preserve other bonds and settings | Users often need to free capacity while retaining controllers that already reconnect reliably. | Medium | The clone merge provides a repository precedent for saving a snapshot of the bond table and propagating storage errors. Verify that deletion changes only the chosen bond record and leaves settings and Xbox BLE bonds intact. |
| Reclaim the slot | The value of deletion is the ability to save a replacement pairing. | Medium | Clone merge counts free entries by their used flags. Verify that the freed index is available to the existing pairing or clone flow and that retained pairings still reconnect. |
| Gate the action on receiver support | The configurator also connects to older firmware and other receiver types. | Low | Use an explicit capability for OpenPuck's Steam RF slot deletion. Apply the same slot semantics wherever supported OpenPuck firmware exposes WebUSB, including the Steam RF side of BLE mode. |

## Differentiators

| Feature | Value proposition | Complexity |
|---|---|---|
| Show the freed slot in place | Keeping all four indices visible makes the result easy to verify, including when a middle slot is deleted and the remaining list is sparse. | Low |
| Put pairing management near the clone flow | The existing clone workflow can already tell users how many slots to free. A visible pairing-management entry point makes that recovery actionable without expanding the clone operation itself. | Low |

## Anti-Features

| Out of scope | Reason | v1.1 approach |
|---|---|---|
| Factory reset, batch deletion, or slot compaction | Each changes more receiver state than the user selected. | Keep slot indices stable and confirm one occupied slot per action. |
| Backup import as a deletion workflow | The import flow stages slot changes in RAM, applies settings, and reboots. Its generic status response does not establish durable deletion of the selected slot. | Use a scoped receiver operation with a deletion result. |
| Changes to Xbox BLE forgetting or ReversePuck removal | Those actions address different pairing stores and device roles. | Reuse familiar interaction patterns where appropriate and keep the Steam RF action specific to OpenPuck. |

## Feature Dependencies

1. Establish receiver support and authoritative occupancy before displaying or enabling the delete action.
2. Bind confirmation to the selected receiver, slot, and observed bond identity. A stale selection must fail safely if the receiver or slot occupant changes before deletion.
3. Persist the one-slot change and handle its live RF state before reporting success. The active-controller case needs explicit verification for released input and continued operation of retained links. If implementation requires a reboot, make the transition visible and refresh inventory after reconnection.
4. Refresh the slot inventory after the result. Slot reuse and reconnect depend on persistence, including after physical power loss.

## MVP Recommendation

Ship a four-slot Steam pairing view with a per-slot confirmation and a receiver-backed result. Use the existing export occupancy data or an equivalent authoritative status field. Keep destructive controls unavailable while inventory is unknown or a deletion is pending. Treat an already-free slot or stale identity as a reason to refresh the selection before attempting another deletion.

Verify on hardware with multiple saved Steam pairings, including an offline pairing at a noncontiguous index. Exercise cancel, successful deletion, connection loss while pending, deletion of an active pairing, and slot reuse. Compare retained bond records and receiver settings before and after the operation, then power-cycle OpenPuck and check reconnect and persistence. Use the original puck to verify that the existing clone workflow can fill reclaimed capacity.

## Evidence and Open Questions

The occupancy gap, existing confirmation pattern, and storage behavior are directly observable in this checkout. Persistence across physical power loss, behavior when deleting an active controller, and the supported-mode matrix for the new action require implementation and hardware verification.

- Milestone scope and hardware context. [PROJECT.md](../../PROJECT.md)
- Dashboard occupancy heuristic, bond-export parser, clone capacity guidance, and Xbox BLE confirmation handler. [docs/index.html](../../../docs/index.html)
- Bond export, clone merge, backup-import commands, and BLE acknowledgement precedent. [OpenPuck/webusb_config.cpp](../../../OpenPuck/webusb_config.cpp)
- Bond storage and slot state. [OpenPuck/bonds.cpp](../../../OpenPuck/bonds.cpp) · [OpenPuck/bonds.h](../../../OpenPuck/bonds.h)
- Steam HID bond updates and RF polling behavior. [OpenPuck/puck_hid.cpp](../../../OpenPuck/puck_hid.cpp) · [OpenPuck/rf_link.cpp](../../../OpenPuck/rf_link.cpp)
