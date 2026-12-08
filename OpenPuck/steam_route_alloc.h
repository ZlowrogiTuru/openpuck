#pragma once
#include <stdint.h>

class SteamRoutes {
    public:
	static constexpr int Positions = 4;
	static constexpr int BleSlots = 2;
	static constexpr int Free = -1;
	static constexpr int Retiring = -2;

	int source(int position) const
	{
		return owners[position];
	}

	int position(int source) const
	{
		for (int pos = 0; pos < Positions; pos++)
			if (owners[pos] == source)
				return pos;
		return Free;
	}

	int target(int source, uint8_t bonded, bool nativeBle) const
	{
		if (position(source) != Free)
			return Free;
		if (source < Positions && owners[source] == Free)
			return source;
		for (int pos = 0; pos < Positions; pos++)
			if (owners[pos] == Free && !(bonded & (1u << pos)))
				return pos;
		if (source < Positions || nativeBle)
			for (int pos = 0; pos < Positions; pos++)
				if (owners[pos] == Free)
					return pos;
		return Free;
	}

	void assign(int position, int source)
	{
		owners[position] = source;
	}

    private:
	volatile int8_t owners[Positions] = { Free, Free, Free, Free };
};
