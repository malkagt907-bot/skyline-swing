# v68: how fast a pull is in the video, and when the web lets go

Source: the user's BattleGlide videos (2026-12-21 19:43 and 2026-12-23 13:58), looked at frame by frame (30 frames/s) around four two-hand pulls. Times are read off the picture, so they are good to about one or two frames (0.03–0.07 s).

- 1:38: hands start to haul at about 38.08, webs still drawn to the hands until 38.20. At 38.25–38.32 the webs run out of the bottom of the picture, get thinner and are gone at 38.35. The flight direction (worked out from the picture) turns from about 0° to 36° up between 38.13 and 38.27, then stays there: the whole pull is there in about 0.1 s.
- 12:43: webs shot at 42.72 / 42.78, hands spread, haul 43.42–43.52, webs gone at 43.52–43.55. Direction measured from -14° to about 70° within two pictures.
- 12:49: haul 49.12–49.22, webs thin at 49.25, gone at 49.32. Here the path turns down.
- 3:45 (the least certain one): haul 45.17–45.33, webs thin at 45.37, gone at 45.40.

So: the turn is quick (about 0.1 s) and the web is off the hand at the end of the haul, faded within about 0.1–0.2 s.

Ours in v67, measured from the start of the arm's move (arm 0.28 s): pull recognised after 0.10 s, half of the push after 0.42 s, 90 % after 0.64 s, web never let go. Causes: (1) two soft lags in a row that grow with the size of the pull, (2) the v54 `pullEase` softener still on top of it, which also capped it at 4.7 g.
