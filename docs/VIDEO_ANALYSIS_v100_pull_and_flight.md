# v100: the two-web pull, the flight to a monkey, repeated words, two marks

Source: the user's Quest video of 2026-12-29 (07:22, 10 s, v99), read at 15 pictures a second, plus the message that came with it.

## The glitch in the video
- 1.0 s: both webs on a lying monkey, first yank. 1.7 s: it passes over the player's head.
- 1.9 to 5 s: it hangs over the player, jumps up again with each new yank, turned upside down. Nothing brings it down.
- Cause: the place where a pulled monkey stops hung on the HANDS. The player follows the monkey with raised hands, so the place goes up with them. Each new yank also started a whole new throw to a point over the hands.
- Measured (tests/v100cases.mjs, hands 0.9 m up, 4 yanks): over the head and near for 2.2 to 3 s, now at most 0.3 s.

## What changed
- `pullTrue`: the stop is 1 m in front of your head at chest height, whatever your hands do. The throw is quicker and flatter (8 m: 0.72 -> 0.42 s). A yank while it is arriving changes nothing. When it already hangs near you, a yank swings it the way your hands go.
- `goQuick`: flight 10 m 0.92 -> 0.67 s, 20 m 1.45 -> 1.03 s, quicker with a harder yank, top speed 26 m/s (his BattleGlide video: about 25). Price: it stops with about 11 g instead of 6.5. The way down in v99 began with a jerk (up 2 m/s to down 6 m/s in three pictures); now it is one smooth leap. The monkey rocks back when you arrive.
- `folkVary`: "bump" lines were allowed to repeat at once. Now a word at the first push, then small silent answers, never the same twice in a row; the fourth push makes it step away. The same sentence comes again after 90 s at the earliest. Each push also goes a little another way.
- `markTwin`: both marks sat on exactly the same point, so one covered the other. Now one turning ring, half yellow-green, half pink; it turns quicker and closes in when both webs are on.
