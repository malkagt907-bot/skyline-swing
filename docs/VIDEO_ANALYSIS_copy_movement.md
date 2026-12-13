# Video analysis — "copy movement 1/2/3.mp4" (2026-12-13)

Clips: 480×480, about 28–30 s each, recorded on a Quest. Frames were studied at 2 fps for whole clips, and at
6 fps for the pull moments (v2 1–6 s, v3 13–18 s). Notation: **v1 3.5** = clip 1 at 3.5 s.
Each item is marked **[SEEN]** (visible in the frames), **[READ]** (my physics reading of what is seen)
or **[REC]** (my recommendation). Low frame rate: anything shorter than about 0.15 s cannot be seen.

## A. Observed mechanics

1. **[SEEN] The web is shot from the wrist** (puff of smoke at the wrist: v1 1.5, v2 1.5, v3 1.5). It is a pink
   rope from the hand to a spot on a building face, edge or roof.
2. **[SEEN] A thin white streak appears around every shot** (v1 2.5, v2 6.0, v3 14.0). [READ] This is either
   the web flying out before it sticks, or a speed/wind streak effect. I can't tell which.
3. **[SEEN] Holding a web = a pendulum swing.** In v2 1.5–4.8 one web goes onto the TELM building. The rope
   stays on the hand while the player swings down and along the face and the ground passes underneath.
   Then the web is let go (v2 ~4.8–5.0) and the player flies on into the street.
4. **[SEEN] Swinging up a tall tower.** In v1 1.5–5.0 the web goes high on a tower. The rope stays straight
   up the face while the view climbs along it. The web is released at the top of the arc (v1 5.0).
5. **[SEEN] Zip / launch to the web spot, with the rope gone.** At v3 13.5 a web is shot at the upper face
   of a building. From v3 13.8–14.5 the view rushes to the top edge of that building, then up and **over**
   the roof edge and out over the city (v3 14.8). The rope is visible at 13.6 but fades or is gone by
   about 14.2, while the player is still flying. **This matches what you described: a small pull back,
   then you are thrown toward the web spot, no longer tied to the web.**
6. **[SEEN] Two webs at once.**
   - v3 15.3–15.5: both hands shoot at the same tower. The ropes converge on its upper part, then the
     player flies toward it.
   - v3 16.7–17.0: both hands shoot again, the ropes vanish, and the player passes the tower.
   - v2 24.0–25.0: both ropes go to the top of a tower and the player rises to its roof and lands
     (v2 25.5–26.5).
   - v1 18.0: two ropes from a rooftop to a building.
7. **[SEEN] Landing on rooftops** after a pull or zip (v1 25.5, v2 26.0): the player stands with
   free hands.
8. **[SEEN] Swinging in the street between buildings** (v1 6–12, v2 6–12): web to a side face, swing,
   release, new web. The ropes curve slightly (sag) while slack, then go straight under load.
9. **[SEEN] Hands at the end of a pull or zip are open and empty** (v1 15–17, v3 17.5, v2 23.5). No rope.

## B. Movement breakdown

- **Swing (hold trigger, don't pull) [SEEN + READ]:**
  - The rope goes taut and the player follows an arc round the web spot.
  - Speed grows on the way down and fades going up (v2 2–5: the street speeds past near the bottom).
  - Release keeps the direction of travel: no visible extra kick or teleport (v1 5.0, v2 4.8).
  - That's an ordinary rope pendulum: gravity plus a rope that only pulls (it can go slack).
- **Zip (small yank back) [SEEN at v3 13.5–14.8 + your description]:**
  - After a short arm movement the player is thrown fast toward the web spot.
  - The rope is not kept, and the player arrives at or flies past the spot (over the edge at v3 14.5).
  - [READ] This is a **launch**: one quick push of speed toward the spot, then free flight under gravity.
    No continuous pull or rope while flying.
- **Two-web pull [SEEN v2 24–26, v3 15–17]:**
  - Both hands shoot the same structure and the player is sent toward it.
  - [READ] This is either two launches that add up, or one launch toward the middle point. The frames
    can't show which.
- **Release:** momentum is kept. No sudden speed jump is visible at a release.

## C. Physics interpretation

1. **Swing** = gravity + a one-way rope (taut only when stretched), with the swing speed kept. Our game
   already has this, and you said the swing is good.
2. **Zip** = at the yank moment, add a launch speed toward the web spot that is just enough to get there,
   so the flight curve meets the spot, given gravity. Then **detach the web** and keep flying freely.
   - Gravity curves the flight, so to reach the spot the launch must aim a bit above it (simple
     projectile maths).
   - Existing speed is kept and the launch adds to it. Nothing is replaced. [REC]
3. Arrival: either you stop softly at the wall or roof (like landing), or you keep flying past (v3 14.5
   flies over the edge). See questions.

## D. Differences between the clips

- **v1:** mostly swings up a tall tower and in the street. A rooftop scene with two ropes (18 s). Landing on
  a roof at 25.5 s.
- **v2:** a clear long single-web swing (1.5–4.8 s). Street swinging. **Two-web rise onto a tower roof**
  (24–26 s).
- **v3:** high up between skyscrapers. **The clearest zip-and-fly-over** (13.5–14.8 s). Two-web shots
  (15–17 s).
- Shared by all three: same web look (wrist smoke, pink rope), swing kept on release, no rope after a zip.

## E. Implementation mapping (our project)

Current v20 code (`src/physics/web.js`):
- `pullInput` turns Grip or an arm yank into a **continuous pull while the rope stays on**.
- `applyWeb` then **holds you at the web spot** (`web.holding`) as long as you hold.
- That is the opposite of the videos: there the web is **not connected** during the zip.
- Also a known v20 bug: the arm-yank only counts when the hand is raised toward the web.

Smallest change [REC]:
1. Keep the swing (hold trigger) as is.
2. A yank of the web hand back → **one launch toward the web spot, then the web detaches**. This is a new
   small pure function `zipLaunch(...)` in web.js, plus a call in `step.js` `pullInput` path. All numbers go
   in config.js (launch strength, how close it aims, minimum yank).
3. Remove the "held at the web spot" behaviour for the yank (or keep it only for Grip — see questions).
4. Tests: a yank from standing / mid-swing / two webs reaches the spot within X m, no rope after,
   speed kept, no jolts.

## F. Missing information (can't be read from the videos)

- Whether the zip stops at the spot or carries you past it (v3 looks like past; v2 24 s looks like
  stopping on the roof).
- How strong the yank must be, and whether a bigger yank gives a faster or farther launch.
- What the Grip button does in the reference.
- Whether two webs make one combined launch or two.
- Whether the white streak is the web flying out (a delay before it sticks) or just an effect.
- How the controllers move: the hands are visible, but the exact arm motion of the yank is too fast
  at this frame rate.
