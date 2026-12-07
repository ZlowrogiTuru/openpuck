const { execFile } = require("node:child_process");
const { mkdtempSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const test = require("node:test");
const exec = require("node:util").promisify(execFile);

test("BLE inputs use USB capacity without becoming RF bond indices", async () => {
  const temp = mkdtempSync(join(tmpdir(), "openpuck-mount-"));
  const root = join(__dirname, "..");
  const source = join(temp, "mount.cpp");
  const program = join(temp, "mount");
  try {
    writeFileSync(source, String.raw`
#include <cassert>
#include "usb_mount.h"
#include "triton.h"

Slot g_slot[NSLOT];
unsigned long g_connReplyMs[NSLOT];
static bool ble[BLE_INPUT_SLOTS];
static unsigned long now = 100;
static int mounts;

unsigned long millis() { return now; }
bool bleInputConnected(int input) { return ble[input - NSLOT]; }
void faultDiagTrace(uint8_t, uint16_t) {}
void usbReenumerate(uint8_t count) {
  assert(count == g_usbMountCount);
  ++mounts;
}

int main() {
  usbMountEnable(true, 2);
  usbMountRebuildMap();
  assert(g_usbMountCount == 0);

  ble[1] = true;
  usbMountTask();
  now += 2000;
  usbMountTask();
  assert(mounts == 1 && g_usbMountCount == 1);
  assert(g_usbToBond[0] == NSLOT + 1);
  for (int slot = 0; slot < NSLOT; ++slot)
    assert(g_bondToUsb[slot] == -1);

  g_slot[3].used = true;
  g_connReplyMs[3] = now;
  usbMountTask();
  now += 2000;
  g_connReplyMs[3] = now;
  usbMountTask();
  assert(mounts == 2 && g_usbMountCount == 2);
  assert(g_usbToBond[0] == NSLOT + 1 && g_bondToUsb[3] == 1);

  ble[0] = true;
  now += 2000;
  g_connReplyMs[3] = now;
  usbMountTask();
  now += 2000;
  g_connReplyMs[3] = now;
  usbMountTask();
  assert(mounts == 2);

  ble[1] = false;
  usbMountTask();
  now += 2000;
  g_connReplyMs[3] = now;
  usbMountTask();
  assert(mounts == 3 && g_usbMountCount == 2);
  assert(g_usbToBond[0] == 3 && g_bondToUsb[3] == 0);
  assert(g_usbToBond[1] == NSLOT);
}
`);
    await exec(process.env.CXX || "c++", [
      "-std=c++17", "-Wall", "-Wextra", "-Werror",
      "-I", join(root, "tests/xinput"), "-I", join(root, "OpenPuck"),
      source, join(root, "OpenPuck/usb_mount.cpp"), "-o", program,
    ]);
    await exec(program);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
