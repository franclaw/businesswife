# Planning Poker sizing

The Sizing selector beside the round switches the whole room between story
points (the existing default deck) and T-shirt sizes: XL, L, M, S, XS, ?, ☕.
Any seated player can switch, matching the shared round controls; observers
can see the current mode but cannot change it.

Changing scale clears all votes and starts voting. The client asks for
confirmation when votes are present. If the previous round was revealed,
its results are archived with their original scale and the round advances;
the story remains in place. Selecting the same scale is a no-op.

The `sizingMode` field is persisted and broadcast over SSE. Older saved rooms
fall back to `points`. `POST /planning-poker/api/rooms/:id/sizing` accepts
`{ sizingMode: 'points' | 'tshirt' }` with the usual seat secret. Votes must
match the active scale. T-shirt mode reports the most-picked size, showing
all tied sizes in deck order; ? and ☕ are listed separately and excluded
from that calculation. Point-mode median behavior is unchanged.

Coverage: `poker-sizing.spec.js` exercises two independent clients, both
special cards, hidden votes, reveal/ties, refresh, next round, cancellation,
switching back and mobile overflow. `poker-sizing-server.spec.js` covers
validation, authority, saved mode after restart and scale-aware history.
