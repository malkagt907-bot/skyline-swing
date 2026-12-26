# v89: monkeys you can grab, like dolls (two user videos, 26-12-2026)

Watched: every half second of video A, every quarter second of video B, slow motion of the grab, throw, pull and knife moments. The user's voice in A was
written down with whisper on this PC (small mistakes possible). Not tested on a headset.

- A = `Downloads/com.GhostlyBirdGames.BattleGlide-20261226-185434-0.mp4` (91 s, BattleGlide, the user talks): the model for this work.
- B = `Downloads/com.oculus.browser-20261226-130640-0.mp4` (14.5 s, our own game, no speech): the sword pull video that v86 already answered.
  Our monkeys only stand there (near the mirror); nobody touches them. Nothing new for NPCs in it.

## What the user asked for (typed)
"The hitbox for the NPCs will be like their actual size." "Make sure you can grab and they will be like a doll and everything." "Make sure it will be good."

## What the user says in video A
| s | words | meaning for us |
|---|---|---|
| 0-10 | "take the knife for inspiration ... it's gonna go through smooth like this" | a blade slides in and out without a jerk or a bounce |
| 10-15 | "make the texture more friendly and match it" | NOT the blood of BattleGlide: a friendly mark that fits our cartoon look |
| 15-28 | "it just sticks ... wherever ... she just like sliding down" | the blade sticks where it went in; a body on it hangs and slides off slowly |
| 37-41 | "we can just throw. And boom." | grab a body, throw it, it lands hard |
| 43-59 | "two options: be a hero and save people, or ... pulling ... there is a police ... but not now" | hero / police = LATER, do not build |
| 65-74 | "when they're laying down, they don't have an animation. Just laying down. This is how it should be" | lying = completely limp, no idle, no waving |
| 74-87 | "make sure we can grab everything ... grab everywhere" | any body part can be held |

## What is seen in video A
1. **Grab point (4.6-7, 13-17, 81-85 s).** A small round GRAB sign sits on the exact spot of the body nearest to each empty hand and moves over arm, shoulder,
   back, waist, leg and head as the hand moves. The hand closes there and that spot stays in the hand.
2. **Limp body.** Held by a shoulder, the arm falls over by itself, the head drops, the back bends, the legs hang or drag. Each part swings on its own joint.
   Elbows and knees bend only the right way; nothing stretches.
3. **Two hands (81.7-85 s).** Each hand holds its own spot; the body is turned and bent between them. A knife can be in the other hand meanwhile.
4. **Knife (8.5-16 s).** Goes in without resistance, stays in, comes out smoothly. Lifted on the knife (14-16 s) the whole body folds over the hand,
   head and arms down, and slides off when the knife is lowered. The mark stays where the blade was.
5. **Lying (17-51 s).** Stays exactly as it fell, one arm under it, legs apart. No movement at all. The same body is still there after 50 s and can be used again.
6. **Throw (39.2-41 s, 48.7-51 s, 85.4 s).** Let go in a quick arm move: the body leaves with the speed of the hand, turning slowly, limbs trailing.
   Upwards it goes over the lamp posts; it lands about 1.5-2 s later, once some 8 m away, once across the road (roughly 30 m), and flops flat.
7. **Web pull (0.5-1.5, 36-36.3, 86-87.6 s).** Sign PULL on a body; web with one or two hands, arm back: the body flies to the hand and can be caught
   by any part. Also straight out of the air (86.4-87.4 s: one second from high up into the hand).
8. **APPROACH (64-65, 80-81.5 s).** On a person further away the sign says APPROACH and the PLAYER flies to them. This moves the player: NOT in this task.
9. **Pan (65.8 s).** One hit on the head: the body goes limp at once and falls the way it was hit.
10. **Others.** A passer-by stops and looks, drops the suitcase and runs away (41-47 s). Someone pulled close puts the hands before the face (65.5 s).

## How our monkeys are now (v88)
- The body is ONE capsule: radius 0.2 m, from feet to head (`addNpc` in `src/weapons/combat.js`). Arms and legs cannot be hit; beside the head you hit air.
- In the air and lying it is a stiff stick: it turns as one piece (`n.p`, `n.q`), the picture plays the walking clip in the air and freezes when it lies.
- It cannot be grabbed, a web does not take it. A push or a slap moves it (`src/weapons/meet.js`).
- The model has 38 bones already (`assets/npcs`), posed on the graphics chip from a texture of recorded poses (`src/render/folk.js`).

## Wanted (what "good" means)
1. **True hitbox.** Head, chest, hips, upper and lower arms, hands, upper and lower legs, feet: each a small capsule that follows the drawn pose, measured
   from the model itself, for all monkeys. Fists, blades, shots, thrown weapons, grab and pull all use the same shapes. Proof: points on the drawn skin lie
   within about 3 cm of a shape, and a ray that passes between arm and body misses.
2. **Doll.** Hit hard, thrown, held or lying = limp: joints with limits, real weight, floor and walls, never through the ground, never stretched, no shaking,
   asleep when it lies still. Lying = no animation at all.
3. **Grab.** Grip near any part (the same Grip as for weapons) holds that very spot. One hand, both hands, hand to hand, a weapon in the other hand.
   A small GRAB sign on the spot. A hand that holds a monkey shoots no web and holds no wall, as with a weapon; the other hand webs as always.
4. **Throw.** Letting go gives the body the speed of the hand (calm hand = it just drops). No homing, no extra boost.
5. **Web pull.** Trigger at a limp or standing monkey + arm back = it flies to the hand, by the rules of the weapon pull (`src/weapons/fetch.js`, pullFree):
   nothing happens until you pull, harder = quicker, let go on the way = it flies on past you. Two webs also work.
6. **Blades.** Slide in smoothly, stay in, come out smoothly; a lifted body hangs over the blade and slides off. Friendly mark only: no blood, no wounds.
7. **Afterwards.** Not knocked out: it lies a moment, then gets up from the pose it lies in, without a jump, and is cross as in v88 (`mind.js`). While it is held or on a
   web it never gets up, never waves, never greets. A knocked-out one stays lying longer than now and never disappears while held, webbed or watched closely.

## Limits
- The player's movement is approved (v78): not one movement number changes, and holding or throwing a monkey never pushes or slows the player.
- Physics pure and tested in Node; all numbers in `src/config.js`; own switches; `?mode=v27` stays as it is.
- Quest 3S, 72 fps: only a few limp bodies at once (limit in config), the rest sleep.
- Child monkeys stay protected as they are now: not hurt, not grabbed.
- Not now: police, hero / saving people, bad guys, APPROACH, new voice recordings.
