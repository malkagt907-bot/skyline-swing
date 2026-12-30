# Placement problems by module

Made by "node tools/checkIsland.mjs --md src/island/PLACEMENT.md" on 2026-12-19 19:09 UTC. Do not edit; "node tools/checkIsland.mjs yourmodule --all" gives a fresh, full list.
Positions are x, y, z in metres (north = -z). 932 errors, 62 warnings.

## all
- warn solids 20216 solids in total; many more than needed makes the game physics slow
- warn triangles (-35, 25, 90) view "start roof" draws 833k triangles (limit 450k)
- warn triangles (0, 2, 41) view "avenue south" draws 732k triangles (limit 450k)
- warn triangles (0, 20, -41) view "avenue north" draws 750k triangles (limit 450k)
- warn triangles (165, 10, 48) view "stadium" draws 585k triangles (limit 450k)
- warn triangles (265, 2, 25) view "plaza" draws 679k triangles (limit 450k)
- warn triangles (320, 60, 41) view "giant tower" draws 704k triangles (limit 450k)
- warn triangles (-110, 2, 20) view "lagoon" draws 924k triangles (limit 450k)
- warn triangles (-270, 2, 20) view "fair" draws 884k triangles (limit 450k)
- warn triangles (-470, 2, 20) view "west beach" draws 781k triangles (limit 450k)
- warn triangles (-90, 1, -200) view "docks" draws 812k triangles (limit 450k)
- warn triangles (223, 40, -100) view "downtown" draws 687k triangles (limit 450k)
- warn triangles (-282, 8, 80) view "west streets" draws 866k triangles (limit 450k)
- triangles: 2 more not listed

## arrival
- warn triangles (-64, 0, 64) map cell has 140k near triangles (limit 45k): arrival 70k, buildings 19k, roads 19k, props 17k, park 15k

## buildings
- **error** floating (-394.7, 5.4, 116) buildings 2.6x0.2x0.2 m touches nothing that stands on the ground (bottom y 5.3)
- **error** floating (-389, 5.4, 116) buildings 2.6x0.2x0.2 m touches nothing that stands on the ground (bottom y 5.3)
- **error** floating (-383.3, 5.4, 116) buildings 2.6x0.2x0.2 m touches nothing that stands on the ground (bottom y 5.3)
- **error** floating (-391.8, 8.6, 116) buildings 2.6x0.2x0.2 m touches nothing that stands on the ground (bottom y 8.5)
- **error** floating (-386.1, 8.6, 116) buildings 2.6x0.2x0.2 m touches nothing that stands on the ground (bottom y 8.5)
- **error** floating (-394.7, 11.8, 116) buildings 2.6x0.2x0.2 m touches nothing that stands on the ground (bottom y 11.7)
- **error** floating (-389, 11.8, 116) buildings 2.6x0.2x0.2 m touches nothing that stands on the ground (bottom y 11.7)
- **error** floating (-383.3, 11.8, 116) buildings 2.6x0.2x0.2 m touches nothing that stands on the ground (bottom y 11.7)
- **error** floating (-391.8, 15, 116) buildings 2.6x0.2x0.2 m touches nothing that stands on the ground (bottom y 14.9)
- **error** floating (-386.1, 15, 116) buildings 2.6x0.2x0.2 m touches nothing that stands on the ground (bottom y 14.9)
- **error** floating (-380.4, 15, 116) buildings 2.6x0.2x0.2 m touches nothing that stands on the ground (bottom y 14.9)
- **error** floating (-221, 8.5, -51) buildings 3x0.2x0.2 m touches nothing that stands on the ground (bottom y 8.4)
- **error** roof (278.5, 62, 135.5) w.roof() with bad size
- warn buildings (-266.8, 17.2, -137.2) lot 39 (cottage) registers no w.roof()
- warn buildings (-249.1, 17.2, -137.2) lot 40 (cottage) registers no w.roof()
- warn buildings (-248.7, 14, 137.3) lot 54 (cottage) registers no w.roof()
- warn hanging (-394.2, 17.3, 51.4) vine hangs in the air: no wall behind it
- warn hanging (-170.8, 23.7, -51.4) vine hangs in the air: no wall behind it
- warn hanging (-169.3, 23.7, -51.4) vine hangs in the air: no wall behind it
- warn hanging (-11.9, 10.9, 51.4) vine hangs in the air: no wall behind it
- warn triangles (-192, 0, 192) map cell has 58k near triangles (limit 45k): buildings 24k, west 12k, props 11k, coast 6k, roads 3k
- warn triangles (-64, 0, 192) map cell has 48k near triangles (limit 45k): buildings 26k, props 11k, coast 7k, roads 3k, monorail 1k
- warn triangles (-64, 0, -192) map cell has 60k near triangles (limit 45k): buildings 29k, props 14k, docks 9k, roads 4k, coast 3k
- warn triangles (-192, 0, -192) map cell has 48k near triangles (limit 45k): buildings 21k, props 15k, coast 6k, roads 3k, docks 2k
- warn triangles (-320, 0, -64) map cell has 80k near triangles (limit 45k): buildings 29k, props 20k, roads 18k, fair 11k, traffic 3k
- warn triangles (-192, 0, -64) map cell has 118k near triangles (limit 45k): buildings 42k, props 39k, roads 19k, fair 9k, park 7k
- warn triangles (-64, 0, -64) map cell has 118k near triangles (limit 45k): buildings 54k, props 30k, roads 20k, park 12k, traffic 2k
- warn triangles (-320, 0, 64) map cell has 83k near triangles (limit 45k): buildings 26k, props 22k, roads 21k, fair 12k, traffic 2k
- warn triangles (-192, 0, 64) map cell has 105k near triangles (limit 45k): buildings 41k, props 26k, roads 19k, fair 11k, park 7k
- floating: 205 more not listed

## coast
- **error** floating (-340.4, 1.4, -177.4) coast/palm 0.6x2.9x0.7 m touches nothing that stands on the ground (bottom y -0.1)
- **error** floating (-318.4, 1.5, -183.3) coast/palm 0.6x3.2x0.8 m touches nothing that stands on the ground (bottom y -0.1)
- **error** floating (-288.6, 0.8, -180.6) coast/palm_small 0.4x1.7x0.5 m touches nothing that stands on the ground (bottom y -0.1)
- **error** floating (-423.1, 1.8, -138.1) coast/tree_a 0.8x3.8x0.8 m touches nothing that stands on the ground (bottom y -0.1)
- **error** floating (-386.8, 1.9, -160.7) coast/palm 1x3.9x1 m touches nothing that stands on the ground (bottom y -0.1)
- **error** floating (-276.5, 1.5, -180.5) coast/tree_a 0.7x3.1x0.7 m touches nothing that stands on the ground (bottom y -0.1)
- **error** floating (-409.1, 1.8, -148) coast/palm 0.9x3.6x0.7 m touches nothing that stands on the ground (bottom y -0.1)
- **error** floating (-328, 1.6, -180.8) coast/palm 0.8x3.4x0.9 m touches nothing that stands on the ground (bottom y -0.1)
- **error** floating (-432.4, 1.9, -128.4) coast/tree_a 0.8x3.9x0.8 m touches nothing that stands on the ground (bottom y -0.1)
- **error** floating (-349.1, 1.8, -173.9) coast/palm 1x3.8x1 m touches nothing that stands on the ground (bottom y -0.1)
- **error** floating (-305.5, 1.6, -183.3) coast/palm 0.9x3.4x0.9 m touches nothing that stands on the ground (bottom y -0.1)
- **error** floating (-400.2, 0.8, -157.1) coast/palm_small 0.5x1.7x0.6 m touches nothing that stands on the ground (bottom y -0.1)
- **error** landmark (478, 16, 0) Cliffs height: is 24.2 m, plan says 16 m
- **error** overlap (-225.1, -0.5, 202.9) coast/airfield 19x5.3x1.5 m is 0.7 m inside west 187.4x0.7x78.1 m
- **error** overlap (-243.5, -0.5, 202.9) coast/airfield 19x5.3x1.5 m is 0.7 m inside west 187.4x0.7x78.1 m
- **error** overlap (-262.5, -0.5, 202.9) coast/airfield 19x5.3x1.5 m is 0.7 m inside west 187.4x0.7x78.1 m
- **error** overlap (-281.5, -0.5, 202.9) coast/airfield 19x5.3x1.5 m is 0.7 m inside west 187.4x0.7x78.1 m
- **error** overlap (-338.5, -0.5, 202.9) coast/airfield 19x5.3x1.5 m is 0.7 m inside west 187.4x0.7x78.1 m
- **error** overlap (-357.5, -0.5, 202.9) coast/airfield 19x5.3x1.5 m is 0.7 m inside west 187.4x0.7x78.1 m
- **error** overlap (-376.5, -0.5, 202.9) coast/airfield 19x5.3x1.5 m is 0.7 m inside west 187.4x0.7x78.1 m
- **error** overlap (-394.8, -0.5, 202.9) coast/airfield 19x5.3x1.5 m is 0.7 m inside west 187.4x0.7x78.1 m
- warn hanging (508.4, 15.6, -13) vine hangs in the air: no wall behind it
- warn hanging (508.8, 14.6, 13) vine hangs in the air: no wall behind it
- warn hanging (504, 11.9, -32) vine hangs in the air: no wall behind it
- warn hanging (504, 10.7, 31) vine hangs in the air: no wall behind it
- warn triangles (448, 0, -64) map cell has 46k near triangles (limit 45k): coast 27k, roads 9k, towers 8k, monorail 1k, props 1k
- warn triangles (-320, 0, -192) map cell has 53k near triangles (limit 45k): coast 32k, docks 6k, roads 6k, buildings 5k, props 3k
- floating: 315 more not listed

## docks
- warn landmark (-260, 0, -203.2) Dock -260: centre is 16.8 m away from the plan (-260, -220)
- warn landmark (-90, 0, -203.2) Dock -90: centre is 16.8 m away from the plan (-90, -220)
- warn landmark (80, 0, -203.2) Dock 80: centre is 16.8 m away from the plan (80, -220)
- warn overlap (89.2, 0, -168.9) docks/kiosk 2.5x2.7x3.2 m is 0.6 m inside monorail 3x3.2x3 m
- warn overlap (-269.2, 0, -168.9) docks/kiosk 2.5x2.7x3.2 m is 0.6 m inside monorail 3x3.2x3 m

## lobby
- warn triangles (64, 0, 960) map cell has 106k near triangles (limit 45k): lobby 106k

## monorail
- **error** floating (-479.3, 21.9, -19.2) monorail 0.4x1.7x5.5 m touches nothing that stands on the ground (bottom y 21)
- **error** floating (-478.7, 23.3, -19.2) monorail 0.7x1.4x5.5 m touches nothing that stands on the ground (bottom y 22.5)
- **error** floating (-477.9, 24.3, -19.2) monorail 0.9x1.2x5.5 m touches nothing that stands on the ground (bottom y 23.8)
- **error** floating (-476.9, 25.2, -19.2) monorail 1.1x0.9x5.5 m touches nothing that stands on the ground (bottom y 24.7)
- **error** floating (-475.7, 25.7, -19.2) monorail 1.3x0.6x5.5 m touches nothing that stands on the ground (bottom y 25.4)
- **error** floating (-474.4, 26, -19.2) monorail 1.3x0.3x5.5 m touches nothing that stands on the ground (bottom y 25.9)
- **error** floating (-473.1, 26, -19.2) monorail 1.3x0.3x5.5 m touches nothing that stands on the ground (bottom y 25.9)
- **error** floating (-471.8, 25.7, -19.2) monorail 1.3x0.6x5.5 m touches nothing that stands on the ground (bottom y 25.4)
- **error** floating (-470.6, 25.2, -19.2) monorail 1.1x0.9x5.5 m touches nothing that stands on the ground (bottom y 24.7)
- **error** floating (-469.6, 24.3, -19.2) monorail 0.9x1.2x5.5 m touches nothing that stands on the ground (bottom y 23.8)
- **error** floating (-468.7, 23.3, -19.2) monorail 0.7x1.4x5.5 m touches nothing that stands on the ground (bottom y 22.5)
- **error** floating (-468.2, 21.9, -19.2) monorail 0.4x1.7x5.5 m touches nothing that stands on the ground (bottom y 21)
- **error** wrong area (-439.9, 11.8, 0) monorail 0.6x0.9x5 m stands outside the area of "monorail" (zone here: park)
- **error** wrong area (-439.3, 11.4, 0) monorail 0.6x0.9x5 m stands outside the area of "monorail" (zone here: park)
- **error** wrong area (-438.6, 11, 0) monorail 0.6x0.9x5 m stands outside the area of "monorail" (zone here: park)
- **error** wrong area (-438, 10.6, 0) monorail 0.6x0.9x5 m stands outside the area of "monorail" (zone here: park)
- **error** wrong area (-437.4, 10.2, 0) monorail 0.6x0.9x5 m stands outside the area of "monorail" (zone here: park)
- **error** wrong area (-436.8, 9.8, 0) monorail 0.6x0.9x5 m stands outside the area of "monorail" (zone here: park)
- **error** wrong area (-436.1, 9.4, 0) monorail 0.6x0.9x5 m stands outside the area of "monorail" (zone here: park)
- **error** wrong area (-435.5, 9, 0) monorail 0.6x0.9x5 m stands outside the area of "monorail" (zone here: park)
- **error** wrong area (-434.9, 8.7, 0) monorail 0.6x0.9x5 m stands outside the area of "monorail" (zone here: park)
- **error** wrong area (-434.3, 8.3, 0) monorail 0.6x0.9x5 m stands outside the area of "monorail" (zone here: park)
- **error** wrong area (-433.6, 7.9, 0) monorail 0.6x0.9x5 m stands outside the area of "monorail" (zone here: park)
- **error** wrong area (-433, 7.5, 0) monorail 0.6x0.9x5 m stands outside the area of "monorail" (zone here: park)
- floating: 94 more not listed
- wrong area: 55 more not listed

## props
- **error** floating (-322.6, 2.8, 98.9) props/alley_tires 1.1x1.1x0.4 m touches nothing that stands on the ground (bottom y 2.2)
- **error** floating (-33.6, 2.8, -82.7) props/alley_tires 0.4x1.1x1.1 m touches nothing that stands on the ground (bottom y 2.2)
- **error** floating (-331.8, 2.8, 84.3) props/alley_tires 0.4x1.1x1.1 m touches nothing that stands on the ground (bottom y 2.2)
- **error** floating (-383, 2.8, -82.7) props/alley_tires 0.4x1.1x1.1 m touches nothing that stands on the ground (bottom y 2.2)
- **error** floating (-147.1, 2.8, 62.4) props/alley_tires 1.1x1.1x0.4 m touches nothing that stands on the ground (bottom y 2.2)
- **error** floating (-240.3, 2.8, 66.5) props/alley_tires 1.1x1.1x0.4 m touches nothing that stands on the ground (bottom y 2.2)
- **error** floating (-324.9, 2.8, -72.6) props/alley_tires 1.1x1.1x0.4 m touches nothing that stands on the ground (bottom y 2.2)
- **error** floating (-102, 21.2, -137.2) rope_bridge_long floats 21.2 m above what is under it
- **error** floating (-282, 14.9, 137.3) rope_bridge_long floats 14.9 m above what is under it
- **error** floating (-192, 34.1, -137.2) rope_bridge_long floats 34.1 m above what is under it
- **error** floating (-282, 11.6, 54.3) rope_bridge_long floats 11.6 m above what is under it
- **error** floating (-192, 24, -69.9) rope_bridge_long floats 24 m above what is under it
- **error** inside (-296.7, 11, 86) ladder stands inside buildings 15.4x14x29 m (top y 14)
- **error** inside (-32.1, 33.4, -86) ladder stands inside buildings 13.8x36.4x29 m (top y 36.4)
- **error** inside (-149.5, 20.6, 134.2) ladder stands inside buildings 16.6x23.6x10.5 m (top y 23.6)
- **error** inside (-149.1, 27, -95.7) ladder stands inside buildings 20.3x30x19.5 m (top y 30)
- **error** inside (-115.3, 27, -81) ladder stands inside buildings 19.6x30x29 m (top y 30)
- **error** inside (-143.9, 20.6, 68.6) ladder stands inside buildings 16.4x23.6x19.5 m (top y 23.6)
- **error** inside (-114.3, 20.6, 86) ladder stands inside buildings 10.5x23.6x26.3 m (top y 23.6)
- **error** inside (-157.3, 20.6, 86) ladder stands inside buildings 19.6x23.6x29 m (top y 23.6)
- **error** inside (-15.9, 27, -81) ladder stands inside buildings 13.1x30x29 m (top y 30)
- **error** inside (-275, 11.7, 54.3) ladder stands inside buildings 17.4x14x29 m (top y 14)
- **error** inside (-199, 24.1, -69.9) ladder stands inside buildings 14.2x26.8x25.6 m (top y 26.8)
- **error** inside (-185, 24.5, 134.2) ladder stands inside buildings 18.9x26.8x16.5 m (top y 26.8)
- **error** over the edge (377.3, 14.8, -81) ladder hangs over the roof edge (2 of 4 corners without roof)
- **error** over the edge (-296.7, 11, 86) ladder hangs over the roof edge (2 of 4 corners without roof)
- **error** over the edge (342.9, 18, -81) ladder hangs over the roof edge (2 of 4 corners without roof)
- **error** over the edge (-32.1, 33.4, -86) ladder hangs over the roof edge (2 of 4 corners without roof)
- **error** over the edge (357.2, 18, 100.5) ladder hangs over the roof edge (2 of 4 corners without roof)
- **error** over the edge (278.7, 18, 86) ladder hangs over the roof edge (2 of 4 corners without roof)
- **error** over the edge (282.1, 18, -86) ladder hangs over the roof edge (2 of 4 corners without roof)
- **error** over the edge (-149.5, 20.6, 134.2) ladder hangs over the roof edge (2 of 4 corners without roof)
- **error** over the edge (-149.1, 27, -95.7) ladder hangs over the roof edge (2 of 4 corners without roof)
- **error** over the edge (-115.3, 27, -81) ladder hangs over the roof edge (2 of 4 corners without roof)
- **error** over the edge (168.8, 18, -81) ladder hangs over the roof edge (2 of 4 corners without roof)
- **error** over the edge (-143.9, 20.6, 68.6) ladder hangs over the roof edge (2 of 4 corners without roof)
- floating: 41 more not listed
- over the edge: 21 more not listed

## roads
- warn swing corridor (7.4, 7.9, -6.1) roads/palm 2.9x0.3x2.9 m (y 7.9-8.1) is within 8 m of the centre of avenue x=0 (low, fine if it is only a lamp arm)
- warn triangles (-448, 0, -64) map cell has 50k near triangles (limit 45k): roads 21k, coast 11k, buildings 9k, props 6k, monorail 2k
- warn triangles (64, 0, -64) map cell has 48k near triangles (limit 45k): roads 28k, site 14k, towers 3k, props 2k, traffic 1k
- warn triangles (192, 0, -64) map cell has 57k near triangles (limit 45k): roads 22k, towers 13k, props 13k, plaza 7k, traffic 1k
- warn triangles (64, 0, 64) map cell has 63k near triangles (limit 45k): roads 29k, props 13k, towers 13k, stadium 5k, traffic 2k

## site
- **error** floating (34, 5, -52.4) site 8.8x1.5x0.4 m touches nothing that stands on the ground (bottom y 4.3)
- **error** floating (63, 28.3, -90) site 4.4x0.9x1.3 m touches nothing that stands on the ground (bottom y 27.9)
- warn landmark (55.4, 0, -83.4) Construction site: solids are 88.5 x 62.5 m, plan says 65 x 50
- warn landmark (55.4, 0, -83.4) Construction site: centre is 8 m away from the plan (60, -90)

## stadium
- **error** floating (121, 18.1, 95) stadium 1x5.5x11.8 m touches nothing that stands on the ground (bottom y 15.4)
- **error** floating (209, 18.1, 95) stadium 1x5.5x11.8 m touches nothing that stands on the ground (bottom y 15.4)
- **error** floating (117.4, 0.6, 119.5) palm floats 0.5 m above what is under it
- **error** floating (126.4, 0.6, 126.6) fern floats 0.5 m above what is under it
- **error** floating (117.6, 0.6, 71) palm floats 0.5 m above what is under it
- **error** floating (117.4, 0.6, 75.5) tree_blossom floats 0.5 m above what is under it
- **error** floating (123.4, 0.6, 65.9) fern floats 0.5 m above what is under it
- **error** floating (212.6, 0.6, 119.5) palm floats 0.5 m above what is under it
- **error** floating (203.6, 0.6, 126.6) fern floats 0.5 m above what is under it
- **error** floating (212.4, 0.6, 71) palm floats 0.5 m above what is under it
- **error** floating (212.6, 0.6, 75.5) tree_blossom floats 0.5 m above what is under it
- **error** floating (206.6, 0.6, 65.9) fern floats 0.5 m above what is under it
- **error** landmark (165, 14, 95) Stadium height: is 26.8 m, plan says 14 m
- warn landmark (165, 0, 90.4) Stadium: solids are 101.4 x 74.1 m, plan says 100 x 65
- warn landmark (165, 0, 90.4) Stadium: centre is 4.6 m away from the plan (165, 95)
- warn triangles (192, 0, 64) map cell has 62k near triangles (limit 45k): stadium 31k, roads 17k, plaza 7k, towers 3k, traffic 2k

## towers
- **error** buildings (61.6, 17.2, 100.5) lot 129 is 17.2 m high, zone range is 36-60 (lot plan 49.2)
- **error** buildings (18.6, 17.2, 137.3) lot 132 is 17.2 m high, zone range is 36-60 (lot plan 39.6)
- **error** buildings (64.6, 17.2, 137.3) lot 135 is 17.2 m high, zone range is 36-60 (lot plan 46)
- **error** buildings (78, 25, 137.3) lot 136 is 25 m high, zone range is 36-60 (lot plan 39.6)
- **error** buildings (134.6, 14, -66.5) lot 139 is 14 m high, zone range is 36-60 (lot plan 58.8)
- **error** buildings (176.1, 20.4, -137.2) lot 155 is 20.4 m high, zone range is 36-60 (lot plan 55.6)
- **error** buildings (239.5, 20.4, -66.5) lot 164 is 20.4 m high, zone range is 60-84 (lot plan 71.6)
- **error** buildings (304.9, 17.2, -100.5) lot 173 is 17.2 m high, zone range is 60-84 (lot plan 68.4)
- **error** buildings (262.1, 20.4, -137.2) lot 176 is 20.4 m high, zone range is 60-84 (lot plan 65.2)
- **error** buildings (236.8, 20.4, 100.5) lot 184 is 20.4 m high, zone range is 60-84 (lot plan 71.6)
- **error** buildings (291.4, 14, 100.5) lot 188 is 14 m high, zone range is 60-84 (lot plan 81.2)
- **error** buildings (279.5, 36.4, 137.3) lot 193 is 36.4 m high, zone range is 60-84 (lot plan 62)
- **error** floating (379.8, 71, 19.8) towers 1.3x9.9x1.3 m touches nothing that stands on the ground (bottom y 66)
- **error** floating (379.8, 76.4, 19.8) towers 1.2x0.9x1.2 m touches nothing that stands on the ground (bottom y 75.9)
- **error** floating (379.8, 77.3, 19.8) towers 0.4x0.9x0.5 m touches nothing that stands on the ground (bottom y 76.8)
- **error** floating (340.2, 71, 19.8) towers 1.3x9.9x1.3 m touches nothing that stands on the ground (bottom y 66)
- **error** floating (340.2, 76.4, 19.8) towers 1.2x0.9x1.2 m touches nothing that stands on the ground (bottom y 75.9)
- **error** floating (340.2, 77.3, 19.8) towers 0.4x0.9x0.5 m touches nothing that stands on the ground (bottom y 76.8)
- **error** floating (379.8, 71, -19.8) towers 1.3x9.9x1.3 m touches nothing that stands on the ground (bottom y 66)
- **error** floating (379.8, 76.4, -19.8) towers 1.2x0.9x1.1 m touches nothing that stands on the ground (bottom y 75.9)
- **error** floating (379.8, 77.3, -19.8) towers 0.4x0.9x0.4 m touches nothing that stands on the ground (bottom y 76.8)
- **error** floating (340.2, 71, -19.8) towers 1.3x9.9x1.3 m touches nothing that stands on the ground (bottom y 66)
- **error** floating (340.2, 76.4, -19.8) towers 1.2x0.9x1.1 m touches nothing that stands on the ground (bottom y 75.9)
- **error** floating (340.2, 77.3, -19.8) towers 0.4x0.9x0.4 m touches nothing that stands on the ground (bottom y 76.8)
- warn roof (77.5, 42.8, 100.5) w.roof() at y 42.8 has no solid at that height under its middle
- warn roof (77.5, 52.4, 100.5) w.roof() at y 52.4 has no solid at that height under its middle
- warn roof (181.4, 36.4, -100.5) w.roof() at y 36.4 has no solid at that height under its middle
- warn roof (181.4, 42.8, -100.5) w.roof() at y 42.8 has no solid at that height under its middle
- warn triangles (320, 0, -64) map cell has 69k near triangles (limit 45k): towers 36k, roads 13k, plaza 10k, props 9k, traffic 3k
- warn triangles (320, 0, 64) map cell has 85k near triangles (limit 45k): towers 41k, plaza 22k, roads 13k, props 8k, traffic 1k
- buildings: 3 more not listed
- floating: 15 more not listed

## west
- **error** floating (-509.5, 0.2, 27) west 2.2x2.1x1.9 m touches nothing that stands on the ground (bottom y -0.9)
- **error** floating (-487.1, 1.7, 34.9) west/palm 0.9x3.6x1 m touches nothing that stands on the ground (bottom y -0.1)
- **error** floating (-506.1, 1.6, -9.9) west/palm 0.9x3.4x0.9 m touches nothing that stands on the ground (bottom y -0.1)
- **error** floating (-487.2, 1.1, 54.8) west/umbrella_beach 0.2x2.1x0.2 m touches nothing that stands on the ground (bottom y 0)
- **error** floating (-488, 0.2, 53.9) west/sunbed 1.6x0.4x1.1 m touches nothing that stands on the ground (bottom y 0)
- **error** floating (-487.3, 0.2, 56) west/sunbed 1.6x0.4x1.1 m touches nothing that stands on the ground (bottom y 0)
- **error** floating (-485, 1.1, 65.9) west/umbrella_beach 0.2x2.1x0.2 m touches nothing that stands on the ground (bottom y 0)
- **error** floating (-485.8, 0.2, 65) west/sunbed 1.6x0.4x1.2 m touches nothing that stands on the ground (bottom y 0)
- **error** floating (-485.1, 0.2, 67.1) west/sunbed 1.6x0.4x1.2 m touches nothing that stands on the ground (bottom y 0)
- **error** floating (-476.6, 1.1, 80.5) west/umbrella_beach 0.2x2.1x0.2 m touches nothing that stands on the ground (bottom y 0)
- **error** floating (-477.5, 0.2, 79.7) west/sunbed 1.6x0.4x1.3 m touches nothing that stands on the ground (bottom y 0)
- **error** floating (-476.5, 0.2, 81.7) west/sunbed 1.6x0.4x1.3 m touches nothing that stands on the ground (bottom y 0)
- **error** in the sea (-512.5, -1.7, 12) west 1.7x1.9x1.4 m stands in the sea
- **error** in the sea (-516, -1.1, 20) west 3.4x3.1x2.9 m stands in the sea
- **error** in the sea (-519, -1.5, 6) west 2.1x2.3x1.8 m stands in the sea
- **error** in the sea (-514, -1.2, -9) west 2.9x2.7x2.5 m stands in the sea
- **error** in the sea (-523, -1.1, 28) west 3.9x3.1x3.4 m stands in the sea
- **error** overlap (-461.9, 3.5, 81.3) west 1.7x0.6x1.7 m is 0.6 m inside coast/tree_a 4.3x1.4x4.6 m
- **error** overlap (-461.9, 3.5, 84.3) west 1.7x0.6x1.7 m is 0.6 m inside coast/tree_a 4.3x1.4x4.6 m
- warn overlap (-310, -0.5, 241.7) west 187.4x0.7x78.1 m is 0.5 m inside coast/airfield 190x5x80 m
- warn triangles (-448, 0, 64) map cell has 79k near triangles (limit 45k): west 27k, roads 19k, coast 15k, buildings 8k, props 6k
- floating: 31 more not listed

## Measured
- Giant tower: centre (357.9, 0), 55.6 x 51.5 m, top 201 m
- Fountain plaza: centre (265, 0), 66.4 x 62.9 m, top 7.2 m
- Stadium: centre (165, 90.4), 101.4 x 74.1 m, top 26.8 m
- Construction site: centre (55.4, -83.4), 88.5 x 62.5 m, top 28.8 m
- Construction floors at y = 3.6, 7, 10.4, 13.8, 17.2, 20.6, 24
- Crane: top 44.7 m (roof 24), arm solids span 50.7 m
- Arrival roof: centre (-35, 90), 48.8 x 38.8 m, top 24.3 m
- Lagoon: centre (-110.2, 0), 107.9 x 59.4 m, top 8.8 m
- Fair: centre (-270.3, 0), 108.1 x 59.4 m, top 19.7 m
- Ferris wheel top 33.7 m
- Lighthouse: centre (-491.3, 9.6), 3 x 4.9 m, top 23 m
- Airfield pad: centre (-310, 242), 190 x 80 m, top 0.2 m
- Dock -260: centre (-260, -203.2), 20 x 83.5 m, top 0.9 m
- Dock -90: centre (-90, -203.2), 20 x 83.5 m, top 0.9 m
- Dock 80: centre (80, -203.2), 20 x 83.5 m, top 0.9 m
- Boats: 2 fishing, 2 speed, 2 yacht
- Sand islet: centre (-135.2, 265), 36.4 x 32.2 m, top 10.2 m
- East cliffs: centre (493, 0.3), 49.6 x 94.2 m, top 24.2 m
- Monorail deck top y 17 to 19.5, 896 solids
- Buildings 217 of 217 lots; heights low 7.6-23.2, mid 14-36.4, high 14-63, downtown 14-89.3; COMING SOON lots 16, sign faces 64
- Sight line start roof to giant tower: y 60 hidden by towers 13.2x19.2x9.8 m, y 90 hidden by towers 13.2x19.2x9.8 m, y 120 free, y 150 free, y 170 free
