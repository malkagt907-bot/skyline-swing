# v61: notes from the narrated Quest video of 2026-12-22 16:17 (our v60, then BattleGlide)

Whole video watched and listened to. Times are video times.

## What the user said about our game (v60)
- 0:00 "low key not bad but still kinda weird"; "the flying and everything is really good".
- 0:30–0:51 circle: "circle motion I don't think you got it"; "taking me … which direction immediately for no reason"; "too sensitive", "sharp".
- 1:08 two webs in the middle: no push, no momentum, you sink; close to the floor it "levitates".
- 1:40–2:13 cut: "it's just sending me flying", "the movement is too sensitive. Fix all of that".
- Pull: "it's okay, we're gonna fix it next time".

## What the user pointed out in the reference
- 2:51 the Spider-like feeling comes from the circle motion; ours looks "like a robot created that".
- 3:10, 5:23 a cut is simple: "boom, fun and simple".
- 3:19 bumping into something is fine: you get up and fly again.
- 3:37 the line is always tight.
- 4:29 a circle can go left or right but keeps its motion.
- 4:33–4:55 a slow arm does nothing, a hard fast one pulls.
- 5:35–5:59 with momentum you get higher in the circle; without it you do not make it, go down, and the web takes you backward.
- 6:56 more momentum = an entire circle, "really important".
- 7:04–7:26 the web wiggles ("swish") while it flies out, and is straight once it sticks.

## What was wrong in v60 (measured)
- You never got more than 177° round a web: it was switched off once you climbed.
- 20–60 % of the push did not come from the web (sideways, lift and turn helpers, about 15 of them, fading in and out). That is the "robot".
- Looking back at your web reversed you hard (0:46–0:55).
- Your weight changed from 9.81 on your hands to 13.5 on a web.

## What v61 does (switch `circleWeb`, src/physics/circleWeb.js)
The web in the air is a slightly springy rope. It only pulls, only along itself. One weight everywhere. It winds in slowly while it carries you.
Low over the street it takes your weight, still only along itself. Visual switch `webSwish`: the curl that pulls straight in 0.45 s.
Standing on the ground and pulling are still trueWeb's.

| probe | v60 | v61 |
|---|---|---|
| round a web, 4 set-ups | 113–136° | 286–388° |
| corner cuts that work, of 228 | 150 | 170 |
| cut speed | 13.1 m/s | 11.4 m/s |
| short holds (0.8–1.6 s): forward / street touches in 40 flights | 23.9 m/s / 1 | 23.1 m/s / 0 |
| let go once the web is behind you: forward | 22.1 m/s | 19.7 m/s |
| holding 1.5–4 s with sloppy timing: forward / wall bumps | 21.1 m/s / 3 | 14.4 m/s / 21 |

The last row is the price: a real rope takes you back when you hold on too long, as in 5:39.
