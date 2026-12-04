---
last_mapped_commit: 512a406e4749ee31b8887f57ad2f9160d89e9e80
last_mapped_at: 2026-12-01
---
# External Integrations

**Analysis Date:** 2026-12-01

## APIs & External Services

**Steam Controller 2 RF**

- OpenPuck pairs and polls physical controllers over the puck's 2.4 GHz link. Nordic radio access is in `OpenPuck/radio.cpp`, the pairing and runtime state machine is in `OpenPuck/rf_link.cpp`, and protocol notes are in `docs/PROTOCOL.md`.
- ReversePuck plays the controller side of the link. The PC or Deck client feeds controller state through USB CDC in `ReversePuck/openctrl.py`. The firmware translates that state for RF in `ReversePuckFirmware/deck_input.cpp` and `ReversePuckFirmware/ctrl_link.cpp`.
- The passive sniffer listens on a second nRF52840 and sends captures over WebUSB to `docs/sniffer.html`. Device setup and capture formats are in `puck_sniffer/README.md` and `puck_sniffer/puck_sniffer.ino`.

**USB hosts and browsers**

- Steam sees the puck HID personality implemented by `OpenPuck/puck_hid.cpp`. Alternate presentation modes have dedicated `OpenPuck/mode_*.cpp` modules. `OpenPuck/usb_app_drivers.cpp` registers custom USB class drivers.
- `docs/index.html` discovers OpenPuck and ReversePuck through `navigator.usb`. Firmware command and telemetry endpoints are in `OpenPuck/webusb_config.cpp` and `ReversePuckFirmware/webusb_ctrl.cpp`. `docs/WEBUSB_LINUX.md` covers OS-level device access.
- The configuration page uses WebHID to read bond records from an official puck and WebUSB to transfer them to OpenPuck. `pairtui/scmd.c` uses IOKit HID for the macOS pairing TUI, and `ReversePuck/scpair.py` uses Linux hidraw.
- `ReversePuck/input_source.py` reads Deck controls through PyUSB and system libusb or an evdev fallback. `ReversePuck/setup.sh` grants temporary access to Deck USB and firmware CDC nodes for the SteamOS desktop session.

**Firmware catalog**

- `docs/index.html` reads release metadata from the public GitHub REST API and uses `raw.githubusercontent.com` to fetch the firmware branch manifest and mirrored OpenPuck UF2 assets. This browser flow has no application API credential. `.github/workflows/release.yml` maintains the mirror and its capability manifest.
- The page also reads a local UF2. Firmware-side staging and update handlers are in `OpenPuck/fw_update.cpp` and `ReversePuckFirmware/fw_update.cpp`.

## Data Storage

**Databases**

- No application database is declared by the firmware build in `Makefile` or used by the static configuration and capture pages in `docs/index.html` and `docs/sniffer.html`.

**File storage**

- Adafruit `InternalFS` stores `/cfg.bin`, `/bonds.bin`, `/lizard_map.bin`, and `/swprocfg.bin`. See `OpenPuck/config.cpp`, `OpenPuck/bonds.cpp`, `OpenPuck/lizard_map.cpp`, and `OpenPuck/mode_switch_pro.cpp`.
- `ReversePuckFirmware/ctrl_bonds.cpp` stores `/ctrlbond.bin`. `puck_sniffer/puck_sniffer.ino` persists learned sniffer bonds to `/sniffbonds.bin`.
- Browser `localStorage` retains the loop-state trail and holds pairing records during transfer in `docs/index.html`. Capture download runs in the browser in `docs/sniffer.html`.

**Caching**

- A separate cache service is not detected. The Pages client fetches the release mirror manifest with browser caching disabled in `docs/index.html`.

## Authentication & Identity

- Browser device access relies on the WebUSB or WebHID permission chooser in `docs/index.html` and `docs/sniffer.html`. The panel exposes no service account or user sign-in flow.
- USB device identities derive from nRF52840 device IDs in `OpenPuck/identity.cpp` and `ReversePuckFirmware/identity.cpp`. RF bond records persist separately in `OpenPuck/bonds.cpp` and `ReversePuckFirmware/ctrl_bonds.cpp`.
- Console authentication is mode-specific. `OpenPuck/mode_ps5_auth.cpp` handles PS5 authentication and `OpenPuck/xinput_auth.cpp` handles Xbox 360 authentication. `docs/PS5_AUTH.md` and `docs/XBOX360.md` describe their setup and validation status.

## Monitoring & Observability

**Error tracking**

- Firmware surfaces reset reasons and watchdog diagnostics in `OpenPuck/fault_diag.cpp`. The corresponding WebUSB display and loop-state trail live in `docs/index.html`. An external error tracking service is not detected in those paths.

**Logs**

- USB CDC diagnostics are exposed by `OpenPuck/serial_console.cpp`. `OpenPuck/rf_diag.cpp` provides RF diagnostics, and `docs/sniffer.html` handles capture presentation and download.

## CI/CD & Deployment

**Hosting**

- The WebUSB tools are static GitHub Pages content under `docs/`. `docs/.nojekyll` accompanies the Pages directory, and `puck_sniffer/README.md` documents a localhost option.
- GitHub Releases distribute firmware HEX and UF2 artifacts. `.github/workflows/release.yml` builds standard OpenPuck, factory-reset OpenPuck, and ReversePuckFirmware assets and mirrors OpenPuck UF2s for browser updates.

**CI pipeline**

- `.github/workflows/build.yml` builds the OpenPuck, Raytac, and ReversePuck firmware targets and uploads standard OpenPuck and ReversePuck build artifacts. `.github/workflows/format.yml` gates formatting and trailing-comment lint with `make check`.

## Environment Configuration

**Required environment variables**

- Device sessions and the static browser UI have no required application environment variables in `OpenPuck/OpenPuck.ino`, `ReversePuckFirmware/ReversePuckFirmware.ino`, or `docs/index.html`.
- `gen_version.sh` accepts the optional `OPK_BUILD_VERSION` override. Board selection and TinyUSB settings are Make variables in `Makefile`.

**Secrets location**

- `.github/workflows/release.yml` injects the workflow-provided `GITHUB_TOKEN` for asset publishing and mirror updates.

## Webhooks & Callbacks

**Incoming**

- No HTTP webhook handlers appear in the static site or firmware. `docs/index.html` registers browser USB connect and disconnect callbacks. `OpenPuck/webusb_config.cpp` and `ReversePuckFirmware/webusb_ctrl.cpp` handle device-side USB requests.

**Outgoing**

- No application webhooks are detected. `docs/index.html` performs outbound HTTP reads for release discovery and firmware downloads.

---

*Integration audit: 2026-12-01*
