# Technology Stack

**Project** OpenPuck v1.1\
**Researched** 2026-12-03\
**Confidence** High for the checked-in stack and protocol. Live deletion and persistence across power loss require receiver validation.

## Recommended stack

| Layer | Existing technology | Use in v1.1 |
|---|---|---|
| Configurator | Plain HTML, CSS and JavaScript in `docs/index.html` | Use the existing connection, bulk transfers and framed replies. Use the existing Xbox BLE Forget flow as the interaction precedent for confirmation, pending state and a correlated result. |
| Firmware | Arduino C++ on Adafruit nRF52, default FQBN `adafruit:nrf52:feather52840` | Add a dedicated fixed-length command to the existing WebUSB dispatcher. The current CI installs `adafruit:nrf52` without a version pin. |
| USB | Adafruit TinyUSB vendor interface | Keep the existing transport and send the mutation result through its nonblocking reply path. The Makefile defaults to a 256-byte vendor TX FIFO and a 512-entry device task queue. |
| Persistence | Adafruit InternalFileSystem, LittleFS and a FreeRTOS bond mutex | Use the existing checked snapshot writer and preserve the four-entry on-flash layout. |
| Build and format | Arduino CLI, Make and clang-format 18 | Use `make build` and `make check` for the firmware implementation. |

No new package installation is needed for this feature. WebUSB requires a secure context and a supporting browser. The existing Linux setup covers USB interface permissions. [WebUSB specification](https://wicg.github.io/webusb/), [Linux setup](../../../docs/WEBUSB_LINUX.md), [build workflow](../../../.github/workflows/build.yml), [Makefile](../../../Makefile).

## Existing protocol to reuse

- **Slot inventory.** Request `0x09` and read the `0xA7` bond export. Its 98-byte payload contains format version 1, an occupied-slot bitmap and four 24-byte records (8-byte UUID and 16-byte serial). Each bitmap bit maps directly to its firmware slot index. Status frame `0xA5` reports a bond count and per-slot link telemetry. An offline controller can still occupy a slot. [WebUSB firmware](../../../OpenPuck/webusb_config.cpp), [bond layout](../../../OpenPuck/bonds.h).
- **Confirmation and acknowledgement.** Use a capability or protocol revision advertised by the receiver before exposing the action. Send one explicit Steam slot index and correlate the receiver result with the device session, slot and request token. The existing BLE flow demonstrates token matching, but uses its own opcode and storage. A successful USB OUT transfer confirms transport delivery. Update the slot after a matching firmware success result, then refresh inventory with `0x09`. On a lost reply or disconnect, resync inventory before offering another delete. Serialize reads with the existing polling path because all frames share one bulk IN endpoint. [Configurator](../../../docs/index.html), [firmware dispatcher](../../../OpenPuck/webusb_config.cpp), [WebUSB specification](https://wicg.github.io/webusb/).
- **Wire compatibility.** Allocate command and reply identifiers after checking both firmware dispatchers and browser frame readers. Update the firmware parser's accepted range and fixed-length table as needed. The `0xA7` export can be dropped when the TX FIFO lacks space. Follow the queued firmware-update ACK precedent for a result that must survive temporary backpressure. [OpenPuck dispatcher](../../../OpenPuck/webusb_config.cpp), [ReversePuck dispatcher](../../../ReversePuckFirmware/webusb_ctrl.cpp), [configurator](../../../docs/index.html).

## Persistence and RF dependencies

`mergeClone()` provides the closest precedent. It acquires the bond mutex, snapshots all four entries, calls `saveBondSnapshot()` and publishes changed entries only on success. The writer writes `/bonds.tmp`, checks write, sync and close, then renames it to `/bonds.bin`. For deletion, validate the index and occupancy under the same lock, clear only the selected entry in the snapshot and propagate the writer's result to the reply. Keep the operation confined to bond storage so settings and BLE bonds are outside the write path. [WebUSB firmware](../../../OpenPuck/webusb_config.cpp), [bond storage](../../../OpenPuck/bonds.cpp).

Check all writers when setting the transaction boundary. `saveBonds()` currently releases the bond mutex between taking its snapshot and writing it, so a stale snapshot could overwrite a later mutation if writers overlap. Account for the HID pairing path and deferred `g_dirty` save. For live deletion, trace the active RF slot, per-slot reply timestamp, pending HID response, relay queue and held host input. The next controller assigned to that slot must start with clean runtime state. [Bond storage](../../../OpenPuck/bonds.cpp), [main loop](../../../OpenPuck/OpenPuck.ino), [Steam HID handling](../../../OpenPuck/puck_hid.cpp), [RF link](../../../OpenPuck/rf_link.cpp).

## Existing paths and their limits

| Path | Current behavior |
|---|---|
| Backup import `0x0D` / `0x0E` | A zero-used `0x0D` stages a clear in RAM and requests a generic status blob. `0x0E` calls the void `saveBonds()` wrapper and reboots, so this path provides no correlated durable deletion result. |
| Factory erase `0x0A` | Erases settings and all Steam bonds and reboots. |
| BLE Forget `0x2B` | Targets Xbox BLE slots. Reuse its interaction and token pattern for Steam. |
| ReversePuck removal | Manages the pucks saved on a controller-side dongle. OpenPuck manages the controllers saved on a receiver. |

[OpenPuck dispatcher](../../../OpenPuck/webusb_config.cpp), [ReversePuck dispatcher](../../../ReversePuckFirmware/webusb_ctrl.cpp), [configurator](../../../docs/index.html).

## Hardware verification

Start with multiple occupied slots and nondefault settings. Delete one occupied slot, including a trial with that controller connected. Compare occupancy, the surviving records and settings before deletion, after the acknowledged deletion and after a physical power cycle. Verify surviving controllers reconnect and the freed slot accepts a new pairing. Exercise cancellation, unsupported firmware, and loss of the reply to confirm that the UI reports uncertainty until the receiver can be read again. [Milestone context](../../PROJECT.md).
