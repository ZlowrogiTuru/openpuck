#include "bonds.h"
#include <Adafruit_LittleFS.h>
#include <InternalFileSystem.h>
using namespace Adafruit_LittleFS_Namespace;

Slot g_slot[NSLOT];
unsigned long g_connReplyMs[NSLOT] = { 0 };
volatile bool g_dirty = false;
bool g_pairing = false;

#define BOND_FILE "/bonds.bin"
#define BOND_TEMP "/bonds.tmp"

static StaticSemaphore_t g_bondMutexStorage;
static SemaphoreHandle_t g_bondMutex;

void lockBonds()
{
	xSemaphoreTake(g_bondMutex, portMAX_DELAY);
}

void unlockBonds()
{
	xSemaphoreGive(g_bondMutex);
}

bool saveBondSnapshot(const BondEntry (&entries)[NSLOT])
{
	static_assert(sizeof(BondEntry) == 25, "bond file layout");
	// The Arduino File wrapper discards sync and close errors.
	InternalFS._lockFS();
	lfs_t *fs = InternalFS._getFS();
	lfs_file_t file;
	int err = lfs_file_open(fs, &file, BOND_TEMP,
				LFS_O_WRONLY | LFS_O_CREAT | LFS_O_TRUNC);
	if (!err) {
		bool written = lfs_file_write(fs, &file, entries,
					      sizeof entries) == sizeof entries;
		int sync = written ? lfs_file_sync(fs, &file) : LFS_ERR_IO;
		int close = lfs_file_close(fs, &file);
		err = sync ? sync : close;
		if (!err)
			err = lfs_rename(fs, BOND_TEMP, BOND_FILE);
	}
	InternalFS._unlockFS();
	return err == 0;
}

bool recEmpty(const uint8_t *r)
{
	for (int i = 0; i < 24; i++)
		if (r[i])
			return false;
	return true;
}

void saveBonds()
{
	BondEntry entries[NSLOT];
	lockBonds();
	for (int i = 0; i < NSLOT; i++) {
		entries[i].used = g_slot[i].used;
		memcpy(entries[i].rec, g_slot[i].rec, sizeof entries[i].rec);
	}
	unlockBonds();
	saveBondSnapshot(entries);
}

void loadBonds()
{
	g_bondMutex = xSemaphoreCreateMutexStatic(&g_bondMutexStorage);
	File f(InternalFS);
	if (f.open(BOND_FILE, FILE_O_READ))
		for (int i = 0; i < NSLOT; i++) {
			uint8_t u = 0;
			if (f.read(&u, 1) == 1) {
				g_slot[i].used = u;
				f.read(g_slot[i].rec, 24);
			}
		}
	f.close();
}

int bondedSlotCount()
{
	int n = 0;
	for (int i = 0; i < NSLOT; i++)
		if (g_slot[i].used)
			n++;
	return n;
}
