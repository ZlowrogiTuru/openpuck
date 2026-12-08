#include "steam_route_alloc.h"
#include <cassert>

static void allocate(SteamRoutes &routes, int source, uint8_t bonded,
		     bool nativeBle, int expected)
{
	const int position = routes.target(source, bonded, nativeBle);

	assert(position == expected);
	if (position != SteamRoutes::Free)
		routes.assign(position, source);
}

int main()
{
	constexpr int firstBle = SteamRoutes::Positions;
	constexpr uint8_t allBonded = 0x0F;

	SteamRoutes routes;
	allocate(routes, 0, allBonded, false, 0);
	allocate(routes, 1, allBonded, false, 1);
	allocate(routes, 2, allBonded, false, 2);
	allocate(routes, firstBle, allBonded, false, SteamRoutes::Free);
	allocate(routes, firstBle, allBonded, true, 3);

	allocate(routes, 3, allBonded, false, SteamRoutes::Free);
	assert(routes.position(firstBle) == 3);
	allocate(routes, firstBle, allBonded, true, SteamRoutes::Free);

	routes.assign(1, SteamRoutes::Retiring);
	assert(routes.position(1) == SteamRoutes::Free);
	allocate(routes, 3, allBonded, false, SteamRoutes::Free);
	routes.assign(1, SteamRoutes::Free);
	allocate(routes, 3, allBonded, false, 1);
	assert(routes.position(firstBle) == 3);

	routes.assign(3, SteamRoutes::Retiring);
	allocate(routes, 1, allBonded, false, SteamRoutes::Free);
	routes.assign(3, SteamRoutes::Free);
	allocate(routes, 1, allBonded, false, 3);
	assert(routes.position(3) == 1);
	allocate(routes, firstBle, allBonded, true, SteamRoutes::Free);

	SteamRoutes open;
	allocate(open, firstBle, 0x03, true, 2);
	allocate(open, 2, 0x07, false, 3);
	assert(open.position(firstBle) == 2);
}
