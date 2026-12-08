#include "ble_disconnect_log.h"

#include <assert.h>

int main()
{
	BleDisconnectLog log;
	uint8_t snapshot[BleDisconnectLog::payloadSize];

	log.snapshot(snapshot);
	for (uint8_t byte : snapshot)
		assert(byte == 0);

	log.record(0, 0x08);
	log.record(0, 0x13);
	for (unsigned i = 0; i <= BleDisconnectLog::maxCount; ++i)
		log.record(1, 0x16);
	log.record(1, 0x22);
	log.record(BleDisconnectLog::slotCount, 0xaa);
	log.snapshot(snapshot);

	assert(snapshot[0] == 2 && snapshot[1] == 0 && snapshot[2] == 0x13);
	assert(snapshot[3] == 0xff && snapshot[4] == 0xff &&
	       snapshot[5] == 0x22);
}
