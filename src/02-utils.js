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
  fresh: () => ({ v: 2, coins: 0, xp: 0, level: 1, points: 0, stats: { speed: 1, strength: 1, agility: 1 }, abilities: { fire: 1, shield: 0, dash: 0, gust: 0 }, equip: "fire", gear: {}, skins: { emerald: 1 }, skin: "emerald", stars: {}, best: {}, sfx: true, music: true, touch: "auto", steer: "normal", last: 0, races: 0, name: DEFAULT_NAME, dragon: "dart", dragons: {}, paint: {}, life: { win: 0, ko: 0, bash: 0, perfect: 0 } }),
  data: null,
  load() {
    let o; try { o = JSON.parse(localStorage.getItem("dragon-dash") || "{}"); } catch (e) { o = {}; }
    if (!o || typeof o !== "object") o = {}; if (!o.v) { o = { coins: o.scales || 0, best: o.best || {}, sfx: o.sound !== false, music: o.sound !== false }; }
    this.data = this.clean(o);
  },
  /* anything read from storage or a save code passes through here, so bad values can't break the game */
  clean(o) {
    const d = this.fresh(); for (const k in d) if (o[k] !== undefined && typeof o[k] === typeof d[k]) d[k] = typeof o[k] === "object" ? { ...d[k], ...o[k] } : o[k];
    const num = (v, a, b) => Number.isFinite(v) ? clamp(Math.floor(v), a, b) : a; d.coins = num(d.coins, 0, 1e7); d.level = num(d.level, 1, 30); d.points = num(d.points, 0, 60); d.xp = num(d.xp, 0, 1e5); for (const k in d.stats) d.stats[k] = num(d.stats[k], 1, 20); d.last = num(d.last, 0, 24); if (!SKINS[d.skin]) d.skin = "emerald"; if (!d.skins[d.skin]) d.skin = "emerald"; if (!d.abilities[d.equip]) d.equip = "fire";
    d.name = cleanName(d.name) || DEFAULT_NAME; for (const k in d.life) d.life[k] = num(d.life[k], 0, 1e6); d.life.win = Math.max(d.life.win, Object.values(d.stars).filter(v => v === 3).length); for (const k of Object.keys(d.paint)) if (!["body", "wing", "trail"].includes(k) || !/^#[0-9a-f]{6}$/i.test(d.paint[k])) delete d.paint[k];
    if (!DRAGONS[d.dragon] || !owns(d.dragon, d)) d.dragon = "dart"; return d;
  },
  /* Save code: every number in base 36, joined with dashes, last field is a checksum that catches
     typos. Best times are four digits each, in hundredths of a second. Fields are in this fixed order, so if the campaign, gear or skin lists ever change,
     raise the version and keep a reader for the old one. DD2 added the dragon, paint, name and
     lifetime counts after the DD1 fields. */
  code() {
    const d = this.data, n = v => Math.max(0, Math.round(v || 0)).toString(36), own = (list, have) => Object.keys(list).reduce((a, k, i) => a + (have[k] ? 1 << i : 0), 0), at = (list, k) => Math.max(0, Object.keys(list).indexOf(k));
    const f = [d.coins, d.xp, d.level, d.points, d.stats.speed, d.stats.strength, d.stats.agility, ...Object.keys(ABILITIES).map(k => d.abilities[k]), at(ABILITIES, d.equip), own(GEAR, d.gear), own(SKINS, d.skins), at(SKINS, d.skin), d.last, d.races, at(STEER, d.steer), (d.sfx ? 1 : 0) + (d.music ? 2 : 0)].map(n);
    f.push("s" + TRACKS.map(t => d.stars[t.id] || 0).join("").replace(/0+$/, ""), "t" + TRACKS.map(t => n(Math.min((d.best[t.id] || 0) * 100, 36 ** 4 - 1)).padStart(4, "0")).join("").replace(/(0000)+$/, "")); const P = c => n(d.paint[c] ? parseInt(d.paint[c].slice(1), 16) + 1 : 0); f.push(n(at(DRAGONS, d.dragon)), n(own(DRAGONS, d.dragons)), P("body"), P("wing"), P("trail"), n(d.life.win), n(d.life.ko), n(d.life.bash), n(d.life.perfect), "n" + [...new TextEncoder().encode(d.name)].map(b => b.toString(16).padStart(2, "0")).join(""));
    const body = "dd2-" + f.join("-"); return (body + "-" + this.sum(body)).toUpperCase();
  },
  sum(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); },
  /* returns a clean save, or null if the code is damaged or incomplete */
  decode(text) {
    const s = String(text).toLowerCase().replace(/[\u2010-\u2015\u2212]/g, "-").replace(/[^a-z0-9-]/g, ""), cut = s.lastIndexOf("-"), body = s.slice(0, cut); if (!/^dd[12]-/.test(s) || s.slice(cut + 1) !== this.sum(body)) return null;
    const f = body.split("-").slice(1); if (f.length !== (s[2] === "1" ? 21 : 31)) return null; const v = f.map(q => parseInt(q, 36)), pick = (list, bits) => Object.fromEntries(Object.keys(list).filter((k, i) => bits >> i & 1).map(k => [k, 1])), key = (list, i) => Object.keys(list)[i], stars = {}, best = {};
    const S = f[19].slice(1), B = f[20].slice(1); TRACKS.forEach((t, i) => { const a = clamp(+S[i] || 0, 0, 3), b = parseInt(B.slice(i * 4, i * 4 + 4), 36) || 0; if (a) stars[t.id] = a; if (b) best[t.id] = b / 100; });
    const C = i => v[i] ? "#" + (v[i] - 1).toString(16).padStart(6, "0").slice(-6) : undefined, extra = s[2] === "1" ? {} : { dragon: key(DRAGONS, v[21]), dragons: pick(DRAGONS, v[22]), paint: Object.fromEntries([["body", C(23)], ["wing", C(24)], ["trail", C(25)]].filter(p => p[1])), life: { win: v[26], ko: v[27], bash: v[28], perfect: v[29] }, name: new TextDecoder().decode(new Uint8Array((f[30].slice(1).match(/../g) || []).map(h => parseInt(h, 16)))) };
    return this.clean({ ...extra, coins: v[0], xp: v[1], level: v[2], points: v[3], stats: { speed: v[4], strength: v[5], agility: v[6] }, abilities: Object.fromEntries(Object.keys(ABILITIES).map((k, i) => [k, clamp(v[7 + i] || 0, 0, 5)])), equip: key(ABILITIES, v[11]), gear: pick(GEAR, v[12]), skins: { emerald: 1, ...pick(SKINS, v[13]) }, skin: key(SKINS, v[14]), last: v[15], races: v[16], steer: key(STEER, v[17]), sfx: !!(v[18] & 1), music: !!(v[18] & 2), touch: this.data.touch, stars, best });
  },
  quiet() { try { localStorage.setItem("dragon-dash", JSON.stringify(this.data)); } catch (e) {} },      // write without telling the cloud
  store() { this.quiet(); if (this.onStore) this.onStore(); },
  blankCode() { const d = this.data; this.data = this.fresh(); const c = this.code(); this.data = d; return c; },
  reset() { const { sfx, music, touch, steer } = this.data; this.data = { ...this.fresh(), sfx, music, touch, steer }; this.store(); }
};

