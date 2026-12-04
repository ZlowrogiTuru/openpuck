---
last_mapped_commit: 512a406e4749ee31b8887f57ad2f9160d89e9e80
last_mapped_at: 2026-12-01
---
# Technology Stack

**Analysis Date:** 2026-12-01

## Languages

**Primary**

- Arduino C++ drives the OpenPuck receiver, ReversePuck controller emulator, and passive sniffer in `OpenPuck/OpenPuck.ino`, `ReversePuckFirmware/ReversePuckFirmware.ino`, and `puck_sniffer/puck_sniffer.ino`. The board core supplies the embedded compiler and language configuration.
- C implements the vendored Xbox 360 authentication library in `OpenPuck/src/libxsm3/` and the macOS pairing helper in `pairtui/scmd.c`.

**Secondary**

- Python 3 implements host tools, pairing, and native test orchestration in `ReversePuck/openctrl.py`, `ReversePuck/scpair.py`, `pairtui/pairtui.py`, and `tools/test-xinput.py`.
- HTML, CSS, and vanilla JavaScript are bundled as individual static pages in `docs/index.html` and `docs/sniffer.html`.
- Make, shell scripts, and GitHub Actions YAML implement build and packaging in `Makefile`, `gen_version.sh`, `gen_uf2.sh`, and `.github/workflows/build.yml`.

## Runtime

**Environment**

- Firmware runs on the Nordic nRF52840 with the Adafruit nRF52 Arduino core and its FreeRTOS-backed runtime. `OpenPuck/OpenPuck.ino` describes the scheduling constraint between the USB device task and the Arduino loop.
- `Makefile` defaults to `adafruit:nrf52:feather52840` and has a dedicated `adafruit:nrf52:mdbt50qrx` configuration for the Raytac MDBT50Q-CX-40. `OpenPuck/board_config.h` holds board-specific configuration.
- `docs/BUILD_AND_DEPLOY.md` records Adafruit nRF52 core 1.7.0 for the validated compile. `.github/workflows/build.yml` installs the core without an explicit version pin.

**Package Manager**

- Arduino CLI uses the Adafruit board index for the board core and toolchain. Python package tooling installs `adafruit-nrfutil` for the core's DFU build recipe. See `.github/workflows/build.yml` and `docs/BUILD_AND_DEPLOY.md`.
- `ReversePuck/ReversePuck` launches the Deck client through `uv` using `pyserial`, `pygame`, and `pyusb`. A dependency lockfile is not detected in the tracked tree.

## Frameworks

**Core**

- Adafruit TinyUSB handles USB HID, CDC, and vendor endpoints. Start at `OpenPuck/OpenPuck.ino`, `OpenPuck/usb_app_drivers.cpp`, `OpenPuck/webusb_config.cpp`, and `ReversePuckFirmware/ctrl_usb.cpp`.
- Arduino `setup()` and `loop()` provide entry points in all three `.ino` sketches. RF access uses nRF52840 RADIO registers in `OpenPuck/radio.cpp`, `ReversePuckFirmware/radio.cpp`, and `puck_sniffer/radio.cpp`.

**Testing**

- `tools/test-xinput.py` builds and runs native C11 and C++17 tests with USB and Arduino stubs in `tests/xinput/`. `tests/xinput/reference.py` uses OpenSSL for fixture generation.
- `tools/check-xinput-usb.py` and `tools/p5_check.py` are host-side hardware checks. See `docs/TESTING_GUIDE.md` for physical validation.

**Build and development**

- Use `make build`, `make reversepuck`, or `make build-raytac` from `Makefile` to compile the corresponding target. `puck_sniffer/README.md` gives the sniffer's Arduino CLI invocation.
- Use clang-format 18 with `.clang-format`. `make check` runs format verification and `tools/check-trailing-comments.py`, as enforced by `.github/workflows/format.yml` and described in `AGENTS.md`.
- `gen_uf2.sh` converts the compiled HEX using `uf2conv.py` from the installed Adafruit core. `gen_version.sh` stamps the gitignored `OpenPuck/git_version.h` consumed by `OpenPuck/build_info.h`.

## Key Dependencies

**Critical**

- Adafruit LittleFS provides `InternalFS` for configuration and bond persistence in `OpenPuck/config.cpp`, `OpenPuck/bonds.cpp`, and `ReversePuckFirmware/ctrl_bonds.cpp`.
- `OpenPuck/src/libxsm3/NOTICE.md` documents the vendored Xbox 360 library used by `OpenPuck/xinput_auth.cpp` and `OpenPuck/xinput_auth_platform.cpp`.

**Infrastructure**

- ReversePuck's Deck client uses PyUSB with system libusb for direct controller input, pyserial for USB CDC, and pygame for the puck-selection UI. See `ReversePuck/input_source.py`, `ReversePuck/openctrl.py`, and `ReversePuck/ui.py`.
- PairTUI uses Python stdlib curses and a macOS C helper linked against IOKit and CoreFoundation. See `pairtui/pairtui.py`, `pairtui/scmd.c`, and `pairtui/README.md`.

## Configuration

**Environment**

- Set optional `OPK_BUILD_VERSION` when generating the provenance header with `gen_version.sh`. Firmware defaults and persisted settings live in `OpenPuck/board_config.h` and `OpenPuck/config.cpp`.

**Build**

- Keep `Makefile` as the source for TinyUSB build values (`CFG_TUD_HID=6`, `CFG_TUD_TASK_QUEUE_SZ=512`, `CFG_TUD_VENDOR_TX_BUFSIZE=256` on OpenPuck), USB callback link wrapping, and the RF journal guard section. Use its overrides for board and flag variations.
- The Raytac packaging and programming targets in `Makefile` use Nordic `nrfutil`. They expect S140 6.1.1 and the factory Open DFU bootloader as documented in `docs/BUILD_AND_DEPLOY.md`.

## Platform Requirements

**Development**

- A firmware compile needs Make, Arduino CLI, the Adafruit core, and its DFU helper. Firmware validation needs a compatible board, USB host, and controller. See `AGENTS.md` and `docs/BUILD_AND_DEPLOY.md`.
- The configuration and capture pages expect a WebUSB-capable browser such as Chrome or Edge and a secure context. See `docs/index.html`, `docs/sniffer.html`, and `docs/WEBUSB_LINUX.md`.

**Production**

- `docs/BUILD_AND_DEPLOY.md` covers serial upload, UF2 drag-and-drop, and Raytac Open DFU. `.github/workflows/release.yml` packages firmware assets, and `docs/.nojekyll` accompanies the static Pages content.

---

*Stack analysis: 2026-12-01*
