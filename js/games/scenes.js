// The paintings for the hidden-hiragana game and their hiding spots.
// Coordinates are in a 1600×1000 picture (the game scales them to the screen).
// kind 'sign': written on something blank (lantern, sign, banner, sail…), easy to spot.
// kind 'blend': painted into the scene (clouds, water, rocks…) in a matching colour, harder.
// ink: colour of the character; s: size; r: tilt in degrees; o: opacity.
export const SCENES = [
  { id: 'fuji', name: 'Fuji and the waves', img: 'img/paintings/fuji.webp', spots: [
    { x: 315, y: 548, s: 58, kind: 'sign', ink: '#3b2a1a' },                 // hanging sign
    { x: 187, y: 610, s: 44, kind: 'sign', ink: '#b3402f' },                 // lantern left
    { x: 440, y: 613, s: 44, kind: 'sign', ink: '#b3402f' },                 // lantern right
    { x: 1152, y: 612, s: 88, kind: 'sign', ink: '#2b3a67' },                // big sail
    { x: 828, y: 580, s: 46, kind: 'sign', ink: '#2b3a67' },                 // left sail
    { x: 1440, y: 574, s: 40, kind: 'sign', ink: '#2b3a67' },                // right sail
    { x: 1460, y: 150, s: 52, kind: 'sign', ink: '#9b3a2e' },                // cartouche
    { x: 470, y: 352, s: 44, kind: 'blend', ink: '#c9876a', r: -8, o: 0.85 }, // cloud left
    { x: 1500, y: 330, s: 44, kind: 'blend', ink: '#cf8f6c', r: 6, o: 0.85 }, // cloud right
    { x: 1270, y: 450, s: 50, kind: 'blend', ink: '#22406f', r: 4, o: 0.9 },  // mountain
    { x: 300, y: 905, s: 52, kind: 'blend', ink: '#3d3a3c', r: 12, o: 0.85 }, // rocks
    { x: 690, y: 765, s: 48, kind: 'blend', ink: '#183766', r: -8, o: 0.9 },  // water
    { x: 760, y: 235, s: 42, kind: 'blend', ink: '#6f98b8', r: 8, o: 0.9 },   // sky
    { x: 1490, y: 905, s: 50, kind: 'blend', ink: '#6f8fb3', r: -10, o: 0.95 }, // foam
  ] },
  { id: 'festival', name: 'Temple festival', img: 'img/paintings/festival.webp', spots: [
    { x: 482, y: 405, s: 62, kind: 'sign', ink: '#2b2a35' },                 // banner left, top
    { x: 482, y: 560, s: 62, kind: 'sign', ink: '#b3402f' },                 // banner left, low
    { x: 607, y: 470, s: 52, kind: 'sign', ink: '#2b2a35' },                 // banner right
    { x: 125, y: 752, s: 34, kind: 'sign', ink: '#3b2a1a' },                 // ema plaques
    { x: 255, y: 752, s: 34, kind: 'sign', ink: '#3b2a1a' },
    { x: 188, y: 857, s: 34, kind: 'sign', ink: '#3b2a1a' },
    { x: 317, y: 857, s: 34, kind: 'sign', ink: '#3b2a1a' },
    { x: 1350, y: 492, s: 36, kind: 'sign', ink: '#b3402f' },                // lanterns
    { x: 1570, y: 638, s: 36, kind: 'sign', ink: '#b3402f' },
    { x: 1282, y: 668, s: 34, kind: 'sign', ink: '#b3402f' },
    { x: 1180, y: 652, s: 44, kind: 'sign', ink: '#fbe6c4', o: 0.95 },       // red noren
    { x: 1452, y: 612, s: 44, kind: 'sign', ink: '#e9eef8', o: 0.95 },       // blue noren
    { x: 870, y: 180, s: 44, kind: 'blend', ink: '#4a68aa', r: 8, o: 0.9 },   // evening sky
    { x: 790, y: 245, s: 38, kind: 'blend', ink: '#c27a3c', r: -6, o: 0.9 },  // cloud
    { x: 330, y: 470, s: 42, kind: 'blend', ink: '#b2502e', r: 6, o: 0.85 },  // sunset
    { x: 1010, y: 925, s: 52, kind: 'blend', ink: '#a68a64', r: 10, o: 0.9 }, // stone path
    { x: 455, y: 905, s: 46, kind: 'blend', ink: '#4f4656', r: -10, o: 0.85 }, // rock
  ] },
  { id: 'river', name: 'Cherry blossom river', img: 'img/paintings/river.webp', spots: [
    { x: 445, y: 410, s: 78, kind: 'sign', ink: '#3b2a1a' },                 // hanging sign
    { x: 155, y: 532, s: 52, kind: 'sign', ink: '#b3402f' },                 // lantern left
    { x: 528, y: 556, s: 40, kind: 'sign', ink: '#b3402f' },                 // lantern right
    { x: 245, y: 568, s: 40, kind: 'sign', ink: '#2b2a35' },                 // noren
    { x: 372, y: 568, s: 40, kind: 'sign', ink: '#2b2a35' },
    { x: 1215, y: 698, s: 34, kind: 'sign', ink: '#b3402f' },                // big canopy
    { x: 870, y: 218, s: 38, kind: 'blend', ink: '#cdb98d', r: -6, o: 0.95 }, // cloud
    { x: 1450, y: 165, s: 34, kind: 'blend', ink: '#cdb98d', r: 6, o: 0.95 }, // cloud right
    { x: 700, y: 178, s: 42, kind: 'blend', ink: '#5d8ec2', r: 8, o: 0.9 },   // sky
    { x: 950, y: 335, s: 40, kind: 'blend', ink: '#2f5f7a', r: -4, o: 0.9 },  // mountain
    { x: 880, y: 830, s: 48, kind: 'blend', ink: '#245c96', r: -8, o: 0.9 },  // water
    { x: 640, y: 882, s: 40, kind: 'blend', ink: '#4c4a52', r: 10, o: 0.85 }, // rock
    { x: 1495, y: 480, s: 42, kind: 'blend', ink: '#4e7a22', r: 6, o: 0.9 },  // willow
    { x: 330, y: 762, s: 34, kind: 'blend', ink: '#7e2219', r: -6, o: 0.9 },  // tablecloth
  ] },
  { id: 'snow', name: 'Snowy village', img: 'img/paintings/snow.webp', spots: [
    { x: 315, y: 404, s: 72, kind: 'sign', ink: '#3b2a1a' },                 // big sign
    { x: 122, y: 762, s: 50, kind: 'sign', ink: '#3b2a1a' },                 // arrow signpost
    { x: 1296, y: 549, s: 30, kind: 'sign', ink: '#3b2a1a' },                // small signpost
    { x: 152, y: 536, s: 52, kind: 'sign', ink: '#b3402f' },                 // lantern left
    { x: 538, y: 562, s: 40, kind: 'sign', ink: '#b3402f' },                 // lantern right
    { x: 245, y: 562, s: 40, kind: 'sign', ink: '#2b2a35' },                 // noren
    { x: 385, y: 562, s: 40, kind: 'sign', ink: '#2b2a35' },
    { x: 1495, y: 582, s: 36, kind: 'sign', ink: '#6b4a1f' },                // stone lantern window
    { x: 1050, y: 262, s: 40, kind: 'blend', ink: '#3b5486', r: 4, o: 0.9 },  // mountain
    { x: 650, y: 185, s: 40, kind: 'blend', ink: '#7890bd', r: -8, o: 0.9 },  // sky
    { x: 600, y: 885, s: 48, kind: 'blend', ink: '#8593ad', r: -8, o: 0.95 }, // snow
    { x: 1000, y: 905, s: 44, kind: 'blend', ink: '#183763', r: 8, o: 0.9 },  // stream
    { x: 805, y: 592, s: 34, kind: 'blend', ink: '#4d4d55', r: 4, o: 0.9 },   // stone wall
    { x: 420, y: 792, s: 34, kind: 'blend', ink: '#7e2219', r: -6, o: 0.9 },  // tablecloth
    { x: 1356, y: 762, s: 38, kind: 'blend', ink: '#8f98ab', r: 6, o: 0.95 }, // snowman
  ] },
  { id: 'castle', name: 'Castle fireworks', img: 'img/paintings/castle.webp', spots: [
    { x: 72, y: 255, s: 62, kind: 'sign', ink: '#2b2a35' },                  // banner left, top
    { x: 72, y: 400, s: 62, kind: 'sign', ink: '#b3402f' },                  // banner left, low
    { x: 1543, y: 300, s: 56, kind: 'sign', ink: '#2b2a35' },                // banner right
    { x: 1543, y: 412, s: 56, kind: 'sign', ink: '#b3402f' },
    { x: 1442, y: 392, s: 44, kind: 'sign', ink: '#2b2a35' },                // banner middle
    { x: 290, y: 520, s: 34, kind: 'sign', ink: '#b3402f' },                 // bridge lanterns
    { x: 452, y: 532, s: 32, kind: 'sign', ink: '#b3402f' },
    { x: 607, y: 550, s: 30, kind: 'sign', ink: '#b3402f' },
    { x: 1035, y: 792, s: 40, kind: 'sign', ink: '#b3402f' },                // boat lantern
    { x: 515, y: 232, s: 36, kind: 'blend', ink: '#5a3608', r: 45, o: 0.95 }, // gold kite
    { x: 850, y: 365, s: 42, kind: 'blend', ink: '#3f5fa6', r: 6, o: 0.9 },   // night sky
    { x: 480, y: 420, s: 38, kind: 'blend', ink: '#3d5aa0', r: -8, o: 0.9 },  // sky over hills
    { x: 1000, y: 690, s: 44, kind: 'blend', ink: '#565868', r: 6, o: 0.9 },  // stone wall
    { x: 700, y: 905, s: 48, kind: 'blend', ink: '#2c4a8e', r: -6, o: 0.9 },  // moat water
    { x: 1010, y: 622, s: 32, kind: 'blend', ink: '#6a6a80', r: 0, o: 0.95 }, // white wall
  ] },
];
