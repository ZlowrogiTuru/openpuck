const assert = require("node:assert/strict");
const { execFile } = require("node:child_process");
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const test = require("node:test");
const exec = require("node:util").promisify(execFile);
const { createHash } = require("node:crypto");

const root = join(__dirname, "..");
const firmware = readFileSync(join(root, "OpenPuck/webusb_config.cpp"), "utf8");
const bonds = readFileSync(join(root, "OpenPuck/bonds.cpp"), "utf8");
function section(source, start, end) {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from + start.length);
  assert.ok(from >= 0 && to > from, `Missing production source boundaries: ${start}, ${end}`);
  return source.slice(from, to);
}

const harness = String.raw`
#include <cassert>
#include <cstdio>
#include <deque>
#include <cstring>
#include <vector>
#include "bonds.h"
extern "C" {
#include "src/libxsm3/excrypt_sha.h"
}
Slot g_slot[NSLOT];
unsigned long g_connReplyMs[NSLOT];
static uint32_t g_cloneSession = 1, revision;
static unsigned long clockMs = 1000;
static bool pending, locked, rollBeforeSave, rollOnRename;
static int fault, writes, renames, space = 256;
static BondEntry persisted[NSLOT], staging[NSLOT];
static std::vector<int> actions;
static std::vector<uint8_t> wire;
static std::deque<uint8_t> incoming;
static bool g_cloneCanReboot, g_blobRequest;
static bool tud_mounted() { return true; }
static struct {
	size_t available() { return incoming.size(); }
	int read() {
		int value = incoming.front();
		incoming.pop_front();
		return value;
	}
	bool connected() { return true; }
	void write(uint8_t *data, size_t size) { wire.assign(data, data + size); }
	void flush() {}
} usb_web;
static int tud_vendor_write_available() { return space; }
static struct { uint32_t DEVICEID[2]; } ficr = {{0x10203040, 0x50607080}};
#define NRF_FICR (&ficr)
void lockBonds() { assert(!locked); locked = true; }
void unlockBonds() { assert(locked); locked = false; }
static bool puckSlotWritesPending() { return pending; }
static uint32_t puckSlotWriteRevision() { return revision; }
static unsigned long millis() {
	if (rollBeforeSave && locked) ++g_cloneSession;
	return clockMs;
}
static int g_usbMode;
static bool modeIsPuck(int) { return true; }
static void rfClearSlot(uint8_t slot) {
	assert(g_slot[slot].used);
	actions.push_back(slot);
	g_connReplyMs[slot] = 0;
}
static void puckSlotRemoved(uint8_t slot, bool hadInput) {
	assert(!g_slot[slot].used);
	actions.push_back(10 + slot + (hadInput ? 10 : 0));
}

using lfs_t = int;
using lfs_file_t = int;
static constexpr int LFS_O_WRONLY=1, LFS_O_CREAT=2, LFS_O_TRUNC=4, LFS_ERR_IO=-1;
static struct {
	void _lockFS() { assert(locked); }
	void _unlockFS() {}
	lfs_t *_getFS() { return nullptr; }
} InternalFS;
static int lfs_file_open(lfs_t *, lfs_file_t *, const char *path, int) {
	assert(!strcmp(path, "/bonds.tmp"));
	return fault == 1 ? -1 : 0;
}
static size_t lfs_file_write(lfs_t *, lfs_file_t *, const void *data, size_t size) {
	assert(size == sizeof staging);
	++writes;
	memcpy(staging, data, size);
	return size - (fault == 2);
}
static int lfs_file_sync(lfs_t *, lfs_file_t *) { return fault == 3 ? -1 : 0; }
static int lfs_file_close(lfs_t *, lfs_file_t *) { return fault == 4 ? -1 : 0; }
static int lfs_rename(lfs_t *, const char *oldPath, const char *newPath) {
	assert(!strcmp(oldPath, "/bonds.tmp") && !strcmp(newPath, "/bonds.bin"));
	++renames;
	if (fault == 5) return -1;
	memcpy(persisted, staging, sizeof persisted);
	if (rollOnRename) ++g_cloneSession;
	return 0;
}
`;

const drain = section(firmware, "\tif (g_slotReplyPending) {", "\n\tif (g_blobRequest)");
const production = [
  section(firmware, "static constexpr uint8_t SLOT_PROTOCOL", "static bool slotIsLive"),
  section(firmware, "static bool slotIsLive", "\n}"), "\n}",
  section(bonds, "#define BOND_FILE", "static StaticSemaphore_t"),
  section(bonds, "bool saveBondSnapshot", "bool recEmpty"),
  section(bonds, "bool recEmpty", "void loadBonds"),
  section(firmware, "static bool nativeInventoryStale", "\n}"), "\n}",
  section(firmware, "static uint32_t cloneId", "static uint8_t mergeClone"),
  "static void drain() {", drain, "}",
  section(firmware, "void webusbPoll()", "\t\t\tif (boardCommand(op))"),
  "if (false) {",
  section(firmware, "} else if (op >= SLOT_INVENTORY", "} else if (op == 0x0E)"),
  "} else { assert(false); }",
  "memmove(buf, buf + need, n - need); n -= need; } } }"
].join("\n");

const scenarios = String.raw`
static void setup(uint8_t occupied=0x0A, uint8_t live=0x08) {
	for (int slot = 0; slot < NSLOT; ++slot) {
		g_slot[slot] = {};
		g_slot[slot].used = occupied & (1 << slot);
		if (g_slot[slot].used) memset(g_slot[slot].rec, slot + 1, 24);
		g_connReplyMs[slot] = (live & (1 << slot)) ? clockMs : 0;
	}
	copyBondEntries(persisted);
	fault = writes = renames = 0;
	actions.clear();
	wire.clear();
	g_inventoryId = g_importMask = 0;
	pending = rollBeforeSave = rollOnRename = g_slotReplyPending = false;
	space = 256;
}
static void send(std::initializer_list<uint8_t> bytes) {
	incoming.insert(incoming.end(), bytes.begin(), bytes.end());
	webusbPoll();
	drain();
}
static void inventory(uint8_t opcode=SLOT_BATCH_INVENTORY) {
	const uint8_t cmd[] = {opcode, 101, 0, 0, 0};
	send({cmd[0], cmd[1], cmd[2], cmd[3], cmd[4]});
}
static void remove(uint8_t selected, uint8_t consent=0, uint8_t ticket=101,
		   uint8_t opcode=SLOT_BATCH_REMOVE, uint32_t session=0) {
	wire.clear();
	const uint8_t cmd[] = {opcode, 102, 0, 0, 0, selected, ticket, 0, 0, 0, consent};
	if (session) {
		webusbManageSlots(cmd, session);
		drain();
	} else {
		send({opcode, 102, 0, 0, 0, selected, ticket, 0, 0, 0, consent});
	}
}
static void result(uint8_t expected, uint8_t marker=SLOT_BATCH_REMOVE_REPLY) {
	assert(wire.size() == 16 && wire[0] == marker && wire[1] == 14);
	assert(wire[2] == 102 && wire[15] == expected);
}
int main(int argc, char **argv) {
	assert(argc == 2);
	if (!strcmp(argv[1], "tracer")) {
		setup();
		space = 79;
		inventory();
		assert(wire.empty() && g_slotReplyPending);
		space = 80;
		drain();
		assert(wire.size() == 80 && wire[0] == 0xB2 && wire[1] == 78);
		assert(wire[2] == 101 && wire[14] == 0x0A && wire[15] == 0x08);
		for (auto byte : wire) printf("%02x", byte);
		BondEntry retained = persisted[3];
		remove(2);
		result(SLOT_SAVED);
		assert(wire[14] == 2 && writes == 1 && renames == 1);
		assert((actions == std::vector<int>{1,11}));
		assert(!g_slot[1].used && !persisted[1].used);
		assert(g_slot[3].used && !memcmp(&retained, &persisted[3], sizeof retained));
	} else if (!strcmp(argv[1], "staging")) {
		setup();
		space = 0;
		inventory();
		assert(g_slotReplyPending);
		send({0x0D, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
		      0, 0, 0, 0, 0, 0, 0, 0, 0, 0});
		assert(g_importMask == 2 && !g_slotReplyPending && g_slot[1].used);
		space = 256;
		++g_cloneSession;
		inventory();
		assert(wire.empty());
		remove(2);
		result(SLOT_INVALID);
		assert(!writes);
		g_importMask = 0;
		pending = true;
		wire.clear();
		inventory();
		assert(wire.empty());
		pending = false;
		inventory();
		pending = true;
		remove(2);
		result(SLOT_INVALID);
		assert(!writes);
		pending = false;
		space = 0;
		wire.clear();
		inventory();
		assert(g_slotReplyPending);
		++revision;
		space = 256;
		drain();
		assert(!g_slotReplyPending && wire.empty());
		remove(2);
		result(SLOT_INVALID);
		assert(!writes);
	} else if (!strcmp(argv[1], "faults")) {
		for (int failure = 1; failure <= 5; ++failure) {
			setup();
			inventory();
			BondEntry original[NSLOT];
			copyBondEntries(original);
			fault = failure;
			remove(10, 8);
			result(SLOT_SAVE_FAILED);
			BondEntry current[NSLOT];
			copyBondEntries(current);
			assert(!memcmp(original, persisted, sizeof original));
			assert(!memcmp(original, current, sizeof original));
			assert(actions.empty() && g_connReplyMs[3] && renames == (failure == 5));
			remove(10, 8);
			result(SLOT_INVALID);
		}
		setup(15, 8);
		inventory();
		remove(15, 8);
		result(SLOT_SAVED);
		BondEntry empty[NSLOT] = {};
		assert(!memcmp(empty, persisted, sizeof empty));
		assert(writes == 1 && renames == 1);
		assert((actions == std::vector<int>{0,10,1,11,2,12,3,23}));
	} else if (!strcmp(argv[1], "live")) {
		setup(15, 0);
		inventory();
		g_connReplyMs[3] = clockMs;
		remove(10);
		result(SLOT_LIVE);
		assert(!writes && actions.empty());
		remove(10, 8);
		result(SLOT_INVALID);
		inventory();
		remove(10, 8);
		result(SLOT_SAVED);
		assert(persisted[0].used && persisted[2].used);
		assert(!persisted[1].used && !persisted[3].used);
		assert(writes == 1 && renames == 1);
		assert((actions == std::vector<int>{1,11,3,23}));
	} else if (!strcmp(argv[1], "guards")) {
		setup();
		inventory();
		for (uint8_t mask : {0, 16, 0x82}) {
			remove(mask);
			result(SLOT_INVALID);
		}
		remove(2, 8);
		result(SLOT_INVALID);
		remove(2, 0, 100);
		result(SLOT_INVALID);
		g_slot[1].rec[23] ^= 1;
		remove(2);
		result(SLOT_INVALID);
		inventory(SLOT_INVENTORY);
		assert(wire.size() == 16 && wire[0] == 0xB0 && wire[1] == 14);
		remove(2);
		result(SLOT_INVALID);
		assert(!writes && actions.empty());
		remove(1, 0, 101, SLOT_REMOVE);
		result(SLOT_SAVED, SLOT_REMOVE_REPLY);
		setup();
		inventory();
		remove(2, 0, 101, SLOT_BATCH_REMOVE, g_cloneSession + 1);
		assert(wire.empty() && !writes);
		send({SLOT_BATCH_REMOVE, 102, 0, 0});
		clockMs += 500;
		wire.clear();
		send({0, 2, 101, 0, 0, 0, 0, SLOT_BATCH_INVENTORY, 101, 0, 0, 0});
		assert(wire.empty() && !writes);
		++g_cloneSession;
		inventory();
		assert(wire.size() == 80);
		rollBeforeSave = true;
		remove(2);
		assert(wire.empty() && !writes && persisted[1].used);
		rollBeforeSave = false;
		inventory();
		rollOnRename = true;
		remove(2);
		assert(wire.empty() && writes == 1 && renames == 1 && !persisted[1].used);
		assert((actions == std::vector<int>{1,11}));
	} else {
		assert(false);

	}
}
`;

async function run(name) {
  const directory = mkdtempSync(join(tmpdir(), "openpuck-batch-"));
  const sha = join(directory, "sha.o");
  const source = join(directory, "batch.cpp");
  const executable = join(directory, "batch");
  try {
    writeFileSync(source, harness + production + scenarios);
    await exec(process.env.CC || "cc", ["-c", join(root, "OpenPuck/src/libxsm3/excrypt_sha.c"), "-o", sha]);
    await exec(process.env.CXX || "c++", ["-std=c++11", "-I", join(root, "OpenPuck"), source, sha, "-o", executable]);
    return (await exec(executable, [name], { cwd: directory })).stdout;
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test("PH07 firmware tracer", async () => {
  const wire = Buffer.from(await run("tracer"), "hex");
  assert.deepEqual([...wire.subarray(6, 14)], [0x40, 0x30, 0x20, 0x10, 0x80, 0x70, 0x60, 0x50]);
  for (const slot of [0, 1, 2, 3]) {
    const expected = slot % 2 ? createHash("sha1").update(wire.subarray(6, 14))
      .update(Buffer.from([slot])).update(Buffer.alloc(24, slot + 1)).digest().subarray(0, 16) : Buffer.alloc(16);
    assert.deepEqual(wire.subarray(16 + slot * 16, 32 + slot * 16), expected);
  }
});

test("PH07 staged import guard", async () => { await run("staging"); });
test("PH07 atomic save faults", async () => { await run("faults"); });
test("PH07 live consent firmware rejects newly connected slots", async () => { await run("live"); });
test("PH07 dispatcher guards, quarantine, session rollover and legacy framing", async () => { await run("guards"); });
