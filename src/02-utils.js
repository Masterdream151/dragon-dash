/* ============================== 2. UTILS ============================== */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const mod = (a, n) => ((a % n) + n) % n;
const angDiff = (to, from) => mod(to - from + Math.PI, TAU) - Math.PI;
const damp = (rate, dt) => 1 - Math.exp(-rate * dt);   // frame-rate independent smoothing
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const seeded = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const fmtTime = t => t == null ? "--" : Math.floor(t / 60) + ":" + (t % 60).toFixed(2).padStart(5, "0");
const ORD = ["", "1st", "2nd", "3rd", "4th", "5th", "6th"];
/* The camera turns with the player, so "up on screen" is a moving direction in the world.
   Anything with height is raised along (ux, uy); upright sprites are drawn after g.rotate(-View.rot). */
const View = {
  rot: 0, ux: 0, uy: -1, c: 1, s: 0, x: 0, y: 0,
  set(rot, x, y) { this.rot = rot; this.c = Math.cos(rot); this.s = Math.sin(rot); this.ux = -this.s; this.uy = -this.c; this.x = x; this.y = y; },
  depth(o) { return o.x * this.s + o.y * this.c; },     // bigger = lower on screen = nearer
  lift(x, y, h) { const k = h * .003; return [x + (x - this.x) * k + this.ux * h * .6, y + (y - this.y) * k + this.uy * h * .6]; }   // raise and lean outwards
};
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
/* Saved in this browser. Older saves (Part 1) are upgraded in place. */
const Save = {
  fresh: () => ({ v: 2, coins: 0, xp: 0, level: 1, points: 0, stats: { speed: 1, strength: 1, agility: 1 }, abilities: { fire: 1, shield: 0, dash: 0, gust: 0 }, equip: "fire", gear: {}, skins: { emerald: 1 }, skin: "emerald", stars: {}, best: {}, sfx: true, music: true, touch: "auto", steer: "normal", last: 0, races: 0 }),
  data: null,
  load() {
    this.data = this.fresh(); let o; try { o = JSON.parse(localStorage.getItem("dragon-dash") || "{}"); } catch (e) { o = {}; }
    if (!o || typeof o !== "object") o = {}; if (!o.v) { o = { coins: o.scales || 0, best: o.best || {}, sfx: o.sound !== false, music: o.sound !== false }; }
    for (const k in this.data) if (o[k] !== undefined && typeof o[k] === typeof this.data[k]) this.data[k] = typeof o[k] === "object" ? { ...this.data[k], ...o[k] } : o[k];
    const d = this.data, num = (v, a, b) => Number.isFinite(v) ? clamp(Math.floor(v), a, b) : a; d.coins = num(d.coins, 0, 1e7); d.level = num(d.level, 1, 30); d.points = num(d.points, 0, 60); d.xp = num(d.xp, 0, 1e5); for (const k in d.stats) d.stats[k] = num(d.stats[k], 1, 20); d.last = num(d.last, 0, 24); if (!SKINS[d.skin]) d.skin = "emerald"; if (!ABILITIES[d.equip]) d.equip = "fire";
  },
  store() { try { localStorage.setItem("dragon-dash", JSON.stringify(this.data)); } catch (e) {} },
  reset() { const { sfx, music, touch, steer } = this.data; this.data = { ...this.fresh(), sfx, music, touch, steer }; this.store(); }
};

