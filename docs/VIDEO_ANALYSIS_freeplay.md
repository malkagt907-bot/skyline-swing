# Reference video "free gameplay battel glide VR.mp4" (23 min free play) — movement notes (2026-12-14, v36)
Joystick "air walking" in that game is ignored (not our controls). Pink line = web, white line = web shot.

## Measured (pink web pixels per frame, 10 fps, whole video)
- 227 webs ≥ 0.3 s. Time a web stays on: median 0.6 s, p75 1.0 s, p90 1.5 s → webs are mostly SHORT TUGS, not
  long pendulums. Gap between webs: median 2.5 s (includes joystick air time, so an upper bound).
  Caveat: a web that leaves the camera view counts as "off".

## Seen
- 520–528 s: climbing a tall tower face: web shot up the face, short tug, rise; again and again (5+ tugs).
- 66–72 s and swing 2/3 earlier: a pull at a web near a roof edge carries you up and OVER the edge onto the roof.
- 792–800 s: swing into a tower; the hand touches the wall; two webs fired, push away over the city.
- 1000–1010 s (park): both hands web the ground ahead, short tug, skim forward low over the lake/grass.
- 250 s: on a roof, both hands web the roof floor (puffs) — short two-hand tugs to move along it.

## Our game before v36 (probe tests/climbCase.mjs)
- A pull at a web high on a wall NEVER got you onto the roof (0 of 12 starts, even with 3 tugs and 1 hand);
  you hit the wall and slid to the street. → v36 pullClimb (switch): aim the pull to rise to the web spot / clear
  the roof edge, drift into the wall, step over onto the roof. 3 two-hand tugs: 12/12 onto the roof.

## Not done (for the user to decide)
- Web holds in our game are long pendulums; theirs are short tugs. Not changed: the user likes our swing.

## Full watch (2026-12-14, v37): all 23 min at 1 frame/s (46 sheets of 30 s)
Approximate share of the video, by eye:
- ~60% swing chains in street canyons: one web at a time, alternating hands, webs high on the side walls ahead;
  swings dip LOW (near the sidewalk / cars, e.g. 5:30–6:00, 7:00, 15:30) and rise again. (ours: swing, v30–v35)
- Up a wall and over the roof edge, hands grabbing the edge (3:30, 4:30, 8:40, 12:40, 14:00, 22:00). (ours: v36)
- Tower climbs tug after tug, hands on the wall between tugs (8:30–9:20 spire, 12:40). (ours: v36 + Gorilla hands)
- Two-hand tugs at the FLOOR ahead: along roofs (1:00, 12:50, 14:20, 19:20) and across the park / lake from the
  air (16:40–17:10, 1000 s). Ours aimed flat or DOWN from the air → ground hit. → v37 pullSkim.
- Big drops off tall towers and dives to the street, then webbing back up (0:30, 9:20, 16:00 lands on the road).
- Webs on small things in the street: lamp posts, trees, signs (13:40, 14:10). Ours has no such props yet (map).
- Not movement: menus / map tablet / loading / day-night switch (20:00–22:00, 22:10).

## Sharp turns (2026-12-14, v38) — camera turn measured over the whole video (5 fps, horizontal image shift)
- 30 sharpest turns (100–186° in 1.6 s) found; most are head turns in the air. Turns ON a web, e.g. 9:19 (557 s):
  web on the corner of a tower ahead-right, the rope stays on that real spot and carries you ROUND the corner
  (view turns ~140°), 15:36 (936 s) the same to the right. Their rope pulls toward where it really sticks.
- Ours moved every swing point over your line of travel (wallPivotAssist 0.94) → a corner web never turned you
  (probe: 0 of 8 into the cross street). → v38 swingTurn: look ≥ 45° toward where you want to go and web that
  corner = the swing goes round the real spot (7 of 8). Mid-street side-wall webs: unchanged (needs a real corner).

## 360° swings: turns made ON a web (2026-12-17, v47)
User: "we only practised forward and back — look where I swing 360 round the builds: left, right, half swings,
drift (fast, close to a building, web to the right side → round right, a half circle, not too sharp)".
- Turns found with a web visible (camera turn ≥ 50° in 2.5 s): 32 in the video — 20 right, 12 left.
- Watched 14 of them (8 s each, 3 frames/s): 1:07, 1:27, 2:05, 5:05, 8:26, 9:19, 9:27, 12:18, 14:01, 14:10, 15:35,
  18:45, 21:08, 21:16.
- What happens: the web goes on the wall BESIDE you (right or left), often near where the block ends; the rope pulls
  toward where it really sticks, so you curve round that side in a big arc — round the building's corner into the
  cross street (14:10 hotel corner, 9:19 tower corner, 14:01 right-side webs down the street), or a half circle round
  a tower. Looking ahead while doing it is normal; the turn comes from the web, not the head.
- Ours (v46): a side web near a corner, looking ahead or 30° → never turned (0 of 24, both sides); only looking 60°
  (v38 swingTurn) turned you. → v47 swingCorner.
