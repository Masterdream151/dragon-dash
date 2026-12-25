/* ============================== 4. TRACK ============================== */
class Track {
  constructor(def, outlineOnly) {
    this.def = def; this.theme = THEMES[def.theme];
    this.buildCenterline(); if (outlineOnly) return;    // map thumbnails need no more than this
    this.buildRacingLine();
    this.elements = []; this.buildElements();
    this.signs = []; this.buildSigns();
    this.decor = []; this.ponds = []; this.buildDecor();
    this.map = null;                                    // minimap, drawn lazily by the HUD
  }

  /* --- geometry ------------------------------------------------------- */
  static resample(pts, step) {                          // even spacing around a closed loop
    const n = pts.length, cum = [0];
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; cum.push(cum[i] + Math.hypot(b.x - a.x, b.y - a.y)); }
    const L = cum[n], count = Math.round(L / step), out = [];
    for (let k = 0, i = 0; k < count; k++) {
      const s = L * k / count; while (cum[i + 1] < s) i++;
      const a = pts[i], b = pts[(i + 1) % n], f = (s - cum[i]) / (cum[i + 1] - cum[i] || 1);
      out.push({ x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f), hw: lerp(a.hw, b.hw, f) });
    }
    out.len = L; return out;
  }
  static curvature(p, i, m) {                           // signed; positive = bends right
    const n = p.length, a = p[mod(i - m, n)], b = p[i], c = p[(i + m) % n];
    const ux = b.x - a.x, uy = b.y - a.y, vx = c.x - b.x, vy = c.y - b.y;
    return 2 * (ux * vy - uy * vx) / (Math.hypot(ux, uy) * Math.hypot(vx, vy) * Math.hypot(c.x - a.x, c.y - a.y) || 1);
  }
  /* Outline of a floor plan -> waypoints at the middle of every cell edge. */
  static fromPlan(def) {
    const R = def.plan, c = def.cell, on = (x, y) => R[y] && R[y][x] === "X", next = new Map();
    R.forEach((row, y) => [...row].forEach((q, x) => { if (q !== "X") return; if (!on(x, y - 1)) next.set(x + "," + y + ",0", [x, y, x + 1, y]); if (!on(x + 1, y)) next.set((x + 1) + "," + y + ",1", [x + 1, y, x + 1, y + 1]); if (!on(x, y + 1)) next.set((x + 1) + "," + (y + 1) + ",2", [x + 1, y + 1, x, y + 1]); if (!on(x - 1, y)) next.set(x + "," + (y + 1) + ",3", [x, y + 1, x, y]); }));
    const loop = []; let k = next.keys().next().value, dir = +k.split(",")[2];
    while (next.has(k)) { const e = next.get(k); next.delete(k); loop.push([e, dir]); for (const t of [1, 0, 3]) { const q = e[2] + "," + e[3] + "," + (dir + t) % 4; if (next.has(q)) { k = q; dir = (dir + t) % 4; break; } } }
    // start in the longest straight
    const n = loop.length; let best = 0, at = 0; for (let i = 0; i < n; i++) { let l = 1; while (l < n && loop[(i + l) % n][1] === loop[i][1]) l++; if (l > best) { best = l; at = i; } }
    const off = def.rev ? at + Math.floor((best - 1) * .35) : at + Math.ceil((best - 1) * .65), w = (def.warp ?? .13) * c, f = TAU / (4.6 * c), h = def.seed;
    const P = loop.map((_, i) => { const e = loop[(off + i) % n][0], x = (e[0] + e[2]) / 2 * c, y = (e[1] + e[3]) / 2 * c; return [x + Math.sin(y * f + h) * w, y + Math.sin(x * f + h * 1.7) * w]; });
    return def.rev ? [P[0], ...P.slice(1).reverse()] : P;
  }
  buildCenterline() {
    const z = this.def.scale || 1, P = (this.def.points || Track.fromPlan(this.def)).map(p => ({ x: p[0] * z, y: p[1] * z, hw: p[2] || this.def.width })), n = P.length;
    let raw = [];
    for (let i = 0; i < n; i++) {                       // closed Catmull-Rom spline
      const a = P[mod(i - 1, n)], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n];
      for (let k = 0; k < 24; k++) {
        const t = k / 24, t2 = t * t, t3 = t2 * t;
        const cr = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3);
        raw.push({ x: cr("x"), y: cr("y"), hw: lerp(b.hw, c.hw, t) });
      }
    }
    let p = Track.resample(raw, 14);
    for (let iter = 0; iter < 600; iter++) {            // ease corners tighter than the walls allow
      const m = p.length, hot = new Uint8Array(m); let any = false;
      for (let i = 0; i < m; i++) if (Math.abs(Track.curvature(p, i, 3)) * (p[i].hw + CONFIG.wall.width) > .84) { any = true; for (let k = -9; k <= 9; k++) hot[mod(i + k, m)] = 1; }
      if (!any) break;
      p = p.map((q, i) => { if (!hot[i]) return q; const a = p[mod(i - 3, m)], b = p[(i + 3) % m]; return { x: lerp(q.x, (a.x + b.x) / 2, .5), y: lerp(q.y, (a.y + b.y) / 2, .5), hw: q.hw }; });
      if (iter % 12 === 11) p = Track.resample(p, 14);
    }
    p = Track.resample(p, 14);
    this.n = p.length; this.length = p.len; this.step = p.len / this.n;
    this.S = p.map((q, i) => {
      const a = p[mod(i - 1, this.n)], b = p[(i + 1) % this.n], l = Math.hypot(b.x - a.x, b.y - a.y);
      const tx = (b.x - a.x) / l, ty = (b.y - a.y) / l;
      return { x: q.x, y: q.y, hw: q.hw, tx, ty, nx: -ty, ny: tx, k: Track.curvature(p, i, 4) };
    });
    const xs = p.map(q => q.x), ys = p.map(q => q.y);
    this.box = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
  }
  /* World position for distance s along the lap and lateral offset (px, + is right). */
  at(s, lat = 0) {
    const f = mod(s, this.length) / this.step, i = Math.floor(f) % this.n, t = f - Math.floor(f), a = this.S[i], b = this.S[(i + 1) % this.n];
    const nx = lerp(a.nx, b.nx, t), ny = lerp(a.ny, b.ny, t);
    return { x: lerp(a.x, b.x, t) + nx * lat, y: lerp(a.y, b.y, t) + ny * lat, tx: ny, ty: -nx, nx, ny, hw: lerp(a.hw, b.hw, t), i, k: a.k, ang: Math.atan2(-nx, ny) };
  }
  /* Nearest point on the track. `hint` is the last sample index: searching only nearby
     samples is fast and keeps neighbouring lanes of a hairpin from being confused. */
  project(x, y, hint, out) {
    const S = this.S, n = this.n; let best = 1e18, bi = 0;
    const from = hint < 0 ? 0 : hint - 14, to = hint < 0 ? n - 1 : hint + 14;
    for (let j = from; j <= to; j++) { const i = mod(j, n), q = S[i], d = (x - q.x) ** 2 + (y - q.y) ** 2; if (d < best) { best = d; bi = i; } }
    const q = S[bi], dx = x - q.x, dy = y - q.y, lat0 = dx * q.nx + dy * q.ny;
    let f = (dx * q.tx + dy * q.ty) / (this.step * Math.max(.2, 1 - q.k * lat0)), i = bi;
    f = clamp(f, -1, 1); if (f < 0) { i = mod(bi - 1, n); f += 1; }
    const a = S[i], b = S[(i + 1) % n];
    out.i = bi; out.s = mod((i + f) * this.step, this.length);
    out.nx = lerp(a.nx, b.nx, f); out.ny = lerp(a.ny, b.ny, f); out.tx = out.ny; out.ty = -out.nx;
    out.hw = lerp(a.hw, b.hw, f); out.k = q.k;
    out.lat = (x - lerp(a.x, b.x, f)) * out.nx + (y - lerp(a.y, b.y, f)) * out.ny;
    return out;
  }
  /* Elastic-band relaxation: gives AI and the scale trails a clean line through corners. */
  buildRacingLine() {
    const S = this.S, n = this.n, m = 6; let o = new Float32Array(n);
    for (let it = 0; it < 260; it++) {
      const next = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const a = mod(i - m, n), b = (i + m) % n, q = S[i];
        const tx = (S[a].x + S[a].nx * o[a] + S[b].x + S[b].nx * o[b]) / 2, ty = (S[a].y + S[a].ny * o[a] + S[b].y + S[b].ny * o[b]) / 2;
        next[i] = clamp(lerp(o[i], (tx - q.x) * q.nx + (ty - q.y) * q.ny, .6), -(q.hw - 52), q.hw - 52);
      }
      o = next;
    }
    this.line = o.map(v => v * .82);
    this.lineK = Float32Array.from(S, (q, i) => q.k / (1 - q.k * this.line[i]));
  }
  lineAt(s) { return this.line[Math.floor(mod(s, this.length) / this.step) % this.n]; }

  /* --- content -------------------------------------------------------- */
  buildElements() {
    const D = this.def, L = this.length, add = e => {
      const s = e.at * L;
      if (e.type === "scales") { const n = e.n || 6; for (let k = 0; k < n; k++) { const sk = lerp(s, e.to * L, k / (n - 1)), p = this.at(sk); this.elements.push(new Scale(this, sk, clamp(this.lineAt(sk) + (e.weave ? Math.sin(k * 1.3) * e.weave * p.hw : 0), 34 - p.hw, p.hw - 34), k)); } }
      else if (e.type === "orbs") for (const l of [-.6, 0, .6]) this.elements.push(new Orb(this, s, l * (this.at(s).hw - 30), {}));
      else {
        const p = this.at(s), r = e.r || 30; let lat = (e.lane || 0) * (p.hw - r);
        if ((e.type === "pillar" || e.type === "shroom") && p.hw - Math.abs(lat) - r < 72) lat = Math.sign(lat) * (p.hw - r * .55);     // no gap a dragon could wedge in
        this.elements.push(new ELEMENTS[e.type](this, s, lat, e));
      }
    };
    for (const e of [...(D.elements || []), ...this.layout()]) add(e);
    const bad = this.elements.filter(e => e.hazard);    // no scale may sit inside something that hurts
    this.elements = this.elements.filter(e => !(e instanceof Scale) || !bad.some(b => Math.hypot(b.x - e.x, b.y - e.y) < b.r + 34));
    this.hazards = bad; this.rings = this.elements.filter(e => e instanceof Ring || e instanceof Pad); this.orbs = this.elements.filter(e => e instanceof Orb);
    let t = 0; for (let i = 0; i < this.n; i++) t += this.step / Math.min(610, 3.9 / Math.max(1e-4, Math.abs(this.lineK[i]))); this.target = Math.round(t * CONFIG.laps * 1.1 + 2);   // time to beat for bonus XP
  }
  /* Fills the lap from the difficulty config: one thing per slot, never two hazards in a row. */
  layout() {
    const D = this.def, L = this.length, r = seeded(D.seed * 7 + 1), W = WORLDS[D.world], n = Math.floor(L / 330), slot = Array(n).fill(null), out = [], hand = !!D.elements;
    for (const e of D.elements || []) for (let s = e.at; s <= (e.to || e.at) + .001; s += .01) for (const o of e.type === "scales" ? [0] : [-.008, .008]) slot[mod(Math.floor((s + o) * n), n)] = "used";
    slot[0] = slot[n - 1] = "used";
    const bend = i => { let k = 0; for (let s = -80; s <= 80; s += 40) k = Math.max(k, Math.abs(this.S[Math.floor(mod((i + .5) / n * L + s, L) / this.step) % this.n].k)); return k; };
    const put = (type, want, ok = () => true) => { for (let d = 0; d < n; d++) for (const q of [want + d, want - d]) { const i = mod(Math.round(q), n); if (!slot[i] && ok(i)) { slot[i] = type; return i; } } return -1; };
    if (!hand) for (let k = 0; k < 4; k++) put("ring", (k + .45 + r() * .3) / 4 * n, i => bend(i) < 1 / 520);
    for (let k = 0; k < 3; k++) put("orbs", (k + .2 + r() * .3) / 3 * n, i => bend(i) < 1 / 330);
    if (!hand) for (let k = 0; k < 3; k++) put("pad", (k + .8) / 3 * n, i => bend(i) < 1 / 420);
    const calm = i => ![-1, 1].some(o => String(slot[mod(i + o, n)]).startsWith("haz")); for (let k = 0; k < D.haz; k++) put("haz" + k, (k + .5 + r() * .4) / D.haz * n, i => i > 1 && calm(i) && bend(i) < 1 / 210);
    slot.forEach((q, i) => {
      const at = (i + .5) / n, side = r() < .5 ? -1 : 1; if (!q) { if (!hand && r() < .85) out.push({ type: "scales", at: at - .38 / n, to: at + .38 / n, n: 6, weave: r() < .3 ? .3 : 0 }); return; } if (q === "used") return;
      if (!q.startsWith("haz")) { out.push({ type: q, at, lane: q === "orbs" ? 0 : (r() - .5) * .7 }); return; }
      const type = W.hazards[+q.slice(3) % W.hazards.length], spin = side * (1.5 + D.world * .25);
      out.push({ log: { type, at, lane: side, r: 44 }, shroom: { type, at, lane: side * .45, r: 26 }, briar: { type, at, lane: side * .7, r: 40 }, totem: { type, at, lane: side * .12, r: 50, spin }, pillar: { type, at, lane: side * .55, r: 28 }, gust: { type, at, lane: 0, side }, arch: { type, at, lane: 0 }, devil: { type, at, lane: 0, r: 32 }, mud: { type, at, lane: side * .55, r: 54 }, vent: { type, at, lane: side * .4, r: 34 } }[type]);
    });
    return out;
  }
  buildSigns() {                                        // arrow boards outside sharp corners
    let last = -99;
    this.S.forEach((q, i) => { if (Math.abs(q.k) > 1 / 330 && i - last >= 7) { last = i; const side = -Math.sign(q.k), o = side * (q.hw + CONFIG.wall.width + 16); this.signs.push({ x: q.x + q.nx * o, y: q.y + q.ny * o, ang: Math.atan2(q.ty, q.tx) }); } });
  }
  clearance(x, y) { let c = 1e9; for (let i = 0; i < this.n; i += 3) { const q = this.S[i]; c = Math.min(c, Math.hypot(x - q.x, y - q.y) - q.hw); } return c; }
  buildDecor() {
    const r = seeded(this.def.seed), t = this.theme, b = this.box, M = 980;
    for (let k = 0; k < 260 && !t.noPonds && this.ponds.length < (t.kit === "lava" ? 14 : 8); k++) {
      const x = lerp(b.x0 - 300, b.x1 + 300, r()), y = lerp(b.y0 - 300, b.y1 + 300, r()), rad = 90 + r() * 90;
      if (this.clearance(x, y) > rad + 70 && !this.ponds.some(p => Math.hypot(p.x - x, p.y - y) < p.r + rad + 120)) this.ponds.push({ x, y, r: rad, shape: Array.from({ length: 9 }, () => .82 + r() * .3) });
    }
    for (let gy = b.y0 - M; gy < b.y1 + M; gy += 112) for (let gx = b.x0 - M; gx < b.x1 + M; gx += 112) {
      const x = gx + r() * 90, y = gy + r() * 90, c = this.clearance(x, y), roll = r(), v = Math.floor(r() * 3), size = .8 + r() * .5;
      if (c < 52 || this.ponds.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 46)) continue;
      let kind = "flower";
      if (c > 84 && roll < t.treeRate) kind = "tree"; else if (roll < t.treeRate + t.rockRate) kind = "rock"; else if (roll < t.treeRate + t.rockRate + .12) kind = "shroom"; else if (roll < t.treeRate + t.rockRate + .24) kind = "bush";
      if (kind === "rock" && c < 74) kind = "bush";
      this.decor.push({ kind, x, y, v, size, flip: r() < .5 ? -1 : 1, h: kind === "tree" ? 46 + r() * 34 : kind === "shroom" ? 16 : 0 });
    }
    this.decor.sort((p, q) => p.y - q.y);
  }
}

