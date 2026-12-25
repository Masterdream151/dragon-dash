/* ============================== 5. ELEMENTS ==============================
   Interface: update(dt) / touch(dragon, dt, race) / drawGround(g,t) / draw(g,t) / drawOver(g,t).
   Only implement what an element needs. Register new types in ELEMENTS below.   */
class Element {
  constructor(track, s, lat, o) {
    const p = track.at(s, lat); Object.assign(this, { s, lat, x: p.x, y: p.y, tx: p.tx, ty: p.ty, nx: p.nx, ny: p.ny, ang: p.ang, r: o.r || 40, phase: s * .01 }); this.cool = new Map();
  }
  local(d) { const dx = d.x - this.x, dy = d.y - this.y; return [dx * this.tx + dy * this.ty, dx * this.nx + dy * this.ny]; }
  ready(d, now, wait) { if ((this.cool.get(d) || -9) + wait > now) return false; this.cool.set(d, now); return true; }
}
class Ring extends Element {                            // wind gate: big launch
  constructor(t, s, lat, o) { super(t, s, lat, { r: 58, ...o }); this.flash = 0; this.lily = t.theme.kit === "bog"; }
  update(dt) { this.flash = Math.max(0, this.flash - dt * 2.2); }
  touch(d, dt, race) {
    const [a, b] = this.local(d);
    if (Math.abs(a) < 26 && Math.abs(b) < this.r && this.ready(d, race.clock, 1)) { this.flash = 1; d.launch(900 * (d.st.launch || 1), 1); race.fx.ring(this, d); race.event("ring", d); }
  }
  arc(g, a0, a1, k = 1) {
    g.beginPath();
    for (let i = 0; i <= 18; i++) { const a = lerp(a0, a1, i / 18), c = Math.cos(a) * this.r * k, s = Math.sin(a) * this.r * k; const up = CONFIG.flight.altitude + s * .5; g.lineTo(this.x + this.nx * c + this.tx * s * .3 + View.ux * up, this.y + this.ny * c + this.ty * s * .3 + View.uy * up); }
  }
  half(g, t, a0, a1) {
    const pulse = 1 + Math.sin(t * 5 + this.phase) * .03 + this.flash * .25; g.lineCap = "butt";
    for (const [w, c] of [[26, "#7fe9ff33"], [17, "#0f6fb0"], [12, "#4fd8ff"], [5, "#f2ffff"]]) { this.arc(g, a0, a1, pulse); g.lineWidth = w + this.flash * 8; g.strokeStyle = c; g.stroke(); }
    this.arc(g, a0, a1, pulse); g.setLineDash([13, 24]); g.lineDashOffset = -t * 70; g.lineWidth = 12; g.strokeStyle = "#ffd23e"; g.stroke(); g.setLineDash([]);
  }
  drawGround(g) { g.fillStyle = "#4fd8ff30"; g.save(); g.translate(this.x, this.y); g.rotate(this.ang); if (this.lily) { g.fillStyle = "#1f5a36"; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, this.r + 8, .3, TAU - .3); g.fill(); g.fillStyle = "#58b85a"; g.beginPath(); g.moveTo(4, 0); g.arc(4, 0, this.r - 2, .3, TAU - .3); g.fill(); g.fillStyle = "#8fffd040"; } g.fillRect(-26, -this.r, 52, this.r * 2); g.restore(); }
  draw(g, t) { this.half(g, t, 0, Math.PI); }
  drawOver(g, t) {
    this.half(g, t, Math.PI, TAU);
    g.strokeStyle = "#ffffffaa"; g.lineWidth = 3; g.lineCap = "round";
    for (let i = 0; i < 4; i++) { const p = mod(t * 1.4 + i * .25, 1), l = (i - 1.5) * this.r * .42; g.globalAlpha = Math.sin(p * Math.PI) * .8; const x = this.x + this.nx * l + this.tx * (p * 90 - 30) + View.ux * 24, y = this.y + View.uy * 24 + this.ny * l + this.ty * (p * 90 - 30); g.beginPath(); g.moveTo(x, y); g.lineTo(x + this.tx * 26, y + this.ty * 26); g.stroke(); }
    g.globalAlpha = 1;
  }
}
class Pad extends Element {                             // ground arrows: smaller push
  constructor(t, s, lat, o) { super(t, s, lat, { r: 44, ...o }); }
  touch(d, dt, race) { const [a, b] = this.local(d); if (Math.abs(a) < 52 && Math.abs(b) < this.r + 6 && this.ready(d, race.clock, .8)) { d.launch(730, .45); race.event("pad", d); } }
  drawGround(g, t) {
    g.save(); g.translate(this.x, this.y); g.rotate(this.ang);
    g.fillStyle = "#0d5c93"; g.beginPath(); g.roundRect(-54, -this.r, 108, this.r * 2, 16); g.fill();
    g.fillStyle = "#1e8fd0"; g.beginPath(); g.roundRect(-49, -this.r + 5, 98, this.r * 2 - 10, 12); g.fill();
    for (let i = 0; i < 3; i++) { const on = mod(t * 3 - i, 3) < 1; g.fillStyle = on ? "#fff6a8" : "#ffc62e"; const x = -38 + i * 28; g.beginPath(); g.moveTo(x, -28); g.lineTo(x + 24, 0); g.lineTo(x, 28); g.lineTo(x - 2, 14); g.lineTo(x + 8, 0); g.lineTo(x - 2, -14); g.fill(); }
    g.restore();
  }
}
class Totem extends Element {                           // spinning wind turbine
  constructor(t, s, lat, o) { super(t, s, lat, { r: 58, ...o }); this.hazard = true; this.spin = o.spin || 1.6; this.rot = this.phase; }
  update(dt) { this.rot += this.spin * dt; }
  touch(d, dt, race) {
    const dx = d.x - this.x, dy = d.y - this.y, q = Math.hypot(dx, dy) || 1, R = this.r + 10;
    if (q < 18 + d.r) { d.bump(dx / q, dy / q, 18 + d.r - q, race, .6); return; }
    if (q > R + d.r * .5) return;
    const rel = mod(Math.atan2(dy, dx) - this.rot, Math.PI / 2), off = Math.min(rel, Math.PI / 2 - rel) * q;
    if (off < 11 + d.r * .55 && this.ready(d, race.clock, .55)) {     // a sail swats you along its spin
      const dir = Math.sign(this.spin); d.knock(-dy / q * dir * .8 + dx / q * .6, dx / q * dir * .8 + dy / q * .6, 300, race, { dmg: 12, kind: "swat" }); d.vx *= .82; d.vy *= .82;
      race.event("totem", d);
    }
  }
  drawGround(g) { g.fillStyle = "#3a1c0a44"; g.beginPath(); g.ellipse(this.x + 12, this.y + 8, this.r, this.r * .9, 0, 0, TAU); g.fill(); }
  draw(g) {
    const z = 30; g.save(); g.translate(this.x, this.y); g.rotate(-View.rot); g.lineJoin = "round"; g.strokeStyle = "#3b1f0e"; g.lineWidth = 4;
    g.fillStyle = "#8a5227"; g.beginPath(); g.ellipse(0, 2, 21, 17, 0, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = "#c98746"; g.beginPath(); g.roundRect(-16, -z, 32, z + 10, 8); g.fill(); g.stroke();
    g.fillStyle = "#fff6da"; g.beginPath(); g.arc(-7, -8, 4.5, 0, TAU); g.arc(7, -8, 4.5, 0, TAU); g.fill(); g.fillStyle = "#3b1f0e"; g.beginPath(); g.arc(-6, -8, 2, 0, TAU); g.arc(6, -8, 2, 0, TAU); g.fill(); g.fillRect(-7, 1, 14, 3);
    g.translate(0, -z + 4); g.rotate(View.rot + this.rot);
    for (let i = 0; i < 4; i++) {
      g.rotate(TAU / 4); g.fillStyle = i % 2 ? "#4cc3f5" : "#ff6b4a"; g.beginPath(); g.moveTo(10, -6); g.lineTo(this.r + 10, -13); g.quadraticCurveTo(this.r + 18, 0, this.r + 8, 9); g.lineTo(10, 6); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = "#ffffff55"; g.beginPath(); g.moveTo(16, -4); g.lineTo(this.r + 6, -9); g.lineTo(this.r + 6, -3); g.lineTo(16, 0); g.fill();
    }
    g.fillStyle = "#ffc62e"; g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fill(); g.stroke(); g.restore();
  }
}
class Pillar extends Element {                          // solid rock
  constructor(t, s, lat, o) { super(t, s, lat, { r: 30, ...o }); this.hazard = true; }
  touch(d, dt, race) { const dx = d.x - this.x, dy = d.y - this.y, q = Math.hypot(dx, dy) || 1, m = this.r + d.r - 4; if (q < m) d.bump(dx / q, dy / q, m - q, race, .55); }
  drawGround(g) { g.fillStyle = "#3a1c0a44"; g.beginPath(); g.ellipse(this.x + 16, this.y + 8, this.r * 1.15, this.r * .85, 0, 0, TAU); g.fill(); }
  draw(g) {
    const r = this.r, h = 40; g.save(); g.translate(this.x, this.y); g.rotate(-View.rot); g.lineJoin = "round"; g.strokeStyle = "#3b2a22"; g.lineWidth = 4;
    g.fillStyle = "#77675d"; g.beginPath(); g.moveTo(-r, 2); g.lineTo(-r * .82, -h); g.lineTo(r * .82, -h); g.lineTo(r, 2); g.quadraticCurveTo(0, r * .95, -r, 2); g.fill(); g.stroke();
    g.fillStyle = "#5b4d46"; g.beginPath(); g.moveTo(r * .2, -h + 12); g.lineTo(r * .82, -h); g.lineTo(r, 2); g.quadraticCurveTo(r * .7, r * .5, r * .3, r * .55); g.fill();
    g.fillStyle = "#b7a595"; g.beginPath(); g.ellipse(0, -h, r * .84, r * .6, 0, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = "#6fc04a"; g.beginPath(); g.ellipse(-r * .16, -h - 3, r * .5, r * .3, -.2, 0, TAU); g.fill();
    g.fillStyle = "#a5e06a"; g.beginPath(); g.ellipse(-r * .26, -h - 6, r * .24, r * .12, -.2, 0, TAU); g.fill(); g.restore();
  }
}
class Briar extends Element {                           // thorn patch: drags you down
  constructor(t, s, lat, o) { super(t, s, lat, { r: 46, ...o }); this.hazard = true; this.soft = true; const r = seeded(s | 0); this.vines = Array.from({ length: 9 }, () => [r() * TAU, .3 + r() * .5, 14 + r() * 14, r() * TAU]); }
  touch(d, dt, race) {
    if (d.nitro > 0 || Math.hypot(d.x - this.x, d.y - this.y) > this.r + d.r * .3) return;
    const k = Math.exp(-(d.boosting ? .7 : 1.7) * dt); d.vx *= k; d.vy *= k; if (!d.isPlayer) d.heading += Math.sin(race.clock * 34) * .9 * dt; d.tangled = .12;
    if (this.ready(d, race.clock, .3)) race.fx.leaves(d.x, d.y); if (d.isPlayer && this.ready(this, race.clock, .5)) race.event("briar", d);
  }
  drawGround(g) {
    const R = this.r; g.save(); g.translate(this.x, this.y); g.lineJoin = g.lineCap = "round";
    g.fillStyle = "#2c1a2a55"; g.beginPath(); g.ellipse(4, 6, R * 1.12, R, 0, 0, TAU); g.fill();
    g.fillStyle = "#2f5a2c"; g.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, q = R * (i % 2 ? .84 : 1.08); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); g.strokeStyle = "#1c2f1a"; g.lineWidth = 4; g.stroke();
    for (const pass of [["#3b1d2c", 9], ["#8a3f63", 5]]) for (const [a, q, r, b] of this.vines) { g.strokeStyle = pass[0]; g.lineWidth = pass[1]; g.beginPath(); g.arc(Math.cos(a) * q * R, Math.sin(a) * q * R, r, b, b + 4.2); g.stroke(); }
    for (const [a, q, r, b] of this.vines) { const x = Math.cos(a) * q * R + Math.cos(b + 2) * r, y = Math.sin(a) * q * R + Math.sin(b + 2) * r; g.fillStyle = "#ff6fa0"; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); g.fillStyle = "#ffd9e6"; g.beginPath(); g.arc(x - 1, y - 1, 2.5, 0, TAU); g.fill(); }
    g.restore();
  }
}
class Scale extends Element {                           // golden dragon scale (coin)
  constructor(t, s, lat, k) { super(t, s, lat, { r: 16 }); this.gone = 0; this.phase = k * .5; this.hx = this.x; this.hy = this.y; }
  update(dt) { if (this.gone > 0) this.gone -= dt; if (this.x !== this.hx) { const k = damp(3, dt); this.x += (this.hx - this.x) * k; this.y += (this.hy - this.y) * k; if (Math.abs(this.x - this.hx) < .1) { this.x = this.hx; this.y = this.hy; } } }
  touch(d, dt, race) {
    if (this.gone > 0 || !d.isPlayer) return; const q = Math.hypot(d.x - this.x, d.y - this.y); if (q > 48) { if (d.st.magnet && q < 175) { const k = 1000 * dt / q; this.x += (d.x - this.x) * k; this.y += (d.y - this.y) * k; } return; }
    this.gone = 11; d.scales++; race.tally.pick++; d.energy = Math.min(1, d.energy + CONFIG.boost.perScale); race.fx.sparkle(this.x + View.ux * 24, this.y + View.uy * 24); this.x = this.hx; this.y = this.hy; race.event("scale", d);
  }
  drawGround(g) { if (this.gone > 0) return; g.fillStyle = "#3a1c0a40"; g.beginPath(); g.ellipse(this.x + 6, this.y + 3, 11, 7, 0, 0, TAU); g.fill(); }
  draw(g, t) {
    if (this.gone > 0) return;
    const w = Math.cos(t * 3.2 + this.phase), y = -22 + Math.sin(t * 3 + this.phase) * 4;
    g.save(); g.translate(this.x, this.y); g.rotate(-View.rot); g.drawImage(Art.sprites.scale, -17 * Math.abs(w) - 1, y - 19, 34 * Math.abs(w) + 2, 38); g.restore();
  }
}
class Orb extends Element {                             // ability orb: whoever flies through holds one ability
  constructor(t, s, lat, o) { super(t, s, lat, { r: 20 }); this.gone = 0; }
  update(dt) { if (this.gone > 0) this.gone -= dt; }
  touch(d, dt, race) {
    if (this.gone > 0 || d.held || d.tumble > 0 || Math.hypot(d.x - this.x, d.y - this.y) > 50) return; this.gone = 7; const back = d.place_ > 3;
    const bag = back ? ["fire", "dash", "dash", "gust", "shield", "fire"] : ["fire", "fire", "shield", "gust", "dash"]; d.held = bag[Math.random() * bag.length | 0]; race.fx.burst(this.x, this.y, ABILITIES[d.held].color, 10); if (d.isPlayer) race.say(d, ABILITIES[d.held].name + "!", ABILITIES[d.held].color, 24); race.event("orb", d);
  }
  drawGround(g) { if (this.gone > 0) return; g.fillStyle = "#1a120640"; g.beginPath(); g.arc(this.x + 5, this.y + 5, 13, 0, TAU); g.fill(); }
  draw(g, t) {
    if (this.gone > 0) return; const id = ["fire", "shield", "dash", "gust"][Math.floor(t * 2.2 + this.phase) % 4], y = -26 + Math.sin(t * 3 + this.phase) * 4; g.save(); g.translate(this.x, this.y); g.rotate(-View.rot);
    g.globalAlpha = .3 + Math.sin(t * 6) * .08; g.fillStyle = "#e6b8ff"; g.beginPath(); g.arc(0, y, 31, 0, TAU); g.fill(); g.globalAlpha = 1; g.fillStyle = "#6a2fb0"; g.strokeStyle = "#2b1046"; g.lineWidth = 3.5; g.beginPath(); g.arc(0, y, 21, 0, TAU); g.fill(); g.stroke(); g.translate(0, y); g.scale(.62, .62); Art.icon(g, id); g.scale(1 / .62, 1 / .62);
    g.fillStyle = "#ffffff99"; g.beginPath(); g.ellipse(-8, -11, 6, 4, -.6, 0, TAU); g.fill(); g.restore();
  }
}
class Shroom extends Element {                          // bouncy mushroom
  constructor(t, s, lat, o) { super(t, s, lat, { r: 26, ...o }); this.hazard = true; this.boing = 0; this.cap = t.theme.caps[0]; }
  update(dt) { this.boing = Math.max(0, this.boing - dt * 3); }
  touch(d, dt, race) { const dx = d.x - this.x, dy = d.y - this.y, q = Math.hypot(dx, dy) || 1, m = this.r + d.r; if (q >= m) return; d.bump(dx / q, dy / q, m - q, race, .4); if (this.ready(d, race.clock, .3)) { this.boing = 1; d.vx += dx / q * 260; d.vy += dy / q * 260; d.altV += 170; race.event("boing", d); if (d.isPlayer) race.say(d, "BOING!", "#ff9ad0", 26); } }
  drawGround(g) { g.fillStyle = "#1a120640"; g.beginPath(); g.ellipse(this.x + 10, this.y + 8, this.r * 1.2, this.r, 0, 0, TAU); g.fill(); }
  draw(g) { const k = 1 + Math.sin(this.boing * 14) * this.boing * .25, r = this.r * 1.25; g.save(); g.translate(this.x, this.y); g.rotate(-View.rot); g.scale(2 - k, k); g.lineWidth = 4; g.strokeStyle = "#3b1f0e"; g.fillStyle = "#fff0d4"; g.beginPath(); g.roundRect(-11, -18, 22, 26, 9); g.fill(); g.stroke(); g.fillStyle = this.cap; g.beginPath(); g.ellipse(0, -24, r, r * .78, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "#ffffffcc"; for (const [x, y, q] of [[-12, -32, 6], [8, -35, 5], [15, -20, 5], [-4, -17, 6], [-21, -18, 4]]) { g.beginPath(); g.ellipse(x, y, q, q * .8, 0, 0, TAU); g.fill(); } g.restore(); }
}
class Log extends Element {                             // fallen log sticking out from one wall
  constructor(t, s, lat, o) { super(t, s, lat, { r: 44, ...o }); this.hazard = true; }
  touch(d, dt, race) { const [a, b] = this.local(d), c = clamp(b, -this.r, this.r), dy = b - c, q = Math.hypot(a, dy) || 1, m = 17 + d.r; if (q < m) d.bump((this.tx * a + this.nx * dy) / q, (this.ty * a + this.ny * dy) / q, m - q, race, .5); }
  drawGround(g) {
    const R = this.r + 10; g.save(); g.translate(this.x, this.y); g.rotate(this.ang); g.fillStyle = "#1a120650"; g.beginPath(); g.roundRect(-14, -R + 6, 40, R * 2, 14); g.fill(); g.lineWidth = 4; g.strokeStyle = "#3b1f0e"; g.fillStyle = "#8a5227"; g.beginPath(); g.roundRect(-18, -R, 36, R * 2, 14); g.fill(); g.stroke();
    g.fillStyle = "#a96a36"; g.beginPath(); g.roundRect(-11, -R + 4, 12, R * 2 - 8, 6); g.fill(); g.strokeStyle = "#5d3216"; g.lineWidth = 2.5; for (let y = -R + 16; y < R - 10; y += 20) { g.beginPath(); g.moveTo(-8, y); g.lineTo(6, y + 6); g.stroke(); } g.fillStyle = "#6fc04a"; for (const [x, y, q] of [[-6, -R * .5, 12], [4, R * .3, 10], [-3, R * .6, 7]]) { g.beginPath(); g.ellipse(x, y, q * .8, q, 0, 0, TAU); g.fill(); } g.restore();
  }
}
class Mud extends Element {                             // sticky pool
  constructor(t, s, lat, o) { super(t, s, lat, { r: 54, ...o }); this.hazard = this.soft = true; }
  touch(d, dt, race) { if (d.nitro > 0 || Math.hypot(d.x - this.x, d.y - this.y) > this.r + 6) return; const k = Math.exp(-(d.boosting ? .8 : 1.9) * dt); d.vx *= k; d.vy *= k; if (this.ready(d, race.clock, .16)) race.fx.puff(d.x, d.y, "#5a4a2c", 2); if (d.isPlayer && this.ready(this, race.clock, .5)) race.event("mud", d); }
  drawGround(g, t) { const R = this.r; for (const [k, c] of [[1.1, "#2a2416"], [1, "#54452a"], [.72, "#6d5a37"]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, q = R * k * (1 + Math.sin(a * 3 + this.phase) * .08); g.lineTo(this.x + Math.cos(a) * q, this.y + Math.sin(a) * q); } g.fill(); } for (let i = 0; i < 4; i++) { const p = mod(t * .7 + i * .27, 1), a = i * 2.3; g.globalAlpha = 1 - p; g.strokeStyle = "#a08c5c"; g.lineWidth = 3; g.beginPath(); g.arc(this.x + Math.cos(a) * R * .5, this.y + Math.sin(a) * R * .5, 3 + p * 11, 0, TAU); g.stroke(); } g.globalAlpha = 1; }
}
class Gust extends Element {                            // crosswind: shoves you sideways
  constructor(t, s, lat, o) { super(t, s, lat, { r: 120, ...o }); this.side = o.side || 1; this.hw = t.at(s).hw; }
  touch(d, dt) { const [a] = this.local(d); if (Math.abs(a) > 110 || d.nitro > 0) return; const p = 560 * dt / d.st.weight * this.side; d.vx += this.nx * p; d.vy += this.ny * p; }
  drawGround(g, t) { g.save(); g.translate(this.x, this.y); g.rotate(this.ang); g.scale(1, this.side); g.fillStyle = "#ffffff30"; g.fillRect(-110, -this.hw, 220, this.hw * 2); g.strokeStyle = "#ffffffdd"; g.lineCap = "round"; for (let i = 0; i < 9; i++) { const p = mod(t * .9 + i * .37, 1), x = -95 + i * 24, y = lerp(-this.hw, this.hw - 40, p); g.globalAlpha = Math.sin(p * Math.PI) * .9; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 34); g.moveTo(x - 7, y + 26); g.lineTo(x, y + 34); g.lineTo(x + 7, y + 26); g.stroke(); } g.globalAlpha = 1; g.restore(); }
}
class Arch extends Element {                            // rock arch that pinches the track
  constructor(t, s, lat, o) { super(t, s, 0, { r: 22 }); this.hw = t.at(s).hw; this.feet = [-1, 1].map(e => [this.x + this.nx * e * (this.hw - 2), this.y + this.ny * e * (this.hw - 2)]); }
  touch(d, dt, race) { for (const [x, y] of this.feet) { const dx = d.x - x, dy = d.y - y, q = Math.hypot(dx, dy) || 1, m = 24 + d.r; if (q < m) d.bump(dx / q, dy / q, m - q, race, .5); } }
  drawTop(g, fade = 1) { const [a, b] = this.feet, A = View.lift(a[0], a[1], 90), B = View.lift(b[0], b[1], 90); g.lineCap = "round"; for (const [w, c] of [[58, "#3b1f14"], [50, "#7a3a1c"]]) for (const [f, e] of [[a, A], [b, B]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(...f); g.lineTo(...e); g.stroke(); } const m = [(A[0] + B[0]) / 2 + this.tx * 26, (A[1] + B[1]) / 2 + this.ty * 26]; g.globalAlpha = fade; for (const [w, c, o] of [[62, "#3b1f14", 0], [54, "#c56a34", 0], [20, "#eb9a58", 9]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(A[0] + View.ux * o, A[1] + View.uy * o); g.quadraticCurveTo(m[0] + View.ux * o, m[1] + View.uy * o, B[0] + View.ux * o, B[1] + View.uy * o); g.stroke(); } g.globalAlpha = 1; }
}
class Devil extends Element {                           // wandering dust devil
  constructor(t, s, lat, o) { super(t, s, lat, { r: 32, ...o }); this.hazard = this.soft = true; this.home = t.at(s); this.amp = this.home.hw - 46; this.t = this.phase; this.dark = t.def.world === 4; }
  update(dt) { this.t += dt * .9; this.lat = Math.sin(this.t) * this.amp; this.x = this.home.x + this.nx * this.lat; this.y = this.home.y + this.ny * this.lat; }
  touch(d, dt, race) { if (d.nitro > 0) return; const dx = d.x - this.x, dy = d.y - this.y, q = Math.hypot(dx, dy) || 1; if (q > this.r + d.r * .6 || !this.ready(d, race.clock, 1)) return; d.vx = d.vx * .7 - dy / q * 200; d.vy = d.vy * .7 + dx / q * 200; d.altV += 260; d.stun = Math.max(d.stun, .28); race.fx.puff(d.x, d.y, this.dark ? "#c2552a" : "#e8c890", 7); race.event("totem", d); if (d.isPlayer) race.say(d, "WHOOSH!", "#ffe0a0", 26); }
  draw(g, t) { g.save(); g.translate(this.x, this.y); g.rotate(-View.rot); for (let i = 0; i < 6; i++) { const y = -i * 13, w = 13 + i * 6, x = Math.sin(t * 5 + i * .8) * (3 + i); g.globalAlpha = .75 - i * .07; g.fillStyle = this.dark ? (i % 2 ? "#8a3a1c" : "#ff8a3a") : (i % 2 ? "#c99a5c" : "#f3d9a0"); g.beginPath(); g.ellipse(x, y, w, w * .42, 0, 0, TAU); g.fill(); g.strokeStyle = "#fff8"; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, w * .8, w * .3, 0, t * 9 + i, t * 9 + i + 2.2); g.stroke(); } g.globalAlpha = 1; g.restore(); }
}
class Vent extends Element {                            // flame vent: bubbles, then blows
  constructor(t, s, lat, o) { super(t, s, lat, { r: 34, ...o }); this.hazard = true; this.t = this.phase; }
  update(dt) { this.t += dt; } get stage() { return mod(this.t, 3); }
  touch(d, dt, race) { if (this.stage < 1.9 || Math.hypot(d.x - this.x, d.y - this.y) > this.r + d.r * .5 || !this.ready(d, race.clock, 1)) return; const a = Math.atan2(d.y - this.y, d.x - this.x); d.knock(Math.cos(a), Math.sin(a), 260, race, { dmg: 22, kind: "burn" }); race.event("boom", d); }
  drawGround(g, t) { const w = clamp(this.stage - .9, 0, 1), R = this.r; g.fillStyle = "#1c1016"; g.beginPath(); g.arc(this.x, this.y, R + 6, 0, TAU); g.fill(); g.fillStyle = "#5a4048"; g.beginPath(); g.arc(this.x, this.y, R, 0, TAU); g.fill(); g.fillStyle = `rgb(${150 + w * 105},${50 + w * 110},20)`; g.beginPath(); g.arc(this.x, this.y, R - 8, 0, TAU); g.fill(); g.strokeStyle = "#1c1016"; g.lineWidth = 6; for (let i = -1; i < 2; i++) { g.beginPath(); g.moveTo(this.x + this.tx * i * 13 - this.nx * (R - 9), this.y + this.ty * i * 13 - this.ny * (R - 9)); g.lineTo(this.x + this.tx * i * 13 + this.nx * (R - 9), this.y + this.ty * i * 13 + this.ny * (R - 9)); g.stroke(); } }
  draw(g, t) { if (this.stage < 1.9) return; const k = Math.min(1, (this.stage - 1.9) * 6, (3 - this.stage) * 6); g.save(); g.translate(this.x, this.y); g.rotate(-View.rot); for (const [r, c] of [[30, "#ff4a1f"], [21, "#ff9a1f"], [12, "#ffe98a"]]) { g.fillStyle = c; g.globalAlpha = .9; g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(-r * 1.2, -40 * k, Math.sin(t * 22 + r) * 7, -92 * k * (r / 30 + .3)); g.quadraticCurveTo(r * 1.2, -40 * k, r, 0); g.quadraticCurveTo(0, r * .7, -r, 0); g.fill(); } g.globalAlpha = 1; g.restore(); }
}
const ELEMENTS = { ring: Ring, pad: Pad, totem: Totem, pillar: Pillar, briar: Briar, log: Log, shroom: Shroom, mud: Mud, gust: Gust, arch: Arch, devil: Devil, vent: Vent };

