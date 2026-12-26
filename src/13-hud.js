/* ============================== 13. HUD ============================== */
class HUD {
  constructor(r) { this.r = r; this.lines = 0; this.msg = null; }
  say(text, time = 1.2, color = "#ffc62e") { this.msg = { text, t: time, max: time, color }; }
  text(s, x, y, size, fill, align = "left", w = .2) { const g = this.r.g; g.font = `400 ${size}px "Lilita One",Impact,sans-serif`; g.textAlign = align; g.textBaseline = "alphabetic"; g.lineJoin = "round"; g.lineWidth = Math.max(4, size * w); g.strokeStyle = "#3b1f0e"; g.strokeText(s, x, y); g.fillStyle = fill; g.fillText(s, x, y); return g.measureText(s).width; }
  plate(x, y, w, h) { const g = this.r.g; for (const [c, a, b, r] of [["#6d3b19", 0, 4, 16], ["#9a5a2b", 0, 0, 16], ["#3b1f0eaa", 4, 4, 12]]) { g.fillStyle = c; g.beginPath(); g.roundRect(x + a, y + (a ? a : b), w - a * 2, h - a * 2, r); g.fill(); } }
  meter(x, y, w, h, f, c) { const g = this.r.g; g.fillStyle = "#ffffff26"; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); if (f > .03) { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w * clamp(f, 0, 1), h, h / 2); g.fill(); } }
  draw(race, dt, touch, input, cam) {
    const g = this.r.g, W = this.r.w, H = this.r.h, d = race.player, R = this.r.r; g.setTransform(R, 0, 0, R, 0, 0); g.globalAlpha = 1; this.speedLines(d, dt, W, H); if (race.state === "attract") return;
    // position, lap, scales
    this.plate(10, 10, 158, 78); const pw = this.text(d.place_, 24, 72, 58, "#ffc62e"); this.text("/" + race.dragons.length, 26 + pw, 70, 26, "#fff6da");
    this.text("Lap " + clamp(d.laps + 1, 1, CONFIG.laps) + "/" + CONFIG.laps, 156, 41, 20, "#fff", "right"); g.drawImage(Art.sprites.scale, 106, 50, 23, 26); this.text(d.scales, 134, 72, 20, "#ffe27a");
    // speed, fire (orange), stamina (green)
    const bw = touch ? 158 : 224, bh = 70, bx = touch ? 10 : 18, by = touch ? 98 : H - 88, n = 14, sx = bx + 12, sw = (bw - 66) / n; this.plate(bx, by, bw, bh);
    for (let i = 0; i < n; i++) { g.fillStyle = d.speed / 950 * n > i ? (i < 8 ? "#7be05a" : i < 11 ? "#ffc62e" : "#ff6a3a") : "#ffffff22"; const h = 7 + i * .75; g.fillRect(sx + i * sw, by + 28 - h, sw - 2, h); }
    this.text(Math.round(d.speed * .36), bx + bw - 12, by + 27, 20, "#fff", "right");
    this.meter(sx, by + 35, bw - 24, 9, d.energy, d.drifting ? "#fff09a" : "#ff8a1f"); const st = d.stamina / d.st.stam; this.meter(sx, by + 49, bw - 24, 9, st, st > .5 ? "#5fd070" : st > .25 ? "#ffd23e" : "#ff4a3a");
    if (!touch) { const x = bx + bw + 46, y = by + 36; this.ability(g, x, y, 31, d); this.text(input.gp ? input.gp.names.top : "E", x + (input.gp ? 20 : 27), y + 32, 18, "#fff", "center"); }
    this.minimap(race, W, H); if (touch && input.active) this.pad(input);
    // callouts pinned to the action
    for (const f of race.floats) { const p = cam.toScreen(f.x, f.y), k = f.t / f.max, pop = 1 + clamp((k - .85) / .15, 0, 1) * .6; g.globalAlpha = clamp(k * 3, 0, 1); this.text(f.text, clamp(p.x, 84, W - 84), clamp(p.y - 74 - f.row * 27 - (1 - k) * 42, 180, H - 40), f.size * pop, f.color, "center", .22); } g.globalAlpha = 1;
    const c = race.count; if (race.state === "countdown" && c <= 3) { const f = 1 - (c - Math.floor(c - 1e-6)), k = 1 + (1 - Math.min(1, f * 4)) * .7; this.text(Math.ceil(c), W / 2, H * .4, Math.min(170, W * .36, H * .4) * k, "#ffc62e", "center", .12); }
    if (race.state === "countdown" && race.hint) { const N = input.gp && input.gp.names, L = N ? ["Left stick turns. Dart flies by himself.", N.low + " to boost, " + N.left + " to bash", N.top + " for abilities, " + N.right + " to brake"] : touch ? ["Left and right pad: turn. Boost burns fire.", "Drift and grab scales to refill it. Bash rivals!"] : ["A D turn, W fly, Space boost, Shift bash, E ability", "Drift and grab scales to refill your fire"]; L.forEach((s, i) => this.text(s, W / 2, H * .5 + i * 24, Math.min(19, W / 22), "#fff", "center")); }
    if (this.msg) { const m = this.msg; m.t -= dt; g.globalAlpha = clamp(m.t * 4, 0, 1); const k = 1 + clamp((m.t - m.max + .15) / .15, 0, 1) * .5; let s = Math.min(76, W * .15, H * .16) * k; g.font = `400 ${s}px "Lilita One",Impact,sans-serif`; const mw = g.measureText(m.text).width; if (mw > W * .9) s *= W * .9 / mw; this.text(m.text, W / 2, H * .32, s, m.color, "center", .15); g.globalAlpha = 1; if (m.t <= 0) this.msg = null; }
    if (d.wrongT > .7 && race.state === "racing" && !d.finished) { g.globalAlpha = .7 + .3 * Math.sin(race.clock * 10); this.text("Wrong way!", W / 2, H * .46, Math.min(56, W * .12), "#ff5a3c", "center", .16); g.globalAlpha = 1; }
  }
  /* round ability slot with a cooldown sweep; a held orb always goes first */
  ability(g, x, y, r, d) { const id = d.held || Save.data.equip, ready = d.held || d.abilCd <= 0, f = d.held ? 1 : clamp(1 - d.abilCd / d.abilMax, 0, 1); g.save(); g.translate(x, y); g.fillStyle = "#3b1f0e"; g.beginPath(); g.arc(0, 0, r + 5, 0, TAU); g.fill(); g.fillStyle = d.held ? "#a45ae8" : ready ? "#6a3f9c" : "#4d3a5c"; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.save(); g.scale(r / 31, r / 31); g.globalAlpha = ready ? 1 : .45; Art.icon(g, id); g.restore(); g.globalAlpha = 1; g.lineWidth = 5; g.lineCap = "round"; g.strokeStyle = d.held ? "#fff09a" : ready ? "#7be05a" : "#c9a2ff"; g.beginPath(); g.arc(0, 0, r + 2, -TAU / 4, -TAU / 4 + TAU * f); g.stroke(); g.restore(); }
  speedLines(d, dt, W, H) {
    this.lines += ((d.boosting ? 1 : 0) - this.lines) * damp(7, dt || .001); if (this.lines < .04 || REDUCED) return; const g = this.r.g; g.strokeStyle = "#fff"; g.lineCap = "round";
    for (let i = 0; i < 20; i++) { const e = rand(1) < .5 ? -1 : 1, x = W / 2 + e * W * rand(.3, .52), y = rand(H), l = rand(50, 170); g.globalAlpha = this.lines * .4; g.lineWidth = rand(1.5, 4.5); g.beginPath(); g.moveTo(x, y); g.lineTo(x + e * l * .12, y + l); g.stroke(); } g.globalAlpha = 1;
  }
  static outline(g, T, x, y, size, w, line, edge) { const b = T.box, pad = w * 1.2, k = (size - pad * 2) / Math.max(b.x1 - b.x0, b.y1 - b.y0), ox = x + size / 2 - (b.x0 + b.x1) / 2 * k, oy = y + size / 2 - (b.y0 + b.y1) / 2 * k; g.lineJoin = "round"; for (const [lw, c] of [[w * 1.7, edge], [w, line]]) { g.beginPath(); for (let i = 0; i < T.n; i += 4) g.lineTo(ox + T.S[i].x * k, oy + T.S[i].y * k); g.closePath(); g.lineWidth = lw; g.strokeStyle = c; g.stroke(); } const q = T.S[0]; g.strokeStyle = "#fff"; g.lineWidth = w * .5; g.beginPath(); g.moveTo(ox + (q.x - q.nx * 170) * k, oy + (q.y - q.ny * 170) * k); g.lineTo(ox + (q.x + q.nx * 170) * k, oy + (q.y + q.ny * 170) * k); g.stroke(); return p => [ox + p.x * k, oy + p.y * k]; }
  minimap(race, W, H) {
    const g = this.r.g, s = clamp(Math.min(W, H) * .32, 104, 172), x = W - s - 10, y = 66, T = race.track; this.plate(x, y, s, s);
    if (!T.map || T.map.ww !== s) { let f; T.map = Art.canvas(s, s, q => f = HUD.outline(q, T, 6, 6, s - 12, 7, "#ffe9b0", "#1c0d05")); T.mapFn = f; } g.drawImage(T.map, x, y, s, s);
    for (const d of race.dragons) if (d !== race.player) { const [px, py] = T.mapFn(d), b = d.spec.kind === "boss"; g.fillStyle = b ? "#ffd23e" : "#1c0d05"; g.beginPath(); g.arc(x + px, y + py, b ? 6.6 : 5.6, 0, TAU); g.fill(); g.fillStyle = d.spec.body; g.beginPath(); g.arc(x + px, y + py, 4, 0, TAU); g.fill(); }
    const d = race.player, [px, py] = T.mapFn(d); g.save(); g.translate(x + px, y + py); g.rotate(d.heading); g.fillStyle = "#fff"; g.strokeStyle = "#1c0d05"; g.lineWidth = 2.5; g.lineJoin = "round"; g.beginPath(); g.moveTo(13, 0); g.lineTo(-7, -8); g.lineTo(-3, 0); g.lineTo(-7, 8); g.closePath(); g.stroke(); g.fill(); g.fillStyle = d.spec.body; g.beginPath(); g.arc(0, 0, 3.6, 0, TAU); g.fill(); g.restore();
  }
  /* left/right steering pad; drag anywhere else on the left works too */
  pad(input) {
    const g = this.r.g, p = input.ptr, q = p && !p.mouse && !p.fixed ? { x: p.ox, y: p.oy } : input.pad(), dx = p && !p.mouse ? clamp(p.x - q.x, -54, 54) : 0; g.save(); g.translate(q.x, q.y); g.globalAlpha = p ? .95 : .7; g.fillStyle = "#3b1f0e88"; g.strokeStyle = "#fff6da"; g.lineWidth = 4; g.beginPath(); g.roundRect(-80, -40, 160, 80, 40); g.fill(); g.stroke();
    for (const e of [-1, 1]) { g.fillStyle = dx * e > 5 ? "#ffc62e" : "#fff6da"; g.beginPath(); g.moveTo(e * 66, 0); g.lineTo(e * 42, -18); g.lineTo(e * 42, 18); g.closePath(); g.fill(); } g.fillStyle = "#ffc62e"; g.strokeStyle = "#3b1f0e"; g.beginPath(); g.arc(dx * .7, 0, 21, 0, TAU); g.fill(); g.stroke(); g.restore();
  }
}

