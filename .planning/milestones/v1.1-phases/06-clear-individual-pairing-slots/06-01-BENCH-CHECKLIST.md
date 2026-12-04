# Phase 6 bench checklist

Use designated receivers and record the revision and artifact hash, receiver model,
OS, Chromium version, secure origin, USB mode, physical indices, and outcome.
Capture request IDs, slot indices and masks. Record whether board IDs match
without sharing the IDs or any bond records. Coordinate physical access with the
operator before running the live cases. Use a bench-only fault build if needed
and restore the release build before recording release-build results.

| Scenario | Status | Evidence or blocker |
|---|---|---|
| Task 1 sparse inventory and offline removal | Pass on Task 1 build | Real browser `0xB1` result 0 for slot 1, physical index 0. Occupied mask changed from `0x07` to `0x06`. See [the tracer record](.continue-here.md). |
| Task 1 physical repower | Pass on Task 1 build | Same board reported `0x06` occupied and `0x02` live after the operator restored power. Slot 1 stayed free and slots 2 and 3 retained their indices. Host input was outside this observation. |
| Task 1 Keep, Escape, focus and narrow layout | Pass in Chromium on Task 1 build | The orchestrator observed focus restoration, readable layout at 320 CSS px, and zero additional `0x2F` sends. See [the tracer record](.continue-here.md). |
| Final build UI compatibility and sparse inventory | Pending | Use older OpenPuck and ReversePuck fixtures to check gating, then verify all four rows, loading and unavailable states, 320 CSS px layout, keyboard focus, Keep and Escape on the final build. Check zero removal sends on cancellation. |
| Legacy RAM-only import isolation | Pending | Needs an isolated receiver and a means of cycling USB while retaining RAM. Stage `0x0D` with a pending removal, verify the old ticket is rejected and inventory is withheld before `0x0E`. A failed save must keep the guard active. Confirm that read-only same-board reconciliation resolves only after checked persistence or actual discard. |
| Connected removal in Steam mode | Pending | Needs live Steam RF controllers and the final build. Start with held buttons and two saved bonds. Verify the disconnect warning, byte 10 equal to 1 after confirmation, saved result, selected neutral input and bounded `0x79` disconnect, retained input, and no forced reboot. Check that offline-to-live changes require a fresh connected confirmation. |
| Connected removal in a WebUSB-enabled translated mode | Pending | Needs a compatible mode and live controller fixtures. Test selected neutral input and held lizard keys in a mode that presents them. Verify retained input on its original mapping and no forced reboot. |
| Checked save failures | Pending | Needs a bench-only fault seam. Where supported, induce open, short write, sync, close and rename failures. Record result 2 and compare selected and retained flash records and live input across each failure. |
| Interrupted removal and cross-device readback | Pending | Needs two designated OpenPucks and a controllable response or save interruption. Cover interruption before save, dropped acknowledgment after save while still connected, unreadable readback, a foreign board with a free target index, and the intended board after reattach with a changed descriptor. Where authorization is missing, verify the Connect instruction and manual chooser. Record whether a fresh intended-board read shows occupied or free. Check exactly one removal send. |
| Final build persistence after physical repower | Pending | Needs the release build, two saved Steam RF bonds and controllers, a supported paired Xbox Series X\|S 1914 pad, and an observable non-default setting. Remove one bond, unplug the original puck, physically repower OpenPuck, and check that the vacancy, retained Steam index and host input, BLE reconnect and setting all persist. |
| Refill by Backup & clone | Pending | Needs an original puck with a transferable Steam RF record. Prepare the vacancy as the first free index, perform the transfer, unplug the original puck, and verify index selection, retained indices and host input. |
| Same-boot native pairing refill | Pending | Needs a Steam Controller and native pairing host. Prepare the vacancy and pair into it without rebooting. Verify the selected index, retained indices, first host input and absence of old input or disconnect notifications after the new input starts. |

PAIR-06 remains open until the release-build repower evidence includes retained
Steam input, BLE reconnect and setting persistence, and at least one real
original-puck/OpenPuck/Steam Controller bench refill has been observed. Record
either refill path still outstanding as pending.
