---
last_mapped_commit: 512a406e4749ee31b8887f57ad2f9160d89e9e80
last_mapped_at: 2026-12-01
---
# Testing Patterns

**Analysis Date:** 2026-12-01

## Test Framework

- The native XInput suite uses a standalone C++ executable built by `tools/test-xinput.py`. The runner requires Python 3, a C11 compiler, and a C++17 compiler. Select compilers with `CC` and `CXX`.
- Local `CHECK` macros in `tests/xinput/test.cpp` and `tests/xinput/mode_test.cpp` abort with diagnostics on assertion failure. The runner enables `-Wall -Wextra -Werror` and trap-mode UBSan by default.
- From the repository root, use the commands documented in `tests/xinput/README.md`.

```sh
python3 tools/test-xinput.py
python3 tools/test-xinput.py --check-fixtures
CC=clang CXX=clang++ python3 tools/test-xinput.py --asan
```

- `--check-fixtures` requires OpenSSL with two-key 3DES-CBC support. `--asan` requires a working host ASan runtime. `tools/test-xinput.py` exposes no watch mode.
- Use `make check` for the format gate in `.github/workflows/format.yml`. Use `make build`, `make build-raytac`, and `make reversepuck` for hardware-free firmware build checks described in `Makefile` and `docs/BUILD_AND_DEPLOY.md`.

## Test File Organization

- Keep native XInput test code under `tests/xinput/`. `tests/xinput/test.cpp` owns the executable entry point and auth, crypto, and descriptor cases. `tests/xinput/mode_test.cpp` supplies `modeTests()` for report conversion, RF selection, and haptic routing through USB.
- `tests/xinput/Arduino.h`, `tests/xinput/Adafruit_TinyUSB.h`, and `tests/xinput/device/usbd_pvt.h` supply SDK headers for host builds. `tools/test-xinput.py` compiles against production project headers.
- Keep bench probes under `tools/` and manual firmware and host scenarios in `docs/TESTING_GUIDE.md`. `tools/p5_check.py` and `tools/check-xinput-usb.py` are dedicated USB bench probes.

## Test Structure

- Organize named cases as file-local functions and call them from `main()` in `tests/xinput/test.cpp`. The executable runs checks in sequence and reports success after all assertions pass.
- Give each case deterministic setup. In `tests/xinput/mode_test.cpp`, the endpoint model tracks claim, busy, and open state plus the submitted buffer and length.
- Allocate temporary build products and the generated fixture header inside `TemporaryDirectory` in `tools/test-xinput.py`. Compiler, process, and assertion failures propagate as a failed runner exit.

## Mocking

- Implement SDK stubs locally in `tests/xinput/`. The `millis()` stub in `tests/xinput/mode_test.cpp` returns the test-owned time value so acquisition and disconnect cases can check threshold boundaries deterministically.
- Stub observable boundaries such as interrupt masks, endpoint allocation, hardware RNG, and rumble output. Verify the values or buffers handed to these boundaries as in `tests/xinput/mode_test.cpp` and `tests/xinput/test.cpp`.
- Exercise real firmware implementation files. `tools/test-xinput.py` compiles `OpenPuck/xinput_auth.cpp`, `OpenPuck/xinput_usb.cpp`, `OpenPuck/xinput_strings.cpp`, `OpenPuck/mode_xinput.cpp`, and the vendor crypto sources in `OpenPuck/src/libxsm3/`.

## Fixtures and Factories

- Use the synthetic vector data in `tests/xinput/fixtures.json` for exact-byte comparisons. The runner renders it as a C++ header in the temporary build directory.
- Use the independent oracle in `tests/xinput/reference.py` for fixture verification. It uses Python and OpenSSL without loading production C code. The comparison mode leaves the checked-in JSON untouched.
- Keep known-answer tests for primitive behavior alongside session checks in `tests/xinput/test.cpp`. Comparing session output against the independent vectors catches defects that a shared-code round trip could miss.

## Coverage

- No percentage threshold or coverage reporting command is defined in `tools/test-xinput.py`, `Makefile`, or `.github/workflows/build.yml`.
- The GitHub build workflow compiles firmware and publishes artifacts. The format workflow invokes `make check`. Neither `.github/workflows/build.yml` nor `.github/workflows/format.yml` invokes the native XInput suite.
- Use bench validation for actual enumeration, timing, board identity, and USB behavior. `tests/xinput/README.md` lists the host simulation limits.

## Test Types

- **Unit**. `tests/xinput/test.cpp` checks crypto known answers and exact descriptor and string data.
- **Native integration**. `tests/xinput/test.cpp` and `tests/xinput/mode_test.cpp` exercise authentication state, report conversion, endpoint state, and rumble through simulated boundaries.
- **Hardware bench**. Follow `docs/XBOX360.md` for the XInput USB probe in `tools/check-xinput-usb.py`. For the PS5 auth adapter or mode-13 setup, `tools/p5_check.py` documents its HID dependency and invocation.
- **Manual end to end**. `docs/TESTING_GUIDE.md` covers physical pairing and reconnect, Steam settings relay and Switch Pro gyro, mode switching, DirectInput enumeration, and SDL SInput behavior.

## Common Patterns

- For scheduling paths, drive each step explicitly and control when worker processing occurs. `tests/xinput/test.cpp` stages USB control-transfer events and calls `xinputAuthProcess()` to exercise real deferred work.
- For failure paths, check both the immediate result and recovery state. `tests/xinput/test.cpp` checks rejected lengths and recovery with a fresh session. `tests/xinput/mode_test.cpp` checks endpoint failure cleanup and retry.
- For reports with strict lengths, use exact-sized buffers to give optional ASan a chance to catch overreads, following `tests/xinput/mode_test.cpp`.

---

*Testing analysis: 2026-12-01*
