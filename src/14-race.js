/* ============================== 14. RACE ============================== */
class Race {
  constructor(track, camera, hooks, input, attract) {
    const D = track.def, sv = Save.data; this.track = track; this.camera = camera; this.hooks = hooks; this.fx = new Particles(); this.clock = 0; this.time = 0; this.count = 3.6; this.state = attract ? "attract" : "countdown"; this.edge = D.edge; this.order = []; this.shots = []; this.floats = []; this.freeze = 0; this.nerve = .45 + D.world * .16; this.lastYou = -9; this.hint = !attract && sv.races < 2;
    this.tally = { bash: 0, ko: 0, perfect: 0, pick: 0, xp: 0, coins: 0 };
    const dart = { ...DART, ...SKINS[sv.skin], name: "Dart", stats: DART.stats }; this.dragons = [new Dragon(dart, dartStats(sv.stats)), ...D.field.map(id => new Dragon(RIVALS[id]))]; this.player = this.dragons[0]; this.player.isPlayer = !attract;
    const slots = [4, 0, 1, 2, 3, 5];                    // Dart starts fifth
    this.dragons.forEach((d, i) => { const k = slots[i]; if (attract) d.place(track, -300 + i * 90, (i % 2 ? 1 : -1) * 40); else d.place(track, -(70 + Math.floor(k / 2) * 105 + (k % 2) * 42), (k % 2 ? 1 : -1) * track.S[0].hw * .42); d.pilot = i || attract ? new AIPilot(.4 + (i * 37 % 60) / 100, i + 1, d.spec.kind) : new PlayerPilot(input); });
    this.player.abilCd = 5; this.player.abilMax = 5; for (const e of track.elements) { if ("gone" in e) e.gone = 0; if (e.cool) e.cool.clear(); }
    camera.anchor = attract ? .42 : CONFIG.camera.anchor; camera.intro = attract ? 0 : 1; camera.snap(this.player); camera.punch = camera.punchV = camera.shk = 0; this.rank();
  }
  focus() { return this.player; }
  event(name, d) { if (d.isPlayer) this.hooks.event(name, d); }
  near(x, y) { return Math.hypot(x - this.player.x, y - this.player.y) < 700; }
  /* floating callout above a dragon; stacked so two at once stay readable */
  say(d, text, color = "#ffc62e", size = 26) { if (this.state === "attract") return; const row = this.floats.filter(f => f.d === d && f.t > .5).length % 3; this.floats.push({ d, x: d.x, y: d.y, text, color, size, t: 1.15, max: 1.15, row }); if (this.floats.length > 14) this.floats.shift(); }
  earn(xp, coins) { this.tally.xp += xp; this.tally.coins += coins; }
  hold(t) { this.freeze = Math.max(this.freeze, t); }    // hit-stop
  update(dt) {
    this.clock += dt;
    if (this.state === "countdown") { const a = Math.ceil(this.count); this.count -= dt; const b = Math.ceil(this.count); this.camera.intro = clamp((this.count - .5) / 2.6, 0, 1); if (b < a && b > 0 && b <= 3) this.hooks.event("beep"); if (this.count <= 0) { this.state = "racing"; this.hooks.event("go"); } } else this.time += dt;
    for (const e of this.track.elements) if (e.update) e.update(dt);
    for (const d of this.dragons) { d.pilot.update(d, dt, this); this.pace(d); d.update(dt, this); }
    this.contacts(); this.flyShots(dt);
    for (const d of this.dragons) { for (const e of this.track.elements) if (e.touch && !(d.ghost > 0 && e.hazard) && Math.abs(e.x - d.x) < 190 && Math.abs(e.y - d.y) < 190) e.touch(d, dt, this); d.collideWalls(this.track, this, dt); this.progress(d, dt); this.fx.dragon(d, dt); }
    for (let i = this.floats.length - 1; i >= 0; i--) { const f = this.floats[i]; f.x = f.d.x; f.y = f.d.y; if ((f.t -= dt) <= 0) this.floats.splice(i, 1); }
    this.fx.update(dt); this.rank(); this.camera.follow(this.player, dt, this.player.isPlayer);
  }
  frame() { for (const d of this.dragons) { const t = d.tail[6], x = t.x + View.ux * d.alt, y = t.y + View.uy * d.alt, max = d.nitro > 0 ? 26 : 16; if (d.boosting) d.trail.push({ x, y, p: 1 }); if (!d.boosting && d.trail.length) d.trail.shift(); while (d.trail.length > max) d.trail.shift(); } }
  pace(d) {                                             // gentle rubber band keeps the pack together
    if (d.isPlayer && !d.finished) { d.pace = 1; return; } const gap = (d.dist - this.player.dist) / this.track.length; d.pace = this.state === "attract" ? .9 : this.track.def.ai * lerp(.97, 1.015, d.pilot.skill) * (1 - clamp(gap, -.25, .3) * .26);
  }
  /* ---- combat ---- */
  contacts() {
    const D = this.dragons;
    for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) {
      const a = D[i], b = D[j], dx = b.x - a.x, dy = b.y - a.y, q = Math.hypot(dx, dy) || 1, sh = a.shield > 0 || b.shield > 0, m = a.r + b.r + (sh ? 26 : a.dashT > 0 || b.dashT > 0 ? 12 : 0); if (q >= m) continue;
      const nx = dx / q, ny = dy / q, wa = a.st.weight, wb = b.st.weight, push = Math.max(0, a.r + b.r - q); a.x -= nx * push * wb / (wa + wb); a.y -= ny * push * wb / (wa + wb); b.x += nx * push * wa / (wa + wb); b.y += ny * push * wa / (wa + wb);
      if (sh && (a.shield > 0) !== (b.shield > 0)) { const h = a.shield > 0 ? a : b, v = h === a ? b : a, s = h === a ? 1 : -1; if (v.stun <= 0 && !v.out && v.wake <= 0) { this.strike(h, v, nx * s, ny * s, 360, 24, "BURN!"); } continue; }
      const hitA = a.dashT > 0 && !a.out, hitB = b.dashT > 0 && !b.out;
      if (hitA !== hitB) { const h = hitA ? a : b, v = hitA ? b : a, s = hitA ? 1 : -1; h.dashT = 0; h.vx -= nx * s * 170; h.vy -= ny * s * 170; this.strike(h, v, nx * s, ny * s, CONFIG.bash.knock * h.st.knock, CONFIG.bash.damage * h.st.dmg * (v.isPlayer ? .8 : 1), "BASH!"); continue; }
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rel < 0) { const J = -rel * 1.45 / (1 / wa + 1 / wb); a.vx -= nx * J / wa; a.vy -= ny * J / wa; b.vx += nx * J / wb; b.vy += ny * J / wb; if (rel < -110) { this.fx.sparks((a.x + b.x) / 2 + View.ux * 20, (a.y + b.y) / 2 + View.uy * 20, ny, -nx, 5, "#ffe9a0"); this.event("bump", a); this.event("bump", b); } }
    }
  }
  /* one dragon hits another, by any means: knockback, damage, hit-stop, reward */
  strike(h, v, nx, ny, power, dmg, word) {
    const outBefore = v.out; if (!v.knock(nx, ny, power, this, { dmg, by: h })) return false; this.fx.puff(v.x, v.y, "#fff3cf", 4); this.event("hit", h); this.event("hit", v); if (h.isPlayer || v.isPlayer) this.hold(CONFIG.bash.hitStop);
    if (h.isPlayer) { this.camera.shake(7); if (!v.out || outBefore) { this.tally.bash++; this.earn(15, 3); this.say(v, word + " +15 XP", "#ffc62e", 26); } } return true;
  }
  knockout(v, by) {
    this.fx.shock(v.x, v.y, 110, "#ffc62e"); if (v.isPlayer) { this.say(v, "TUMBLE!", "#ff5a3c", 30); this.camera.shake(14); this.event("ko", v); this.hold(.07); }
    if (by && by.isPlayer && by !== v) { const c = Math.round(10 * by.st.koCoins); this.tally.ko++; this.earn(50, c); this.say(v, "KNOCKOUT! +50 XP", "#ff8a3a", 30); this.camera.kick(1.6); this.event("ko", by); this.hold(.08); }
  }
  /* ---- abilities: a held orb is used first, then the equipped slot if it has recharged ---- */
  mayHitYou() { if (this.clock - this.lastYou < 9 - this.track.def.world * 1.2) return false; this.lastYou = this.clock; return true; }
  targetFor(d) { let best = null, q = 640; const L = this.track.length; for (const o of this.dragons) if (o !== d && !o.finished) { let a = o.s - d.s; if (a > L / 2) a -= L; else if (a < -L / 2) a += L; if (a > 20 && a < q) { q = a; best = o; } } return best; }
  useAbility(d) {
    if (d.out || d.stun > 0) return; const own = d.isPlayer ? Save.data.abilities : null, eq = own && own[Save.data.equip] ? Save.data.equip : null; let id = d.held;
    if (id) d.held = null; else if (eq && d.abilCd <= 0) { id = eq; d.abilCd = d.abilMax = abilityCool(id, own[id]); } else { if (own) this.event("no", d); return; }
    const l = own ? Math.max(1, own[id]) : 1 + Math.floor(this.track.def.world / 2), c = ABILITIES[id].color; d.altV += 80;
    if (id === "fire") this.shoot(d, false, l); if (id === "shield") { d.shield = 4 + (l - 1) * .5; this.fx.shock(d.x, d.y, 90, c); this.event("shield", d); }
    if (id === "dash") { d.nitro = (1.6 + (l - 1) * .25) * d.st.nitro; d.launch(900, .2); this.fx.shock(d.x, d.y, 80, c); this.say(d, "BOOST!", "#8ff0ff", 30); this.event("nitro", d); }
    if (id === "gust") { const R = 220 + l * 28; this.fx.shock(d.x, d.y, R, "#d8ffc0"); this.fx.puff(d.x, d.y, "#e8ffe0", 10); this.event("gust", d); for (const o of this.dragons) if (o !== d && !o.finished) { const dx = o.x - d.x, dy = o.y - d.y, q = Math.hypot(dx, dy) || 1; if (q < R) this.strike(d, o, dx / q, dy / q, (370 + l * 45) * d.st.knock, 16 + l * 3, "GUST!"); } }
  }
  shoot(d, back, l = 1) { this.shots.push({ owner: d, s: d.s + (back ? -60 : 40), lat: d.pr.lat, v: back ? 0 : 640 + d.speed * .75, life: back ? 6 : 1.7, target: back ? null : this.targetFor(d), power: 340 + l * 45, dmg: 30 + l * 6, x: d.x, y: d.y }); if (d.isPlayer) this.event("fire", d); else if (this.near(d.x, d.y)) this.hooks.event("fire"); }
  flyShots(dt) {
    const T = this.track;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const q = this.shots[i]; q.life -= dt; q.s += q.v * dt; if (q.target) { let a = q.target.s - q.s; if (a > T.length / 2) a -= T.length; if (a > -10) q.lat = lerp(q.lat, q.target.pr.lat, damp(a < 260 ? 7 : 3, dt)); }
      const p = T.at(q.s, q.lat); q.x = p.x; q.y = p.y; if (Math.random() < dt * (q.v ? 70 : 22)) this.fx.add({ x: q.x + View.ux * 24, y: q.y + View.uy * 24, vx: rand(-40, 40), vy: rand(-40, 40), life: rand(.2, .5), r: rand(5, 11), c: ["#ffd34d", "#ff7a1f", "#5a4450"][Math.random() * 3 | 0], a: .8 });
      let hit = q.life <= 0; for (const d of this.dragons) if (d !== q.owner && !d.out && !d.finished && Math.hypot(d.x - q.x, d.y - q.y) < 20 + d.r) { const dir = q.v ? 1 : -1; this.strike(q.owner, d, p.tx * dir * .8 + p.nx * rand(-.6, .6), p.ty * dir * .8 + p.ny * rand(-.6, .6), q.power, q.dmg, "FIREBALL!"); this.fx.shock(q.x, q.y, 74, "#ff8a1f"); this.fx.burst(q.x, q.y, "#ff7a1f", 14); if (this.near(q.x, q.y)) this.hooks.event("boom"); hit = true; break; }
      if (hit) this.shots.splice(i, 1);
    }
  }
  /* ---- laps ----
     The track is cut into sectors that must be entered in order. Turning round and re-crossing
     the line enters the wrong sector, so nothing counts until you fly the whole lap.
     `dist` is the signed distance flown, which drives live placement. */
  progress(d, dt) {
    const L = this.track.length, s = d.pr.s; let ds = s - d.s; if (ds > L / 2) ds -= L; else if (ds < -L / 2) ds += L; d.s = s; d.dist += ds;
    const sector = Math.floor(s / L * CONFIG.sectors) % CONFIG.sectors; if (sector === (d.sector + 1) % CONFIG.sectors) { d.sector = sector; if (sector === 0) { d.laps++; if (d.laps > 0) this.lap(d); } }
    // rescue: anyone pinned for over a second is turned down the track and may slip through hazards
    d.ghost = (d.ghost || 0) - dt; d.pinT = d.speed < 55 && d.ctl.throttle && !d.out && this.state !== "countdown" ? (d.pinT || 0) + dt : 0;
    if (d.pinT > 1.1) { d.pinT = 0; d.ghost = d.wake = 1.2; d.heading = Math.atan2(d.pr.ty, d.pr.tx); d.vx = d.pr.tx * 260 - d.pr.nx * Math.sign(d.pr.lat) * 90; d.vy = d.pr.ty * 260 - d.pr.ny * Math.sign(d.pr.lat) * 90; }
    const along = d.vx * d.pr.tx + d.vy * d.pr.ty; d.wrongT = along < -60 ? d.wrongT + dt : 0;
    if (d.isPlayer && this.state === "racing") {         // a clean, fast, drifted corner pays out
      if (Math.abs(d.pr.k) > 1 / 420) { if (!d.turnT) d.turnHit = false; d.turnT += dt; if (d.drifting) d.turnDrift += dt; if (d.speed < 300) d.turnHit = true; }
      else if (d.turnT) { if (d.turnT > .45 && d.turnDrift > .25 && !d.turnHit) { this.tally.perfect++; this.earn(5, 0); d.energy = Math.min(1, d.energy + .15); this.say(d, "PERFECT TURN! +5 XP", "#9dff8a", 24); this.event("perfect", d); } d.turnT = d.turnDrift = 0; }
    }
  }
  lap(d) { if (this.state === "attract" || d.finished) return; if (d.laps >= CONFIG.laps) { d.finished = this.time; this.order.push(d); if (d === this.player) { d.isPlayer = false; d.pilot = new AIPilot(.6, 2); this.rank(); this.hooks.finish(this); } } else if (d.isPlayer) this.hooks.event(d.laps === CONFIG.laps - 1 ? "finalLap" : "lap", d); }
  rank() { this.standings = [...this.dragons].sort((a, b) => a.finished && b.finished ? this.order.indexOf(a) - this.order.indexOf(b) : a.finished ? -1 : b.finished ? 1 : b.dist - a.dist); this.standings.forEach((d, i) => d.place_ = i + 1); }
}

