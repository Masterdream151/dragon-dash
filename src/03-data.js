/* ============================== 3. DATA ============================== */
const FOREST = { kit: "forest", wallSide: "#6f421f", pond: ["#7a4a22", "#f3dc9a", "#2c8fce", "#5bcbf7", "#8fe2ff"], ambient: ["#fffbd0", -8, "mote"] };
const THEMES = {
  glade: { ...FOREST, grass: "#62bb3e", grassDark: "#479c33", grassLight: "#93dc55", flowers: ["#ffffff", "#ffd83d", "#ff8fb8"], path: "#eccf86", pathDark: "#d6b061", pathLight: "#fbe7ae", wallTop: "#c58446", wallLight: "#e2a964", post: ["#d99a57", "#8a5227"], leaves: [["#2f8f3c", "#4fb748", "#8be05f"], ["#1f7f4a", "#35a85c", "#7ee089"], ["#c98a12", "#f0b52a", "#ffe27a"]], caps: ["#e5432f", "#f08a24"], treeRate: .5, rockRate: .05, shafts: true },
  canopy: { ...FOREST, grass: "#2f8a4c", grassDark: "#1f6c42", grassLight: "#55b562", flowers: ["#9be8ff", "#ffffff", "#c9a2ff"], path: "#cdb678", pathDark: "#a9955a", pathLight: "#e6d79c", wallTop: "#96613a", wallLight: "#bd8551", wallSide: "#4d2d18", post: ["#b27a48", "#6a3f20"], leaves: [["#0f6443", "#1d8a58", "#4fc07b"], ["#14704f", "#25a06a", "#7be3a0"], ["#2b7a2f", "#44a53c", "#92d653"]], caps: ["#3f8ee0", "#a65fd6"], treeRate: .8, rockRate: .03, shafts: true },
  thicket: { ...FOREST, grass: "#a3a83a", grassDark: "#86892c", grassLight: "#cfc855", flowers: ["#ff9a4a", "#fff", "#ffd83d"], path: "#e8c98a", pathDark: "#cda662", pathLight: "#fae6b6", wallTop: "#a8683a", wallLight: "#cf8d53", post: ["#c9854a", "#7a4522"], leaves: [["#3b8a35", "#5fb23f", "#a5df5c"], ["#c2551a", "#ee8427", "#ffc65a"], ["#a3341c", "#d9542b", "#ff9a5a"]], caps: ["#e5432f", "#4cc3f5"], treeRate: .6, rockRate: .08 },
  sky: { kit: "sky", grass: "#69c4f4", grassDark: "#4aa9e4", grassLight: "#d6f3ff", flowers: ["#fff", "#e6f7ff", "#fff"], path: "#e6ecd0", pathDark: "#bccf9e", pathLight: "#fbfbe8", wallTop: "#f4f6ff", wallLight: "#ffffff", wallSide: "#7f8fc4", post: ["#ffe9a6", "#d6a93c"], leaves: [["#2f9a5c", "#53c56e", "#a6ee92"], ["#c45a9a", "#ee8cc0", "#ffc9e2"], ["#2f8f9a", "#50c4c8", "#a8f0ea"]], caps: ["#ffcf4a", "#ff8fb8"], treeRate: .2, rockRate: .34, noPonds: true, ambient: ["#ffffff", 40, "wisp"] },
  amber: { kit: "amber", grass: "#d08a4a", grassDark: "#b26c36", grassLight: "#e8ab66", flowers: ["#5fae46", "#7cc653", "#ffe08a"], path: "#f2dba6", pathDark: "#dcb878", pathLight: "#fff0c8", wallTop: "#b9622f", wallLight: "#e08a4a", wallSide: "#6a2f18", post: ["#d67c40", "#8a4220"], leaves: [["#7a8a35", "#a3b04a", "#d3dc7a"], ["#c2551a", "#ee8427", "#ffc65a"], ["#a3341c", "#d9542b", "#ff9a5a"]], caps: ["#4fa04a", "#3f8a55"], treeRate: .16, rockRate: .3, pond: ["#8a4a22", "#f0c98a", "#2f9aa8", "#55cfd0", "#9af0e6"], ambient: ["#ffe0a0", 60, "mote"] },
  bog: { kit: "bog", grass: "#3d5a52", grassDark: "#2b433f", grassLight: "#5a7f68", flowers: ["#8ff0c0", "#d3a4ff", "#ffe98a"], path: "#8f8a6a", pathDark: "#6c6a50", pathLight: "#b0ab86", wallTop: "#5b5068", wallLight: "#85779a", wallSide: "#2a2236", post: ["#7d6f8f", "#453a55"], leaves: [["#23504f", "#33726a", "#5fa88f"], ["#3a3566", "#554d92", "#8a80cc"], ["#3d5a2c", "#5b8040", "#98b85f"]], caps: ["#4ff0d0", "#c78aff"], treeRate: .48, rockRate: .05, pond: ["#1f2f2c", "#53684a", "#23504f", "#2f7268", "#58a88c"], tint: "#1a184838", ambient: ["#e8ff7a", 6, "glow"] },
  lava: { kit: "lava", grass: "#3a2a33", grassDark: "#291c25", grassLight: "#543a42", flowers: ["#ff7a1f", "#ffb52e", "#ff5a2a"], path: "#85727a", pathDark: "#65545e", pathLight: "#a59098", wallTop: "#4a3a4c", wallLight: "#7d6580", wallSide: "#c23a12", post: ["#6b5568", "#ff8a2a"], leaves: [["#4a1f1f", "#7a3024", "#c2552a"], ["#33263a", "#55405e", "#8a6c92"], ["#5a2418", "#92381e", "#e07030"]], caps: ["#ff7a1f", "#ff4a3a"], treeRate: .26, rockRate: .32, pond: ["#1c1016", "#8a1f0c", "#ff5a14", "#ff9a1f", "#ffe06a"], tint: "#40080018", ambient: ["#ff9a3a", -70, "glow"] }
};

const WORLDS = [
  { name: "Whimsical Forest", color: "#3f9a3a", hazards: ["log", "shroom", "briar", "totem", "pillar"], song: 0 },
  { name: "Cloudspire Peaks", color: "#3a9fe0", hazards: ["gust", "totem", "pillar", "gust"], song: 1 },
  { name: "Amber Canyons", color: "#cc6a2c", hazards: ["arch", "devil", "pillar", "briar", "devil"], song: 2 },
  { name: "Sunken Bog", color: "#4d6a80", hazards: ["mud", "shroom", "mud", "log", "totem"], song: 3 },
  { name: "Diabalon's Stronghold", color: "#a32a1c", hazards: ["vent", "pillar", "vent", "totem", "devil"], song: 4 }
];

/* Racers. `stats` multiply CONFIG.flight, `kind` picks the driving personality,
   `sweep`/`chord` reshape the wings, `armor` adds plates. */
const DART = { id: "dart", name: "Dart", kind: "player", size: 1, span: 42, horns: 2, spade: 0, sweep: 0, chord: 1, stats: { top: 1, accel: 1, turn: 1, weight: 1, stam: 100 } };
/* Dragons the player can fly. Shape fields are read by Art.dragon: size, span, horns, spade (tail tip 0-5),
   sweep/chord (bat wings), bl/bw (body length/width), tw/tg (tail thickness/spacing), hs/es (head/eyes),
   wings: bat | moth | feather | double, plus pat, crest and face extras.
   `trait` multiplies flight stats. Buy with coins, or earn free with `goal`: [text, target, progress(save)]. */
const DRAGONS = {
  dart:   { name: "Dart", text: "Quick, loyal and good at everything.", price: 0, look: null, trait: {}, size: 1, span: 42, horns: 2, spade: 0 },
  pip:    { name: "Pip", text: "Tiny and twisty. +5% turning, but easy to shove.", price: 1200, trait: { turn: 1.05, accel: 1.05, weight: .82 }, size: .86, span: 36, horns: 1, spade: 2, bl: .84, bw: 1.12, tg: .8, hs: 1.26, es: 1.28, pat: "spots", face: "ears",
    look: { body: "#ff9a4d", dark: "#c25a1c", light: "#ffe0b0", wing: "#8fe0d0", wing2: "#45b8a8", horn: "#fff6da", trail: "#ffd35a", core: "#ff8a3a" } },
  tusk:   { name: "Tusk", text: "A flying boulder. +12% bash power, very hard to move.", price: 2500, trait: { knock: 1.12, weight: 1.3, turn: .97 }, size: 1.12, span: 43, horns: 0, spade: 3, sweep: -3, chord: 1.25, bl: 1, bw: 1.28, tw: 1.22, hs: 1.12, face: "ram", pat: "plates",
    look: { body: "#8a7a6a", dark: "#574a3f", light: "#cdbda8", wing: "#c25a3a", wing2: "#8a3a24", horn: "#f3e2bf", trail: "#e8b06a", core: "#c2552a" } },
  ribbon: { name: "Ribbon", text: "Long, silky and slippery. +15% grip in corners.", price: 4000, trait: { grip: 1.15, accel: 1.04, weight: .92 }, size: .98, span: 31, horns: 2, spade: 5, sweep: 6, chord: .9, bl: 1.12, bw: .8, tw: .92, tg: 1.55, pat: "stripes", crest: "mane", face: "whiskers",
    look: { body: "#e8344f", dark: "#9c1a34", light: "#ffd27a", wing: "#ffcf4a", wing2: "#f0962a", horn: "#ffe9a8", trail: "#ff8fb0", core: "#ffcf4a" } },
  luna:   { name: "Luna", text: "Soft wings, moonlit dust. Wind rings launch 10% faster.", price: 9000, goal: ["Earn 45 stars", 45, d => Object.values(d.stars).reduce((a, b) => a + b, 0)], trait: { launch: 1.1, turn: 1.02, weight: .9 }, size: .98, span: 43, horns: 0, spade: 2, wings: "moth", bw: 1.02, es: 1.15, crest: "collar", face: "antennae", pat: "spots",
    look: { body: "#7a6fd0", dark: "#463c94", light: "#d6d0ff", wing: "#cfe6ff", wing2: "#8fa8f0", horn: "#fff2c0", trail: "#cfd8ff", core: "#8f7af0" } },
  skit:   { name: "Skitter", text: "Four buzzing wings. +12% acceleration, +3% turning.", price: 12000, goal: ["Knock out 100 rivals", 100, d => d.life.ko], trait: { accel: 1.12, turn: 1.03, weight: .88 }, size: .97, span: 42, horns: 0, spade: 1, wings: "double", bl: 1.05, bw: .86, tw: .82, tg: 1.12, es: 1.35, face: "antennae", pat: "stripes",
    look: { body: "#17b890", dark: "#0b6f62", light: "#b8ffdc", wing: "#d8fff4", wing2: "#7fe6d8", horn: "#ffe27a", trail: "#a8ffe0", core: "#1fd0a0" } },
  zephyr: { name: "Zephyr", text: "Feathered sky-rider. +4% top speed, +10% nitro time.", price: 15000, goal: ["Fly 150 perfect turns", 150, d => d.life.perfect], trait: { top: 1.04, nitro: 1.1, knock: .95 }, size: 1.02, span: 47, horns: 0, spade: 4, wings: "feather", crest: "plume", face: "beak",
    look: { body: "#f7f3ea", dark: "#a9b4cc", light: "#ffffff", wing: "#5aa8f0", wing2: "#2c6fc4", horn: "#ffb52e", trail: "#d8f0ff", core: "#5ac0ff" } },
  cinder: { name: "Emberlord", text: "Born in the volcano. +3% speed, +8% bash power, heavy.", price: 25000, goal: ["Win the Throne of Diabalon", 1, d => d.stars["throne-of-diabalon"] === 3 ? 1 : 0], trait: { top: 1.03, knock: 1.08, weight: 1.15 }, size: 1.12, span: 46, horns: 3, spade: 1, sweep: 4, chord: 1.32, bw: 1.08, tw: 1.1, armor: "#5a4a5e", pat: "cracks", crest: "spines",
    look: { body: "#33262f", dark: "#150d14", light: "#6a4a50", wing: "#ff6a1f", wing2: "#b8240f", horn: "#ffcf5a", trail: "#ff7a2a", core: "#ff3a14" } }
};
const DEFAULT_NAME = "Dart", cleanName = s => [...String(s).normalize("NFC").replace(/[^\p{L}\p{N} .'-]/gu, "").replace(/\s+/g, " ").trim()].slice(0, 12).join("").trim();
const goalMet = (id, d) => { const g = DRAGONS[id].goal; return !!g && g[2](d) >= g[1]; }, owns = (id, d = Save.data) => id === "dart" || !!d.dragons[id] || goalMet(id, d);
const mix = (hex, to, k) => "#" + [1, 3, 5].map(i => Math.round(lerp(parseInt(hex.slice(i, i + 2), 16), to, k)).toString(16).padStart(2, "0")).join("");
/* What the player's dragon looks like: its shape, then its own colours or a skin, then any paint on top. */
function mySpec(d = Save.data, id = d.dragon, skin = d.skin, paint = d.paint) {
  const D = DRAGONS[id], s = { ...DART, ...D, ...SKINS[skin], ...(skin === "emerald" && D.look), id: "dart", name: d.name, stats: DART.stats };
  if (paint.body) Object.assign(s, { body: paint.body, dark: mix(paint.body, 0, .42), light: mix(paint.body, 255, .55) }); if (paint.wing) Object.assign(s, { wing: paint.wing, wing2: mix(paint.wing, 0, .28) }); if (paint.trail) Object.assign(s, { trail: mix(paint.trail, 255, .35), core: paint.trail }); return s;
}
const PAINTS = ["#e8344f", "#ff7a2a", "#ffc62e", "#a8d83a", "#2fae5a", "#17b8a8", "#3d9cf2", "#3a4fd0", "#8a4fe0", "#ff5fb0", "#f7f3ea", "#8b93a8", "#7a4a2a", "#2b2533"];
const RIVALS = {
  pearl:  { name: "Pearl",  kind: "sprinter", body: "#f4f1ea", dark: "#b5b0c4", light: "#ffffff", wing: "#7fe0e8", wing2: "#3fb4c8", horn: "#ffc7d8", trail: "#aef4ff", size: .95, span: 42, horns: 2, spade: 2, sweep: 13, chord: .78, stats: { top: 1.035, accel: 1.03, turn: .96, weight: .72, stam: 75 } },
  soot:   { name: "Soot",   kind: "sprinter", body: "#4a4f63", dark: "#2b2e3d", light: "#8b93b0", wing: "#c8f03c", wing2: "#8cba1c", horn: "#d8dcea", trail: "#d6ff5a", size: .97, span: 44, horns: 3, spade: 1, sweep: 15, chord: .8, stats: { top: 1.03, accel: 1.02, turn: .97, weight: .78, stam: 80 } },
  gourd:  { name: "Gourd",  kind: "brawler",  body: "#f58a1f", dark: "#b2560c", light: "#ffc67a", wing: "#7cc653", wing2: "#4c9a35", horn: "#6a4320", trail: "#ffd35a", size: 1.13, span: 41, horns: 1, spade: 0, sweep: -3, chord: 1.28, stats: { top: .99, accel: .96, turn: .97, weight: 1.35, stam: 130 } },
  cinder: { name: "Cinder", kind: "brawler",  body: "#e2402f", dark: "#9a2219", light: "#ff8a6b", wing: "#5b2730", wing2: "#3b161f", horn: "#ffd98a", trail: "#ff6a3a", size: 1.05, span: 44, horns: 3, spade: 1, sweep: -2, chord: 1.2, stats: { top: 1, accel: .98, turn: .98, weight: 1.2, stam: 115 } },
  plum:   { name: "Plum",   kind: "acrobat",  body: "#9a55d8", dark: "#64309b", light: "#d2a2ff", wing: "#ff8fc6", wing2: "#e0559c", horn: "#fff0ff", trail: "#d98aff", size: .92, span: 36, horns: 1, spade: 2, sweep: 4, chord: 1.08, stats: { top: .99, accel: 1.06, turn: 1.14, weight: .85, stam: 90 } },
  knight: { name: "Diabalon Knight", kind: "boss", body: "#6b1420", dark: "#380a14", light: "#b8323a", wing: "#2a1a26", wing2: "#160c16", horn: "#d8c8b8", trail: "#ff4a2a", size: 1.14, span: 46, horns: 3, spade: 1, sweep: 3, chord: 1.25, armor: "#8a8494", stats: { top: 1.01, accel: 1, turn: 1, weight: 1.55, stam: 160 } },
  obsid:  { name: "Lord Obsidrax", kind: "boss", body: "#2b2533", dark: "#120e18", light: "#5d5270", wing: "#8a1420", wing2: "#560a14", horn: "#ff7a3a", trail: "#ff3a1f", size: 1.18, span: 47, horns: 3, spade: 1, sweep: 5, chord: 1.3, armor: "#4a4256", stats: { top: 1.01, accel: 1, turn: 1.01, weight: 1.65, stam: 175 } },
  maw:    { name: "Lady Cindermaw", kind: "boss", body: "#8f1c1c", dark: "#4a0d10", light: "#e0523a", wing: "#3a2030", wing2: "#ff6a1f", horn: "#ffc65a", trail: "#ff8a1f", size: 1.08, span: 46, horns: 2, spade: 2, sweep: 9, chord: 1.05, armor: "#c08a3a", stats: { top: 1.02, accel: 1.02, turn: 1.04, weight: 1.35, stam: 150 } },
  diab:   { name: "Diabalon", kind: "boss", body: "#1d1420", dark: "#0a060c", light: "#7a1c28", wing: "#b01a1a", wing2: "#ff5a14", horn: "#ffb52e", trail: "#ff2a14", size: 1.32, span: 48, horns: 3, spade: 1, sweep: 2, chord: 1.35, armor: "#a32a1c", stats: { top: 1.03, accel: 1.02, turn: 1.03, weight: 2, stam: 230 } }
};
for (const id in RIVALS) RIVALS[id].id = id;
const FIELD = ["cinder", "plum", "pearl", "gourd", "soot"];

/* ------------------------------ campaign ------------------------------
   Three tracks are hand-placed waypoints (`points`). The rest are drawn as a small
   floor plan (`plan`): the track runs around the outline of the X cells, so a one-cell
   finger or notch is a hairpin and a loop can never cross itself. `cell` sets the scale,
   `width` the half width, `rev` flips the direction. Rings, hazards, orbs and scales are
   then laid out from `haz` (how many hazards) and the world's hazard list.            */
const T = (name, plan, cell, width, haz, o) => ({ id: name.toLowerCase().replace(/[^a-z]+/g, "-"), name, plan, cell, width, haz, ...o });
const TRACKS = [
  { id: "sunny-glade", name: "Sunny Glade", theme: "glade", pace: .845, width: 146, scale: 1.25, seed: 7, haz: 2,
    points: [[1500,330],[2350,400],[3080,760],[3180,1400],[2720,1840],[2080,1720],[1560,1500],[1180,1780],[820,2160],[330,1960],[180,1400],[260,780],[720,410]],
    elements: [
      { type: "scales", at: .03, to: .10, n: 8 }, { type: "ring", at: .125, lane: 0 }, { type: "scales", at: .19, to: .27, n: 8 }, { type: "pillar", at: .315, lane: .15, r: 34 },
      { type: "scales", at: .34, to: .40, n: 7 }, { type: "pad", at: .43, lane: -.35 }, { type: "briar", at: .455, lane: .7, r: 50 }, { type: "scales", at: .50, to: .57, n: 8 }, { type: "totem", at: .605, lane: .05, r: 62, spin: 1.5 },
      { type: "scales", at: .66, to: .72, n: 7 }, { type: "ring", at: .765, lane: .1 }, { type: "briar", at: .82, lane: -.75, r: 46 }, { type: "scales", at: .85, to: .92, n: 8 }, { type: "pad", at: .945, lane: .3 }] },
  T("Mushroom Hollow", ["XXX.", "XXXX", ".XXX"], 680, 134, 5, { theme: "glade", warp: .2, pace: .655 }),
  { id: "canopy-winds", name: "Canopy Winds", theme: "canopy", width: 122, seed: 21, haz: 3,
    points: [[260,1300],[300,640],[760,330],[1240,560],[1560,980],[2040,1060],[2340,680],[2640,330],[3180,340],[3480,800],[3260,1290],[2740,1420],[2480,1760],[2740,2180],[2560,2620],[2040,2600],[1780,2160],[1420,1800],[960,1900],[680,2280],[320,2080]],
    elements: [
      { type: "scales", at: .02, to: .07, n: 7 }, { type: "ring", at: .09, lane: 0 }, { type: "briar", at: .135, lane: -.75, r: 44 }, { type: "scales", at: .16, to: .22, n: 8 }, { type: "totem", at: .255, lane: -.1, r: 56, spin: -1.8 },
      { type: "scales", at: .29, to: .35, n: 8 }, { type: "pad", at: .375, lane: .2 }, { type: "pillar", at: .43, lane: -.3, r: 30 }, { type: "pillar", at: .455, lane: .45, r: 30 }, { type: "scales", at: .48, to: .54, n: 8 }, { type: "ring", at: .565, lane: -.15 }, { type: "briar", at: .615, lane: .7, r: 46 },
      { type: "scales", at: .64, to: .70, n: 8 }, { type: "totem", at: .74, lane: .15, r: 54, spin: 2 }, { type: "pad", at: .79, lane: -.3 }, { type: "scales", at: .82, to: .88, n: 8 }, { type: "briar", at: .905, lane: -.7, r: 44 }, { type: "ring", at: .955, lane: .1 }] },
  T("Fallen Oak Run", ["XX.XX", "XXXXX", "X...X"], 560, 120, 6, { theme: "canopy", rev: true }),
  { id: "thornback-canyon", name: "Thornback Thicket", theme: "thicket", width: 102, seed: 40, haz: 3, boss: ["knight"],
    points: [[300,1650,112],[300,820],[330,470],[520,320],[710,470],[740,820],[740,1420],[770,1760],[960,1910],[1150,1760],[1180,1420],[1180,820],[1220,470],[1430,320],[1660,440],[1760,820],[2060,1080],[2440,960],[2560,560],[2860,320],[3180,520],[3220,1000],[3180,1560],[2960,1840],[2640,1700],[2460,1420],[2140,1440],[1960,1760],[1960,2180],[1660,2440],[1160,2420],[640,2440],[340,2260]],
    elements: [
      { type: "scales", at: .02, to: .06, n: 6 }, { type: "ring", at: .075, lane: 0 }, { type: "scales", at: .125, to: .16, n: 6 }, { type: "pillar", at: .185, lane: -.35, r: 27 }, { type: "pad", at: .215, lane: .2 }, { type: "scales", at: .255, to: .295, n: 6 }, { type: "totem", at: .325, lane: .05, r: 46, spin: 2.2 }, { type: "scales", at: .365, to: .405, n: 6 },
      { type: "briar", at: .43, lane: .7, r: 40 }, { type: "ring", at: .47, lane: 0 }, { type: "scales", at: .50, to: .555, n: 7 }, { type: "pillar", at: .60, lane: .4, r: 28 }, { type: "pad", at: .625, lane: -.3 }, { type: "scales", at: .65, to: .70, n: 7 }, { type: "briar", at: .73, lane: -.65, r: 40 },
      { type: "totem", at: .80, lane: -.1, r: 46, spin: -2.2 }, { type: "scales", at: .83, to: .88, n: 7, weave: .4 }, { type: "ring", at: .90, lane: .1 }, { type: "pillar", at: .935, lane: -.4, r: 26 }] },

  T("Breezy Steps", ["XX...", "XXX..", ".XXXX", "..XXX"], 570, 122, 5, { warp: .1, pace: .73 }),
  T("Cumulus Loop", ["XXXXX", "X.XXX", "X.X.X"], 520, 116, 6, { rev: true }),
  T("Twin Spires", ["X..X", "X..X", "XXXX", ".XX."], 560, 114, 7),
  T("Stormfeather Pass", ["XXX..X", "..X..X", "..XXXX", "..X..."], 480, 110, 8, { rev: true }),
  T("Crown of Clouds", ["X.X.X", "XXXXX", ".XXX.", ".X.X."], 470, 108, 8, { boss: ["knight"] }),

  T("Rustrock Run", ["XXXXXX", "X....X", "XX..XX"], 520, 112, 6, { pace: .82 }),
  T("Switchback Mesa", ["XXXXXX", "X.X.X.", "X.X.X."], 440, 104, 7, { rev: true }),
  T("Dust Devil Flats", ["..XX..", "XXXXXX", "..XX..", "..XXXX"], 480, 110, 9),
  T("Arch Gauntlet", ["XXXX..", "...X..", "XXXXXX", "X.....", "XXX..."], 410, 102, 8, { rev: true }),
  T("The Amber Maw", ["XX.XX", "X...X", "XX.XX", ".XXX."], 440, 100, 9, { boss: ["knight", "maw"] }),

  T("Lilypad Loop", [".XXX.", "XXXXX", "XX.XX", ".X.X."], 490, 110, 7),
  T("Murkwater Bend", ["XXX..", "X....", "XXXXX", "....X", "..XXX"], 440, 104, 8, { rev: true }),
  T("Firefly Fen", ["X.XX.", "XXXXX", ".XX.X"], 500, 104, 8, { warp: .2 }),
  T("Witchlight Coil", ["XXXXX", "X...X", "X.XXX", "X...."], 440, 100, 9, { rev: true }),
  T("Drowned Crown", ["X.X.X.", "X.X.X.", "XXXXXX", "..X..X"], 420, 100, 10, { boss: ["knight", "obsid"] }),

  T("Ember Gate", ["XXXXX", "XX.XX", "X...X"], 500, 106, 8, { pace: .75, boss: ["knight"] }),
  T("Obsidian Teeth", ["X.X.X", "XXXXX", "X.X.X"], 470, 100, 9, { rev: true, boss: ["knight"] }),
  T("Lavafall Switchbacks", ["XXXXXX", "X.....", "XXXXX.", "....X.", "XXXXX."], 395, 96, 10, { boss: ["knight", "maw"] }),
  T("Knight's Keep", ["XXX.XX", "X.X.X.", "X.XXX.", "X....."], 430, 98, 10, { rev: true, boss: ["knight", "obsid"] }),
  T("Throne of Diabalon", ["XX.XX", ".X.X.", "XXXXX", "X.X.X", "X.X.X"], 410, 98, 11, { boss: ["knight", "maw", "obsid", "diab"] })
];
const WORLD_THEME = [null, "sky", "amber", "bog", "lava"], LEVELS = ["Easy", "Medium", "Hard", "Expert", "Master"];
TRACKS.forEach((t, i) => {                              // the difficulty curve lives here
  t.index = i; t.world = Math.floor(i / 5); t.theme = t.theme || WORLD_THEME[t.world]; t.seed = t.seed || 100 + i * 17;
  t.ai = (t.pace || .878) + i * .0068; t.edge = .94 + i * .006; t.level = LEVELS[Math.min(4, Math.floor((t.world + (i % 5) * .5)))];
  t.field = [...(t.boss || []), ...FIELD.slice(i % 5), ...FIELD.slice(0, i % 5)].slice(0, 5);
});

/* ------------------------------ progression ------------------------------ */
const ABILITIES = {
  fire:   { name: "Fireball",    text: "Hunts down the rival ahead and stuns it.",               price: 0,   color: "#ff7a1f", info: l => "Power " + (340 + l * 45) + ", recharge " + abilityCool("fire", l) + "s" },
  shield: { name: "Flame Shield", text: "Blocks bumps and fireballs, burns anyone who touches you.", price: 250, color: "#ffb52e", info: l => (4 + (l - 1) * .5) + "s of shield, recharge " + abilityCool("shield", l) + "s" },
  dash:   { name: "Sky Dash",    text: "Huge burst of speed that ignores mud and briars.",        price: 350, color: "#4cc3f5", info: l => (1.6 + (l - 1) * .25).toFixed(2) + "s burst, recharge " + abilityCool("dash", l) + "s" },
  gust:   { name: "Gust Push",   text: "A shockwave that throws back everyone nearby.",           price: 300, color: "#8fe05f", info: l => "Reach " + (220 + l * 28) + ", recharge " + abilityCool("gust", l) + "s" }
};
const abilityCool = (id, l) => +(({ fire: 13, shield: 19, dash: 16, gust: 15 })[id] * (1 - (l - 1) * .09)).toFixed(1);
const upgradePrice = (id, l) => l ? 150 + l * l * 110 : ABILITIES[id].price;      // l = level owned now
const GEAR = {
  claw:   { name: "Brass Claw",          text: "+20% bash power",                     price: 300, color: "#e0a83a" },
  saddle: { name: "Zephyr Saddle",       text: "+6% turning, +15% grip in corners",    price: 400, color: "#7fe0e8" },
  magnet: { name: "Magnet Amulet",       text: "Pulls in scales that are close by",    price: 450, color: "#e2402f" },
  plate:  { name: "Obsidian Scale Plate", text: "30% less knockback, 20% less damage",  price: 550, color: "#5d5270" },
  goblet: { name: "Golden Goblet",       text: "+25% coins from every race",           price: 800, color: "#ffc62e" }
};
const SKINS = {
  emerald: { name: "Classic Emerald Dart", price: 0,    trailName: "Fire trail",   body: "#2fae5a", dark: "#17713a", light: "#9cf0a4", wing: "#ffc83a", wing2: "#f58a1f", horn: "#fff0c4", trail: "#ffb52e", core: "#ff7a1f" },
  solar:   { name: "Solar Gold",           price: 400,  trailName: "Sunbeam trail", body: "#ffc62e", dark: "#c07a0c", light: "#fff2a8", wing: "#ff7a3a", wing2: "#d9431f", horn: "#ffffff", trail: "#fff09a", core: "#ffc62e" },
  frost:   { name: "Frostbite Blue",       price: 600,  trailName: "Ice trail",     body: "#3d9cf2", dark: "#1c5cb4", light: "#c4ecff", wing: "#e6f9ff", wing2: "#8fd4f5", horn: "#d8f4ff", trail: "#c4f2ff", core: "#4cc3f5" },
  shadow:  { name: "Shadow Diabalon",      price: 900,  trailName: "Shadow trail",  body: "#3a2f4a", dark: "#1a1424", light: "#8a6fb0", wing: "#a3202e", wing2: "#6a101c", horn: "#ff9a5a", trail: "#c04aff", core: "#8a1fd0" },
  neon:    { name: "Neon Comet",           price: 1400, trailName: "Comet trail",   body: "#ff3fa8", dark: "#a01a78", light: "#ffc0ec", wing: "#3ff5e0", wing2: "#1fb8d8", horn: "#fff65a", trail: "#3ff5e0", core: "#ff3fa8" }
};
const STATS = {
  speed:    { name: "Speed",    color: "#f0650f", rows: s => [["Top speed", Math.round(CONFIG.flight.top * s.top * .36)], ["Wind ring launch", Math.round(900 * s.launch * .36)], ["Nitro time", "+" + Math.round((s.nitro - 1) * 100) + "%"]] },
  strength: { name: "Strength", color: "#c22f2f", rows: s => [["Bash knockback", Math.round(CONFIG.bash.knock * s.knock)], ["Stamina damage", Math.round(CONFIG.bash.damage * s.dmg)], ["Bash resistance", Math.round(s.weight * 100) + "%"], ["Knockout coins", Math.round(10 * s.koCoins)]] },
  agility:  { name: "Agility",  color: "#2b9bdc", rows: s => [["Turning", Math.round(s.turn * 100) + "%"], ["Corner grip", Math.round(s.grip * 100) + "%"], ["Acceleration", Math.round(s.accel * 100) + "%"], ["Bash cooldown", (CONFIG.bash.cooldown * s.cool).toFixed(2) + "s"]] }
};
/* Dart's flight numbers from stat levels (1..20) and owned gear. */
function dartStats(lv, gear = Save.data.gear, dragon = Save.data.dragon) {
  const s = lv.speed - 1, p = lv.strength - 1, a = lv.agility - 1;
  const out = { top: 1 + s * .0095, launch: 1 + s * .011, nitro: 1 + s * .035, knock: (1 + p * .05) * (gear.claw ? 1.2 : 1), dmg: (1 + p * .045) * (gear.claw ? 1.15 : 1), koCoins: 1 + p * .1, weight: (1 + p * .035) * (gear.plate ? 1.3 : 1), guard: gear.plate ? .8 : 1,
    turn: (1 + a * .011) * (gear.saddle ? 1.06 : 1), grip: (1 + a * .03) * (gear.saddle ? 1.15 : 1), accel: 1 + a * .03, cool: 1 - a * .025, stam: 100 + p * 3, magnet: !!gear.magnet };
  const tr = DRAGONS[dragon].trait; for (const k in tr) out[k] *= tr[k]; return out;
}
const xpNeed = lv => 110 + lv * 55;
const MAX_LEVEL = 30;
const Bank = {                                          // every reward goes through here
  addXp(n) { const d = Save.data; d.xp += n; let ups = 0; while (d.level < MAX_LEVEL && d.xp >= xpNeed(d.level)) { d.xp -= xpNeed(d.level); d.level++; d.points += 2; ups++; } if (d.level >= MAX_LEVEL) d.xp = Math.min(d.xp, xpNeed(d.level)); return ups; },
  spend(n) { if (Save.data.coins < n) return false; Save.data.coins -= n; return true; }
};
const unlocked = i => i === 0 || (Save.data.stars[TRACKS[i - 1].id] || 0) > 0 || !!Save.data.stars[TRACKS[i].id];
const QUIPS = ["Everything's fire-tested. By me. Accidentally.", "No refunds on singed eyebrows!", "That Magnet Amulet stuck to my kettle all week.", "Bash first, browse later. Actually, browse first.", "Dart! My favourite customer. Don't tell the others.", "I'd race too, but my tail falls asleep.", "Careful with the Goblet. It's also my soup bowl.", "The Knights shop elsewhere. Rude, honestly.", "Buy two charms and I'll hum you a song.", "Speed's lovely. Have you tried snacks?"];

