// ALL tunable numbers live here. Say "make X stronger" → change one value below.
// Units: meters, seconds, m/s, m/s².

export const CONFIG = {
  // --- Stage switches (v29+, approved plan) ---
  // v27 is the foundation and is never rewritten. Every NEW movement feature gets its own switch in
  // `features` (OFF until the user approves it on the Quest). v27Mode = true — or the link ?mode=v27 —
  // turns EVERY feature off, so the game moves exactly like v27 (permanent comparison mode).
  // Physics code asks featureOn(cfg, 'name') (src/physics/features.js), never reads these directly.
  v27Mode: false,
  // v30 (user's answers 2026-12-13): each switch is one feature; true = on in the game. The numbers each
  // feature uses are in featureValues below (they replace the v27 value only while that feature is on).
  features: {
    gorilla1210: true,   // Gorilla hands EXACTLY as approved on 12-10 whenever no web is involved (gravity 9.81, push 1.5,
                         //   max push 10, head 0.18, speed limit 32, hands always solid). Webs keep the v27 physics.
    swingNatural: true,  // natural pendulum: stiff web (no stretch, no bouncing), no hidden rope shortening, no wall brake,
                         //   air speed limit 30 m/s (was 20). Release push + lift kept ("go up higher" at the end).
    swingMiddle: true,   // swing line kept toward the middle of the street at any speed (also when falling / stepping off
                         //   a roof); gentle curves on side webs; hanging still = rope to the real spot (closer to the wall)
    pullHand: true,      // pull-back = a SMALL push the way your hand pulls (opposite to the hand's motion), the web lets
                         //   go and falls away, you keep your speed (fly past). Works from the ground too (lifts you).
    pullSkim: true,      // v37 (free-play video): a pull at webs on the FLOOR ahead while in the air skims you forward and up a
                         //   little (it aimed flat or down into the ground before)
    streetStart: true,   // v38 (bug video): low in the street and moving even slowly, a web held high on a wall lifts you into a
                         //   swing along the street (before: below 3 m/s nothing happened, you stayed on the floor)
    swingClose: true,    // v49 (bug hunt): a web on a wall only a few metres away no longer gives a hidden 1.5-4 m rope (jerk, dead
                         //   rope, stuck): the swing point sits farther out the same way you aimed
    swingAim: true,      // v48 (user: 360 — rope there but dead, pulled me down; cut rope too long): look + hand decide the turn,
                         //   a turning swing never goes dead, the rope length fits (not tiny beside a wall, short in a cut)
    swingCorner: true,   // v47 (user: drift round a building — BattleGlide free play): web the wall beside you near its corner = swing round it
    swingTurn: true,     // v38 (user's sharp turns, free-play video 9:19): LOOK where you want to turn and web that side = the
                         //   swing goes round the real web spot (a sharp turn); looking ahead = the straight street swing as before
    pullFollow: true,    // v38 (user: pull feels unnatural): the pull follows your real arm — starts as you pull, lasts while you
                         //   pull, a longer/stronger haul carries you farther (never less than the normal pull)
    swingThrough: true,  // v39 (user: the swing doesn't go through, it takes you back): once a swing has gone under its swing
                         //   point and stops carrying you forward on the far side, the web lets go (it never drags you back)
    pullMiddle: true,    // v39 (user): pulling at a web on the side wall while swinging along it pushes you FORWARD and away from that
                         //   wall toward the middle of the street (before: toward the web = into the wall)
    pullSteer: true,     // v40 (user): in the air a pull goes FORWARD and UP along your travel, and your arm steers it — the push goes
                         //   the opposite way your hand moves (pull down = more up, pull in from the right = to the left)
    pullToWeb: true,     // v41 (user): an air pull goes TOWARD your web (up / down / left / right = where you shot it) + a lift,
                         //   your arm steers it (needs pullSteer on)
    swingNoBackCatch: true, // v41 (user): a loose rope that tightens again with the web spot behind / below you pays out
                         //   (goes loose) instead of yanking you back or down to the floor
    pullWhere: true,     // v44 (PULL BUG video: on a roof, pulling at a lower roof / the street threw you forward + up): everywhere
                         //   on the map a pull goes TOWARD your web (down too); only swinging fast at a floor/roof web still skims
    swingJump: true,     // v43 (approved 2026-12-13): A / X in the air with a web on = let go + launch the way you fly, steered by
                         //   where you look, with a lift (on the ground A is still respawn)
    gripReel: true,      // v43 (approved 2026-12-13): hold Grip on a hand with a web = reel in to the web spot (analog), held there
                         //   while you squeeze; on a hand without a web Grip still holds walls
    pullAim: true,       // v43 (user: pull = up a little then you swing forward): an air pull also turns off most of your speed
                         //   that is NOT along the pull, so you really go where you pulled (up / down / left / right); no speed made
    swingSwitch: true,   // v42 (user: can't switch back mid-swing): LOOK back and web where you look = the rope catches you and
                         //   swings you back that way (before: it went loose and you kept going / fell to the street)
    swingTakeUp: true,   // v40 (Quest video: rope in a straight line, gets you back, poof): a fresh web follows you in until it first
                         //   catches you — tight from the start, no slack drop and no catch behind you that pulls you back
    swingEase: true,     // v39 (user: smoother swing / camera): the swing's curve builds up over the last moment of the rope taking
                         //   you in, instead of snapping from straight to a full turn in one frame (speed unchanged)
    pull360: true,       // v50 (user: the pull only goes forward/back, glitchy): LOOK toward your web and pull = you go there, any side or
                         //   back, like the swing (looking ahead past a side web: forward as before); your speed turns over ~0.3 s, no snap
    swingHold: true,     // v50 (Quest videos "bug fixx1/2"): a web you keep holding keeps holding YOU. Before, it went dead after one
                         //   swing (804 of 828 held webs: drawn, no force) and you fell to the street. Also: rope passes
                         //   through buildings, a bit shorter, a little stretch
    hangSwing: true,     // v51 (Quest video 2026-12-20: hanging dead still in mid-air on a web that goes sideways): a web you keep holding never
                         //   runs out — past it you swing back toward it, to and fro like on a real rope (v50 stopped you in the air)
    middleLook: true,    // v51 (user: hard to stay in the middle): drifting slowly at a wall, look down the street + web that wall = you
                         //   swing down the street (before: into the wall, 88–106 of 106)
    pullQuick: true,     // v51 (user: the pull is delayed): in the air no waiting for the other hand unless that hand is really pulling too
    pullReal: true,      // v51 (probe: turning your body swung your hands round and fired a pull on ~half of all webs): only your ARM pulls —
                         //   the part of the hand's motion that comes from turning / moving your body does not count
    ropeTight: true,     // v52 (user: the rope glitch): a web you hold stays tight — the rope follows you in all the way (it stopped at 8 m:
                         //   saggy, you dropped, then a catch) and takes you again sooner at the top of a swing
    pullSoft: true,      // v52 (user: pull too hard, too much boost, up like crazy, too sharp): softer, longer push, less up
    swingCarry: true,    // v53 (user: the web just gets you back): after you swung through, the rope pulled you up and BACK until your speed was
                         //   gone (18 → 3 m/s). Looking ahead it now passes you on into the next swing while you still have your speed
    webNext: true,       // v54 (Quest video 2026-12-20 21:06: held web stretched ~18 m, an invisible hook carried you away from it): a held web
                         //   whose swing is over shoots on to the next REAL building spot where you look; none there = it stays a rope to where it sticks
    turnOpen: true,      // v55 (user's video 2026-12-21: webs drag me into the wall): looking AT a building = aiming, looking into an open street = turning
    wallFlow: true,      // v55 (same video: face on the wall, speed gone): on a web you run along a wall you fly at, instead of into it
    webGrab: true,       // v56 (user: "you did not change nothing"): a web takes you at once and carries you the whole swing (was dead 1.1 s, then a whip)
    trueWeb: true,       // v57 (user's narrated video 2026-12-21): ONE honest web: sticks where you shot it until you let go, always tight,
                         //   gentle pulls that keep the web. Replaces the hidden swing points of v30–v56 (off = v56 exactly)
    swingSteer: true,    // v54 (user: drift isn't working, 360 not smooth): looking to the web's side turns the swing that way all the time
    pullRoof: true,      // v54 (user: a pull at the top of a building only gets me closer): it carries you onto that roof
    pullEase: true,      // v54 (user: the pull is still sharp): same push, but it swells and fades instead of hitting at once
    pullClimb: true,     // v36 (BattleGlide free-play video): a pull at a web high on a WALL near you carries you up the wall
                         //   to the web spot, and over the roof edge onto the roof when it is just above (repeat = climb)
    circleWeb: true,     // v61 (user's video 2026-12-22 16:17: circle motion, no direction for no reason, not robotic): in the air the web is a
                         //   real springy rope: every force runs along the web you see. Replaces trueWeb's air rules (off = v60 exactly)
    pullAim360: true,    // v65 (user's BattleGlide video 2026-12-23): in the air the pull goes where your HAND hauls (down = up, up = down, left = right),
                         //   the web and your eyes bend it only a little; it turns your speed instead of adding it (off = v57–v64: toward the web)
    pullStrong: true,    // v67 (user: "too weak", no full control back / down / up): pullAim360 with the strength measured in the user's own BattleGlide
                         //   video (after a pull he climbs at 14–24 m/s, ours gave 5): harder hauls, hauling against your flight really takes you back
    pullSharp: true,     // v68 (user: the pull is delayed and lazy, the web must fade away when you pull): the whole push at once, as in the video
                         //   (there his path turns within ~0.1 s, ours took ~0.5 s), and the web comes off your hand in the pull
    pullFlow: true,      // v69 (user: still delayed, and too hard): the push starts with the first cm of your hand and grows with it (BattleGlide), instead of waiting and then hitting
    turnBack: true, pullSteady: true, armTrue: true, earnSpeed: true, turnSoft: true, swingFast: true, swingCenter: true, pullLead: true, cutTurn: true, quickStart: true, pullGentle: true, swingClear: true, cutSharp: true, pullLight: true, swing63: true, pullKeen: true, circleFlow: true, circleLong: true, smallPlace: true, testCity: true, bigMap: true, aimMark: true, webHang: true, webToon: true, webComic: true, windFlow: true, windCalm: true,      // v69 (user: a web behind me to switch back is not good): eyes and web behind you = the pull really takes you back, a held web stops you sooner
    webSwish: true,      // v61: visual only: a web flies out as a curl, then pulls straight
    webShow: true,       // v64: visual only: a net flies at the tip and slaps onto the wall as a spider web, twisting strands, a pulse runs back to your hand
    webDetails: true,    // v60: visual only: web tail under the hand, puff at the shot, a let-go web falls, wind streaks at speed
    webSlim: true,       // v80 (user, with the monkey: "the web is too big"): visual only: half as thick, smaller net and star; needs webComic
    webFetch: true,      // v84: Trigger at a loose weapon + pull your arm = it flies into your hand (src/weapons/fetch.js). Never touches your own movement
    groundPull: true,     // v86: a web on the street or roof you stand on + haul = a low quick glide to that spot
    pullFree: true,       // v87: a weapon on your web lies still until you pull; let go of the web on the way and it flies on past you (off = v86: it hangs in the air and always lands in the hand)
    weaponHold: true,     // v86: hold weapons in different ways: anywhere on the handle, the other way round (Trigger flips a blade), with two hands, from hand to hand; blades stick in a pan
    slingPull: true,      // the slingshot is pulled back with the other hand (src/weapons/slingshot.js). Off = Trigger shoots it as in v86. No movement number
    chuckSwing: true,     // real nunchucks: the free stick swings on its chain (src/weapons/nunchucks.js). Off = the stiff weapon of v86. No movement number
    folkHuman: true,     // v88: one monkey of a group speaks, nobody repeats, who is hit stops talking and is cross for a while (src/weapons/mind.js)
    folkHitbox: true,    // every fist, blade and shot meets the monkey as it is drawn: head, chest, hips, arms, hands (src/weapons/dollRig.js, assets/npcs/doll.json). Off = one thick stick (v88)
    folkDoll: true,      // a monkey that is hit hard, thrown, held or lies on the floor is a limp doll with joints (src/weapons/doll.js); needs folkHitbox. No movement number
    folkGrab: true,      // Grip holds a monkey by the very spot you touch, one or two hands; let go = throw (src/weapons/grab.js); needs folkDoll. Never pushes or slows YOU
    folkPull: true,      // Trigger at a monkey + arm back = it flies to your hand, by the rules of pullFree (src/weapons/fetch.js); needs folkGrab
    folkBlade: true,     // blades slide in, stay and slide out; a plaster instead of blood (blood: folkBlood); needs folkDoll
    folkStab: true,      // v90, as in the user's video: a blade goes in by simply pushing it, however slowly, to the handle; no knock, no pause; out as smoothly; needs folkBlade
    folkBlood: true,     // v90: wet dark stains that grow with every stab, a short fine spray, a bloody blade; no plasters (user: "the blood and everything"). Never on children
    folkHeavy: true,     // v90: a held body hangs calm and heavy instead of dangling about
    folkStay: true,      // v90: who lies stays lying while you are near
    folkCollapse: true,  // v91: a shot or cut monkey gives way on the spot instead of flying back (src/weapons/fall.js); needs folkDoll
    folkCurl: true,      // v91: arms up to the face while it falls, it lies curled up, never spread out flat; needs folkDoll
    folkSkin: true,      // v91: no shirt or collar points pulled out into flat triangles (dollRig.js calmSkin); needs folkDoll
    folkRise: true,      // v91: it pushes itself up on its hands, stands bent with a hand on its head, then straight; needs folkDoll
    folkFlee: true,      // v91: then it runs away from you
    folkChop: true,      // v91: a chop with the cleaver or the axe goes in with its edge and stays in until you pull it back; needs folkStab
    folkReach: true,     // v90: a hand that reaches for a monkey slowly does not push it away
    folkPalm: true,      // v91: a hand on a monkey lies on its skin: palm to the body, every finger closes until it touches (src/weapons/bodyGrip.js). Drawing and where the body hangs, no movement number
    folkQuiet: true,     // v91 (user): nobody speaks because of a hit, a stab, a shot or a fall, also not afterwards (src/weapons/mind.js); hello stays
    folkLoose: true,     // v93: a monkey pulled in with the web hangs in your hand only while you hold Trigger or Grip; let go of both and it falls (src/weapons/grab.js). Before: glued to the hand
    folkTwoWebs: true,   // v94, as in the user's videos: ONE web on a monkey + arm back = you fly to it; BOTH webs + arm back = it is thrown to you and flies past, it never sticks to a hand (only a fresh Grip takes it); a monkey you hold stays upright (src/physics/goTo.js, src/weapons/fetch.js)
    webAround: true,     // v98: ONE web on a monkey in every direction: beside, behind, over or under you, without looking (a hand that points roughly there is enough), a yank to any side counts, also out of a swing; needs folkTwoWebs and smoothPull. Building webs aimed over a monkey stay as they were
    folkAlive: true,     // v98: a monkey that is pulled leans back, swings, turns and throws its arms about, every time a little differently, instead of flying in one stiff pose; needs folkTwoWebs and smoothPull
    pullSounds: true,    // v98, sound only: the web sticks to clothes, the yank, a body that flies past you, your own flight to it, a thrown blade that goes in; needs hitSounds
    landNatural: true,   // v99: the flight to a monkey: you keep your speed until your feet touch down, come down by gravity and stop within a step or two (it braked half the way and crept the last metre, like a rocket landing); needs webAround
    pullTrue: true,      // v100: the two-web pull is quicker and flatter and ends in front of your chest, never over your head; a yank when the monkey is already close swings it the way your hands go instead of throwing it at you again; needs smoothPull and folkLift (src/weapons/fetch.js)
    goQuick: true,       // v100: the flight to a monkey as quick as in the user's videos, quicker with a harder yank, a real leap; the monkey rocks back when you arrive; needs landNatural
    folkVary: true,      // v100: poked or pushed again and again a monkey does something else every time and never says the same words again soon (src/weapons/mind.js, notice.js)
    markTwin: true,      // v100: both crosshairs on the same thing become one turning ring, half in each hand's color (src/render/aimMark.js)
    bladeFlow: true,     // v102: a blade comes out as smoothly as your arm moves (v101: a long one shot out three times as fast as the hand and threw the body away at 5 m/s), and its hold fades at the tip; needs bladeSmooth
    shotFlow: true,      // v102: a gun kicks softly up and back (v101: all of it in one picture), the muzzle flash fades, a bullet's jolt goes into the body over a few pictures; needs folkCollapse
    pullHold: true,      // v101: with both webs on a pulled monkey turns to you and hangs upright in them for as long as you hold; let go and it is put down on its feet; let go on the way and it passes beside your head, never through it (v100: it hung 0.5 s with its back to you, then dropped and rolled over); needs pullTrue
    goEven: true,        // v101: the flight to a monkey keeps one even speed and stops in one short step (v100: a very fast start, then crawling for the last metres); needs goQuick
    airTug: true,        // v101: in the air a two-web pull also draws you a little towards the monkey (on the ground nothing); needs pullTrue
    folkSwing: true,     // v99: arms, head and hips of a pulled or held monkey swing after every start and stop, two or three times, then they are calm (v98 was stiff, v95 was jelly); needs folkAlive
    folkNotice: true,    // v99: monkeys notice you: hands up while you come flying at them, then they look you in the eyes; a glance when you land near them; a touch makes them look and lean, not run (src/weapons/notice.js)
    folkLift: true,      // v97: a lying monkey comes to you like a standing one, and more tugs on the way keep its speed; needs folkTwoWebs and smoothPull
    bladeSmooth: true,   // v97: a body on a blade or in a hand is drawn exactly with the hand (it shook against it), no swing trail and no white flash while it is in, flying at a monkey pushes the blade in; needs folkStab
    throwDeep: true,     // v97: a thrown knife goes in up to its handle; needs folkStab
    folkThrough: true,   // v96: long blades go right through with one arm's length, the point comes out behind (also thrown ones); needs folkStab
    folkFirm: true,      // v96: a held or stabbed monkey comes to rest instead of wobbling, and does not shake between two hands; needs folkHeavy
    noFreeze: true,      // v95: everything is built and loaded before you need it (src/render/warmUp.js), the sounds of the weapons start with the game, the mirror only draws while you stand at it
    workTools: true,     // v105: a builder you pull away or hit: his workplace stays, his tools fall down, a driver flies out of the digger; later he walks back and works on
    webFront: true,      // v105: a web at monkeys takes the one in front, never one behind it; the sign says FLY THERE with one web and PULL with both
    readyCity: true,     // v106: the big city comes finished from the tool (src/city/ready.js) instead of being built by the headset at every start; ?build=1 = built here
    trueBody: true,      // v111: in the lobby and at trees and things in the city your body and head too meet what is really drawn, no invisible corners any more (src/physics/skin.js bodyOverlap); houses as before; needs trueTouch
    handCalm: true,      // v111: a hand that was held up lets go softly instead of pulling your body up to 60 cm in one picture and throwing you (src/physics/gorilla.js)
    folkBump: true,      // v117: monkeys feel each other: the one in your hand, thrown or falling ones push and knock over the others (src/weapons/bump.js)
    rocketJump: true,    // v116: the bazooka at the floor (or a wall) throws you away from the explosion, mostly up (src/physics/blast.js)
    wallHands: true,     // v114: pressing a hand on a wall holds you there instead of throwing you off, only a real shove jumps off; drawn back it lets go at once (src/physics/wallHand.js)
    bodyFit: true,       // v113: your height comes back down after a wrong measurement, and bent down your eyes stay over the ground (src/physics/bodyFit.js)
    lobbyPlay: true,     // v111: the slides slide and the trampolines bounce in VR too (src/city/lobby/ride.js)
    trueTouch: true,     // v105: in the big city your hands meet the real shape of everything (trunks, leaves, roofs, cars), not an upright box round it (src/physics/skin.js); body and webs as before
    smoothPull: true,    // v95, on top of folkTwoWebs, as in the videos: you fly to a monkey and it flies to you with a soft start and a soft stop (src/physics/goTo.js), the web's end and flying things are drawn without shaking
    folkSoak: true,      // v94: blood at once, in big wet blotches that join up, more spray; bigger muzzle flash and smoke; needs folkBlood. Never on children
    folkSolid: true,     // v91: a weapon in your hand pushes a monkey instead of going through it (src/weapons/contact.js); stabbing along the blade stays
    folkTalk: true,      // v84: the monkeys say hello, their mouth moves, they give way when you bump into them (src/weapons/meet.js). Never touches your own movement
    weaponGrip: true, weaponDrop: true, testFolk: true, realSound: true,    // v82: visual only: the monkey's fingers close round each weapon (src/weapons/grips.js) and the weapon is fixed to the drawn hand
    hitSounds: true,     // sound only: bodies and things that fall, bullets in bodies, blades in / out / stuck, taking hold of a monkey (src/weapons/hitPick.js; values: audio.hits)
    weapons: true,       // the menu's weapons can be taken, used and thrown (src/weapons/carry.js, inGame.js). No movement number.
    menu: true,          // the menu board (src/ui): Y or B opens it, point + Trigger, take it by its handle (Grip) and throw it away. No movement number.
  },
  featureValues: {
    folkBump: { bumpThick: 0.09, bumpKnock: 3.2, bumpShare: 0.75, bumpOut: 2, bumpAgain: 0.6, bumpStand: 0.44, bumpBall: 0.15, bumpHead: 0.16 },   // m: this close to the skin counts; m/s from which one is knocked over, share of the speed it gets, m/s they are put apart with, s until the same one can be knocked again; m between two that stand; m: how thick a body (head) is for a limp one
    rocketJump: { blastSpeed: 15, blastFull: 1.3, blastReach: 5, blastUp: 0.86, blastMost: 20, blastTime: 0.09, blastFree: 0.35 },   // m/s right beside it; full strength up to (blastFull - 1) x blastReach m, nothing from blastFull x blastReach m on; at least this share goes up; m/s you are never faster than after it; s the push takes; s your hands on the floor do not stop you
    wallHands: { wallPress: 0.07, wallStrokePress: 0.14, wallEase: 0.5, wallBit: 0.08, wallShove: 0.9, wallTake: 0.25, wallRest: 0.25, wallSlipAfter: 0.45, wallSlipGrow: 2, wallSlipMost: 2, wallLift: 0.012, wallLiftSpeed: 0.05, wallAgain: 0.015, wallGone: 0.5, wallBrush: 1.5, wallPillar: 0.3, wallAside: 4, wallStrokeMost: 5, wallStrokeRate: 22, wallStrokeFrom: 6.5, wallStill: 0.8, wallAfterWeb: 0.35 },   // m a press may go in before it pushes you off, the same in a stroke along the wall, s until that goes back to the first after it, m of a shove; m/s into the wall from which it is a shove; m/s into the wall with which a hand that is inside already takes hold; m/s: slower = it only rests: s until it slips down, m/s² and m/s of that; m and m/s back = the hand lets go; m in again = it holds anew; m deeper than this it is forgotten; running at least this fast (m/s) at the side of something thinner than this many m: the hand slips past it; fast out of a swing: flying at the wall with more m/s than this is no wall run, m/s up a stroke gives at most, 1/s how quickly; from this speed on (m/s) a stroke keeps your speed instead of slowing you to your arm's; a hand slower than this (m/s) stops you; s after the last web from which all this counts
    bodyFit: { bodyFit: { sure: 0.5, rise: 0.8, window: 20, off: 0.05, sink: 0.2, soft: 0.45, least: 0.25 } },   // s your head must stay higher to count, m/s your height then grows; s without standing that high = you are smaller (from this many m on), m/s it comes down; m of your eyes over the floor: from here on bending is softened, never lower than this
    handCalm: { handSaveUp: 0.03 },   // m a hand may pull your body further in one picture than it moved itself
    circleWeb: { gravity: -9.81, airMaxSpeed: 21,          // m/s²: the same weight on a web as on your hands (was 13.5 from the shot until you landed)
      circlePull: 18, circleRamp: 0.3,    // m/s²: the web pulls you in this hard, s to swell to it
      circleFull: 15, circleSpeed: 22, circleBear: 1, circleBearAt: 3,   // m/s: it adds speed fully below / not at all above; falling this fast it still bears this share
      circleFirst: 6, circleEarn: 2, circleEarnPull: 0.5, circleEarnFade: 3, circleBearLeft: 0.2, circleBearLow: 26,   // m/s: one web adds at most circleEarn to the speed you came with (from a stand: circleFirst + that)
      circleWindFrom: 10, circleWindFull: 17,   // m/s: only with this much speed does it wind in on the way up: under From half a circle at most, from Full on all the way round
      circleUp: 6,                         // m/s: it never hauls you up faster than this
      circleNear: 5, circleShortest: 6, circleTurn: 28, circleWide: 22,    // m: the pull fades from 2 × this to this near the spot; the rope never gets shorter than this by itself
      circleReel: 2.5, circleReelTo: 9,    // m/s it winds in while it carries you (a swing gets its speed from that), down to this many m
      circleWind: 6, circleWindTo: 6, circleWindCut: 1,   // m/s it winds in while you swing up (easier to get over the top), down to this many m
      circleCorner: 12, circleCornerFrom: 50, circleCornerBack: 1,   // m: a web shot this many degrees or more to your side sticks at the building's corner when that is this near
      circleCutRamp: 0.06, circleCutPull: 62, circleCutTurn: 55, circleCutFast: 1, circleCutStiff: 50, circleCutPass: 0.4, circleCutNear: 3, circleCutPress: 58, circleCutAhead: 1.5, circleCutSmooth: 0.03,
      circleCutDone: 75, circleCutGone: 92, circleCutMore: 25,   // degrees: a cut that has turned you this far pays out (from Done, all of it at Gone) and lets you fly down the side street; looking this much further round keeps it pulling
      // ^ the same values for a cut (a web you go round): it bites sooner, harder, in a tighter bend. Fast: 1 = a web beside you pulls fully at any speed. Pass: it never drags you closer past its spot than this share of the bend you need. Press: how hard it may hold you in the bend. Ahead: higher = the full pull only once the web is more beside you. circleCornerBack: 1 = it sticks so far before the corner that your curve ends in the middle of the side street
      circleStiff: 25, circleDamp: 7,      // how springy: a hard swing (3 g) stretches it more than a metre (v61: half a metre)
      circlePress: 38, circleCatch: 14,    // m/s²: more than this stretches it further instead; flying straight away from it it slows you this hard
      circleRoom: 8, circleLowFrom: 10, circleLowPress: 36, circleLowSlope: 0.4,   // m above the street it swings you through; how hard it may press for that
      circleLift: 6, circleLiftBy: 10, circleLiftMost: 30,   // m above the street: under this it lifts you (fades out by twice that), m/s² upward, at most this hard
      circleSmooth: 0.06,                  // s: every change of the pull is spread over this
      circleOpenTime: 0.6, circleOpenMin: 4, circleOpenMax: 12, circleOpenWide: 20, circleBeside: 9, circleLookBack: 0.2, circleLookWeb: 14, circleBackTime: 0.4,   // it goes sideways to a web only where a street opens on that side: within this many s (m at least / most) ahead, this many m free; a web right beside you keeps at least this long a rope
      circleMiddle: 1,                     // share of 'beside your line' taken out for a web AHEAD (you stay mid-street)
      circleLookFrom: 30, circleLookFull: 45, circleLookTime: 0.12,
      truePullYank: 2.4, truePullUpMax: 6.6, webReleaseLift: 3.4 },   // a slow arm does nothing, a fast hard haul pulls (4:33–4:53); up speeds fitted to the lighter gravity (same heights)   // circleLook…: degrees you look toward the web's side = you want to go round it; s to move over
    pullAim360: { aimPullWeb: 0.25, aimPullLook: 0.1, aimPullLift: 0.12,   // share of the web's / your eyes' direction (the rest = opposite your hand); a little up
      aimPullSide: 0.1,                  // a haul across the web must be this much faster than one straight back
      aimPullYank: 1.25, aimPullReach: 0.08, aimPullLate: 0.12,   // v66: m/s and m: an easy arm movement of about 30 cm is a pull (needed 2.4 m/s: half of all real hauls did nothing)
      aimPullMin: 9, aimPullPerYank: 1.8, aimPullMax: 14, aimPullTwo: 1.25,   // m/s: small haul … hard haul, both hands ×
      aimPullTime: 0.3, aimPullSoft: 0.11,   // s: the hand is followed this long; how softly it swells and fades (each of two steps)
      aimPullTurn: 0.3, aimPullCatch: 14, aimPullCarry: 5, aimPullUp: 12, aimPullDown: 14,   // share of your other speed taken off; m/s: of a fall it stops; never faster up / down
      aimPullGain: 6, aimPullSlow: 18, aimPullSkim: 14, aimPullPay: 0.5 },   // m/s it may add at speed; it brings you up to this when slow; m above a floor web: skim over it
    pullStrong: { aimPullMin: 13, aimPullPerYank: 3.2, aimPullMax: 24, aimPullTwo: 1.6,   // m/s: small haul … hard haul (your arm decides how much), both hands ×
      aimPullFree: 1, aimPullWeb: 0.12, aimPullLook: 0.08, aimPullLift: 0.25,     // your hand decides nearly alone; hauling down = up also with the web far below you
      aimPullUp: 34, aimPullDown: 24, aimPullCatch: 20, aimPullCarry: 7,          // m/s: never faster up / down; of a fall it stops; for your weight while it lasts
      aimPullGain: 7, aimPullClimb: 20, aimPullSlow: 22,                          // m/s it may add to your speed along the ground / in all when you climb (then speed goes into height); from slow up to this
      aimPullTurn: 0.8, aimPullBrake: 0.7,                                        // share of your speed to the side / against the haul it takes off = you go where you haul
      aimPullTime: 0.4, aimPullSoft: 0.12, aimPullPress: 7, aimPullPay: 1.2 },    // s the hand is followed; s softness; g: a bigger change takes longer; s your web pays out
    pullSharp: { aimPullHit: 12, aimPullEase: 0.02, aimPullTail: 0.05,         // g the push presses at most, s until it is there, s it fades out over
      aimPullReach: 0.06,  aimPullTime: 0.3,                                      // m the hand must travel, s it is followed
      aimPullOff: 0.12, aimPullFade: 0.2, aimPullStand: 0.14,                     // m of haul after which the web comes off, s it fades, s the pull from standing takes
      aimPullStandMore: 1.3, aimPullStandUp: 0.5 },                               // standing: the push does what the web went on doing (share more along, share up)
    pullFlow: { aimPullFrom: 1, aimPullFromTo: 0.4, aimPullReach: 0.02, aimPullFull: 0.15, aimPullReal: 0.3, aimPullArm: 0.03, aimPullSure: 3,   // m/s: slower does nothing, full this much above; m: it starts, all of it is asked for; share from which you feel / hear it; s after the shot a clear haul counts, faster than this m/s
      aimPullHit: 9, aimPullBig: 20, aimPullBigMost: 1.3, aimPullEase: 0.025, aimPullTail: 0.05 },                         // g it presses; a change of more than this many m/s presses more (at most × aimPullBigMost) = it takes no longer
    turnBack: { aimPullBack: 0.85, aimPullBackFor: 1.2, circleCatchBack: 16 },   // share of the speed you came with that you fly back with, s after the shot that counts; m/s² a web you look back at holds you harder
    pullSteady: { aimPullLevel: 0.5, aimPullPlunge: 0.85,                       // hand rising by this share (sin): 30° = still level … 58° = you haul yourself down
      aimPullEasy: 1.15, aimPullQuick: 1.5, aimPullEasyFrom: 0.14, aimPullEasyFull: 0.32, aimPullReach: 0.01, aimPullFull: 0.22, aimPullReal: 0.2,   // m/s: an easy arm … a quick one; m an easy arm must come before it counts / for all of the push; the same for a quick one
      aimPullMin: 11, aimPullPerYank: 2.8, aimPullMax: 21, aimPullHit: 8.5, aimPullTail: 0.04, aimPullTwo: 1.45, aimPullTime: 0.45, aimPullSkimFor: 1.3 },   // m/s: small … hard haul (was 13 / 3.2 / 24); g; both hands × (was 1.6); s the hand is followed; s you stay over the floor you pulled at
    armTrue: { aimPullFrames: 2, aimPullFull: 0.2, aimPullEase: 0.012, aimPullTail: 0.03 },   // frames the arm is averaged over, measured against your own body: turning round is never an arm movement (so fewer frames are enough = less delay); m of hand for all of the push, s until it is there / it fades out over
    earnSpeed: { earnFirst: 5, earnStep: 3, earnStepTop: 9, earnFrom: 11, earnTop: 14,   // m/s along the ground: your first web starts from this; what one web may add while you are slow (up to From) … once you are fast (Top: then it is yours, big circles too)
      earnGap: 0.8, earnTap: 0.3, earnSoft: 0.2, earnForget: 0.5, earnFade: 2, earnSlack: 4, aimPullSlow: 12 },   // s between webs for all of it, s a quick tap still counts, s the web takes the rest off, s to forget it standing / when you got this much (m/s) slower; m/s one pull brings you up to when slow (was 22 = full speed from nothing)
    turnSoft: { circleCutRamp: 0.12 },   // s: how softly a cut bites
    // v72 (user: "a bit more fast … build momentum … a slight more harder"): m/s: a web pulls you on below circleSpeed, fully below circleFull (cuts keep v71's); m/s the air slows you above; share of speed each web adds; firmer web (stiffness, damping); m/s each web may add while slow
    swingFast: { circleSpeed: 28, circleFull: 20, circleCutSpeed: 22, circleCutFull: 15, airMaxSpeed: 24, circleEarn: 3.5, circleStiff: 32, circleDamp: 8, earnStep: 4, earnFrom: 10.5, earnTop: 14 },
    // v72 (user: "simple to get in the middle"): the rope swings over the middle of the street: share for a web on the far / near wall, m at most, m wide a street may be, s your sideways drift counts against it (so you settle), s it moves softly
    swingCenter: { circleCenter: 1, circleCenterNear: 0.7, circleCenterMost: 7, circleCenterWide: 40, circleCenterCalm: 1.6, circleCenterTime: 0.15 },
    pullLead: { aimPullHit: 10.8, aimPullBigMost: 1.05, aimPullEase: 0.006,   // v72 (user: "a bit delayed … more control"): g: a steady push at once instead of a slow one with a peak (was 8.5, up to × 1.3)
      aimPullWeb: 0.04, aimPullLook: 0.02, aimPullLift: 0.12, aimPullMin: 9.5, aimPullPerYank: 3.5 },   // your hand decides 94 % (was 80); small haul … hard haul further apart
    // v73 (user: "trying to cut and it pushed me forward"): a web into a side street turns you into it. Degrees you look / shoot that way for it to count, the web at least; m beside you at least; m the side street is wide (least, most), m to its corner at most;
    // m/s² it pulls until you fly down it; s your speed straight on counts against; m clear of the near corner; m the rope may hang beside its spot; m to a corner that still counts while you hardly move
    cutTurn: { turnEyes: 30, turnWeb: 48, turnWebLeast: 20, turnSide: 5, turnNarrow: 7, turnWide: 36, turnFar: 22, turnPull: 34, turnCalm: 0.8, turnClear: 1.5, turnMost: 16, turnCorner: 9, turnFrom: 30, turnPast: 2, turnSlow: 11, turnAlong: 70 },
    // v73 (user: "starting too slow"): m/s your first web counts from; s until a web you shoot while slow pulls fully (was 5 / 0.3): the first half second felt dead
    quickStart: { earnFirst: 6, quickRamp: 0.15 },
    // v73 (user: "the pull is too much hard"): g; m/s a small haul, more per m/s of arm, at most; two hands ×; s the pull from standing takes (0.14)
    pullGentle: { aimPullHit: 8.5, aimPullBigMost: 1.05, aimPullMin: 9, aimPullPerYank: 3.2, aimPullMax: 20, aimPullTwo: 1.4, aimPullStand: 0.2 },
    // v74 (user played the v63 build again: "the swinging is really good, clear and good"): v63's softer, springier web and a first web that takes you along (v63: 18.6 m/s at once, v73: 11)
    swingClear: { circleStiff: 25, circleDamp: 7, circleFirst: 9, circleEarn: 3.5, earnFirst: 9, earnStep: 4 },
    // v74 (user: "left and right a bit sharper"): a cut bites sooner and harder; and the web may bring you only to this × the speed you came with, m/s it always may, s (it sped you up to 1.6 ×: you flew wide)
    cutSharp: { circleCutRamp: 0.07, circleCutPress: 66, turnPull: 55, circleCutTurn: 80, cutKeep: 1.1, cutLeast: 13, cutSoft: 0.08 },
    // v74 (user: "too hard, too strong, a lot weaker"): m/s small haul, more per m/s of arm, at most; two hands ×; g it presses; the same when you pull yourself back to a web behind you; m/s: of a fall it stops; from standing: share along / up
    pullLight: { aimPullMin: 5.5, aimPullPerYank: 2, aimPullMax: 12, aimPullTwo: 1.25, aimPullHit: 6, aimPullBackHit: 8.5, aimPullCatch: 14, aimPullStandMore: 0.8, aimPullStandUp: 0.35 },
    testFolk: { places: [[-2.6, -3.2], [2.8, -2.4], [0.9, -7]], size: 0.9, fine: 2, stroll: 1.2, look: 9, awake: 90 },   // v83: three monkeys near the start: x, z on the street; how big (0.9 = head and body as big as our own monkey in the mirror); m: nearer than this the finest model; m they walk about; m they look at you; m from the start where they stop moving
    // v86 (user: "do webs on the ground, the pull method on the ground, like on the roof"): m/s a calm haul gives, more per m/s of arm, at most; two hands ×; share of a slide under way that is kept, m/s at most together;
    // s: a near spot gives a smaller one; s in the air (short … long); m the floor may be higher / lower; your arm steers; s the push takes; s you slide on more easily afterwards, share of the floor's grip then
    groundPull: { floorPullMin: 10, floorPullPer: 1.5, floorPullMax: 14, floorPullTwo: 1.25, floorPullKeep: 0.5, floorPullMost: 18, floorPullShort: 0.75, floorPullAir: [0.35, 0.8], floorPullSlide: 1.6, floorPullGlide: 0.35, floorPullStep: 1.2, floorPullArm: 0.2, floorPullTime: 0.18 },
    // v86 (user, BattleGlide: "you can hold in different ways"): m from the handle a second hand must be, m between two hands so that they steer it, m it may be pulled off, share of the recoil left with two hands, s a flip takes, m of handle at the very end
    pullFree: { start: 9, startToo: 0.6, top: 14, topPerM: 1.7, most: 30, soft: 0.8, hard: 1.35, read: 0.15, faster: 60, turn: 7, turnNear: 14, loft: 6, grab: 0.2, late: 0.35, spin: 7, fist: 1.6 },   // on top of webFetch. m/s: it starts with this, or this share of its top speed at most, per m of the way, never more; a soft / hard yank is this much slower / quicker, s your arm is read for it; m/s²; 1/s: how quickly it turns to your hand, more when near; m/s up so that it does not drop on the way; m: the hand gets it, still gets it if you let go; rad/s it tumbles; m from the hand where it turns into your fist
    weaponHold: { holdNear: 0.17, holdApart: 0.07, holdLose: 0.38, holdKick: 0.5, holdFlip: 0.14, holdEnd: 0.03, holdPan: 0.2, holdPanFrom: 3 },
    // the slingshot: m from the pouch your hand must be; m of the longest pull; m that is too short for a shot; m/s of the shortest / longest pull;
    slingPull: { slingNear: 0.15, slingMax: 0.42, slingMin: 0.06, slingSlow: 9, slingFast: 42,
      slingHand: 0.045, slingTurn: 1.05, slingLine: 0.12,      // m your fist is behind the pouch; rad the fork turns by itself to face the shot, over the first m of the pull
      slingCreak: 0.07, slingCalm: 13, slingSwing: 55, slingBall: 0.3, slingBuzz: [0.06, 0.5] },   // m between two creaks; the empty band: how fast it calms down, how fast it trembles; s until the next ball lies in it; buzz of a slack / full band
    chuckSwing: { chuckChain: 0.13, chuckGravity: 9.81, chuckDrag: 0.7, chuckRub: 7, chuckApart: 0.046, chuckThick: 0.02, chuckPass: 2.2, chuckPush: 0.6,    // m of chain; m/s²; how fast the air and touching something slow the free stick; m between the two sticks, half its thickness; m/s: faster it goes past your own stick and fist, m/s it is pushed off them
      chuckFrom: 3.2, chuckFull: 11, chuckMost: 1.5, chuckBack: 0.35,          // m/s: slower does no harm; this fast = the damage in specs.js; at most times that; how much of its speed it jumps back with after a hit
      chuckWind: 0.2, chuckWindTop: 22, chuckTop: 26, chuckJump: 36, chuckStep: 1 / 600, chuckStill: 0.12, chuckCalm: 0.4 },   // it leans back a little while you fly; m/s at most; a hand that jumps faster is a tracking error; s per small step; m/s and s until it sleeps on the floor
    webFetch: { near: 0.35, far: 45, cone: 0.08, coneMost: 0.3, wide: 0.4, stay: 1.8, flying: 8, hover: 0.24, fly: 90, over: 0.07, way: 0.045, from: 1.1, fromStuck: 2.6, upToo: 0.5, start: 4, top: 16, topPerM: 2.2 },   // m: how near / far a weapon can be; rad: how exactly you must point (far … close), m around it that also counts; m/s the web flies; the pull: s it is measured over, m and m/s your arm needs, m/s for a blade that is stuck, how much of an upward pull counts; m/s it starts with, at most, and per m of the way
    folkHuman: {   // m = metres, s = seconds, [from, to] = a new number every time
      hello: 3.2, slow: 4, above: 0.12, below: 0.55, hear: 12, load: 14, react: [0.3, 1], stay: [3, 6], attend: 5,   // m it greets you; m/s: faster than this you only fly by; over / under your eyes; m you can hear it; m its voice is loaded; s before it reacts; s it stays turned to you; after a bump
      group: 7, talk: 0.65, wave: 0.6, answer: 0.3, answerWait: [2.2, 3.6], waveToo: 0.55, waveWait: [0.5, 1.8], lookToo: 0.6,   // m that is one group; chances: it speaks the next times, waves while it speaks, a second one answers, one more waves, others look
      hiGap: [45, 100], between: [7, 14], floor: 1.6, sameGap: 15, lineGap: 90, nameGap: 60,   // s: the same one greets again, any other greeting, nobody talks over a line, the same person (also a twin), the same line, "my name is" from anyone
      grudge: [25, 45], wary: [8, 15], upWait: [0.5, 1.3], ouchGap: 0.7, keep: 2, away: 1.6, backGap: [8, 14],   // s it is cross after a hit, after it saw one; s before it complains; m it keeps away from you
      see: 7, watch: [2, 4], toldGap: 4, friend: 0.6, friendGap: 15, friendWait: [0.5, 1.1],   // a monkey nearby is hit: they look, one says something
      bumpFor: 20, bumpMost: 3, afterBump: 12, glance: [0.8, 2.2], rest: [3, 9],   // the third bump within 20 s makes it cross; how long and how often it glances at you
    },
    // the limp body: small steps per 1/120 s; rounds while it is held; how many bodies may be limp and moving at once at full care (more = counted more roughly)
    folkDoll: { steps: 4, heldRounds: 3, limpMost: 4, air: 0.12, jointCalm: 7, lieCalm: 5, limitSpeed: 14, rub: 0.75, bodyOut: 3, fastest: 45, spinTop: 30, bendBack: 50, bendNeck: 50,   // 1/s: air, how stiff the joints are, how fast rolling dies out on the floor; rad/s a joint is turned back into its limit; how much the floor holds; m/s it comes out of a wall; m/s, rad/s at most; degrees the back / the neck bend
      stillWay: 0.008, stillTime: 0.6, pokeSpeed: 5, slide: 0.45, bladeGrip: 90, bladeOut: 1, bladeFling: 6,   // m / s: moved less than this for so long = it lies and sleeps; m/s an open hand pushes it; a blade in the body: m/s the body slides on it by its own weight, m/s² it is held with, m/s: you pull the blade out faster than this = it slides easily
      lieFor: 2.2, riseFor: 1.1, koLie: 14, koWatch: 5, thudFrom: 1.6, newPlace: 2.5 },   // s it lies before it gets up, s that takes; knocked out: s it lies, but never goes away while you are nearer than this; m/s a fall is heard; m from its place: from there on it stays where you put it
    folkGrab: { bodyNear: 0.16, grabSign: 0.16, grabIn: 0.02, grabEase: 0.07, grabLose: 0.6, grabTurn: 0.35, grabThrow: 1.8, grabOver: 0.07 },   // m from its skin: Grip takes it, the GRAB sign shows; m your hand sinks in; s the spot takes to come into the hand; m a stuck body slips out of your hand; how much the held part turns with your hand; m/s: a slower hand only drops it; s the hand is measured over
    folkPull: { bodyFar: 30, bodyStart: 7, bodyTop: 12, bodyPerM: 1.5, bodyMost: 24, bodyLoft: 5, bodyCatch: 0.24, bodyTwo: 1.25 },   // on top of webFetch and pullFree, for a body: m; m/s it starts with, top speed, per m of the way, never more; m/s up on the way; m from your hand to its skin: you have it; two webs pull so much quicker
    folkTwoWebs: { webFar: 45, goStop: 0.95, goPerM: 2.2, goSlow: 9, goFast: 25, goUp: 260, goBrake: 110, goHigh: 0.1, goMost: 2.6, goLook: 2.5,   // m a web reaches a monkey; m in front of it you stop; m/s per m of the way, least, most; m/s² you start and brake with; m your chest ends over its middle; s at most; s it looks at you then
      tossTime: 0.6, tossPerM: 0.032, tossHigh: 14, tossBeside: 0.42, tossOver: 0.55, again: 0.3, leash: 1.2, arrive: 2.1, arriveBrake: 9,   // s it flies, more per m; m/s up at most; m it passes beside and over your hands; s until the next haul counts; m of web left at least; m from you it is stopped when both webs are still on, 1/s how firmly
      catchTime: 0.25, catchNear: 0.3, braceRate: 9, braceHold: 10, braceFade: 1.4 },   // s, m: a Grip pressed a little early / away still catches one that flies by; 1/s: how firmly it holds its arms up and itself upright; s its strength goes
    folkLift: { liftKeep: true },
    pullTrue: { tossTime: 0.36, tossPerM: 0.026, tossBeside: 0.42, tossOver: 0.12, sendBrake: 55, sendEase: 9, sendTurn: 16, sendRise: 9, sendRamp: 0.14,   // the throw of folkTwoWebs / smoothPull, quicker and lower
      frontStop: 1, frontLow: 0.42, lateYank: 0.35, swingNear: 2.8, swingGain: 2.4, swingMost: 9, swingUp: 4, swingIn: 0.75 },   // m in front of your head it stops, m under your eyes; s before it arrives another yank changes nothing; m: nearer than this your hands swing it: times the speed of your hands, m/s at most, m/s up at most; m from your head it never comes nearer than by a swing
    goQuick: { landFast: 26, landPerM: 1.5, landSlow: 9, landUp: 140, landBrake: 100, landEase: 22, landHop: 1.2, landRise: 0.2, goHard: true, goRock: 2.2 },   // as landNatural; a harder yank is quicker; m/s the monkey rocks back when you arrive
    bladeFlow: { flowOut: 1.3, flowSoft: 0.07, flowEnd: 0.12, flowLeast: 0.12, flowAgain: 1.5 },   // times as fast as your hand a long blade comes out (1 = just as fast, but your arm is shorter than a katana); s its extra speed takes to come and go; m before the tip its hold starts to fade, share that is left at the tip; s after it came out in which only your hand can push it in again, not a body that sways against the tip
    shotFlow: { kickUp: 0.03, kickBig: 1.35, flashFor: 0.075, hitSpread: 0.025 },   // s the gun takes to kick up; times as big, so that it still kicks as high; s the flash fades over; s a bullet's jolt is spread over
    pullHold: { holdOn: true, holdOver: 0.12, holdFollow: 8, holdFace: 7, holdSpin: 6, holdBack: 0.35, passBeside: 0.95, passLow: 0.3, setDown: 0.5, setHigh: 1.1, setHurt: 35 },   // m over the floor it hangs at least; 1/s its height follows yours on the way, 1/s it turns to you, rad/s at most; s a swung one flies freely before the webs bring it back; m beside your head it passes when you let go, m under your eyes; s until it stands when you let go, m over the floor at most for that, hp it needs
    goEven: { landFast: 24, landPerM: 0.8, landSlow: 8, landUp: 110, landBrake: 80, landEase: 28 },   // as goQuick
    airTug: { tugSpeed: 3, tugTime: 0.22, tugDown: 0.4, tugMost: 14 },   // m/s towards the monkey for a normal yank, s it is spread over; share of it that goes up or down; m/s: when you already fly at it this fast it adds nothing
    folkVary: { varyFor: 45, varyMost: 4, varyFrom: 0.7, varyGap: 0.6, varyTurn: 0.55, varyPush: [0.75, 1.25] },   // s pokes are counted together; so many make it step away; m/s of a hand that counts as a poke, s between two reactions; rad and share the push differs every time
    markTwin: { twinNear: 0.35, twinSize: 2.1, twinTurn: 2.4, twinHeld: 7, twinPull: 0.72 },   // m between two marks that become one ring; size against one mark; rad/s it turns while you aim, with the webs on; size with the webs on
    folkSwing: { jigFast: 9.5, jigCalm: 0.2, jigGain: 0.075, jigMost: 0.42, armRate: 20, armWild: 0.1, jigBend: 9, jigHold: 4, jigRest: 4, jigTurn: 6, jigJoint: 20, jigLook: 45 },   // rad/s arms, head and hips swing with, how fast that dies out (0.2 = two or three swings), rad per m/s of a start or stop, rad at most; 1/s how closely the joints follow; share of the body's own waving; 1/s how fast a standing one stops swaying; while you hold it: 1/s how firmly it stands up, how fast it comes to rest, stops turning, how stiff a loose one's joints are; degrees it turns its head to you
    folkNotice: { comeFast: 5, comeTime: 0.75, flinch: 1.6, guardMore: [0.25, 0.55], stare: [2.5, 4.5], gesture: 0.6, gestureWait: [0.7, 1.8],   // m/s you come at it, s before you are there: hand up; how hard it leans back; s the hand stays up after you stopped; s it then looks at you; chance of a small gesture, s until then
      landFrom: 5, stillAt: 2.5, landNear: 8, landWait: [0.12, 0.6], glance: [1.4, 3], handFirst: 0.45, tilt: 0.16, soothe: 0.8,   // m/s you came down with, and are slow again: monkeys this near (m) look at you, after s, for s; touched: s it looks at your hand first, rad it tilts its head, s of gentle touching until it is no longer cross
      armFast: 17, armSlow: 8, armCalm: 0.72, eyesUp: 0.32, nodMost: 0.5, stareFirst: 1.3, backOff: 1.1, backSpeed: 0.6, softGrudge: [4, 8] },   // rad/s the arm goes up / down with, damping; its eyes over its middle (share of its height), rad it looks up or down at most; s it looks at you after getting up; m and share of its walking speed it backs away, still facing you; s it is cross when it was only pulled
    landNatural: { landFast: 17, landPerM: 0.9, landSlow: 6, landUp: 75, landBrake: 60, landEase: 18, landHop: 0.55, landRise: 0.35 },   // m/s at most, per m of the way, at least; m/s² the web speeds you up with, your feet stop you with (from the moment they touch down); 1/s the very last bit; m you are lifted at most, s that takes; down you fall by gravity
    webFront: { front: 1.2 },   // how much a nearer monkey counts more than one you aim at a little better (1 = 30 m nearer is worth the whole width of the cone)
    webAround: { seenCone: 0.12, blindCone: 0.3, seenTo: 0.6, blindFrom: 1.05, aroundOver: 0.1, sideHaul: 0.72, sideBack: 0.6, goSteep: true },   // rad your hand may point beside a monkey: one you look at, one you do not look at; rad from the middle of your view to where it counts as seen, from where as not seen; aiming so much over it is a web for a building; how much a yank to the side counts, how much it may go towards the monkey; also straight up or down
    folkAlive: { swayGain: 0.115, swayFast: 3.6, swayCalm: 0.2, swayMost: 0.8, swayTurn: 1.5, swayStill: 60, swayJoint: 90, armLag: 0.55, armRate: 10, armWild: 0.18, armBeat: 1.35, armUntil: 1, hookMore: 0.25, tossVary: 0.07, tugLean: 1.3 },   // rad per m/s it is yanked, rad/s it swings with, damping, rad at most; rad/s it turns; 1/s: how calm the body and its joints are; share of the yank the arms miss at first; 1/s, share of its height, beats per s: how it throws its arms about, s until that calms; how much more the hooked spot is pulled; share its flight time differs; how far a standing one is tugged
    bladeSmooth: { steadyDraw: true, steadyFly: true, steadyIn: 0.15, steadyAlong: 0.3, steadyFlash: 0.25, steadyMost: 0.15 },   // drawn with the hand; your own flight pushes the blade in; s in which a body glides onto the blade's line when the other hand lets it go (it snapped there at 14 m/s); stabAlong for a limp or held body, an arm swings in an arc; how white it flashes when hurt (1 = as before); m it is drawn away from its last small step at most
    throwDeep: { throwIn: 0.92, throwSit: 0.03 },   // share of a short blade that goes in when it is thrown; m under the skin it gets at least (a graze is moved in)
    folkThrough: { throughReach: 0.34, throughSlow: 0.12, throughFull: 0.45, throughThrown: 0.62, throughLong: 0.3 },   // m of a push that takes a long blade in up to the handle; m/s of the hand up to which the blade goes 1:1, and from which it goes its full share; share of the blade that a thrown one goes in; m of blade that counts as long
    folkFirm: { firmCalm: 9, firmTurn: 16, firmJoint: 45, firmShare: 0.3, firmFast: 1.5, firmBend: 21, firmLimp: 12 },   // 1/s: how fast a held body comes to rest, stops turning, how stiff its joints are; held AND stabbed: share and m/s the blade may move it with (the holding hand wins); 1/s how fast a standing one stops swaying, how stiff the joints of a loose one are
    smoothPull: { goPerM: 1.75, goFast: 24, goSlow: 5, goUp: 70, goBrake: 42, goMost: 3.4, goEase: 9, goLand: 0.03, goHop: 0.22,   // m/s² most when you start and brake; 1/s how softly the last metre goes; m over the monkey's floor your feet arrive, m you are lifted on the way
      sendRamp: 0.16, sendBrake: 24, sendEase: 6, sendStop: 0.72, sendLow: 0.12, sendTurn: 12, sendRise: 7, sendHang: 0.5, sendMost: 1.6, leashEase: 6 },   // a monkey on both webs: s until it has its speed; m/s² and 1/s it is stopped with; m in front of your hands, m under them; 1/s it turns to that place, 1/s its height comes; s it hangs there before it sinks down; s the stopping may take; m/s per m a web that is too long pulls
    folkSoak: { stainStart: 0.095, stainMore: 0.035, stainMax: 0.2, stainNear: 0.1, stainTime: 0.22, stainWay: 0.1, soakSpray: 2.2, soakFlash: 1.7 },   // on top of folkBlood; spray and flash: times as much
    folkBlade: { markLife: 14, markMost: 10, plasterSize: 0.055 },   // the plaster: s it stays, how many at most, m
    folkStab: { stabFrom: 0.12, stabAlong: 0.45, stabAgain: 0.12, stabGrip: 1200 },   // m/s the point must move into the body; how much of the movement must go along the blade (0..1); s after it came out until it can go in again; m/s² the blade holds the body with
    folkBlood: { stainMost: 8, stainStart: 0.045, stainMore: 0.024, stainMax: 0.13, stainNear: 0.085, stainTime: 0.9, stainWay: 0.16 },   // stains per monkey (the shader has 8); m: the first stab, what each more adds, at most, nearer than this = the same stain; s it takes to soak through; m the blade moves in the body until it bleeds again
    folkHeavy: { heldCalm: 5, heldJoint: 22 },   // 1/s: how fast a held body comes to rest, how stiff its joints then are
    folkStay: { lieFor: 6, lieNear: 7 },   // s it lies at least; m: while you are nearer it stays lying
    folkCollapse: { fallSlump: 0.34, fallLean: 20, fallHold: 14, fallOver: 0.5, fallStay: 5, fallCalm: 7,   // s it is still half held up; degrees it leans by then; 1/s how firmly; s it then takes to tip over; 1/s: how firmly it stays on its spot, how fast the lying body comes to rest
      hitJerk: 1.1, hitBody: 0.12, hitBodyMost: 1.1, hitStep: 0.12, hitLean: 1, boomPush: 0.5, boomMost: 4.2, boomUp: 0.5 },   // m/s the hit part jumps (× root of the shot's push); of the push: how much the whole body gets, m/s at most per blast; a shot that it survives standing: how much it steps back, leans; explosions: share of the old push, m/s at most, how much of it goes up
    folkCurl: { guardRate: 11, curlRate: 5 },   // 1/s: how fast the arms come up, how fast it curls up
    folkSkin: { skinJump: 0.012, skinWide: 3, skinRounds: 10 },   // m: from this jump on a place is smoothed; how many points around it; how often
    folkRise: { riseLong: 3.4 },   // s (video: 4.8)
    folkFlee: { fleeFor: 3.5 },   // s
    folkChop: { chopFrom: 1, chopAlong: 0.6, chopFull: 5, chopLeast: 0.4, chopEdge: { cleaver: 0.11, axe: 0.126 }, chopDeep: { cleaver: 0.1, axe: 0.1 }, chopPress: 5, chopEase: 0.6, chopSlow: 0.12 },   // m/s the edge must move into the body; how much of the movement must go along the edge's way (0..1); m/s it is in as deep as it goes; share of the depth of the slowest chop; m from the handle's middle to the edge; m it goes in at most; m/s it presses a lying body at most; s after it the joints go back slowly; how slowly (share of limitSpeed)
    folkReach: { reachSoft: 1.4, reachDeep: 0.05 },   // m/s: a slower hand does not push it; m the hand may sink into the fur until it does
    folkPalm: { palmReach: 0.06, palmPress: 0.004, fingerPress: 0.003, wrapSteps: 14, wrapBack: 0.6, wrapMost: 1, layIn: 22, layFar: 0.3, layNear: 0.24, layAgain: 0.2, layTurn: 0.995, layTip: 0.016 },   // m the body can be moved to meet the palm; m palm / fingers press into the fur; steps a finger closes in; rad it can bend back; share of a full fist; 1/s how fast the hand lies down; m it is drawn away from your real hand at most; m of skin that is looked at; s, cos(half the turn) until it is fitted again; m a fingertip is thick
    folkSolid: { solidBalls: 6, solidThick: 0.03, solidStill: 0.12, solidAlong: 0.6, solidFast: 2.5 },   // balls along a weapon, m thick at most; m/s under which a blade counts as still; share along the blade that is a stab; m/s a standing monkey gives way
    folkTalk: { voice: 0.9, hello: 3.2, hiGap: 25, between: 1.6, attend: 6, bumpGap: 2.5, body: 0.19, above: 0.12, below: 0.55, hand: 0.06, thick: 0.75, handPush: 0.8, softFrom: 0.5, fallFrom: 6, slapFrom: 2.2, knockFrom: 6 },   // how loud they speak; m: they greet you; s before the same one greets again, between two of them, s it keeps looking at you, s between two complaints; m: your body, over / under your eyes, your hand; share of their width that is solid; how much of the hand's speed they get; m/s: a bump, one that throws them over, a slap, one that throws them over
    bigMap: {},   // the game starts in the big city (src/city). Off, or ?map=test in the address: the small test city; ?mode=v27: the old street
    testCity: { cityFogNear: 60, cityFogFar: 300 },   // v73: m: you see further than on the old street (25 / 110), so that you can choose where to go
    webToon: { toonLight: 0xffffff, toonShade: 0x6f93c6, toonWide: 0.036, toonPitch: 0.24, toonTail: 0.008, toonNet: 0.85, toonNetMax: 2.4 },   // web look: lit / shaded side; m the braid is wide in all (the cord in it a third), m per turn of the braid, m thick the loose end; m size of the star on the wall
    webComic: { toonWide: 0.046, toonShade: 0x7d9bcb, comicPitch: 0.15, comicNet: 11, toonNetMax: 1.1 },   // v72: m the net cord is wide; m per wave of its edge threads (two rows of fine threads each); the star on the wall = this many cord widths, m at most
    windFlow: { windCount: 64, windFrom: 6, windFull: 25, windEase: 0.18, windPull: 0.45, windReach: 16, windNear: 1.7, windFar: 5.5, windLength: 6.5, windWidth: 0.03, windBright: 0.62, windTint: 0xbfe4ff },   // ribbons at full speed; m/s the first … all; s to follow; extra in a pull; m ahead / behind, nearest / farthest from your line; m long, wide; 0–1 how clear
    // v75 (user on v74: "get me more of the version 63 swinging feeling, it's feeling amazing"): the web pulls you evenly through the whole swing, as in v63 (its allowance ran out half way and you sank); no speed taken back. Cuts and the middle of the street stay as in v74
    swing63: { circleFirst: 99, circleFull: 15, circleSpeed: 22, earnFirst: 99 },
    // v75 (user: "make the pull more sharp when going left, right and down"): more push to the side / down (share), share of your old way taken off, g
    pullKeen: { aimPullKeen: 0.6, aimPullKeenDown: 0.3, aimPullKeenTurn: 1, aimPullKeenHit: 9 },
    // v76 (user: "more of the circle motion and the movement build, get the 360 smoother and better"): Round: the web takes over the bend this early (share of your speed still going toward it); RoundSmooth: s every change of its pull is spread over;
    // Top: 1 = high in the circle it pulls only as much as the circle needs, from this height on (0 = level with the web); Fast: m/s, above this going round adds no speed; Press / Turn: m/s² it may hold you with (4.7 g) / it plans a circle for; RoundTo / RoundLeast: m the circle winds in to;
    // SpunFrom, SpunFor: degrees round a web beside you from which (and over how many) it is a real circle (wider and gentler than a cut); CutMore: degrees you look further round than you fly = it keeps taking you round
    smallPlace: { tightRoof: 24, tightPull: 0.6, tightWind: 0.8, tightLift: 0.5, tightCalm: 0.9, tightSlow: 7 },   // m: a roof this close above you counts; how much less the web pulls, winds in, picks you up there (0..1); 1/s it calms you down, fully below half of this many m/s
    circleLong: { circleLongFrom: 22, circleLongFull: 24, circleLongMore: 1.2, circleLongWait: 0.9, circleLongTurn: 9 },   // m of web from which it winds in quicker, m more until fully so, how much quicker (+), s you must hold it first (a quick swing stays a wide one), m/s² more it may press in the circle
    circleFlow: { circleRound: 0.6, circleRoundSmooth: 0.12, circleTop: 1, circleTopFrom: 0.3, circleFast: 20, circlePress: 46, circleTurn: 33, circleRoundTo: 9, circleRoundLeast: 8, circleSpunFrom: 85, circleSpunFor: 50, circleCutMore: 12 },
    windCalm: { windCount: 34, windFrom: 10, windFull: 28, windPull: 0.12, windNear: 2.4, windLength: 5, windWidth: 0.021, windBright: 0.4, windLoud: 0.26 },   // v74 (user: "the wind effect is really too much"): fewer, thinner, fainter, only at real speed; windLoud = the sound (was 0.5)
    // v77 (user: "not a green dot … know better where it's gonna land"): color per hand; how big (half its width, as a share of the distance; v78: a tiny flat aim, was 0.03); the lit edge is this many × as long
    aimMark: { markLeft: 0xd9ff2e, markRight: 0xff4fe0, markSize: 0.0165, markEdge: 2, markGlide: 26 },   // share of the distance (v117: 0.012 was hard to see), 1/s it glides to a new spot
    
    // v77 (user: "more Spider-Man vibe"): webs you let go stay on the buildings: how many, s, s of fading, m long at most, rad/s they swing; tremble: how far a web shivers when it goes tight (share of its length), rad/s, s
    webHang: { hangCount: 6, hangTime: 6, hangFade: 1.5, hangLong: 14, hangSwing: 1.9, trembleWide: 0.006, trembleSpeed: 55, trembleTime: 0.35 },
    webSlim: { toonWide: 0.022, comicPitch: 0.072, comicNet: 15, toonNetMax: 0.75, showTip: 0.2, showWide: 0.45, slimPulse: 0.7 },   // v80: m the cord is wide (was 0.046: as thick as his fist), m per wave, star = this many cord widths, m star at most, m net at the tip, m wide the strands, how much the pulse swells the web (was 2 = three times as thick)
    webSwish: { swishSpeed: 260, swishFlyMax: 0.16, swishTime: 0.45, swishSize: 0.45, swishTurns: 2, swishSpin: 22 },   // m/s, s: it flies out this fast; s until it is straight; m wide; turns per 20 m; rad/s
    webShow: { showTip: 0.35, showSpin: 16, showNet: 1, showNetMax: 2.4, showSlap: 0.22, showStrands: 0.6, showWide: 0.9, showTwist: 1.6, showPulse: 0.22, showFade: 0.8 },   // m (net at the tip, on the wall: at least / most), rad/s, s (slap, strands, pulse, fade), m wide, turns per 20 m
    webDetails: { tailLength: 0.55, tailBlow: 0.06, puffTime: 0.28, puffSize: 0.11,   // m, how far your speed blows the tail back, s, m
      streakCount: 26, streakFrom: 17, streakFull: 28, streakOpacity: 0.28,   // m/s: streaks start / are fully there; how visible at most
      streakLength: 0.07, streakReach: 14, streakNear: 2.2, streakFar: 5 },   // s of your flight long; m: ahead / behind, how far off your eyes at least / most (never in the middle)
    gorilla1210: { gravity: -9.81, maxSpeed: 32, overspeedDrag: 1.5, terminalVelocity: 0, airMaxSpeed: 0,
      headRadius: 0.18, pushMultiplier: 1.5, maxPushSpeed: 10, handGhostSpeed: 0 },
    swingNatural: { ropeStretch: 0, swingMinHeight: 0, swingWallBrake: 0, airMaxSpeed: 30,
      swingFloorClear: 3,                // v34: 4 → 3 — longer ropes that still clear the street                // (also: a web dragging you along the floor lifts you until the arc bottom is this high — v32)
      swingLiftMinSpeed: 1.5,
      swingMaxLength: 40,                // v34: 32 → 40 ("too short, bouncing me up"); bot speed same                // m — longest swing rope (a farther web swings from a point this far along it; drawn to
                                         //   where it sticks). v32 28 → v33 32 (user: "now it's too short"); bot: ≥ 28 keeps ≥ 16 m/s
      ropeTakeUpMinLength: 12,           // v33: m — rising toward the web the rope reels in no tighter than this (v27 5: bug video,
                                         //   reeled to ~5 m beside a wall, hung there stuck). Bot: identical swings for 5…12
      autoShortenSpeed: 4.5,             // v34: 6 → 4.5 (street lift: "you see really fast you get up")
      pivotHomeSpeed: 8,                 // v34: m/s — a hidden swing point slides to the real web spot when you swing back…
      pivotHomeSlow: 2,
      pivotHomeBack: false,              // v35: NOT on every backswing (v34) — that pulled you to the wall and left you stuck there
                                         //   (corner stress test: stuck at a wall 74/300 runs; slow-only 23, v27 21)
      ropeCatchDecel: 30,                // v34: softer rope catch (40) — smoother
      webReleaseBoost: 2.25,             // v34: letting go of a tight web adds this along your travel (1.5) — "easier to get faster"
      webReleaseLift: 5,                 // v34: …and this up when you let go rising (4). Bot sweep (boost × lift × catch): 2.25/5/30 =
                                         //   17.5–21.9 m/s from 15–35 m (was 15.2–17.2), height kept, 4.0–4.6 g; faster combos jolted more
      webReleaseBoostTime: 0.3 },        // v34: spread over 0.3 s (0.2) — smoother                //   …or move slower than this (m/s): no more hanging stuck in mid-air             // v33: m/s — the street lift (only user of it while swingMinHeight is 0) was 11 = "instant pull"          // v32: m/s along the floor before a tight web lifts you (standing still = nothing)              // v31: m — a web too long for the space below you is shortened WHEN SHOT (or when you
                                         //   step off the roof), so the bottom of the swing stays this high above the street (feet)
    swingMiddle: { wallPivotAssist: 0.94, // the swing pivot moves 94 % of the way over your line (6 % pull to the web side = gentle curve; bot: < 0.9 loses height to the street)
      middleMinSpeed: 1.5 },             // m/s: moving (any direction) faster than this = keep the line; slower = hanging still
    pullMiddle: { pullMiddleOut: 0.7,    // v39: push direction = along the street + up to this much out from the web's wall…
      pullMiddleDist: 9,                 // m: …full right at the wall, less as you get farther, none from this far (≈ mid-street)
      pullMiddleUp: 0.3 },               // …the up part is the normal pull's (toward the high web), at least this much
    pullSteer: { pullSteerUp: 0.7,     // v40: up part of a straight pull (forward 1 : up 0.7 ≈ 35° up)
      pullSteerSide: 1,
      pullSteerYank: 2.2,
      pullSteerIntoWall: 0.5 },          // heading into the web's wall more than this (cos, 0.5 = 60°): a climb / throw, not steered              // m/s: a yank of the web hand this fast in any direction is a pull (away from the web: pullHandYankMin 1.6 as before)                // how much the arm's motion across your travel steers it (1 = a 45° sideways/down pull turns it 45°)
    pullToWeb: { pullWebUp: 0.2,       // lift added to the toward-the-web direction (web level ahead → ~29° up)
      pullWebSteer: 0.6,
      pullWebMinFwd: 0.3,               // at least this much of the push goes along your travel (never back)
      pullWebClimbSlope: 0.4,
      pullWebClimbDist: 10 },           // or closer to that wall than this (m): climb up and over it, don't fly into it         // a web on the wall ahead higher than this (rise/distance, ~22°) = the v36 climb
    swingNoBackCatch: { ropeSlackCatchTime: 0.12,   // s loose before a re-catch counts
      ropeBackCatchCos: 0.2,                        // web spot more than ~12° behind (or below) you
      ropeAheadTakeUpCos: 0.3,                      // web spot ahead (within ~72°): rope keeps following you in (no slack)
      ropeBackCatchMinSpeed: 5,                     // v42 (was swingTakeUpMinSpeed 6): a stray web behind you pays out from 5 m/s up
      ropeSlackBelowCos: 0.1 },                    // v43 (was ropeBackCatchCos 0.2): a loose rope going tight with the spot even a little below you pays out
    pullWhere: { pullWhereSwingSpeed: 8,   // v44: m/s level — in the air faster than this, a floor/roof web pull still skims (v37)
      pullWhereUp: 0.1,                  // small lift added when the web spot is not below you
      pullWhereBelow: 0.15,              // the spot counts as BELOW you when its direction points down more than this (~9°)
      pullWhereGroundLift: 0.2,          // from the ground at a spot level/above: at least this much up (~12°), to leave the floor
      pullWhereHop: 0.35,                // standing on a roof, spot below: hop off this much up first, then aimed down at the spot
      pullWhereRoofAim: 1.5,             // m: a roof/floor web is aimed this far above the spot, so you land on top
      pullWhereAirTime: 0.06,            // s in the air before the hop's push turns down at the spot (not on a one-frame bounce)
      pullWhereSkimHeight: 4 },          // m: closer than this above a floor/roof web you pull at = the v37 skim (forward), not down
    swingJump: { swingJumpBoost: 6,     // v43: m/s added along the launch…
      swingJumpUp: 1.2,                  // …direction = the way you fly + this much up (~50° up: 3–6 m higher)…
      swingJumpSteer: 0.6,               // …+ this × where you look (level): you steer it with your head
      swingJumpTurn: 0.8,                // share of your speed off that direction turned onto it (speed kept)
      swingJumpTime: 0.15 },             // s, front-loaded
    gripReel: { webGripPull: true },     // v43: the v16 Grip pull (webPullAccel / webPullMaxSpeed / arrival hold), back on
    pullAim: { pullAimTurn: 0.7,         // v43: share of the off-pull part of your velocity turned off by a pull…
      pullAimTime: 0.15 },               // …over this long (s), front-loaded: sharp, not a one-frame snap
    swingSwitch: { swingSwitchLook: 100,   // v42: degrees — looking more than this off your travel = you want to go back…
      swingSwitchAim: 0.5 },             // …and the web stuck where you look (within 60° of it, behind you)
    swingTakeUp: { swingTakeUpRise: 1, swingTakeUpMinSpeed: 6 },   // v40: m/s — only flying level/falling faster than 6 m/s (a swing), not while rising   // v40: m/s — not while rising toward the web faster than this (v33: never a short rope beside a wall)
    swingEase: { swingEaseAngle: 10 },  // v39: degrees — the last part of the approach where the swing's turn ramps in
    swingThrough: { swingThroughSpeed: 3,   // v39: m/s — past the swing point, forward speed below this = the swing is over, the web lets go
      swingThroughPast: 1.5 },           // m: …only once you are at least this far ahead of the swing point (went through the bottom)
    swingHold: { swingCutSide: 9,         // m: cuts / drifts swing a bit tighter (v48: 10.5), fewer walls
      ropeMaxWraps: 0,        // v50: the rope goes straight through buildings (bending round edges stuck and dropped you)
      swingMaxLength: 34,                // m: longest swing rope (v34: 40; user: "shorter, but not that much")
      ropeCatchDecel: 35,                // m/s²: …this evenly (v34: 30)
      swingGive: 2.5,                    // m: a web stretches up to this much while it catches you (even braking; ropeStretch was jerky)
      swingHoldUp: 5,                    // m: the web must stick at least this much above you to hold you again
      swingHoldLift: 4,                  // m: …counting this much above the real spot (swung up level with your web: it takes you sooner)
      swingHoldUpMax: 14,                // m: the next swing point is at most this high above you
      swingHoldAhead: 1,                 // × that height: how far ahead the next swing point goes (1 = 45°)
      swingHoldReach: 30,                // m: how far past the web spot holding carries you on; then you hang and settle
      swingHoldMin: 8,                   // m: rising toward the next swing point the rope follows you in to this (tight, no drop)
      swingHoldGive: 8,                  // m: taking you again out of a fall, the rope gives at most this while it brakes you
      swingHoldDecel: 45,                // m/s²: …and waits until the web is at least speed²/this above you (a longer, softer swing)
      swingHoldLow: 14,                  // m above the street: lower than this it takes you at once
      swingHoldRest: 0.8,                // s hanging nearly still before the swing point drifts to the real web spot…
      swingHoldDrift: 3,                 // m/s: …this slowly (to the building, where your hands can push off)
      swingHoldRise: 1 },                // m/s: a loose web takes you again once you rise slower than this
    hangSwing: { hangReach: 45,          // v51: m — looking ahead, holding carries you on up to this far past the web spot…
      hangLookCos: 0.5,                  // …looking at your web (within 60°, level) you swing to it instead
      hangMinAhead: 6,                   // m: less than this left to carry you on = time to swing back
      hangWallNear: 6,                   // m: the to-and-fro swing stays at least this far out from the web's wall…
      hangWallFar: 11,                   // m: …and at most this far (a web on a tower far ahead swings you over to it)
      hangMinDist: 3,                    // m: closer than this to under the web = really hanging under it (still is right there)
      hangSpeed: 2.5,                    // m/s: slower than this with the swing point above you = the swing died…
      hangTime: 0.1,                     // s: …for this long: start the swing back
      hangOver: 0.35 },                  // …"above you" = its level distance is under this × its height
    middleLook: { middleLookMax: 10,     // v51: m/s — only below this speed…
      middleLookAngle: 40,               // degrees: …looking at least this far off the way you drift…
      middleLookOut: 0.6,                // s: the swing point goes this × your speed out from that wall (brakes the drift)
      middleLookInto: 0.5 },             // cos: …and drifting this much INTO the web's wall
    pullQuick: { pullQuickJoin: 0.2 },   // v51: m/s — the other web hand moving back at least this fast = wait for it (two-hand pull), else go at once
    pull360: { pullLookFrom: 10,         // v50: degrees — looking this far off your travel toward the web's side starts turning the pull to the web…
      pullLookRamp: 15,                  // …and by this many degrees more it goes fully to the web
      pullTurnAccel: 70,                // m/s²: your speed is turned onto the pull at most this hard…
      pullTurnTime: 0.6,                // s: …for at most this long
      pullTurnRamp: 0.05,                // s: soft start of that turn
      pullFollowMaxAccel: 85,            // m/s²: the arm's push at most this hard (v39: 98)
      pullTurnShare: 0.9 },              // how much of your sideways speed is turned
    streetStart: { streetStartMinSpeed: 0.5,   // v38: m/s — moving faster than this low in the street = a high web lifts you
      streetStartAbove: 2 },             // v38: …when the web is at least this much higher than the swing's lowest point
    swingClose: { swingMinLength: 10,    // v49: m — a swing rope shot while moving is at least this long…
      swingMinLengthTurn: 6,             // m: …in a cut / drift (shorter = sharper)…
      swingMinLengthDecel: 45,           // m/s²: …and long enough for your speed that the swing presses you less than this (~4.5 g)
      swingBackGive: 6,                  // m: a web behind you gives while it stops you (no one-frame stop)
      swingMinLengthSpeed: 5 },          // m/s: …when you move faster than this (slower: the rope goes to the real spot)
    swingAim: { swingAimMinLook: 10,     // v48: degrees — looking at least this much to the web's side, your hand's aim counts in the turn too
      swingAimLook: 30,        // v48: degrees — looking at least this much toward a web beside/behind you = on purpose
      swingAimCorner: 2,                 // m: a cut needs the corner within (your distance to that wall + this) past the web spot
      swingStrayAhead: 4,                // m: a web shot behind you while you look ahead swings you from this far AHEAD (never dead)
      swingStraySpeed: 8,                // m/s: …when you move faster than this
      swingCutUp: 8,                     // m: …and then comes lower too, but not below this above you
      swingCutSide: 10.5 },              // m: in a cut / drift the swing point is at most this far to your side (no long slow arc)
    swingCorner: { swingCornerMinSpeed: 10,   // v47: m/s level — a drift needs speed (slower: the normal straight swing)
      swingCornerReach: 8,   // v47: m — you within this of the wall you web (close = a drift)…
      swingCornerShare: 0.8 },           // …the swing point goes this much (0…1) to the real web spot (1: round 36/36 but stuck at corners 11/300; 0.8: 32/36, stuck 5 = v46)
    swingTurn: { swingTurnLook: 30,    // v38: degrees — looking more than this off your travel (toward the web's side) starts a turn…
      swingTurnRamp: 15,                 // …and by this many degrees more the swing point is fully the real web spot (45° = full turn)
      swingTurnCorner: 8 },              // m: a side-wall web turns you only if that wall ends within this far past the spot (a corner)
    ropeTight: { swingHoldMin: 3, swingHoldLift: 7, swingHoldUp: 4, ropeTightMin: 12 },   // v52: m — shortest rope while held; the next swing point up to this far above the web; needs this much height
    pullSoft: {                          // v52: the push is softer and longer, by where the web is
      pullSoftAbove: {                   // in the air, web above you ("up like crazy"): about half of v51
        pullHandMin: 6, pullHandMax: 8.5, pullHandPerYank: 1.5, pullHandTwoScale: 1.25,   // m/s of push (v34 8.5–12.5, two hands × 1.45)
        pullHandTime: 0.3, pullFollowGain: 24, pullFollowMaxAccel: 42,   // m/s²: ≤ 42 (was 85)…
        pullFollowTail: 0.2, pullFollowTailAccel: 40, pullTurnAccel: 48, pullTurnTime: 0.9,
        pullTurnUp: 0.6 },               // …and your swing speed is turned toward the pull this much flatter (kept, not shot straight up)
      pullSoftBelow: {                   // from a roof / the ground, or web level with / below you: enough to land on it, less sharp
        pullFollowMaxAccel: 75, pullFollowTail: 0.13, pullFollowTailAccel: 65, pullTurnAccel: 60, pullTurnTime: 0.7 } },
    swingCarry: { swingCarryAngle: 35,   // v53: degrees past the swing point (along your flight, or behind your look) where the web stops holding you back
      swingCarryTurnAngle: 45,           // degrees: the same while you look to the side (a sharp turn needs the web longer)
      swingCarryLowAngle: 60, swingCarryLow: 10, swingCarryHigh: 22,   // low over the street (feet 10 m) the swing lifts you first, up to 60°; from 22 m up it keeps your speed
      swingCarryStraight: 0.8,           // cos: look within ~37° of the way the swing started = going straight
      swingCarryLook: 0.5,               // cos: only while you look along your flight (within 60°)
      swingCarrySpeed: 5,                // m/s: …and fly at least this fast
      swingCarrySlow: 6 },               // m/s: slower than this with the swing point behind your look = the swing is over, on to the next
    webNext: { webNextMin: 8, webNextMax: 45,   // v54: m — how far away the next real web spot may be…
      webNextHigh: 18,                   // m: …best about this much above you (a full swing, clear of the street)
      webNextUp: 5,                      // m: …at least this much above you…
      webNextAhead: 4,                   // m: …and this much ahead
      webNextLow: 16,                    // m over the street: no spot = higher you fly on free, lower the rope you hold still holds you
      webNextRetry: 0.1 },               // s between looks for a spot while there is none
    turnOpen: { turnOpenDist: 45,        // v55: m free along your look (level) = a street you can turn into
      turnOpenSide: 1,                   // m: …this wide to each side
      turnOpenCorner: 42,                // degrees off your flight: the same for a web shot right at a building's corner
      turnOpenLook: 42 },                // degrees off your flight: looking this far to the side is a turn anyway (aiming needs less)
    wallFlow: { wallFlowGap: 1.5,        // v55: m kept off the wall you run along
      wallFlowTime: 1,                   // s ahead it looks for walls
      wallFlowFrom: 6, wallFlowAccel: 30, // m/s²: starts once this much turning is needed … never harder than this
      wallFlowHeadOn: 65,                // degrees: flying straighter at a wall than this = you want to go to it
      wallFlowMinSpeed: 5, wallFlowFree: false },
    webGrab: { grabPull: 14,             // v56: m/s² — how hard a web pulls you in while you fly toward its swing point
      grabRamp: 0.18,                    // s: …swelling in over this
      grabFull: 16, grabSpeed: 23,       // m/s: adds full speed up to the first, none from the second
      grabKeep: 18,                      // m: a far web's swing point stays this far ahead of you until it is at the real spot
      grabNear: 6,                       // m: fades when the swing point is nearer than this
      grabMinUp: 0.1,                    // the swing point must be at least this much above you (sine)
      swingEaseAngle: 25,                // degrees: the bend into the swing swells in over this (v39: 10)
      grabMaxPress: 28,                  // m/s²: a swing never presses you harder than this (~2.9 g)…
      grabLowPress: 60, grabLowRoom: 1.5, grabLowFrom: 14 }, // …except to keep you off the street: up to this, stopping the fall this many m above it
    trueWeb: {
      truePull: 18, trueRamp: 0.15,      // v57: m/s² the web pulls you in with from the start, s to swell to it
      trueFull: 20, trueSpeed: 27,       // m/s: it adds speed fully below / not at all above
      trueRunSpeed: 4, trueRunLift: 4,   // m/s: moving on the street faster than this with a high web = it lifts you off, up to this fast
      trueUpMax: 7,                      // m/s: the web never hauls you up faster than this
      trueNear: 4,                       // m: the pull fades from 2 × this to this near the spot
      truePress: 28,                     // m/s²: a swing never presses you harder (~2.9 g); more stretches the web = a wider circle
      trueSwingPress: 32, trueClimbFrom: 0.45, trueClimbFull: 0.62, trueTopSpeed: 3, trueAfter: 0.2, trueRoundHang: 0.9,   // v60: past a web above you: m/s² it goes on turning you up with, fading as you climb this steeply (sin of the climb)
      trueHang: 0.4, trueDrop: 0,       // v60: up high the web holds you up with only this share of its pull / carries this much of your weight: you drop into the swing…
      trueSweepFrom: 30, trueSweepFull: 13,   // …m above the street: from here down it holds more, from here on fully: you sweep along low and fast
      truePastPress: 2, trueBehind: 0.7, trueNoBrake: 1,               // m/s²: …fading to this as a web you shot ahead gets behind you (cos): it carries you on instead of braking you
      trueTiny: 9, trueTinyPress: 0.2,   // m, share: a web shorter than this presses less, down to this share
      trueKeepMax: 20,                   // m/s²: …at most this hard
      trueKeep: 0.95,                    // of the speed a stretch or catch takes out, this much goes on as swing speed
      trueCarry: 0.8,                    // a web above and ahead carries this much of your weight while you fall
      trueLookFrom: 60, trueLookFull: 30, trueRound: 38, trueRoundSide: 0.6, trueRoundUp: 1.2, trueRoundKeep: 0.7,   // v59: look within this many degrees of a web you fly away from = it swings you round to it: m/s² of pure turn, how much sideways / up it goes round, share of the braking left out meanwhile
      trueSmooth: 0.03, trueDown: 0.33, trueLevel: 0.6,                 // v59: s: every force of the web swells and fades over this
      trueLowPress: 60, trueLowFrom: 14, trueLowRoom: 3, trueHoldSlope: 0.25, trueLiftUnder: 5,   // …except to keep you off the street
      trueEase: 25,                      // degrees: the bend into the circle swells in over this
      trueMiddle: 0.88,                  // sideways share of a web AHEAD taken out (easier mid-street); 0 = pure rope into the wall, 1 = on rails
      trueFloorDown: 0.1, trueFloorPress: 3,   // webs on the floor / a roof below: this share of the down pull, at most this hard (m/s²)
      trueSkimSpeed: 8, trueSkimOver: 4, trueLandOver: 1.2, trueSkimMax: 12,   // pulls at them: faster than this (m/s) fly over the spot this high (m), slower land on it; most up / down change (m/s)
      trueDrawMin: 0.12, trueDrawMax: 4,   // m/s: standing, the hand drawn back this fast walks you in along the web
      trueCutFrom: 42, trueCutFull: 78,  // degrees off your flight: a web farther to the side than this starts / fully is a cut
      trueLineSpeed: 4,                  // m/s: slower than this your look is the line
      trueSlack: 0.3,                    // m: standing, how far you can move away from the web
      truePair: 0.6,                     // two webs: each pulls this much
      trueCenter: 2.5, trueCenterGain: 0.5, trueCenterDamp: 0, trueCenterReach: 25, trueCenterSpeed: 6,   // m/s²: the help toward the middle, per m off it
      truePullYank: 1.8,                 // m/s: the hand hauled back at least this fast = a pull
      truePullMin: 6.5, truePullPerYank: 1.3, truePullMax: 10.5, truePullTwo: 1.3,   // m/s it gives: small haul … hard haul, both hands ×
      truePullTime: 0.28,                // s it swells and fades over
      truePullLift: 0.15, truePullHop: 0.35, truePullArm: 0.25,   // a little up; from the ground at least this up; your arm steers it
      truePullTurn: 0.5,                 // a web to the side / behind: this share of your other speed is taken off
      truePullCatch: 6,                  // m/s: of a fall it stops
      trueRoofSpeed: 6, trueRoofUp: 15,   // onto-the-roof pulls: not while swinging along the wall faster than this (m/s) unless you face it, nor for roofs higher above you than this (m)
      truePullUpMax: 7.8, truePullSpeed: 23,
      webReleaseBoost: 1, webReleaseLift: 4 },   // m/s: never up faster / faster than this from pulls (spam cannot launch you)
    swingSteer: { steerFrom: 15,         // v54: degrees — looking this far off your flight toward the web's side starts turning the swing…
      steerRamp: 30,                     // …fully by this many degrees more
      steerAccel: 24,                    // m/s²: sideways, at most (2.4 g: 90° at 14 m/s in ~0.9 s)
      steerEase: 0.15,                   // s: the turn swells and fades over about this
      steerClear: 8,                     // m: no turning into a wall nearer than this
      steerMinSpeed: 4 },                // m/s
    pullRoof: { pullRoofSearch: 6,       // v54: m — web at most this far under the roof edge…
      pullRoofReach: 28,                 // m: …on a wall this near
      pullRoofClear: 1.3,                // m: your feet pass this much over the roof
      pullRoofIn: 1.8,                   // m: land this far in from the edge
      pullRoofMax: 26, pullRoofMaxTwo: 30,   // m/s: most speed change, one / two hands (more needed = the normal pull)
      pullRoofAccel: 48, pullRoofRamp: 0.12, pullRoofTime: 0.8 },   // m/s² at most, s to swell to it, s at most
    pullEase: { pullEaseTau: 0.09,       // v54: s — the push reaches you spread over about this
      pullEaseMax: 48,                   // m/s²: …at most this hard (two hands too)…
      pullEaseSlew: 900 },               // m/s³: …and never swells faster than this
    pullFollow: { pullFollowGain: 34,  // v39 sharper (v38 26): m/s² of push per 1 m/s the hand still moves back (a 0.4 m haul ≈ 10 m/s)
      pullFollowMaxAccel: 98,            // m/s²: never harder than this (10 g; two hands × pullHandTwoScale)
      pullFollowStopSpeed: 0.6,          // m/s: the arm slower than this along the pull = stopped…
      pullFollowStop: 0.03,              // v39 (0.04) …for this long (s) = the haul is over
      pullFollowMaxTime: 0.45,           // s: never longer than this
      pullFollowTail: 0.12,              // s: if the haul gave less than the normal pull, the rest comes over at least this long…
      pullFollowTailAccel: 70 },         // …and never faster than this m/s² at its start (≈ 7 g, the old pull's level)            // s: if the haul gave less than the normal pull, the rest comes over this long
    pullHand: { pullHandYankMin: 1.6,    // v31: m/s — a pull-back of the web hand at least this fast counts (was 2: down-pulls often didn't)
      pullHandMin: 8.5,                  // m/s: push from the smallest pull-back (v30 4, v31 8 too strong, v32 6, v33 7.5 too weak)
      pullHandPerYank: 2,                // m/s more per 1 m/s faster pull-back (v31 2.5, v32 1.5)
      pullHandMax: 12.5,                 // m/s: most from one hand (v31 13, v32 9.5, v33 11.5)
      pullHandTwoScale: 1.45,            // v34: both hands pulled back together = this × (strong, not double)
      pullHandUp: 0.45,                  // v34: direction gets this much extra UP…
      pullHandFwd: 0.5,                  //   …and this much along where you look (level): "more up and far"
      pullHandTime: 0.2,                 // v39 sharper (0.25) s: the push lasts this long; it carries your weight meanwhile (v34 0.35)
      pullHandFront: true,               // v35: full push at once, fading smoothly (was a sine bump: slow start = "delay")
      pullHandPairWindow: 0.04,
      pullSkimUp: 0.35,                  // v37 pullSkim: the push aims at least this much up (0.5 = 30°) — ground pulls use 0.5
      pullClimbReach: 9,                 // v36 pullClimb: m — works when you are this close to the web's wall
      pullClimbRoofSearch: 6,            //   m — a roof edge this far above the web spot is climbed over
      pullClimbClear: 1.2,               //   m — clear the roof edge by this much (feet)
      pullClimbAbove: 1,                 //   m — no roof near: rise to this much above the web spot (chest)
      pullClimbStandOff: 0.6,            //   m — arrive this far from the wall
      pullClimbOverTime: 1.6,            //   s — how long after the pull you may still go over the edge
      pullClimbOverSpeed: 3,             //   m/s — onto the roof once your feet clear the edge          // v35: s — wait for the other hand to join (two-hand pull) (zipPairWindow 0.1)
      pullHandHandShare: 0.6,            // v31: direction = toward the web + this × the way your hand pulls (your hand steers it)
      pullHandGroundUp: 0.5,             // on the ground the push goes at least this much upward (lifts you)
      pullDropTime: 0.7 },               // s: the let-go web falls and fades over this long
  },
  debugLedger: true,       // wrist HUD: which part of the movement changed your speed (read-only, changes nothing)

  // --- Physics driver ---
  physicsHz: 120,          // fixed physics step rate, independent of render rate
  maxSubstepsPerFrame: 6,  // safety: never run more than this many steps per rendered frame

  // --- Player / spawn ---
  spawn: { x: 0, y: 0, z: 3 },   // rig origin = your real-world floor
  playerEyeHeight: 0.62,         // tests + typical result of the VR measurement below
  bodyHeightRatio: 0.40,         // VR: game eye height = real standing eye height × this. 0.46 = relaxed hands just touch the floor; lower = shorter, hands reach deeper
  minEyeHeight: 0.45,            // m: never shorter than this
  autoBodyHeight: true,          // false = use your real height (you have to crouch to touch the floor)
  desktopEyeHeight: 0.62,        // desktop debug only (same short body as VR)

  // --- Hands ---
  handRadius: 0.05,              // hand collider sphere radius (Gorilla Tag uses 0.05)
  handVelocitySmoothingFrames: 3,// average of last N physics samples (kills tracking jitter)
  handVelocityCap: 10,           // m/s; any faster is treated as a tracking glitch and clamped

  // --- Gravity / body ---
  // ONE gravity, always on, the same everywhere (running, jumping, falling, swinging, pulling) — v20.
  // (Before v20 it switched: ×1.0 going up, ×1.6 falling, ×1.4 on a web, ×1.0 pulling.)
  gravity: -13.5,          // m/s² (≈ 1.4 × Earth): strong and weighty. MAIN "gravity strength" knob
  airDrag: 0.04,           // per second, always on: light air resistance
  maxSpeed: 16,            // m/s: above this, air resistance grows fast (soft, never a hard clamp)...
  airMaxSpeed: 20,         // m/s: v26 — in the AIR (swinging, flying after a release) the soft limit is this instead (falls still top out at terminalVelocity)
  terminalVelocity: 22,    // m/s: ...so that a long fall tops out at this speed (sets that extra drag)
  groundFriction: 5,       // per second, horizontal slow-down while feet are on the ground
  headRadius: 0.25,        // head collider (keeps you out of walls; v26: 0.18 → 0.25, faces were ending up inside walls)
  feetRadius: 0.25,        // feet collider (stands on floor / roofs)
  fallRespawnY: -10,       // below this → respawn

  // --- Gorilla hand-push locomotion ---
  pushMultiplier: 1.75,    // launch speed = hand speed × this. Main "jump power" knob (v20: 1.5 → 1.75 = same jump height under the stronger gravity)
  maxPushSpeed: 11.7,      // cap on speed you can get from hands alone (v20: 10 → 11.7, same highest jump)
  pushMinSpeed: 0.3,       // m/s: slower hand movement while touching = you just hold still (Gorilla Tag 'velocityLimit')
  catchSurfaces: true,     // true = a gentle touch catches walls (no bump-off). false = exactly like the original GT code
  surfaceStick: 0.01,      // m: a touching hand stays stuck until pulled this far off the surface (higher = stickier walls)
  wallPushOffSpeed: 0.8,   // m/s: pushing off a wall slower than this keeps you on it; faster = wall jump
  handSlip: 0.03,          // slide while BOTH hands touch (GT defaultSlideFactor)
  handSlipOneHand: 0.001,  // slide with one hand / first sweep (GT: 0.001). 0 = glue, 1 = ice
  maxArmLength: 1.5,       // m: hands can't reach further than this from your head
  unStickDistance: 1.0,    // m: a stuck hand pulled this far from where it's stuck lets go
  handCastPrecision: 0.995,// GT 'precision': sweeps use a slightly smaller sphere so sliding along a surface doesn't scrape
  handTeleportDistance: 0.6, // m: a hand jumping further than this in one frame is a tracking glitch → ignored
  gripHold: true,          // Grip (no web on that hand) = grab and stick to walls/ledges, even pulling away from them
  handGhostSpeed: 9,       // m/s: faster than this, hands brush past walls (no dead stop at swing speed). 0 = off
  webHandGhostSpeed: 2.5, // m/s: on a tight web and moving faster than this, hands slide past walls too (zip up the wall)
  gripReach: 0.08,         // m: Grip grabs a surface this close to your hand (no need to touch exactly)

  // --- Webs --- (physics: src/physics/web.js; decisions: NOTES.md "Web rebuild")
  webMaxRange: 70,
  webMaxRangeCity: 100,    // m in the big city (v117: its towers are tall and its streets wide)
  aimAssistAngle: 4,       // degrees: forgiving cone if the ray narrowly misses (v19: 2.5 → 4, easier to hit a web)
  // Pull (hold Grip on a web hand, or yank the web hand back): one force toward the web spot.
  webPullAccel: 39,        // m/s² (~4 g): how hard a full pull accelerates you toward the web. MAIN "pull power" knob (v20: 35 → 39 so a pull beats the stronger gravity by the same margin)
  webPullMinShare: 0.5,    // a pull to the web spot (zip) always gets at least this part of webPullAccel...
  webSwingPullMinShare: 0.15, // ...a pull mid-swing only this, when the rope is already holding you on a fast, tight arc
                           //   (one rope, one strength: the swing comes first, so a pull never stacks into a 7–8 g jolt — v20)
  webPullMaxSpeed: 18,     // m/s: REEL SPEED — a pull stops adding speed once you close on the web this fast
                           //   (the rope reels in behind you as you go; a half-squeezed Grip pulls half as hard)
  // ZIP THROW (v21, user's reference videos + answers): a small pull-back of the web hand throws you
  // toward the web spot and the web lets go (you fly free). Harder = faster. Grip does nothing on webs.
  zipThrow: true,          // on/off
  zipYankMin: 2.0,         // m/s: pull the web hand back at least this fast = a pull-back (v23: 1.2 → 2; a relaxed swinging arm reaches ~1.9)
  zipArmDelay: 0.12,       // s: after a web sticks, ignore the arm this long (the shooting gesture is not a pull-back)
  zipSpeedMin: 13,         // m/s: throw speed for the smallest pull-back. MAIN "throw power" knob
  zipSpeedPerYank: 5,      // m/s more throw per 1 m/s more pull-back speed (harder = faster)
  zipSpeedMax: 26,         // m/s: fastest throw from one hand
  zipTwoWebScale: 1.25,    // both hands pulled back together: one throw to the middle, this much faster
  zipPairWindow: 0.1,      // s: a pull-back is measured this long (its peak = strength); the other hand may join (two-web throw)
  zipMinTime: 0.25,        // s: shortest flight (a very close web doesn't give an instant jolt)
  zipMaxTime: 2.2,         // s: longest planned flight. With the game's air resistance a throw reaches ~30 m; farther webs fall short
  zipMaxDeltaV: 40,        // m/s: most a single throw can change your velocity (very far webs fall short)
  zipAccel: 90,            // m/s² (~9 g): the throw's push builds at most this fast (v23: 150 → 90, smoother; a harder pull-back up to ×2)...
  zipRampTime: 0.15,       // s: ...growing from 0 to that over this long (soft start, no kick)...
  zipPushTime: 0.5,        // s: ...within this long after the throw starts (v23: 0.3 → 0.5)
  // LOOK decides what a pull-back does (v23): looking at the web = the throw above; looking away =
  // a smooth push along your swing, web kept ("pull me straight to keep the swing").
  zipWallSwingSpeed: 3,    // m/s: v27 (same as pivotTravelMinSpeed = "moving") — moving faster than this along a wall, a pull-back at a web in the MIDDLE of that wall is a swing pull (web kept), not a throw that pins you to the wall (0 = off)
  zipLookAngle: 30,        // degrees: the web this close to where you look = "looking at the web"
  swingPull: true,         // on/off (off = every pull-back is a throw)
  swingPullMin: 5,         // m/s: speed a small pull-back adds along your swing. MAIN "swing pull" knob
  swingPullPerYank: 2,     // m/s more per 1 m/s faster pull-back (harder = more)
  swingPullMax: 9,         // m/s: most one hand adds (two hands: × zipTwoWebScale)
  swingPullTime: 0.45,     // s: spread over this long (smooth sine-shaped push: 0 → peak → 0)
  swingPullMinDirSpeed: 2, // m/s: slower than this (hanging still): the push goes the way you look instead
  zipEdgeHeight: 3,        // m: roof edge this close above the web spot = fly up and OVER onto the roof
  zipOverClear: 1.8,       // m: how far above the edge (or roof spot) the throw aims your chest
  zipWallStandoff: 0.6,    // m: middle-of-wall throw aims your chest this far off the wall...
  zipWallApexShare: 0.8,   // ...arriving near the top of its arc (1 = exactly at the top, a dead stop; less = still rising)
  zipWallBrake: 40,        // m/s²: ...and slows you into that wall at most this hard...
  zipWallTouchSpeed: 1.5,  // m/s: ...to touch it this gently (then grab it with your hands)
  zipArriveExtra: 0.6,     // s: the soft wall arrival stays on this long after the planned flight time
  zipHandGhostTime: 0.3,   // s: right after a throw, hands touching the floor/walls don't stop you
  webGripPull: false,      // hold Grip on a hand with a web = pull (analog: harder squeeze = stronger)
  webGripDeadzone: 0.15,   // grip below this does nothing
  webYankPull: false,      // yanking the web hand back also pulls (BattleGlide style)
  webArmPull: false,       // ...also drawing the arm back in toward your body (rope hauled in), whatever way the web lies
  webPullMinSpeed: 0.8,    // m/s: hand moving back slower than this is not a yank (normal arm moves don't pull)
  webYankFullSpeed: 1.0,   // m/s above webPullMinSpeed = full-strength pull
  webPullFollow: 0.3,      // s: a yank keeps pulling this long after the arm stops
  webPullAngleCos: 0.4,    // a yank within ~65° of 'straight away from the web' counts at (almost) full arm speed
  webZipMaxSpeed: 6,       // m/s: slower than this when you start pulling = zip to the web spot; faster = pull along your swing
  webArriveDecel: 20,      // m/s²: closing on the web spot, you brake this smoothly over the last metres (no slam)
  webArriveDist: 0.5,      // m: ...and come to rest about this far from where the web sticks
  webZipOvershoot: 2,      // m: you arrive fast enough to coast this far PAST the web spot (pop over a ledge), no more
  // Rope / swing
  minRopeLength: 1.5,
  pivotTravelMinSpeed: 3,  // m/s: moving faster than this → the swing pivot lines up over your line of travel
  wallPivotAssist: 1,      // 0 = pure physics (swing into the wall), 1 = pivot directly above your line
  swingMinHeight: 5,       // m: rope auto-shortens so the lowest point of a swing stays this far above the floor
  autoShortenSpeed: 11,    // m/s: how fast that auto-shortening happens
  swingMaxShorten: 0.1,    // 0..1: for LOW webs, the auto-shortening never takes more than this part of the rope
  swingHighAnchor: 12,     // m above the street: webs at least this high are "real swings" (full lift off the floor)
  ropeTakeUpMinLength: 5,  // m: swinging (not pulling), the rope follows you in no tighter than this
  ropeCarryMinAbove: 8,    // m: a rope shortening only carries your speed for webs at least this far above your chest
  ropeCatchDecel: 40,      // m/s²: hardest a web may catch you (~5 g); a bigger catch is spread over a few frames
  ropeTurnMaxDecel: 60,    // m/s²: the rope never gets so short that holding + turning you takes more than this (~6 g)
  ropeStretch: 1.5,        // m: how far the web may stretch while soaking up a hard catch
  ropeStretchReturn: 4,    // m/s: how fast that stretch goes away afterwards (smooth, no jump)
  ropeCatchKeep: 0.6,      // 0..1: when the rope snaps tight, this much of your fall/run speed turns into swing speed
  webReleaseBoost: 1.5,    // m/s added along your travel when you let go of a TIGHT web (the brief's "small launch boost"; 0 = pure momentum)
  webReleaseBoostTime: 0.2,   // s: v25 — the boost (and v26 lift) is spread over this long (no one-frame pop)
  webReleaseLift: 4,       // m/s UP added when you let go of a tight web while rising (end of a swing = bounce up; v26, Spider-Man videos)
  webReleaseBoostMinSpeed: 6, // m/s: no boost below this speed (letting go while hanging still does nothing)
  swingWallBrake: 12,      // m/s²: swinging at the wall your web is on, speed INTO it is eased off so you curve along it (0 = off)
  swingWallMargin: 0.4,    // m: ...the braking ends this far from that wall (chest to wall)
  swingWallTouchSpeed: 1.5, // m/s: ...where you touch it this gently; then gravity holds you against it
  swingWallFastMargin: 1.2, // m: swinging FAST along that wall (> 8 m/s) you stay this far off it instead
  webGroundSlack: 0.3,     // m of slack in a web shot while standing on the ground (it never tugs you while you stand)
  ropeMaxWraps: 4,         // corners a web can bend round (0 = rope passes through buildings, old behaviour)
  ropeWrapOffset: 0.05,    // m: the rope sits this far outside a building edge it wraps round
  ropeWrapBodyGap: 0.35,   // m: buildings closer than this to your chest don't wrap the rope (that's a body collision)
  ropeWrapMinFree: 4,      // m: a free rope shorter than this never wraps (you're at the web spot, not swinging round a corner)
  webSag: 0.35,            // visual sag when slack
  chestOffset: 0.4,        // rope attaches this far below the head

  // --- Rendering / performance ---
  frameRate: 72,           // pictures per second asked of the headset in the big city
  framebufferScale: 1,     // 0.8–1.0; lower = faster, blurrier (applied when entering VR). v105: full; src/city/pace.js takes a part of it away only when the headset is too slow
  framebufferCity: 1.2,    // the big city: the sharpest picture it may use; src/city/pace.js begins with 0.9 of it and goes up or down with what the headset can do (v111)
  foveation: 1,            // 0..1 fixed foveated rendering strength
  textureSharp: { aniso: 8, bias: -0.6 },   // v116: walls seen at an angle stay sharp (4 before); pictures on walls one half step finer (0 = as the graphics chip likes it, soft)
  foveationCity: 0.25,      // the big city: less blur at the edge of your view, always the same (v115: it went to 1 while the headset was slow: blurry while swinging)
  antialias: true,
  fogNear: 25,
  fogFar: 110,
  skyTop: 0x2b3a67,        // sunset gradient: top
  skyHorizon: 0xffb27a,    // sunset gradient: horizon
  sunColor: 0xffd2a1,
  sunIntensity: 2.2,
  ambientIntensity: 1.6,

  // --- Test arena (Milestone 1/2) ---
  arenaSize: 960,          // floor is arenaSize × arenaSize meters (centered on the origin)

  // --- Desktop debug mode ---
  desktopMoveSpeed: 5,     // WASD fly speed
  desktopMouseSensitivity: 0.0022,
  desktopHandReachSpeed: 1.5, // how fast F/V push the fake hands down/up

  // --- HUD / feedback ---
  hudVisibleByDefault: true,
  hudUpdateHz: 4,
  hapticsStrength: 1.0,
  audioVolume: 0.8,        // loudness of the older sounds made in code (audioSynth.js); the recorded ones: audio.volume below
  tapCooldown: 0.12,       // s: min time between hand-tap pulses per hand (no buzzing while scraping)    // 0..1 multiplier on every pulse

  // --- Player model (the monkey, assets/monkey.glb; render only, never physics) ---
  playerModel: true,       // false (or ?hands=old in the link) = the old wireframe-ball hands
  playerModelScale: 0.9,   // size of the monkey (1 = as made, ~1 m incl. head; above ~0.8 the belly dips a little into the floor)
  playerBellySquash: 1,    // 1 = body as made (the user liked it best); below 1 presses the belly shorter
  playerArmLength: 1.1,    // arms this × longer than in the file (Gorilla Tag: long, but not too long)
  playerArmThickness: 1.0, // arms + wrist cuffs this × as thick as made (1 = normal, the user wants this; 0.82 looked skinny)
  armMuscle: 0,            // extra muscle shape on the arms: 0 = arms exactly as in the model (user's choice), 1 = strong
  playerArmBulk: 0.6,      // 0..1: how much thicker an arm gets when it is stretched longer (0 = stays thin, 1 = same shape)
  playerShoulderMove: [0.06, 0.04, 0.03], // m: shoulder lifts (arm up) / comes forward (reach) / goes back (pull back)
  playerElbowBlend: 0.06,              // m: around the elbow the upper arm and forearm bend as one soft joint
  playerShoulderFollow: 0.75,          // 0..1: how much the shoulder (muscle + top of the arm) turns with the arm
  playerShoulderZone: [0.17, 0.27],    // m from the body centre: from here the body's shoulder muscle starts to follow the arm
  playerShoulderBlend: [0.0, 0.08], // m down the upper arm: from here (stays on the body) to here (all arm) the shoulder bends softly
  playerWristStraight: 0,    // 0..1: how much the elbow follows the controller's angle (0 = only the paw bends at the wrist, like a real wrist / Gorilla Tag)
  playerForearmTwist: 0.6,   // 0..1: how much the forearm + cuff roll with the paw when you turn your wrist (bending never moves the arm)
  playerHandSize: 1.0,      // hand size × (1 = as wide as the hand in the original model)
  handSculpt: true,          // the one-piece sculpted hand (v39-monkey22); false = the smooth paw made of parts
  handSkin: 0xb27f69,        // hand skin = the skin colour of the original hand and face
  handOpen: { index: [0.14, 0.28, 0.2], middle: [0.2, 0.34, 0.24], pinky: [0.26, 0.38, 0.26], thumb: [0.05, 0.15, 0.15] },  // rad per joint, relaxed
  handClosed: { index: [1.25, 1.5, 0.85], middle: [1.3, 1.5, 0.85], pinky: [1.35, 1.5, 0.85], thumb: [0.95, 0.7, 0.75] },   // rad per joint, fist
  pawSmooth: true,           // the smooth rebuilt paw (v39-monkey20); false = the earlier paws
  // Hand animation (render only, src/render/handAnim.js). false = fingers just follow the buttons (before v39-monkey28)
  handAnim: {
    on: true,
    speed: 55,               // how snappy every finger move is (bigger = faster)
    shootTime: 0.09,         // s: web-shooting pose before the hand closes on the web
    thumbRest: 0.15,         // thumb only resting on A/B (X/Y): this share of the fold (user: a really tiny movement); pressing = all the way
    missTime: 0.25,          // s: how long the shooting pose stays when the web hits nothing
    thumbUp: [-0.65, -0.12, -0.12], restCurl: 0.2,   // rad: thumb in a "like"; how much the pointer bends when it only rests on Trigger (Grip not held)
    kick: 0.6,               // recoil of the hand when you shoot (0 = none)
    kickRot: 0.45, kickBack: 0.03,   // recoil: rad the hand flips up / m it jumps back, × kick
    webTurn: 0.35,           // rad: the fist turns at most this much to line up with the web (0 = exactly your controller)
    squeeze: 0.08,           // rad: fingers squeeze tighter when the web pulls hard
    idle: 0.07, twitch: 0.35, twitchEvery: 5,   // relaxed hand: slow finger movement (rad), one finger twitches (rad) about every … s
    shoot: { index: [-0.05, 0.05, 0.05], middle: [1.3, 1.5, 0.8], pinky: [-0.02, 0.08, 0.08], thumb: [-0.3, 0.05, 0.05] },
    hold: { index: [1.1, 1.45, 0.8], middle: [1.12, 1.48, 0.8], pinky: [1.15, 1.45, 0.8], thumb: [0.75, 0.6, 0.65] },
    spread: { index: [-0.08, 0.06, 0.05], middle: [-0.05, 0.06, 0.05], pinky: [-0.08, 0.06, 0.05], thumb: [-0.3, 0, 0] },
    wallBend: [0.6, 0.45], wallTilt: 0.22,      // Grip on a wall: bend of the 2 outer finger joints; heel of the hand lifted (rad)
  },
  // Talking (your microphone moves the monkey's mouth; only measured in the headset, never recorded or sent)
  voice: {
    on: true,
    echoCancel: true,        // so that the game's own sounds don't move the mouth
    minDb: -56,              // dB: quieter than this is never talking (lower = more sensitive)
    overNoise: 9,            // dB louder than the room = talking (lower = more sensitive)
    maxNoise: -38,           // dB: the room can't count as louder than this
    startTime: 0.03, holdTime: 0.18,   // s: this long above = talking / this long quiet = stopped
    openTime: 0.025, closeTime: 0.06,  // s: how fast the mouth follows your voice
    whisper: 14, shout: 11,  // dB below / above your normal talking = whisper / full shout
  },
  face: {
    speed: 60,               // how snappy the mouth moves
    jaw: 0.42,               // rad the lower jaw drops at a full shout
    jawQuiet: 0.25, jawNormal: 0.62,   // share of that: quiet / normal talking
    smile: 0.8, smileStay: 1.5,        // how much it smiles while you talk normally; s until the smile is gone after
    eyesWide: 0.16, eyesHappy: 0.2, eyesShy: 0.22,   // eyes: bigger when you shout, squeezed when happy / whispering
  },
  life: { breath: 1, wind: 1 },  // small life: breathing, wind in shirt + fur (0 = off, 2 = double)
  webShootTime: 0.08,        // s: the web is seen flying to the wall (picture only, it holds at once); 0 = instantly there
  pawWristBend: [-0.035, 0.016], // m: the wrist skin bends softly between here (all paw) and here (all forearm)
  pawFingerThick: 1.1,       // finger thickness ×
  pawFurTile: 7,             // fur pattern repeats per metre (bigger = finer fur)
  pawSkinSide: 0.25,
  pawFurUV: [0.01, 0.25, 0.2, 0.38],   // where the clean fur patch is in the paw texture (u0, v0, u1, v1)
  pawSkinUV: [0.25, 0.26, 0.37, 0.42], // where the clean skin patch is         // how much a part must face the palm side to be skin (else fur)
  pawFromFile: false,        // true = use the file's paw pieces as they are (broke up when the fingers bent); false = clean code paw wearing the file's paw texture
  pawFileScale: 1.4,         // the paw in assets/monkey.glb is the code paw × this (0 = build the paw in code instead)
  pawNew: true,              // new code-built paw (3 fingers + thumb with joints); false = the old fist from the model file
  pawFur: 0x6e3d22,          // back of the paw
  pawSkin: 0xd99a74,         // palm + fingers
  pawFingerSize: 1.0,        // finger length ×
  pawOpen: [0.18, 0.22],     // rad: finger bend at the 2 joints when the hand is open (relaxed)
  pawClosed: [1.45, 1.35],   // rad: finger bend when fully closed (Grip / Trigger)
  pawThumb: [0.7, 0.6],      // rad: extra thumb bend when closed
  pawSpeed: 40,              // how fast fingers follow the buttons (bigger = snappier, 20 felt laggy)    // monkey paws × this (1 = as made, too big in VR; 0.75 was a bit small)
  playerNeck: 0.03,        // m (model size): small neck between head and body; 0 = head right on the shoulders
  playerBlinkEvery: 4,     // s: the monkey blinks about this often (random, sometimes twice)
  playerHeadCut: 0.62,     // m (model height): head above this is hidden in first person so it never blocks your view
  playerBodyDrop: 0,       // m: move the body down (+) / up (-) under your eyes
  playerBodyTurn: 10,      // how fast the body turns to where you look (higher = snappier)
  playerArmStretch: 1.15,  // past full reach the arm may stretch only this much more (bigger = rubbery arms)
  playerHandPitch: 0.6,    // radians: Quest handles sit ~35° off your forearm; this tilts the paw so it lines up with your real forearm
  // --- The menu board (switch: features.menu). Its own block, NOT in featureValues: those are mixed into the movement settings. ---
  menu: { width: 0.95, height: 0.642, distance: 0.8, nearest: 0.15, wallGap: 0.18, below: 0.08, floorGap: 0.05,   // m: size of the board, how far in front of your eyes (further = make it bigger by the same share), how much under them; near a wall it comes closer and gets smaller (gap: the houses' painted columns stand 0.12 m out of the solid wall)
    handleDrop: 0.09, handleLength: 0.39, handleEasy: 0.06, handleReach: 0.2,   // m: the handle under the board; how near a ray / your hand must be to take it
    openTime: 0.16, throwFrom: 0.9, throwOver: 0.09, throwGain: 1.15, throwArm: 0.35,   // s it grows; m/s: faster = a throw, slower = it stays there; s your hand is measured over; m from your hand at most where it is measured
    weaponAhead: 0.52, weaponSide: 0.42, weaponBelow: 0.2, weaponOut: 0.45, weaponGap: 0.2,   // m from your eyes: where a pressed weapon appears (on the side of your main hand); rad it points outward; m free to a wall
    noSoundYet: ['cars'],                                               // volume groups that nothing plays in on the small test map: no slider there. The big city has them all (main.js)
    gravity: 9.81, spin: 1.6, spinMost: 7, lie: 0.03, lieTime: 0.25, goneTime: 0.28, fallMost: 1.5,   // how it falls, rad/s per m/s; s it lies there, s it shrinks, s it falls at most
    dropPush: 0.9, buzz: 0.25,
    beamWide: 0.8, beamThin: 0.005, beamTall: 320, beamFar: 450, beamFade: 16, beamGone: 5,   // your mark: m wide (at least this share of the way there), m tall, m it is drawn away at most; m from it where it starts to fade / is gone
    signUp: 0.1, signSize: 0.12 },                                                  // m/s: Y / B again drops it with this little push; how strong a press feels
  // Weapons from the menu (src/weapons/carry.js, inGame.js). How each one shoots and hits: src/weapons/specs.js
  weapons: { side: 0.4, down: 0.15, toYou: 0.2, outward: 0.45, floatTime: 25,       // m from the middle of the board: where a pressed weapon appears, rad it points away from the board; s it waits for you
    reach: 0.2, pointFar: 1.6, pointNear: 0.1, pickUp: 0.22, gunHalf: 0.2,   // m: how near a hand must be; pointing at it + Grip works too; from the ground
    throwFrom: 1.8, throwOver: 0.08, throwGain: 1.4, dartGain: 2.4, again: 3,   // m/s: a slower hand only drops it; s the hand is measured over; how much faster than your hand it flies (darts, stars, blades: more); s: Grip gives the next star
    gunTilt: 0, fistTilt: -Math.PI / 2, deskTilt: -0.5,                // rad: guns against your pointing line; blades and clubs against your fist; the same with mouse and keys
    fistLean: 0.3, holdIn: 22, kickTurn: 0.07, kickBack: 0.012, loadTurn: 0.35, loadDown: 0.03, squeeze: 0.16,   // weaponGrip: rad blades stand steeper than your real handle (halfway to the drawn fist); how fast the hand turns to the weapon; recoil: rad / m per kick; reloading: rad / m; rad the pointer bends on the trigger
    drop: { bounce: 0.28, bounceFrom: 0.6, grip: 0.55, roll: 1.6, tip: 0.03, still: 0.06, settle: 0.6, life: 60, most: 14, batAll: true, outSpeed: 2.5, spinMax: 25 },   // weaponDrop: how much speed a bump gives back (only harder ones than m/s), how much the ground holds, how fast rolling dies out, m = the lever that tips it over when it balances on an edge, m/s = lies still, s in the same place = lies still too, m/s it comes out of a wall you held it into, rad/s
    volume: 0.5, linger: 10 },                                         // loudness of all weapons; s the smoke is still drawn after the last one is gone
  // Test mirror in front of the spawn (?mirror=off in the link hides it). Picture only, you can pass through it.
  mirror: { on: true, x: 0, z: 1.7, width: 1.3, height: 1.7, size: 1024, far: 3 },

  // --- Sound (src/audio.js). Changes nothing about movement. ---
  audio: {
    volume: 0.8,            // master volume for everything, 0 = silent
    shotVolume: 0.9,        // web shot recording
    shotStart: 0.13,        // s: the recording starts with silence; play from here
    shotLength: 0.5,        // s: how much of it to play
    shotPitchSpread: 0.05,  // each shot a tiny bit higher or lower, so it never sounds copy-pasted
    wind: {                 // windReal.js: two sounds, soft air (slow) and the full rush (fast)
      from: 3, full: 26,      // m/s: silent below the first, fullest from the second
      loud: 0.5,              // loudness at full speed
      curve: 1.5,             // above 1 = stays calm at middle speed
      rushFrom: 0.15, rushFull: 0.8,   // where on the way from slow to fast the rush comes in and has taken over
      open: [500, 5200],      // Hz: how muffled when slow, how airy when fast
      gust: 0.12,             // slow, uneven swells (0 = perfectly steady)
      smooth: 0.15,           // s: how quickly the wind follows your speed
    },
    fx: { stick: 0.6, release: 0.3, pull: 0.7, drop: 0.25, tap: 0.25, slap: 0.45, landAir: 0.5, landTap: 0.8, jump: 0.55, respawn: 0.45 },  // loudness of each sound
    hits: {                 // bodies and things that hit the ground (src/weapons/hitPick.js)
      loud: { body: 1, floor: 0.4, limb: 0.6, drop: 0.6, tick: 0.45, blade: 0.85, tock: 0.6, grab: 0.7, web: 1, yank: 1, flyBy: 1, flyTo: 0.6 },   // loudness of each kind
      bladeLeast: 0.7, deepGap: 0.16, byFrom: 4, byFull: 11, byLead: 0.16,   // v98: share a slow stab has at least; s between two sounds of a blade that slides on inside; m/s a flying body is heard from, fully; s before it is beside you
      quiet: 0.35,            // a very slow touch still has this share of the full loudness
      hardFrom: 4.5, fullFall: 9, fullDrop: 7, fullStab: 9,   // m/s: from here on the hard thump; loudest fall, dropped thing, stab
      fallFor: 0.9, harder: 1.2, again: 0.6, partGap: 0.24, limbs: 2, limbAfter: [0.3, 0.48], limbSoft: 0.8,   // s without a touch = the fall is over; × the speed of the landing: a touch this fast is a new thump, soon after it / later (a body that only rolls on is not); s between two parts; parts after the body at most; s until an arm or leg follows by itself, how loud
      rattle: 4, rattleGap: 0.11, rattleFade: 0.62, rattleRest: 0.8,   // a thing that bounces: sounds at most, s between them, each one this much quieter, s of rest = a new fall
      tickGap: 0.06, grassLow: 1500, pitch: 0.04, most: 14,   // s between two bullet ticks; Hz: things on grass are muffled above; each one a little higher or lower; sounds at once
    },
    stickDelay: 0.09,       // s: the web sticks just after the shot
    slapFull: 3,            // m/s: a hand hit this fast is a full slap
    landFrom: 4,            // m/s falling: softer landings are silent
    landAirFrom: 7,         // m/s when you arrive: slower landings have only the tap, no air
    landLead: 0.95,         // s: the air starts this long before you touch the ground
    landGravity: 9.81,      // m/s²: how fast you speed up while falling, only to guess when you land
    landFull: 14,           // m/s falling: loudest landing
    ropeVolume: 0.45,       // rope creak when the web pulls hard
    cityVolume: 0.18,       // jungle-city background
  },

  // --- City map + lobby (map session). Map only: nothing above changes movement. ---
  // Style (user's pictures, 12-13): bright sunny cartoon JUNGLE city. Layout (12-15, map notes): a LONG island.
  city: {
    defaultMap: 'city',      // 'city' = lobby room + island city · 'arena' = the old movement test street. Link ?map=arena overrides
    seed: 7,                 // change → a different city with the same rules
    island: { halfLength: 470, halfWidth: 160, roundness: 3.2, beach: 42 },   // m: city area (rounded rectangle, long along x) + sand beach around it
    size: 1120,              // m: square that holds the island (chunks)
    chunkSize: 175,          // m: city is drawn in pieces this big; pieces beyond the fog are not drawn
    fogNear: 160,            // m: light blue haze in the distance (far blocks fade into the sky)
    fogFar: 460,
    // sunny day (city only; the arena keeps its sunset)
    skyTop: 0x2f86e0, skyHorizon: 0xcfeaff, fogColor: 0xd3e9f8,
    skyPicture: true,        // painted sky picture with clouds all around (false = plain gradient + 3D clouds)
    sunDir: [-0.7, 0.62, 0.18], sunColor: 0xfff2dc, sunIntensity: 1.9,   // sun to the WEST, at the end of the long avenues
    shadeSky: 0xbfdcff, shadeGround: 0x9a8f6a, ambientIntensity: 1.15,
    blockMin: 42, blockMax: 60,          // m: block size across the island
    blockAlong: [62, 90],                // m: block length along the island (long avenues)
    parkBand: 30,            // m: half width of the green park band down the middle (between the two main avenues)
    core: { x: 300, z: 0 },  // tall tower core at the EAST end; heights go down toward the west and the water
    midriseRadius: 560,      // m from the core
    streetMin: 12, streetMax: 16,        // m: normal street width range
    mainStreet: 22,          // m: main avenues (two long ones along the park band + one across at x = 0)
    sidewalk: 3.5,           // m
    alley: 5, alleyChance: 0.35,         // gaps between buildings (rope bridges cross them)
    downtownRadius: 190,     // m from the core: tall glass towers
    heights: { downtown: [42, 80], midrise: [18, 34], low: [10, 18] },
    tower: { height: 175, spire: 28 },   // giant landmark at the end of the park band, seen from everywhere
    lagoon: { x: -120 },     // lagoon park (open water) in the park band
    islet: { x: -170, r: 24, gap: 55 },  // sand islet off the south shore
    docks: [-330, -150, 120],            // x of the wooden piers on the north shore
    spawnBlock: { x: -40, z: 80 },       // the arrival rooftop is the block nearest this point
    spawnRoofHeight: 24,     // m
    jungle: {
      roofTreeChance: 0.35,  // big tree on a roof
      roofGardenChance: 0.4, // grass + bushes on a roof
      vineChance: 0.5,       // vines hanging down a street wall
      ropeBridgeChance: 0.55,// plank rope bridge over an alley (both roofs made the same height)
      streetRopes: 70,       // vines strung across streets
      tireChance: 0.45,      // ...with tire swings hanging from them
    },
    // landmarks from the user's target picture (2026-12-16): basic shapes now, real Blender art later
    landmarks: {
      monorail: { grow: 12, height: 18, width: 5, pillarEvery: 32, trains: 2, cars: 4, speed: 16 },   // loop just outside the city edge; m, m/s
      seaWall: { offset: 5, height: 3.2, gapEvery: 96, gapWidth: 8, gaps: [[-310, 175, 22], [-498, 18, 16]] },   // gaps: [x, z, radius] (airfield road, lighthouse)
      stadium: { x: 170, z: 105 }, stadiumHeight: 14,
      fair: { x: -300 }, wheel: { radius: 17, hub: 20, cabins: 12 },   // fair in the park band, Ferris wheel facing the avenues
      site: { x: 60, z: -100, floors: 7, craneAbove: 20, jib: 38, hookDrop: 18 },   // building site with a tower crane
      airfield: { x0: -440, x1: -250, depth: 80 },   // small airfield on new land off the south-west shore
      cliffs: { grow: 30, fromX: 380, height: 16, fallHalf: 7 },   // rocks along the east tip + a waterfall
      roofToys: { helipads: 10, trampolines: 18, monkeyBars: 16 },
    },
    // Blender art (2026-12-16 sample): a .glb drawn over the SAME collision boxes. rect = [x0, z0, x1, z1] for
    // seed 7 (arrival block + half of the streets around it). Link ?art=0 shows the old code-drawn look.
    art: [
      { name: 'arrival', file: 'assets/city/arrival_block.glb', rect: [-103.15, 41, 0, 105.88], spawnRoof: true,
        ao: { Block_Buildings: 'assets/city/arrival_buildings_ao.jpg', Block_Street: 'assets/city/arrival_street_ao.jpg', Block_Props: 'assets/city/arrival_props_ao.jpg' } },
    ],
    wind: {                  // windReal.js, the wind in your ears: soft air (slow) and the full rush (fast)
      from: 3, full: 26,     // m/s: silent below the first, fullest from the second
      loud: 0.5,             // loudness at full speed (change only this one to make it quieter / louder)
      curve: 1.5,            // above 1 = stays calm at middle speed
      rushFrom: 0.15, rushFull: 0.8,   // where on the way from slow to fast the rush comes in and has taken over
      open: [500, 5200],     // Hz: how muffled when slow, how airy when fast
      gust: 0.12,            // slow, uneven swells (0 = perfectly steady)
      smooth: 0.15,          // s: how quickly the wind follows your speed
    },
    detailDist: 140,         // m: small details (fence bars, AC units, bins, hydrants) are drawn only this close
    lobby: { x: 0, z: 900, width: 44, depth: 56, height: 15, mirror: true },   // the monkey clubhouse: separate room, far from the city · mirror: false = no mirror (saves a render)
    // desktop FLY mode to look at the map (key M, or ?fly in the link): no physics while flying
    fly: { speed: 25, fastMultiplier: 3, minSpeed: 3, maxSpeed: 150, smoothing: 0.15 },   // m/s; smoothing = s to reach full speed
  },
};

// ?mode=v27 in the link = pure v27 movement (every new feature off). Permanent; see v27Mode above.
if (typeof location !== 'undefined' && /[?&]mode=v27(?![\w-])/.test(location.search || '')) CONFIG.v27Mode = true;
if (typeof location !== 'undefined' && /[?&]hands=old(?![\w-])/.test(location.search || '')) CONFIG.playerModel = false;
if (CONFIG.v27Mode) CONFIG.playerModel = CONFIG.mirror.on = false;   // v79: the comparison mode looks as it did
if (typeof location !== 'undefined' && /[?&]mirror=off(?![\w-])/.test(location.search || '')) CONFIG.mirror.on = false;
