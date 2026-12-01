# Phase 3 — Xbox Wireless receiver replacement

**Gathered:** 2026-12-01  
**Status:** Ready for planning

<domain>

## Phase Boundary

Determine whether a USB receiver can replace the failing Microsoft Xbox Wireless Adapter for the user's controller on Linux within the parts budget. Compare OpenPuck, a standalone ESP32 receiver, and another board or an added radio if necessary. Select a prototype only if the radio path and cost can be substantiated.

</domain>

<decisions>

## Implementation Decisions

### Target hardware

- **D-01:** Use the user's Xbox Series X|S controller as the test target. USB-C and a Share button indicate model 1914. Confirm the model and firmware before choosing a prototype.
- **D-02:** Use the Microsoft Xbox Wireless Adapter detected by Linux as USB ID `045e:02fe` as the reference. The user reports initial connection failures, drops during play, and the adapter disappearing or requiring replugging.

### Wireless transport

- **D-03:** Require Xbox Wireless between the pad and receiver, with gamepad input delivered to the computer over USB. Preserve the pad's Bluetooth connection for a second device.
- **D-04:** Prefer radio hardware integrated into the receiver. A different board or an additional radio in the same receiver is acceptable.

### Receiver and budget

- **D-05:** The total cost of parts that must be bought for a working receiver must be strictly below 60 PLN.
- **D-06:** If OpenPuck is selected, a separate Xbox mode is sufficient. Concurrent Steam Controller and Xbox operation is preferred.

### Prototype acceptance

- **D-07:** Verify buttons, both sticks and both triggers on the user's Linux PC.
- **D-08:** Verify the controller connects at power-on, stays connected during play, and reconnects after unplugging and replugging the receiver without pairing again. The receiver should remain visible to Linux when the radio link drops.
- **D-09:** Verify switching to the second device over Bluetooth and returning to the USB receiver without re-pairing with the receiver.

</decisions>

<canonical_refs>

## Canonical References

- `.planning/ROADMAP.md` defines the Phase 3 comparison and its dependency on Phase 2.
- `.planning/PROJECT.md`, `.planning/REQUIREMENTS.md`, and `.planning/STATE.md` record milestone scope and continuity.
- `docs/XBOX_ELITE_FEASIBILITY.md` describes transport constraints and reference implementations. Its model table covers Elite controllers. Verify compatibility for the Series X|S target identified in this discussion.
- `docs/XBOX360.md` documents OpenPuck's host-facing Xbox USB mode.
- `docs/TESTING_GUIDE.md` and `.planning/phases/01-reliable-pairing-migration/01-CONTEXT.md` provide precedents for physical reconnect and host input checks.

</canonical_refs>

<code_context>

## Existing Code Insights

- `OpenPuck/controllers.h`, `OpenPuck/mode_xinput.cpp`, and `OpenPuck/xinput_usb.cpp` provide potential USB output integration points for an OpenPuck prototype.
- `OpenPuck/radio.cpp` and `OpenPuck/rf_link.cpp` schedule and process Steam Controller radio traffic on the nRF52840. The existing Xbox USB personality establishes host-facing support. Xbox Wireless input requires its own validated radio path.
- `OpenPuck/bonds.cpp` and `OpenPuck/config.cpp` show how OpenPuck persists pairing records and settings. Verify the requirements of any new pairing path independently.

</code_context>

<specifics>

## Specific Ideas

Compare the hardware needed for each candidate and its cost before committing to firmware implementation. Record any compatibility or pricing gaps that prevent a prototype decision.

</specifics>

<deferred>

## Deferred Ideas

Rumble and Windows validation can follow the Linux prototype.

</deferred>
