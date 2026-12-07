#include "single_pad_merge.h"

#include <cassert>

int main()
{
	constexpr int rf = 0;
	constexpr int ble = 1;
	bool live[] = { false, false };
	auto select = [&](int incumbent) {
		return singlePadSource(incumbent, 2,
				       [&](int slot) { return live[slot]; });
	};

	assert(select(-1) == -1);
	live[rf] = true;
	assert(select(-1) == rf);
	live[ble] = true;
	assert(select(-1) == rf);
	assert(select(rf) == rf);
	live[rf] = false;
	assert(select(rf) == ble);
	assert(select(-1) == ble);
	live[rf] = true;
	assert(select(ble) == ble);
	live[ble] = false;
	assert(select(ble) == rf);
	live[rf] = false;
	assert(select(rf) == -1);
}
