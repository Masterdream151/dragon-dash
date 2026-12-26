/* ============================== 6. DRAGON ============================== */
CONFIG.boost.top_ = CONFIG.flight.boostTop;
const PLAIN = { top: 1, accel: 1, turn: 1, weight: 1, stam: 100, grip: 1, knock: 1, dmg: 1, cool: 1, guard: 1, launch: 1, nitro: 1, koCoins: 1, magnet: false };
class Dragon {
  constructor(spec, st) {
    this.spec = spec; this.st = { ...PLAIN, ...spec.stats, ...st }; this.r = CONFIG.flight.radius * spec.size; this.isPlayer = false;
    this.ctl = { steer: 0, throttle: 0, brake: 0, boost: false };            // written by a pilot, read by update()
    this.pr = {}; this.tail = Array.from({ length: 7 }, () => ({ x: 0, y: 0 })); this.trail = [];
  }
  place(track, s, lat) {
    const p = track.at(s, lat);
    Object.assign(this, { x: p.x, y: p.y, vx: 0, vy: 0, heading: p.ang, spin: 0, bank: 0, alt: CONFIG.flight.altitude, altV: 0, flap: rand(TAU), energy: .5, launchT: 0, dashT: 0, dashCd: 0, dashSide: 0, stun: 0, tangled: 0, speed: 0, slip: 0, boosting: false, drifting: false, scales: 0, wrongT: 0,
      stamina: this.st.stam, stamWait: 0, tumble: 0, wake: 0, shield: 0, nitro: 0, held: null, abilCd: 0, abilMax: 1, by: null, byT: 0, roll: 0, turnT: 0, turnDrift: 0, turnHit: false,
      s: mod(s, track.length), dist: s, sector: CONFIG.sectors - 1, laps: -1, finished: null, place_: 1 });
    this.trail.length = 0; this.tail.forEach((q, i) => { q.x = p.x - p.tx * (20 + i * 9); q.y = p.y - p.ty * (20 + i * 9); }); track.project(this.x, this.y, -1, this.pr);
  }
  get out() { return this.tumble > 0; }
  /* ---- impulses ---- */
  launch(speed, time) { const c = Math.cos(this.heading), s = Math.sin(this.heading), f = this.vx * c + this.vy * s; if (f < speed) { this.vx += c * (speed - f); this.vy += s * (speed - f); } this.launchT = Math.max(this.launchT, time); this.altV += 120; }
  bash(side, race) {                                    // side: -1 left, 1 right
    if (this.dashCd > 0 || this.stun > 0 || this.out) return; const b = CONFIG.bash, c = Math.cos(this.heading), s = Math.sin(this.heading);
    this.dashT = b.time; this.dashCd = b.cooldown * this.st.cool; this.dashSide = side; this.vx += -s * side * b.kick + c * b.lunge; this.vy += c * side * b.kick + s * b.lunge; this.altV += 70; race.event("dash", this);
  }
  /* Every hit lands here. o: { dmg, by, kind }. Returns false when a shield ate it. */
  knock(nx, ny, power, race, o = {}) {
    if (this.shield > 0) { race.fx.burst(this.x, this.y, "#ffb52e", 8); if (this.isPlayer || o.by === race.player) race.say(this, "BLOCKED!", "#ffd76a", 24); race.event("block", this); return false; }
    if (this.wake > 0) return false;
    power /= this.st.weight; this.vx += nx * power; this.vy += ny * power; this.altV -= 150; this.spin += this.isPlayer ? 0 : rand(-5, 5); const hard = power > 230;
    this.stun = Math.max(this.stun, clamp(.25 + power / 900, .3, .85)); this.turnHit = true; if (o.by) { this.by = o.by; this.byT = 1.6; }
    race.fx.sparks(this.x + View.ux * 20, this.y + View.uy * 20, nx, ny, 12, "#fff2a8"); race.fx.scales(this.x, this.y, this.spec.body, hard ? 10 : 5); if (this.isPlayer) { race.camera.shake(9); race.say(this, "STUNNED!", "#ff9a7a", 25); }
    this.hurt(o.dmg || 0, race, o.by); return true;
  }
  hurt(n, race, by) {
    if (this.out || this.wake > 0 || this.finished) return; this.stamina -= n * this.st.guard; this.stamWait = CONFIG.stamina.wait; if (this.stamina > 0) return;
    this.stamina = 0; this.tumble = CONFIG.stamina.tumble; this.roll = 0; race.fx.puff(this.x, this.y, "#5a5260", 9); race.fx.scales(this.x, this.y, this.spec.body, 14); race.knockout(this, by || (this.byT > 0 ? this.by : null));
  }
  bump(nx, ny, depth, race, bounce) {                   // hit something solid; n points away from it
    this.x += nx * depth; this.y += ny * depth; const vn = this.vx * nx + this.vy * ny; if (vn >= 0) return;
    this.vx -= nx * vn * (1 + bounce); this.vy -= ny * vn * (1 + bounce); const k = 1 - Math.min(.28, -vn / 1100); this.vx *= k; this.vy *= k;
    if (vn < -70) {
      race.fx.sparks(this.x - nx * this.r + View.ux * 18, this.y - ny * this.r + View.uy * 18, nx, ny, Math.min(18, -vn / 22), "#ffd76a"); this.altV -= 60; this.turnHit = true; if (this.isPlayer) race.camera.shake(Math.min(12, -vn / 34)); race.event("bump", this);
      if (this.byT > 0 && this.by && vn < -130 && !this.out) { const by = this.by; this.byT = 0; if (by.isPlayer) race.say(this, "SLAM!", "#ffb52e", 27); this.stun = Math.max(this.stun, .5); this.hurt(20 * by.st.dmg, race, by); }      // bashed into a wall
    } else if (this.isPlayer && this.speed > 260 && Math.random() < .12) race.fx.sparks(this.x - nx * this.r + View.ux * 12, this.y - ny * this.r + View.uy * 12, nx, ny, 2, "#ffb52e");
  }
  /* ---- one physics step ---- */
  update(dt, race) {
    const F = CONFIG.flight, st = this.st, c = this.ctl, live = race.state !== "countdown", hurt = this.out ? 0 : this.stun > 0 ? .35 : 1;
    this.stun -= dt; this.dashT -= dt; this.dashCd -= dt; this.launchT -= dt; this.tangled -= dt; this.shield -= dt; this.nitro -= dt; this.abilCd -= dt; this.byT -= dt; this.wake -= dt;
    if (this.tumble > 0) { this.tumble -= dt; this.roll += dt * 11; if (this.tumble <= 0) { this.roll = 0; this.stamina = st.stam * CONFIG.stamina.wake; this.stun = 0; this.wake = 1.2; } }
    else if ((this.stamWait -= dt) <= 0) this.stamina = Math.min(st.stam, this.stamina + CONFIG.stamina.regen * dt);
    // steering: snappy, a touch lazier at very high speed
    const speed = Math.hypot(this.vx, this.vy), steer = clamp(c.steer, -1, 1) * hurt, authority = clamp(speed / 160, .35, 1) * lerp(1, .84, clamp((speed - 520) / 380, 0, 1));
    if (live) { this.spin += (steer * F.turn * st.turn * authority - this.spin) * damp(F.turnSnap * (.6 + st.turn * .4), dt); this.heading += this.spin * dt; }
    // boost: launches and nitro are free, holding the button burns fire
    const free = this.launchT > 0 || this.nitro > 0, fire = c.boost && this.energy > .02 && this.stun <= 0 && !this.out && live; this.boosting = !this.out && (fire || free);
    if (fire && !free) this.energy -= CONFIG.boost.burn * dt; this.energy = clamp(this.energy + CONFIG.boost.trickle * dt, 0, 1);
    // split velocity along the nose, so sideways slide can be bled off slowly (= drift)
    const cx = Math.cos(this.heading), sy = Math.sin(this.heading); let f = this.vx * cx + this.vy * sy, l = -this.vx * sy + this.vy * cx;
    const top = F.top * st.top * (this.pace || 1), drag = F.thrust / F.top; let push = live && !this.out ? c.throttle * drag * top * st.accel : 0;
    if (this.boosting) push = drag * top * (this.nitro > 0 ? 1.85 : CONFIG.boost.top_) * st.accel;
    f += (push - drag * f * (push > 0 ? st.accel : this.out ? 1.3 : .62)) * dt; if (c.brake && live) f = f > 0 ? Math.max(0, f - F.brake * c.brake * dt) : Math.max(-110, f - 200 * dt);
    this.drifting = Math.abs(l) > 85 && f > 180 && this.dashT <= 0 && this.stun <= 0;
    const l2 = l * Math.exp(-(this.dashT > 0 ? .6 : (this.drifting ? F.driftGrip : F.grip) * st.grip) * dt);
    if (this.dashT <= 0 && this.stun <= 0) f += (Math.abs(l) - Math.abs(l2)) * F.slideToSpeed * (c.throttle ? 1 : 0);
    if (this.drifting && !fire) this.energy = Math.min(1, this.energy + CONFIG.boost.drift * dt * clamp(Math.abs(l) / 170, .4, 1.3));
    this.vx = cx * f - sy * l2; this.vy = sy * f + cx * l2; this.x += this.vx * dt; this.y += this.vy * dt; this.slip = l2; this.speed = Math.hypot(this.vx, this.vy);
    // look and feel: bank, altitude spring, wing beat, tail
    this.bank += (clamp(this.spin / F.turn + (this.dashT > 0 ? this.dashSide * .9 : 0), -1.2, 1.2) - this.bank) * damp(9, dt);
    const altTo = F.altitude + (this.boosting ? 13 : 0) + (this.dashT > 0 ? 9 : 0) - (this.out ? 12 : 0) + Math.sin(this.flap) * 1.6; this.altV += ((altTo - this.alt) * 90 - this.altV * 11) * dt; this.alt = Math.max(7, this.alt + this.altV * dt);
    const beat = Math.floor(this.flap / TAU); this.flap += dt * (this.boosting ? 21 : 7 + c.throttle * 5); if (this.isPlayer && live && Math.floor(this.flap / TAU) !== beat) race.event("flap", this);
    let px = this.x - cx * 19 * this.spec.size, py = this.y - sy * 19 * this.spec.size, gap = 9.8 * this.spec.size * (this.spec.tg || 1);
    this.tail.forEach((q, i) => { const w = Math.sin(this.flap * .7 - i * .9) * (i * 5) * dt; q.x += -sy * w; q.y += cx * w; const dx = q.x - px, dy = q.y - py, d = Math.hypot(dx, dy) || 1; if (d > gap) { q.x = px + dx / d * gap; q.y = py + dy / d * gap; } px = q.x; py = q.y; });
  }
  collideWalls(track, race, dt) {
    const p = track.project(this.x, this.y, this.pr.i, this.pr), limit = p.hw - this.r; if (Math.abs(p.lat) <= limit) return;
    const side = Math.sign(p.lat); this.bump(-p.nx * side, -p.ny * side, Math.abs(p.lat) - limit, race, CONFIG.wall.bounce); p.lat = side * limit;
    // nose the dragon back along the wall so it can never sit facing into it
    const out = Math.cos(this.heading) * p.nx * side + Math.sin(this.heading) * p.ny * side, along = Math.atan2(p.ty, p.tx), way = Math.cos(this.heading - along) >= -.2 ? along : along + Math.PI; if (out > 0) this.heading += clamp(angDiff(way, this.heading), -1, 1) * 3.4 * dt;
  }
}

