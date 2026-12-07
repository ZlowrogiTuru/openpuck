#pragma once

// Slot order breaks a tie only when the presentation has no live incumbent.
template <typename IsLive>
int singlePadSource(int incumbent, int count, IsLive isLive)
{
	if (incumbent >= 0 && incumbent < count && isLive(incumbent))
		return incumbent;

	for (int slot = 0; slot < count; slot++)
		if (isLive(slot))
			return slot;

	return -1;
}
