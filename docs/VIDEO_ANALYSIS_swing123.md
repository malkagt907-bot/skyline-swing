# Reference videos "swing 1/2/3.mp4" — observation log (2026-12-13, v25)

Source: 480×480 first-person Quest recordings (29.6 s, 31.2 s, 30.6 s). Checked as 4 fps contact
sheets of every video (each tile 0.25 s) plus 10 fps close-ups of swing 1 0.6–2.6 s (attach → release)
and swing 3 7.0–9.0 s (going over a roof → shooting again). Times are approximate (±0.25 s).

## Input mapping in this game (from src/main.js, src/physics/step.js, config.js)
| Action | Input in this game |
|---|---|
| Attach | Trigger press (edge) while the aim ray (or the 4° aim assist) hits a building → web sticks at that spot; no hit = grey "miss" strand |
| Hold / swing | Keep the trigger held: rope constraint (pendulum), slack when closer than the rope length |
| Pull | Quick pull-back of the web hand (≥ 2 m/s): looking at the web = thrown to it (web lets go); looking away = push along the swing (web kept). Grip does nothing on webs |
| Release | Trigger release → web gone, momentum kept (+ webReleaseBoost 1.5 m/s along travel if the rope was tight and you move > 6 m/s) |
| Reattach | Press the trigger again (either hand; one web per hand, two at once allowed) |

## Directly visible
- swing 1 0.6 s: pink line from the right hand to an anchor up-left on a building; the free hand reaches forward. 0.6–1.4 s the view drops along the street with the line straight. ~1.5 s the line is gone and the view keeps falling into the street (1.6–2.6 s).
- swing 1 2.5–3.5 s: a thin white line flashes, then a pink line from the right hand up to a building on the right; 4–5 s the line is nearly vertical above (low point of the arc); 5–6 s it points up-right while the view rises past a tall tower.
- swing 1 7.5–12.5 s: view high above the rooftops looking down (no line). 12.75–13.75 s: a pink line from the hand forward and DOWN to a lower building ahead; 13.75–15 s the view is low in a street with the line going up to a building on the left.
- swing 1 25–27 s: line to a building ahead-up, the view reaches its roof; the hands touch the roof edge, then the player stands on the roof.
- swing 2 5–10 s and 15–20 s: line from the hand up to a building, the view sweeps down a street; the line continues past the hand and hangs below it as a curling tail.
- swing 2 20–22 s: close beside a wall, line from the hand up to a spot on that same wall.
- swing 2 25–29 s: line up to near the top of a tower; the view climbs along its face and passes over its roof edge, then is above the roofs.
- swing 3 5–7 s: line straight up a facade; view rises toward the roof. 7.0–7.5 s passes the roof edge, 7.5–9 s high over the city looking down; ~8.2 s a thin white line goes out into the distance with no pink line after it.
- All clips: the line is straight whenever it is visible during a swing; its angle and length on screen change continuously; webs alternate between hands; blue grid = Quest guardian (not game).

## Interpretation (not proven by the videos)
- A swing seems to last about 1–1.5 s on the rope before release; releases happen while moving forward/up, followed by a free arc, then a new web.
- The thin white line is probably the web shot travelling (or a miss); when it lands the pink line appears.
- Going over roof edges (swing 2 25 s, swing 3 7 s) looks like the swing's upward momentum carrying the player past the top, not a separate mechanic.

## Not established by the videos
Rope length, forces, acceleration curves, exact release timing, any pull gesture, button use, and body pose.

## Implementation decisions (v25)
- Measured the game's swing chain (tests/chainSim.mjs): attaching and catching are already smooth (≤ 3 g), but EVERY release added 1.4 m/s in one frame (the existing webReleaseBoost) = an ~11 g spike. The videos show a continuous flight after letting go. Decision: keep the existing boost (the game uses it) but spread it evenly over webReleaseBoostTime = 0.2 s. After releases the peak is now ~1 g. Distances unchanged (186/184/163/233 m).
- Not changed (no video evidence for a change): rope constraint, pull/throw, aim, controls, gravity, speed limit.
- Seen but not added: the dangling web tail below the hand (visual only); a travelling "shot" before the web sticks (timing not measurable at 4–10 fps).
