# Requirements: OpenPuck

**Defined:** 2026-12-01
**Core Value:** A paired controller reconnects reliably whenever OpenPuck powers on.

## v1 Requirements

### Pairing migration

- [ ] **PAIR-01:** A user can read existing pairings from an original puck in the browser. Once a device is selected, the operation either returns the pairings or ends with a clear error without leaving the interface stuck.
- [ ] **PAIR-02:** After copying a pairing and unplugging and reconnecting OpenPuck with the original puck disconnected, the Steam Controller reconnects without pairing again and its input reaches the host.

### Controller compatibility

- [x] **COMP-01:** Publish a feasibility note for wireless Xbox Elite input on OpenPuck that identifies the models and transports covered, cites the evidence, and explains what remains to be tested on hardware.

### OpenPuck BLE prototype

- [x] **BLE-01:** Select the optional BLE mode and open pairing in the configurator. A reference Xbox 1914 delivers Linux USB HID input, including Share.
- [x] **BLE-02:** Two Xbox BLE pads and one Steam Controller over RF operate concurrently as independent Linux inputs. A lost link neutralizes only its USB input.
- [x] **BLE-03:** Saved controllers reconnect after receiver power loss. The configurator can remove BLE bonds independently from Steam RF bonds.

## Future Requirements

None selected.

## Out of Scope

| Feature | Reason |
|---------|--------|
| Xbox Elite receiver implementation or prototype | Phase 2 requires feasibility documentation. Phase 3 receiver requirements will be defined separately. |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| PAIR-01 | Phase 1 | Complete |
| PAIR-02 | Phase 1 | Complete |
| COMP-01 | Phase 2 | Complete |
| BLE-01 | Phase 5 | Complete |
| BLE-02 | Phase 5 | Complete |
| BLE-03 | Phase 5 | Complete |

---
*Last updated: 2026-12-02 after Phase 5 verification*
