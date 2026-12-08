#pragma once

#include <stdint.h>

class BleDisconnectLog {
    public:
	static constexpr unsigned slotCount = 2;
	static constexpr uint16_t maxCount = UINT16_MAX;
	static constexpr unsigned payloadSize = slotCount * 3;

	void record(unsigned slot, uint8_t reason)
	{
		if (slot >= slotCount)
			return;
		auto &entry = entries[slot];
		if (entry.count < maxCount)
			++entry.count;
		entry.reason = reason;
	}

	void snapshot(uint8_t *payload) const
	{
		for (const auto &entry : entries) {
			*payload++ = static_cast<uint8_t>(entry.count);
			*payload++ = entry.count >> 8;
			*payload++ = entry.reason;
		}
	}

    private:
	struct Entry {
		uint16_t count;
		uint8_t reason;
	};
	Entry entries[slotCount] = {};
};

void bleDisconnectSnapshot(uint8_t *payload);
