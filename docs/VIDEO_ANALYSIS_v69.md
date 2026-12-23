# v69: the pull video again (many pulls: 2:01–2:23, 6:16–6:23)

What the video shows (BattleGlide, the user's own recording and words):
- The push starts with the hand, grows with it and carries on smoothly. There is no wait and then a hit.
- Shot to haul about 0.3–0.4 s, the next shot about 1 s after the last. The web is gone about 0.2 s after the haul.
- 2:08 "I'm doing like a sharp, but not a sharp move. Like, it have like a way of the move". 0:55: a slow hand does nothing.

What v68 did (measured with tests/v69cases.mjs and tests/v68cases.mjs):
- It waited for a threshold and then pressed 13–15 g at once: felt late AND too hard.
- Switching back (18 m/s forward, turn round, web behind, haul): one hand gave only 8.7 m/s back after 0.7 s; hauling down never turned you back.
- Only holding the web you look back at: stopped after 0.86–1.14 s.
- The other hand's haul, 0.15 s after the first, was held back until the first one ended.
