/* ============================== 12. RENDERER ============================== */
class Renderer {
  constructor(canvas) { this.canvas = canvas; this.g = canvas.getContext("2d", { alpha: false }); this.scale = 1; this.slow = 0; this.frames = 0; this.before = 0; }
  resize(cam) { const w = innerWidth, h = innerHeight, r = Math.min(devicePixelRatio || 1, 2) * this.scale; this.w = w; this.h = h; this.r = r; this.canvas.width = Math.round(w * r); this.canvas.height = Math.round(h * r); cam.w = w; cam.h = h; }
  /* Slow device: drop resolution, not frame rate. If that did not help (a phone in low-power
     mode caps at 30 fps whatever we draw), go back to full sharpness and stop trying. */
  adapt(ms, cam) {
    this.slow = lerp(this.slow, ms, .05); if (++this.frames < 100 || this.before < 0) return; this.frames = 0; if (this.slow < 24) return;
    if (this.before && this.slow > this.before * .92) { this.scale = 1; this.before = -1; } else if (this.scale > .55) { this.before = this.slow; this.scale *= .8; } else return;
    this.resize(cam);
  }
  runs(T, v) {                                          // visible stretches of track, as index lists
    const vis = i => { const q = T.S[i], m = q.hw + 70; return q.x > v.x0 - m && q.x < v.x1 + m && q.y > v.y0 - m && q.y < v.y1 + m; };
    let start = -1; for (let i = 0; i < T.n; i++) if (!vis(i)) { start = i; break; } if (start < 0) return [Array.from({ length: T.n + 1 }, (_, i) => i % T.n)];
    const out = []; let cur = null; for (let k = 0; k <= T.n; k++) { const i = (start + k) % T.n; if (vis(i)) (cur = cur || []).push(i); else if (cur) { if (cur.length > 1) out.push(cur); cur = null; } } return out;
  }
  band(T, runs, a, b, h) { const g = this.g, S = T.S; const P = (q, o) => View.lift(q.x + q.nx * o, q.y + q.ny * o, h); g.beginPath(); for (const R of runs) { R.forEach((i, k) => { const p = P(S[i], a(S[i])); k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); for (let k = R.length - 1; k >= 0; k--) { const p = P(S[R[k]], b(S[R[k]])); g.lineTo(p[0], p[1]); } g.closePath(); } }
  edge(T, runs, f, h) { const g = this.g; g.beginPath(); for (const R of runs) R.forEach((i, k) => { const q = T.S[i], o = f(q), p = View.lift(q.x + q.nx * o, q.y + q.ny * o, h); k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); }
  world(race, cam, t) {
    const g = this.g, T = race.track, th = T.theme, A = Art.theme(T.def.theme), z = cam.z, W = CONFIG.wall, sw = this.w / z / 2 + 8, sh = this.h / z / 2 + 8, C = Math.abs(View.c), D = Math.abs(View.s), vw = sw * C + sh * D, vh = sw * D + sh * C;
    const v = this.v = { x0: cam.x - vw, y0: cam.y - vh, x1: cam.x + vw, y1: cam.y + vh }, seen = (o, m) => { const x = o.x - cam.x, y = o.y - cam.y; return Math.abs(x * View.c - y * View.s) < sw + m && Math.abs(x * View.s + y * View.c) < sh + m; };
    const k = z * this.r, rc = View.c * k, rs = View.s * k; g.setTransform(rc, rs, -rs, rc, (this.w / 2 + cam.ox) * this.r - cam.x * rc + cam.y * rs, (this.h / 2 + cam.oy) * this.r - cam.x * rs - cam.y * rc);
    // --- ground
    g.fillStyle = A.ground; g.fillRect(v.x0 - 20, v.y0 - 20, vw * 2 + 40, vh * 2 + 40);
    for (const p of T.ponds) if (seen(p, p.r + 40)) this.pond(p, t, th);
    for (const d of T.decor) if (d.kind === "flower" && seen(d, 50)) { const c = A.flower[d.v]; g.drawImage(c, d.x - c.ww / 2, d.y - c.hh / 2, c.ww, c.hh); }
    // --- track surface
    const R = this.runs(T, v), hw = q => q.hw;
    this.band(T, R, q => -q.hw - W.width, q => q.hw + W.width, -20); g.fillStyle = "#1a120640"; g.fill();
    this.band(T, R, q => -q.hw - 2, hwp => hwp.hw + 2, 0); g.fillStyle = A.path; g.fill();
    g.lineJoin = "round"; g.lineCap = "butt"; for (const e of [-1, 1]) { this.edge(T, R, q => e * (q.hw - 9), 0); g.lineWidth = 20; g.strokeStyle = th.pathDark; g.globalAlpha = .6; g.stroke(); g.globalAlpha = 1; }
    this.edge(T, R, () => 0, 0); g.setLineDash([34, 46]); g.lineWidth = 7; g.strokeStyle = th.pathLight; g.stroke(); g.setLineDash([]);
    this.startLine(T);
    for (const e of T.elements) if (e.drawGround && seen(e, 110)) e.drawGround(g, t);
    for (const d of race.dragons) if (seen(d, 90)) Art.shadow(g, d);
    // --- raised walls: dark face, then the lit top
    for (const e of [-1, 1]) {
      const a = q => e * q.hw, b = q => e * (q.hw + W.width);
      for (const h of [0, W.height * .33, W.height * .67]) { this.band(T, R, a, b, h); g.fillStyle = th.wallSide; g.fill(); }
      this.band(T, R, a, b, W.height); g.fillStyle = th.wallTop; g.fill(); g.lineWidth = 3; g.strokeStyle = "#3b1f0e"; g.stroke();
      this.edge(T, R, q => e * (q.hw + 9), W.height); g.lineWidth = 6; g.strokeStyle = th.wallLight; g.stroke();
    }
    for (const run of R) for (const i of run) if (i % 6 === 0) { const q = T.S[i]; for (const e of [-1, 1]) { const o = e * (q.hw + 13), p = View.lift(q.x + q.nx * o, q.y + q.ny * o, W.height); g.save(); g.translate(p[0], p[1]); g.rotate(-View.rot); g.drawImage(A.post, -19, -18, 38, 45); g.restore(); } }
    for (const s of T.signs) if (seen(s, 60)) { g.save(); g.translate(...View.lift(s.x, s.y, 34)); g.rotate(s.ang); g.drawImage(Art.sprites.sign, -24, -22, 48, 44); g.restore(); }
    // --- flying things, back to front
    for (const d of race.dragons) Art.trail(g, d);
    const items = T.elements.filter(e => e.draw && seen(e, 120)).concat(race.dragons.filter(d => seen(d, 160))); items.sort((a, b) => View.depth(a) - View.depth(b));
    for (const e of items) if (e instanceof Ring) e.draw(g, t);
    for (const e of items) if (e instanceof Dragon) { Art.dragon(g, e); Art.aura(g, e, t, race); } else if (!(e instanceof Ring)) e.draw(g, t);
    for (const e of items) if (e instanceof Ring) e.drawOver(g, t);
    for (const q of race.shots) if (seen(q, 40)) Art.fireball(g, q, t);
    race.fx.draw(g);
    if (race.player && race.state !== "attract" && !race.player.finished) { const p = race.player, y = -p.alt - 66 + Math.sin(t * 5) * 4; g.save(); g.translate(p.x, p.y); g.rotate(-View.rot); g.fillStyle = "#ffc62e"; g.strokeStyle = "#3b1f0e"; g.lineWidth = 4; g.lineJoin = "round"; g.beginPath(); g.moveTo(-11, y - 8); g.lineTo(11, y - 8); g.lineTo(0, y + 7); g.closePath(); g.stroke(); g.fill(); g.restore(); }
    // --- tall scenery leans away from the camera centre, which sells the height
    const f = race.focus();
    const tall = T.decor.filter(d => d.kind !== "flower" && seen(d, 150)).sort((a, b) => View.depth(a) - View.depth(b));
    for (const d of tall) {
      const lean = d.h * .0011, x = d.x + (d.x - cam.x) * lean + View.ux * d.h * .5, y = d.y + (d.y - cam.y) * lean + View.uy * d.h * .5, c = (d.kind === "tree" ? A.tree : d.kind === "rock" ? A.rock : d.kind === "shroom" ? A.shroom : A.bush)[d.v], w = c.ww * d.size, h = c.hh * d.size;
      g.fillStyle = "#1a120640"; g.beginPath(); g.ellipse(d.x + (View.c - View.ux) * w * .13, d.y - (View.s + View.uy) * w * .13, w * .4, h * .32, 0, 0, TAU); g.fill();
      if (d.kind === "tree" && (th.kit === "forest" || th.kit === "bog")) { g.lineCap = "round"; for (const [q, col] of [[19, "#2c1608"], [12, "#8a5227"]]) { g.lineWidth = q * d.size; g.strokeStyle = col; g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(x, y); g.stroke(); } }
      g.globalAlpha = d.kind === "tree" && Math.hypot(x - f.x, y - f.y + 20) < 96 * d.size ? .45 : 1; g.save(); g.translate(x, y); g.rotate(-View.rot); g.scale(d.flip, 1); g.drawImage(c, -w / 2, -h / 2, w, h); g.restore(); g.globalAlpha = 1;
    }
    for (const e of T.elements) if (e.drawTop && seen(e, 300)) e.drawTop(g, Math.hypot(e.x - f.x, e.y - f.y) < 170 ? .4 : 1);
    this.arch(T, t);
    if (th.shafts) { g.save(); g.translate(cam.x, cam.y); g.rotate(-View.rot); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 6; i++) { const w = 1500, x = mod(i * 397 + t * 18, w) - w / 2 + 160; g.fillStyle = i % 2 ? "#fff4a010" : "#fff4a018"; g.beginPath(); g.moveTo(x, -sh); g.lineTo(x + 110, -sh); g.lineTo(x - 260, sh); g.lineTo(x - 420, sh); g.fill(); } g.restore(); }
    if (th.kit !== "lava") { g.globalAlpha = .16; } else g.globalAlpha = 0; for (let i = 0; i < 5; i++) { const x = mod(i * 1130 + t * 26, 5200) - 700, y = (i * 733) % 2900 - 200; if (x > v.x0 - 900 && x < v.x1 && y > v.y0 - 560 && y < v.y1) g.drawImage(Art.sprites.cloud, x, y, 900, 560); } g.globalAlpha = 1;
    this.air(th, cam, t, sw, sh);
  }
  /* tint, plus drifting pollen, wisps, fireflies or embers. Positions are pure maths, nothing is stored */
  air(th, cam, t, sw, sh) {
    const g = this.g, [c, drift, kind] = th.ambient, R = sw + sh, n = 34; if (th.tint) { g.fillStyle = th.tint; g.fillRect(cam.x - R, cam.y - R, R * 2, R * 2); }
    g.fillStyle = c; for (let i = 0; i < n; i++) { const a = i * 2.4, x = cam.x - R + mod(i * 397.3 + t * (kind === "wisp" ? 70 : 14) * Math.cos(a) - cam.x * 1.0, R * 2), y = cam.y - R + mod(i * 611.7 + t * 14 * Math.sin(a) - cam.y, R * 2), rise = t * Math.abs(drift) * .35 + i * 40, X = x + View.ux * (drift < 0 ? rise % 120 : 26) + Math.sin(t * 1.3 + i) * 12, Y = y + View.uy * (drift < 0 ? rise % 120 : 26) + Math.cos(t * 1.1 + i) * 12, pulse = .5 + .5 * Math.sin(t * 2.6 + i * 1.7);
      if (kind === "glow") { g.globalAlpha = .18 * pulse; g.beginPath(); g.arc(X, Y, 15, 0, TAU); g.fill(); g.globalAlpha = .4 + .6 * pulse; g.beginPath(); g.arc(X, Y, 3.6, 0, TAU); g.fill(); } else if (kind === "wisp") { g.globalAlpha = .3; g.beginPath(); g.ellipse(X, Y, 26, 5, 0, 0, TAU); g.fill(); } else { g.globalAlpha = .55 * pulse; g.beginPath(); g.arc(X, Y, 3, 0, TAU); g.fill(); } }
    g.globalAlpha = 1;
  }
  pond(p, t, th) {
    const g = this.g, n = p.shape.length, blob = (k, dy) => { const P = p.shape.map((s, i) => [p.x + Math.cos(i / n * TAU) * p.r * s * k, p.y + dy + Math.sin(i / n * TAU) * p.r * .78 * s * k]); g.beginPath(); P.forEach((a, i) => { const b = P[(i + 1) % n], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; i ? 0 : g.moveTo((P[n - 1][0] + a[0]) / 2, (P[n - 1][1] + a[1]) / 2); g.quadraticCurveTo(a[0], a[1], x, y); }); g.closePath(); g.fill(); };
    const C = th.pond, hot = th.kit === "lava"; for (const [i, k, dy] of [[0, 1.12, 0], [1, 1.07, 0], [2, 1, 0], [3, .93, 5], [4, hot ? .5 + Math.sin(t + p.x) * .06 : .6, 8]]) { g.fillStyle = C[i]; blob(k, dy); }
    g.strokeStyle = "#ffffffcc"; g.lineWidth = 4; g.lineCap = "round"; for (let i = 0; i < 4; i++) { const a = i * 1.9 + p.r, x = p.x + Math.cos(a) * p.r * .45 + Math.sin(t + i) * 8, y = p.y + Math.sin(a) * p.r * .4; g.beginPath(); g.arc(x, y + 12, 18, -2.2, -.9); g.stroke(); }
    if (hot) return; for (let i = 0; i < 3; i++) { const a = i * 2.2 + p.x, x = p.x + Math.cos(a) * p.r * .6, y = p.y + Math.sin(a) * p.r * .45; g.fillStyle = "#1f7f3a"; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 15, .4, 5.9); g.fill(); g.fillStyle = "#4fb748"; g.beginPath(); g.moveTo(x, y - 2); g.arc(x, y - 2, 12, .4, 5.9); g.fill(); }
  }
  startLine(T) { const g = this.g, q = T.S[0]; g.save(); g.translate(q.x, q.y); g.rotate(Math.atan2(q.ty, q.tx)); const n = 12, c = q.hw * 2 / n; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? "#3b1f0e" : "#fff6da"; g.fillRect(-c + j * c, -q.hw + i * c, c + .5, c + .5); } g.restore(); }
  arch(T, t) {                                          // bunting across the start line
    const g = this.g, q = T.S[0], o = q.hw + 14, a = [q.x - q.nx * o, q.y - q.ny * o], b = [q.x + q.nx * o, q.y + q.ny * o], h = 74, ta = View.lift(a[0], a[1], h), tb = View.lift(b[0], b[1], h); g.lineCap = "round";
    for (const [p, e] of [[a, ta], [b, tb]]) for (const [w, c] of [[15, "#3b1f0e"], [9, "#e0a254"]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(e[0], e[1]); g.stroke(); }
    const n = 9, P = i => { const f = i / n; return [lerp(ta[0], tb[0], f) + q.tx * Math.sin(f * Math.PI) * 26, lerp(ta[1], tb[1], f) + q.ty * Math.sin(f * Math.PI) * 26 + Math.sin(t * 3 + i) * 2]; };
    g.lineWidth = 4; g.strokeStyle = "#3b1f0e"; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(...P(i)); g.stroke();
    g.lineWidth = 3; g.lineJoin = "round"; for (let i = 0; i < n; i++) { const p = P(i + .12), r = P(i + .88), m = P(i + .5); g.fillStyle = ["#ff5a3c", "#ffc62e", "#4cc3f5"][i % 3]; g.beginPath(); g.moveTo(...p); g.lineTo(...r); g.lineTo(m[0] - View.ux * 26, m[1] - View.uy * 26); g.closePath(); g.fill(); g.stroke(); }
    for (const p of [ta, tb]) { g.fillStyle = "#ffc62e"; g.beginPath(); g.arc(p[0], p[1], 9, 0, TAU); g.fill(); g.stroke(); }
  }
}

