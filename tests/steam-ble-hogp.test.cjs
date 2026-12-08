const { execFile } = require("node:child_process");
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const test = require("node:test");
const exec = require("node:util").promisify(execFile);

const root = join(__dirname, "..");
const capture = readFileSync(join(root, ".planning/phases",
  "08-bluetooth-controllers-across-all-openpuck-modes", "08-STEAM-BLE-CAPTURE.md"), "utf8");
const map = capture.split("## HID Report Map")[1].split("```text")[1].split("```")[0].trim();
const notification = capture.match(/^45 active ([a-f0-9]+)$/m)[1].match(/../g).join(" ");
const bytes = value => value.split(/\s+/).map(byte => "0x" + byte).join(", ");

test("Steam BLE matches the captured report map and preserves the 45-byte input", async () => {
  const temp = mkdtempSync(join(tmpdir(), "openpuck-steam-ble-"));
  const source = join(temp, "profile.cpp");
  const program = join(temp, "profile");
  try {
    writeFileSync(source, `
#include <cassert>
#include <cstring>
#include "ble_hogp.h"

int main() {
  const auto matchName = [](const char *name) {
    return blePadMatchName(reinterpret_cast<const uint8_t *>(name), strlen(name));
  };
  assert(matchName("Steam Ctrl (BT) FXA9962803A96"));
  assert(matchName("Steam Controller"));
  assert(matchName("Xbox Wireless Controller"));
  assert(!matchName("Steam Ctrl (BT) "));
  assert(!matchName("Steam Ctrl (RF) FXA9962803A96"));

  uint8_t map[] = { ${bytes(map)} };
  assert(sizeof map == 372 && bleSteamMatchMap(map, sizeof map));
  assert(!bleSteamMatchMap(map, sizeof map - 1));
  map[sizeof map - 1] ^= 1;
  assert(!bleSteamMatchMap(map, sizeof map));

  const uint8_t input[] = { ${bytes(notification)} };
  uint8_t report[46] = {};
  assert(sizeof input == 45);
  assert(!bleSteamInput(input, 44, report));
  assert(!bleSteamInput(input, 46, report));
  assert(report[0] == 0);
  assert(bleSteamInput(input, sizeof input, report));
  assert(report[0] == 0x45);
  assert(memcmp(report + 1, input, sizeof input) == 0);
}
`);
    await exec(process.env.CXX || "c++", [
      "-std=c++17", "-Wall", "-Wextra", "-Werror", "-I", join(root, "OpenPuck"),
      source, join(root, "OpenPuck/ble_hogp.cpp"), "-o", program,
    ]);
    await exec(program);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test("Steam HID capacity status distinguishes waiting RF and BLE slots", () => {
  const assert = require("node:assert/strict");
  const { runInNewContext } = require("node:vm");
  const panel = readFileSync(join(root, "docs/index.html"), "utf8");
  const definition = panel.match(/^function steamHidWaiting\(.*?^}/ms);
  const waiting = runInNewContext(definition[0] + "\nsteamHidWaiting");
  const status = new Uint8Array(254);
  status[0] = 33;
  status[52] = 0b100010;
  assert.equal(waiting(status, 1, false), true);
  assert.equal(waiting(status, 1, true), true);
  assert.equal(waiting(status, 0, true), false);
  assert.equal(waiting(status, 2, false), false);
  status[1] = 1;
  assert.equal(waiting(status, 1, true), false);
  status[0] = 32;
  status[1] = 0;
  assert.equal(waiting(status, 1, true), false);
});
