---
last_mapped_commit: 512a406e4749ee31b8887f57ad2f9160d89e9e80
last_mapped_at: 2026-12-01
---
# Codebase Structure

**Analysis Date:** 2026-12-01

## Directory Layout

```text
openpuck/
├── OpenPuck/                   # Receiver sketch and USB personalities
│   └── src/libxsm3/            # Vendored XSM3 implementation
├── ReversePuckFirmware/        # Controller-emulator sketch
├── ReversePuck/                # Linux input bridge and pairing tools
├── puck_sniffer/               # RF capture and inspection sketch
├── pairtui/                    # Terminal pairing interface and macOS helper
├── docs/                       # Browser panels and hardware/protocol guides
├── tests/xinput/               # Desktop XInput reference and mode tests
├── tools/                      # Host diagnostics and lint helper
├── .github/workflows/          # Build, format, and release automation
├── Makefile                    # Build, flash, package, and lint targets
├── gen_version.sh              # Build provenance generator
└── gen_uf2.sh                  # UF2 packaging helper
```

## Directory Purposes

- **`OpenPuck/`** contains the receiver composition root and its sibling modules. Start with `OpenPuck/OpenPuck.ino` for lifecycle and `OpenPuck/controllers.h` for personality hooks.
- **`OpenPuck/src/libxsm3/`** contains vendored C code for the XInput authentication implementation. Use the firmware integration in `OpenPuck/xinput_auth.cpp` and `OpenPuck/xinput_auth_platform.cpp` for board-specific behavior. See `OpenPuck/src/libxsm3/NOTICE.md` for provenance.
- **`ReversePuckFirmware/`** contains a separate Arduino build. Input framing enters through `ReversePuckFirmware/deck_input.cpp`, RF transactions run through `ReversePuckFirmware/ctrl_link.cpp`, and USB setup delegates to `ReversePuckFirmware/ctrl_usb.cpp`.
- **`ReversePuck/`** contains the Linux bridge in `ReversePuck/openctrl.py`, UI in `ReversePuck/ui.py`, frame encoding in `ReversePuck/frame.py`, and a pairing utility in `ReversePuck/scpair.py`. Run the project launcher `ReversePuck/ReversePuck` as described in `ReversePuck/README.md`.
- **`puck_sniffer/`** contains the capture entry point `puck_sniffer/puck_sniffer.ino` and a local RF wrapper in `puck_sniffer/radio.cpp`. Its browser companion is `docs/sniffer.html`.
- **`pairtui/`** contains the curses workflow in `pairtui/pairtui.py` and IOKit helper source in `pairtui/scmd.c`.
- **`docs/`** contains static pages and explanatory material. Use `docs/index.html` for browser-panel behavior, `docs/PROTOCOL.md` for RF notes, and `docs/BUILD_AND_DEPLOY.md` for board and packaging instructions.
- **`tests/xinput/`** contains host-built XInput tests and Arduino/TinyUSB shims. Use `tests/xinput/README.md` for build commands and `tests/xinput/reference.py` for the protocol reference.
- **`tools/`** contains experimental hardware checks and the repository's trailing-comment linter. See `tools/check-xinput-usb.py`, `tools/p5_check.py`, and `tools/check-trailing-comments.py`.

## Key File Locations

### Entry Points

- Receiver firmware and Arduino scheduling live in `OpenPuck/OpenPuck.ino`.
- Controller-emulator firmware starts in `ReversePuckFirmware/ReversePuckFirmware.ino`.
- Capture firmware starts in `puck_sniffer/puck_sniffer.ino`.
- Browser management starts in `docs/index.html`, and capture inspection starts in `docs/sniffer.html`.

### Configuration

- Put platform pin and board selections in `OpenPuck/board_config.h`.
- Put persisted receiver settings in `OpenPuck/config.h` and `OpenPuck/config.cpp`. Build metadata enters through `OpenPuck/build_info.h`.
- Check target variants, compiler options, and version generation in `Makefile` and `gen_version.sh`. CI and releases are defined in `.github/workflows/build.yml`, `.github/workflows/format.yml`, and `.github/workflows/release.yml`.
- Follow `AGENTS.md` and `.clang-format` for formatting and comment placement.

### Core Logic

- Start RF changes in `OpenPuck/rf_link.cpp`, hardware-level RF changes in `OpenPuck/radio.cpp`, and diagnostic RF changes in `OpenPuck/rf_diag.cpp`.
- Start persistent receiver bond changes in `OpenPuck/bonds.cpp` and controller-emulator bond changes in `ReversePuckFirmware/ctrl_bonds.cpp`.
- Use `OpenPuck/usb_mount.cpp` for slot-to-interface mapping and `OpenPuck/usb_tx.cpp` for queued report delivery.
- Consult `ARCHITECTURE.md` and `CODE_MAP.md` for the receiver execution context and module index.

### Testing

- Extend host-side XInput checks in `tests/xinput/test.cpp` and `tests/xinput/mode_test.cpp` as applicable. Stub headers are adjacent under `tests/xinput/`.
- Use the device exercises in `docs/TESTING_GUIDE.md`. XInput on-device utilities are in `tools/check-xinput-usb.py` and `tools/test-xinput.py`.

## Naming Conventions

- Name Arduino entry sketches after their directories, as in `OpenPuck/OpenPuck.ino`, `ReversePuckFirmware/ReversePuckFirmware.ino`, and `puck_sniffer/puck_sniffer.ino`.
- Use lowercase snake_case for sibling firmware module files and pair implementation and public declarations by basename, as in `OpenPuck/usb_mount.cpp` and `OpenPuck/usb_mount.h`.
- Name receiver personalities `mode_<personality>.cpp` and place their declarations alongside them, as in `OpenPuck/mode_sinput.cpp` and `OpenPuck/mode_sinput.h`. The Steam puck implementation lives in `OpenPuck/puck_hid.cpp`.

## Where to Add New Code

- **New receiver personality.** Add a mode module in `OpenPuck/` and register its singleton in `OpenPuck/controllers.cpp`. Follow `OpenPuck/controllers.h` for lifecycle hooks. Trace mode persistence through `OpenPuck/config.cpp` and mode selection in `OpenPuck/webusb_config.cpp` and `docs/index.html` when exposing it to users.
- **New shared input or report utility.** Put wire decoding next to `OpenPuck/triton.cpp` or `OpenPuck/rf_link.cpp`. Put common host report transformations next to `OpenPuck/gamepad_util.cpp`.
- **New browser configuration operation.** Implement the matching browser control and firmware command in `docs/index.html` and `OpenPuck/webusb_config.cpp` or `ReversePuckFirmware/webusb_ctrl.cpp`. Follow the existing boot and staging interfaces in the applicable `fw_update.cpp` module for update-related work.
- **New controller-emulator operation.** Keep host input acquisition in `ReversePuck/input_source.py`, wire format in `ReversePuck/frame.py` and `ReversePuckFirmware/deck_input.cpp`, and RF behavior in `ReversePuckFirmware/ctrl_link.cpp`.
- **New capture fixture or tool.** Put capture firmware beside `puck_sniffer/puck_sniffer.ino`, viewer behavior in `docs/sniffer.html`, and standalone hardware diagnostics in `tools/`.

## Special Directories

- **`OpenPuck/src/libxsm3/`** is committed vendored source. Retain the accompanying `OpenPuck/src/libxsm3/LICENSE.txt` and `OpenPuck/src/libxsm3/NOTICE.md`.
- **`build/` and `release_assets/`** hold generated firmware outputs and release staging. They are ignored by `.gitignore`. Packaging entry points are `Makefile` and `gen_uf2.sh`.
- **`OpenPuck/git_version.h`** is a generated, ignored header. It is produced by `gen_version.sh` and described in `AGENTS.md`.
- **`pairtui/scmd`** is the generated macOS helper binary and is ignored by `.gitignore`. Its source is `pairtui/scmd.c`.

---

*Structure analysis: 2026-12-01*
