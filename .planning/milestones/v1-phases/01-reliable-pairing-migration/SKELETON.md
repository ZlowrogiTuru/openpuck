# Walking Skeleton — OpenPuck

**Phase:** 1  
**Generated:** 2026-12-01

As a Steam Controller owner, I can move one existing pairing from the original receiver to OpenPuck and keep using the controller after OpenPuck loses power.

| Layer | Planned first slice |
|---|---|
| Browser | Select the original puck, read one pairing, and hold it while swapping USB devices. |
| Firmware | Copy the pairing into a free slot, confirm the checked flash save, and reboot in the current USB mode. |
| Storage and RF | Reload the existing bond file format, accept the controller on boot, and deliver an input event to the host. |
| Dev setup | Use the existing configurator and `make build`. Flash the test OpenPuck through the repository's existing workflow. |

Verify one physical cycle before expanding failure coverage. The phase ends with three physical cycles under the user's usual configuration. Phase 2 documents Xbox Elite feasibility.
