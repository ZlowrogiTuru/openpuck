# Phase 4 · Replacement receiver designs and OpenPuck Bluetooth

**Gathered:** 2026-12-02
**Status:** Ready for planning

<domain>

## Phase Boundary

Compare replacement Xbox Wireless receiver designs for the Series X|S pad on Linux and assess optional Bluetooth controller input on the OpenPuck nRF52840. Recommend a prototype only where the evidence supports one, with concrete hardware and validation steps.

</domain>

<decisions>

## Implementation Decisions

### Xbox Wireless receiver

- **D-01:** Prioritize a standalone receiver board and an OpenPuck add-on radio. Use repurposed Xbox Wireless adapter hardware as a baseline for cost and Linux compatibility.
- **D-02:** A short-cabled external radio module qualifies if the combined receiver connects to Linux through one USB plug. Purchased parts for a working receiver must total strictly less than 60 PLN.
- **D-03:** Require evidence of Xbox Wireless pairing with the Series X|S pad and receipt of button and axis reports on the candidate radio or a directly compatible design before recommending a receiver prototype. Preserve Bluetooth for the pad's second device, and carry forward the Phase 3 Linux USB input and reconnect checks.

### Bluetooth input on OpenPuck

- **D-04:** Use the user's Series X|S pad as the reference controller. Assess bonding, reconnect, button and axis reports, USB gamepad input, and what switching to a second Bluetooth host and back requires.
- **D-05:** A dedicated Bluetooth mode selectable before play is sufficient. Selecting the mode may require restarting OpenPuck. Assess whether simultaneous Steam Controller RF and Bluetooth input is feasible on the nRF52840 as an optional design.

### Prototype priority

- **D-06:** Prioritize a qualifying Xbox Wireless receiver prototype. If no receiver design meets the evidence and cost requirements, consider an OpenPuck Bluetooth prototype if the assessment establishes a workable path.

</decisions>

<canonical_refs>

## Canonical References

- `.planning/ROADMAP.md`, Phase 4, defines the scope and success criteria.
- `.planning/phases/03-xbox-wireless-receiver-replacement/03-CONTEXT.md` records the Linux, budget, reconnect, and second-device requirements.
- `.planning/phases/03-xbox-wireless-receiver-replacement/03-FEASIBILITY.md` records the radio evidence, candidate hardware, and remaining gaps.
- `docs/PROTOCOL.md` documents the existing Steam Controller RF protocol.

</canonical_refs>

<code_context>

## Existing Code Insights

- `OpenPuck/radio.cpp` drives the nRF52840 RADIO peripheral directly. `OpenPuck/rf_link.cpp` handles Steam Controller pairing and polling. Use those paths to evaluate BLE coexistence and mode transitions.
- `OpenPuck/triton.h` contains per-slot input state. `OpenPuck/mode_xinput.cpp` and `OpenPuck/xinput_usb.cpp` provide an existing USB gamepad path to evaluate for BLE or add-on radio input.
- `OpenPuck/board_config.h` defines supported boards. Check board connections and packaging when assessing an add-on radio.

</code_context>

<specifics>

## Specific Ideas

A radio module on a short cable is acceptable for a prototype with a single host USB plug. Assess returning to OpenPuck after using the pad with a second Bluetooth host.

</specifics>

<deferred>

## Deferred Ideas

None raised.

</deferred>
