---
last_mapped_commit: 512a406e4749ee31b8887f57ad2f9160d89e9e80
last_mapped_at: 2026-12-01
---
# Codebase Concerns

**Analysis Date:** 2026-12-01

## Tech Debt

**Duplicated firmware update engine**

- Issue. Both sketches carry a staged flash updater, with separate watchdog hooks and OpenPuck-specific RF journal guards in `OpenPuck/fw_update.cpp` and `ReversePuckFirmware/fw_update.cpp`.
- Impact. A change to shared staging, verification, or recovery behavior can reach one board family while leaving the other behind.
- Fix approach. Share the update logic behind explicit board-specific flash-layout and watchdog hooks, or add parity checks for the portions that share a contract. Preserve the OpenPuck journal checks in `OpenPuck/rf_journal_layout.h`.

**Build flag guidance**

- Issue. The introductory comment in `Makefile` cites a TinyUSB event queue depth of 64. The active default in that file is 512.
- Impact. Manual builds based on the comment may use a shallower queue than the standard build. The queue depth protects the firmware loop from blocking under USB load.
- Fix approach. Use the make targets in `docs/BUILD_AND_DEPLOY.md` and keep any documented default synchronized with its assignment.

## Known Bugs

**ReversePuck device grouping can be unreliable with simultaneous attachment**

- Symptoms. The source documents that attaching multiple pucks together can scramble interface ordering.
- Files. `ReversePuck/scpair.py` sorts the device nodes by their numeric hidraw suffix during enumeration.
- Trigger. The source calls out simultaneous multi-puck attachment.
- Workaround. Attach one puck at a time when identifying its interfaces. Group by USB device ancestry and interface number when correcting the enumeration logic.

## Security Considerations

**SteamOS setup grants broad device access**

- Risk. The permission helper grants every local user read and write access to every matching CDC serial node and to the matched Deck controller USB node.
- Files. `ReversePuck/setup.sh`, `ReversePuck/README.md`.
- Current mitigation. The controller match filters on Valve's expected VID/PID and the permissions apply to device nodes for the current boot.
- Recommendation. Limit permission changes to the intended dongle and controller and grant access to the active user where the deployment supports that.

## Performance Bottlenecks

**USB sends share time with radio servicing**

- Problem. A stalled USB send can disrupt radio processing and trigger the loop watchdog.
- Files. `OpenPuck/usb_tx.cpp`, `OpenPuck/OpenPuck.ino`, `Makefile`.
- Cause. USB report production and radio servicing share the main loop, and a full TinyUSB event queue can block report handling.
- Improvement path. Measure queue pressure and RF timing on hardware when modifying report cadence or endpoint layout. Retain the queue configuration from `Makefile` during comparisons.

## Fragile Areas

**Pending Steam HID feature report handling**

- Files. `OpenPuck/puck_hid.cpp`.
- Why fragile. The pending-query response relies on the core's report-ID prefix and callback length arithmetic to produce the intended control-transfer stall.
- Safe modification. Add a compatibility check for pending and completed queries when updating TinyUSB or changing feature-report routing.
- Test coverage. The hardware procedures in `docs/TESTING_GUIDE.md` complement the XInput host harness, whose documented scope excludes the real TinyUSB control engine (`tests/xinput/README.md`).

## Scaling Limits

**Fixed HID report queue capacity**

- Current capacity. `OpenPuck/usb_tx.cpp` has eight destination entries and four ring entries per destination, with one entry reserved to distinguish full from empty. Each payload has a 64-byte cap.
- Limit. A full ring drops its oldest entry. Once destination entries are exhausted, a new destination cannot enqueue reports.
- Scaling path. Recalculate HID instance and USB transmission budgets together when adding interfaces, and check drops and latency on the target hardware (`OpenPuck/usb_tx.cpp`, `Makefile`).

**ReversePuck bond storage**

- Current capacity. Eight stored bonds in `ReversePuckFirmware/ctrl_bonds.h`.
- Limit. The allocator in `ReversePuckFirmware/ctrl_bonds.cpp` returns failure when every slot is occupied and no record matches.
- Scaling path. Coordinate any capacity increase with the persistence layout and the WebUSB bond listing in `ReversePuckFirmware/webusb_ctrl.cpp`.

## Dependencies at Risk

**Unpinned Adafruit nRF52 board core**

- Risk. The build and release workflows install the board core without a version suffix, while firmware depends on TinyUSB settings and linker callback wrapping.
- Impact. An upstream core change can alter compile, packaging, or USB behavior across builds of the same source revision.
- Migration plan. Pin a validated core release in `.github/workflows/build.yml` and `.github/workflows/release.yml`, and qualify upgrades against the hardware checks in `docs/TESTING_GUIDE.md`.

## Missing Critical Features

**Verified stock Xbox 360 console compatibility**

- Problem. Wired Xbox 360 mode is documented as experimental and awaiting physical console validation (`README.md`, `docs/XBOX360.md`).
- Blocks. Native fixture and firmware build results alone cannot establish that stock console enumeration, authentication, and input work on physical hardware (`tests/xinput/README.md`).

## Test Coverage Gaps

**Native XInput tests are outside the automated gates**

- Coverage. `tools/test-xinput.py` exercises the native harness under `tests/xinput/`. The GitHub workflows compile firmware and check formatting via `.github/workflows/build.yml` and `.github/workflows/format.yml`.
- Risk. A behavioral regression can compile and pass formatting checks while failing a native test.
- Priority. High for changes to XInput USB behavior or the authentication code.

**RF timing and actual USB device behavior**

- Coverage. The host harness excludes physical USB transfers and real-time scheduling, and `docs/TESTING_GUIDE.md` describes manual checks.
- Files. `OpenPuck/rf_link.cpp`, `OpenPuck/usb_tx.cpp`, `tests/xinput/README.md`.
- Risk. Pairing, reconnection, and USB behavior under load can regress without a compiler or native fixture failure.
- Priority. High for changes to scheduling, RF timing, or USB descriptors.

---

*Concerns audit: 2026-12-01*
