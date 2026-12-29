# v102: knife and shooting, smoother (user's words, no video, 2026-12-29)

"make the knife smoother when it's coming through, like getting out. Make it smoother, shooting everything".

Measured with an arm that pulls a blade out in 0.25 / 0.5 / 1 s, with a bit of an arc, a tilt and a tremble (tests/v102cases.mjs)
- A long blade slid out 2.8 to 3 times as fast as the hand: the extra share that takes it right through on the way in also worked on the way out. The body was thrown away at up to 4.4 m/s.
- After a knife was out, the swaying body touched its tip and was stabbed again, with a still hand.
- A gun's kick was there at once, all of it in one picture; the muzzle flash went on and off like a switch; a bullet's jolt changed the body's speed in one step.

What changed
- bladeFlow: a long blade comes out at most 1.3 times as fast as the hand, its hold fades over the last 12 cm; for 1.5 s after it came out only the hand can push it in again. It goes in as deep as before.
- shotFlow: the kick goes up over 3 pictures, about as high as before; the flash fades over 0.075 s; a bullet's jolt is spread over 0.025 s and moves the body as far as before.
