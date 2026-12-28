# v98: attaching and pulling, the four BattleGlide videos of 27 December watched again

User on v97: "I can attach only from when I'm looking at", "it's looking too robotic", "only need to add sound effect".

## What the videos show
- **The arm:** after the web sticks, the arm is flung out to the side and up, out of the picture, not only straight back (17:34 at 3 s, 23 s; 17:35 at 1.5 s, 11 s).
- **A standing person on two webs:** keeps the way they were facing, leans back about 15 to 25 degrees, legs trail, hands loose in front of the chest, turns a little; every throw is different.
- **A lying person:** comes limp, the hooked part first, arms and legs trail far behind and open up on the way.

## What was wrong in v97 (measured, tests/v98cases.mjs)
| | v97 | v98 |
|---|---|---|
| Web catches a monkey you do not look at, hand 7 / 14 / 18 degrees beside it | 10, 0, 0 of 16 | 16, 16, 16 of 16 |
| One you look at, hand 7 / 10 / 14 degrees beside it | 10, 4, 0 of 16 | 16, 10, 4 of 16 |
| A yank to the left or right takes you there | no | yes |
| A standing monkey's lean on the way | -9 to 5 degrees | about -41 to 39 degrees |
| Way the hands of a lying one move against its chest | 4 to 6 cm | 1.8 to 3.3 m |
| Shaking of the chest (median change of turning speed) | 24 | 38 (first try: far more, it looked like jelly) |

The game never asked where your eyes are. The hand had to point within 4.6 degrees, half of that when flying fast, and nobody points like that blindly.

## Not copied
- The person keeps the hands in front of the face while you fly to them.
