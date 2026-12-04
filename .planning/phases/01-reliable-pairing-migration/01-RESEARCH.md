# Phase 1 research — Reliable pairing migration

## Browser read

`docs/index.html` uses WebHID for the original puck. `readOfficialBonds()` selects vendor collections, sends the report-2 bond query, then reads a feature report. It accepts both report layouts already handled by the code, extracts a 24-byte record, and deduplicates by its first eight bytes. The awaits for open, send, receive and close have no deadline. The catch discards interface errors, so a failed read can be reported as an empty result. `cloneRead()` can also await a WebUSB slot read when OpenPuck is connected. Equality with target slots is ambiguous because a legitimate original can contain exactly those same bonds.

## Copy and persistence

- `cloneLoad()` uses localStorage to support swapping receivers, including across reloads. `cloneWrite()` already preflights capacity and copies only missing bonds.
- `send()` logs transfer errors and resolves. `readFrame()` awaits an unbounded IN transfer. A generic status blob cannot confirm a particular slot write or flash save.
- `OpenPuck/webusb_config.cpp` uses `0x0D` for live-slot mutation and `0x0E` for save and reboot. The latter returns no success result. Existing file restore also uses these commands. The parser already reassembles commands spanning USB packets in its 160-byte buffer.
- `OpenPuck/bonds.cpp` removes the current file before writing and reports no file operation result. Its on-disk format is four entries of one used byte and 24 record bytes. A checked, atomic replacement of the same file format can preserve older installations and protect existing bonds during an interrupted save. Verify the bundled storage API and its replace semantics before choosing the concrete calls.
- `OpenPuck/OpenPuck.ino` loads bonds and derives session addresses at boot. `modeSwitchReboot(0xFF)` preserves USB mode and takes the clean detach path. Confirm that the stored record reloads and input reaches the host before attributing the reported reconnect symptom to RF behavior.

## Reusable patterns

| Work | Existing anchor |
|---|---|
| Source identity and report parsing | `readOfficialBonds()`, `sameBondKey()` |
| Single-port handoff and results | `cloneLoad()`, `cloneRender()`, copy modal and `autoConnect()` |
| Dedicated acknowledgment and capability gating | Firmware updater WebUSB reply flow and status protocol version |
| Physical acceptance | `docs/TESTING_GUIDE.md` and the Phase 1 context |

No captures or hardware runs were available during planning. The two failure paths are source findings. Their incidence and any independent RF defect remain to be established on hardware.
