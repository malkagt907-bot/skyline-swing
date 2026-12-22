# v63: feedback on v62 (2026-12-22, text only, no video)

The user: "really, really good"; the cut "is still lagging", make it "a bit more sharper"; "circle motion, you did not got it yet … I looked
where the web needs to be, and it pulled me like into the wall, which is a bug".

| What they said | Cause found | What changed |
|---|---|---|
| Looked at the web in a circle, pulled into the wall | v62 moved the pull from mid-street to the web's real spot when you look toward its side, even when that spot is on a plain wall | The pull only goes sideways where a street opens, where you look and ahead of you. Eyes on the web itself, or back at it, is no turn. If you still fly along your street, the pull slides back to the middle |
| Cut lags | (a) your look was ignored for the first 0.12 s after a shot; (b) the pull faded with speed even for a web straight beside you; (c) the soft spring had to stretch about 1.5 m first; (d) a web on the middle of a wall is behind you when you reach the corner | (a) counts from the first frame; (b) full pull beside you; (c) stiffer web, quicker ramp in cuts only; (d) a web shot 50 degrees or more to your side sticks near the building's corner if that is within 12 m, so that your curve ends in the middle of the side street; cuts also hold harder (48 instead of 38 m/s²) |
| Cut flipped you round or stopped you (found while testing) | A stronger pull dragged you to 2 m beside the web's spot: too close to bend round it | A cut web pulls less once you will pass close enough |
| More circle | Winding in on the way up was slow | circleWind 4 to 5; the pull no longer leaves the street plane |
