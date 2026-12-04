---
last_mapped_commit: 512a406e4749ee31b8887f57ad2f9160d89e9e80
last_mapped_at: 2026-12-01
---
# Coding Conventions

**Analysis Date:** 2026-12-01

## Naming Patterns

- Use snake_case filenames and match interface headers to implementations, as in `OpenPuck/usb_tx.h` and `OpenPuck/usb_tx.cpp`. Arduino sketch filenames match their directories, as in `OpenPuck/OpenPuck.ino` and `ReversePuckFirmware/ReversePuckFirmware.ino`.
- Use lowerCamelCase and subsystem prefixes for firmware functions such as `usbTxRegisterDrain` and `usbTxPump` in `OpenPuck/usb_tx.cpp`. Match SDK callback names at integration points.
- Use the `g_` prefix for subsystem state and shared controller instances, such as `g_chan` in `OpenPuck/usb_tx.cpp` and `g_dinputCtl` in `OpenPuck/mode_dinput.cpp`.
- Use PascalCase for C++ classes and records, such as `DInputController` in `OpenPuck/mode_dinput.h`, and uppercase names for constants and feature switches, such as `MODE_DINPUT` and `OPK_LOG` in `OpenPuck/config.h`.
- Follow snake_case for Python functions, underscore-prefixed internal helpers, and PascalCase classes, as in `ReversePuck/scpair.py` and `tools/test-xinput.py`. Use lowerCamelCase helpers in the inline panel script in `docs/index.html`.

## Code Style

- Use clang-format 18 with the kernel-style settings in `.clang-format`. Use 8-wide tabs, an 80-column limit, function braces on their own line, and right-aligned pointer markers.
- Run `make format` and `make check` before pushing. The managed file list in `Makefile` covers handwritten C/C++ and sketches under `OpenPuck/`, `ReversePuckFirmware/`, `puck_sniffer/`, and `pairtui/`, excluding generated version headers and vendored `OpenPuck/src/libxsm3/` sources. Apply the same style to the native test sources in `tests/xinput/`.
- Keep generated `OpenPuck/git_version.h` out of commits. Its generation is defined in `gen_version.sh` and its ignore rule is in `.gitignore`.
- Follow the trailing-comment rule in `AGENTS.md`. `tools/check-trailing-comments.py` contains the lint implementation. The checked-in `Makefile` defines `check: format-check`, and `.github/workflows/format.yml` invokes that target.

## Import Organization

- Start C++ implementation files with the matching local header, followed by dependent project headers and SDK or standard headers. See `OpenPuck/mode_dinput.cpp` and `OpenPuck/usb_tx.cpp`. `.clang-format` preserves include blocks and disables include sorting.
- Use direct quoted sibling headers and angle brackets for SDK and standard headers. Use `#pragma once` for firmware interface headers as in `OpenPuck/config.h` and `OpenPuck/mode_dinput.h`. Path aliases were not detected in `Makefile`.
- Group Python standard-library imports before local or third-party imports, as in `ReversePuck/openctrl.py` and `tools/p5_check.py`.

## Error Handling

- At protocol boundaries, guard lengths and other preconditions before touching buffers. Follow the established return contract for the subsystem. The panel transport in `docs/index.html` validates incoming frames in `readFrame`, and USB transmission in `OpenPuck/usb_tx.cpp` uses bounded queues and retries through the drain.
- Use `subprocess.run(..., check=True)` for command failures that should abort a Python tool, as in `tools/test-xinput.py`.

## Logging

- Send interactive firmware command responses through Arduino `Serial` as in `OpenPuck/serial_console.cpp`. Use the `OPK_LOG` build switch for optional diagnostics where the subsystem has compile-time hooks, as in `OpenPuck/config.h` and `OpenPuck/haptics.h`.
- Route panel status through the local `log` helper in `docs/index.html`. CLI tools such as `tools/test-xinput.py` print the command and exit on a failed check.

## Comments

- Document protocol magic values, host quirks, and timing or buffer constraints according to `AGENTS.md`. The two top-level HID collections in `OpenPuck/mode_dinput.cpp` have comments explaining the Windows axis limit and how it shapes the descriptor.
- Place long comments above the relevant code with a blank line before them. Keep short protocol annotations within 80 columns. `OpenPuck/mode_dinput.cpp` preserves its byte-oriented descriptor layout with a scoped formatter exemption.
- Use Python module docstrings for usage and hardware prerequisites as in `tools/p5_check.py`. C++ uses ordinary comments and header notes as in `OpenPuck/haptics.h`.

## Function Design

- Keep low-level operations behind subsystem entry points. Use a focused helper for ring index arithmetic and separate queueing from draining as in `OpenPuck/usb_tx.cpp`.
- Represent wire values with fixed-width integers. Pair a buffer with its length and keep received size distinct from capacity when handling reports. See `OpenPuck/usb_tx.h` and `OpenPuck/mode_dinput.h`.
- Put small shared predicates beside their constants in `OpenPuck/config.h`. Reuse common controller transforms from `OpenPuck/gamepad_util.h`.

## Module Design

- Declare public interfaces in paired headers, use `static` for implementation-only functions or storage, and share state through explicit declarations where required. See `OpenPuck/usb_tx.h`, `OpenPuck/usb_tx.cpp`, and `OpenPuck/mode_dinput.h`.
- Follow the `IController` interface in `OpenPuck/controllers.h` for translated USB personalities. Keep mode-specific HID descriptors and report conversion with the mode implementation, as in `OpenPuck/mode_dinput.cpp`.
- Include the owning header directly. For Python tools, retain the script entry point and local modules pattern in `ReversePuck/openctrl.py` and `ReversePuck/frame.py`.

---

*Convention analysis: 2026-12-01*
