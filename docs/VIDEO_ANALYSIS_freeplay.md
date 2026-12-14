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
