#include "../../OpenPuck/clean_pairing.h"

#include <assert.h>

int main()
{
	PairingHold steam, xbox;
	assert(!steam.update(true, 0));
	assert(!steam.update(true, 1499));
	assert(!xbox.update(true, 1499));
	assert(steam.update(true, 1500));
	assert(!steam.update(true, 3000));
	assert(xbox.update(true, 3000));

	assert(!steam.update(false, 3001));
	assert(!steam.update(true, 3002));
	assert(!steam.update(false, 4501));
	assert(!steam.update(true, 4502));
	assert(!steam.update(true, 4503));
	assert(steam.update(true, 6002));

	PairingHold wrap;
	assert(!wrap.update(true, UINT32_MAX - 1000));
	assert(!wrap.update(true, 498));
	assert(wrap.update(true, 499));
}
