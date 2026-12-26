/* ============================== 7. PILOTS ============================== */
const sideOf = (d, o) => Math.sign(-(o.x - d.x) * Math.sin(d.heading) + (o.y - d.y) * Math.cos(d.heading)) || 1;
/* Steering feel. The world turns with Dart, so steering has to be calm: input eases in, the
   middle of the pad is gentle, and the track bends Dart round by itself (assist) so your
   thumb only makes corrections. */
// [turn strength, how much of each bend is followed for you]; picked from a simulated sweep
const STEER = { calm: [.5, .95], normal: [.72, .86], quick: [1, .72] }, WHEEL = { rate: .5, easeIn: 4.5, easeOut: 11 };
class PlayerPilot {
  constructor(input) { this.input = input; this.wheel = 0; }
  update(d, dt, race) {
    const i = this.input, c = d.ctl, aim = i.aim(race.camera, d);
    if (aim) { c.steer = aim.steer; c.brake = aim.brake; c.throttle = aim.brake ? 0 : 1; }
    else { c.steer = i.steer(); c.throttle = i.down("up") || (i.touch && !i.down("down")) ? 1 : 0; c.brake = i.down("down") ? 1 : 0; }
    const want = c.steer, k = Math.abs(want) < Math.abs(this.wheel) || want * this.wheel < 0 ? WHEEL.easeOut : WHEEL.easeIn; this.wheel += (want - this.wheel) * damp(k, dt); const [power, assist] = STEER[Save.data.steer] || STEER.normal; c.steer = this.wheel * WHEEL.rate * power;
    const along = d.vx * d.pr.tx + d.vy * d.pr.ty, face = Math.cos(d.heading) * d.pr.tx + Math.sin(d.heading) * d.pr.ty;
    if (along > 60 && face > .3 && d.stun <= 0) d.heading += clamp(d.pr.k * along, -3, 3) * assist * face * dt;
    c.boost = i.down("boost") || i.btn.boost || !!(i.gp && i.gp.boost);
    if (i.takeBash()) {                                 // lunge the way you steer, else at the closest rival
      let side = Math.abs(c.steer) > .25 ? Math.sign(c.steer) : 0, best = 190; if (!side) for (const o of race.dragons) if (o !== d) { const q = Math.hypot(o.x - d.x, o.y - d.y); if (q < best) { best = q; side = sideOf(d, o); } }
      if (race.state === "racing") d.bash(side || 1, race);
    }
    if (i.takeAbility() && race.state === "racing") race.useAbility(d);
  }
}
/* Personalities are just numbers: line = how closely it follows the racing line, edge = corner
   courage, pads/orbs = how much it wants them, bash = chance per second when side by side. */
const MOODS = {
  sprinter: { line: .7, edge: -.05, rings: 1, bash: .08, vsYou: .15, boost: 1.9 },
  brawler:  { line: .8, edge: 0, rings: .6, bash: .4, vsYou: 1.5, boost: .8, hunt: 1 },
  acrobat:  { line: 1.12, edge: .13, rings: .7, bash: .08, vsYou: .2, boost: 1 },
  boss:     { line: 1, edge: .05, rings: .85, bash: .6, vsYou: 1.2, boost: 1.4, hunt: .7, drops: true },
  player:   { line: 1, edge: .05, rings: .9, bash: .3, vsYou: 0, boost: 1.5 }
};
class AIPilot {
  constructor(skill, seed, kind = "player") { this.skill = skill; this.m = MOODS[kind]; this.lane = kind === "acrobat" ? 0 : (seed % 3 - 1) * 26; this.t = seed * 1.7; this.lat = null; this.stuck = 0; this.wantBoost = false; this.drop = rand(6, 10); this.useIn = 1.5; }
  update(d, dt, race) {
    const T = race.track, c = d.ctl, p = d.pr, m = this.m, you = race.player; this.t += dt;
    const ahead = o => { let a = o.s - d.s; if (a > T.length / 2) a -= T.length; else if (a < -T.length / 2) a += T.length; return a; };
    // 1. where to be: racing line + personal lane; rings and orbs pull, hazards push
    const look = 105 + d.speed * .26; let lat = T.lineAt(d.s + look) * m.line + this.lane + Math.sin(this.t * .5) * 14;
    for (const r of T.rings) { const a = mod(r.s - d.s, T.length); if (a < 440 && a > 10) lat = lerp(lat, r.lat, m.rings); }
    if (!d.held) for (const o of T.orbs) { const a = mod(o.s - d.s, T.length); if (o.gone <= 0 && a < 300 && a > 10 && Math.abs(o.lat - lat) < 60) { lat = o.lat; break; } }
    if (m.hunt && !you.finished && you.isPlayer && d.dashCd <= 0) { const a = ahead(you); if (Math.abs(a) < 90) lat = lerp(lat, you.pr.lat, .45 * m.hunt); }          // drift over to body-check range
    const dodge = (hl, hs, r, soft) => { const a = mod(hs - d.s + 40, T.length) - 40, gap = r + d.r + (soft ? 8 : 20); if (a < 390 && a > -40 && Math.abs(lat - hl) < gap) { let side = Math.sign((this.lat ?? lat) - hl) || 1; if (p.hw - d.r - side * hl < r + d.r + 6) side = -side; lat = hl + side * gap; } };
    if (d.nitro <= 0 && d.shield <= 0) for (const q of race.shots) if (q.v < 60 && q.owner !== d) dodge(q.lat, q.s, 26, true); for (const h of T.hazards) dodge(h.lat, h.s, h.r, h.soft);
    for (const o of race.dragons) if (o !== d && !(m.hunt && o === you)) { const a = ahead(o); if (a > 0 && a < 110 && Math.abs(o.pr.lat - lat) < 44 && o.speed < d.speed) lat += (lat >= o.pr.lat ? 1 : -1) * 34; }
    const room = p.hw - d.r - 10; lat = clamp(lat, -room, room); this.lat = this.lat == null ? lat : lerp(this.lat, lat, damp(5, dt));
    // 2. steer at it
    const q = T.at(d.s + look, this.lat), a = angDiff(Math.atan2(q.y - d.y, q.x - d.x), d.heading); c.steer = clamp(a * 3, -1, 1);
    // 3. brake for the tightest bend coming up
    let k = 0; const span = Math.ceil((60 + d.speed * .55) / T.step); for (let i = 0; i < span; i += 2) k = Math.max(k, Math.abs(T.lineK[(p.i + i) % T.n]));
    const vmax = CONFIG.flight.turn * d.st.turn * (race.edge + m.edge) * lerp(.88, 1.04, this.skill) / Math.max(k, 1e-4); c.throttle = d.speed < vmax ? 1 : 0; c.brake = d.speed > vmax * 1.12 ? 1 : 0; if (Math.abs(a) > 1.9) { c.throttle = .4; c.brake = 0; }
    // 4. boost on straights
    if (this.wantBoost) { if (d.energy < .08 || k > 1 / 420) this.wantBoost = false; } else if (d.energy > .5 && k < 1 / 650 && Math.random() < dt * m.boost * (.6 + this.skill)) this.wantBoost = true; c.boost = this.wantBoost;
    // 5. fight
    if (race.state === "racing" && race.time > 4 && !d.finished) {
      if (d.dashCd <= -.8) for (const o of race.dragons) if (o !== d && !o.out && !o.finished && Math.random() < dt * (o === you ? m.vsYou * race.nerve : m.bash)) { const dx = o.x - d.x, dy = o.y - d.y, f = dx * Math.cos(d.heading) + dy * Math.sin(d.heading), s = -dx * Math.sin(d.heading) + dy * Math.cos(d.heading); if (Math.abs(f) < 38 && Math.abs(s) < 96) d.bash(Math.sign(s), race); }
      if (d.held && (this.useIn -= dt) < 0) { const near = race.dragons.filter(o => o !== d && !o.finished && Math.hypot(o.x - d.x, o.y - d.y) < 170).length, tgt = race.targetFor(d), use = { fire: tgt && (tgt !== you || race.mayHitYou()), gust: near > 0, shield: near > 0, dash: k < 1 / 600 }[d.held]; if (use) { race.useAbility(d); this.useIn = rand(2, 5); } else this.useIn = .3; }
      if (m.drops && (this.drop -= dt) < 0) { this.drop = rand(7, 12); race.shoot(d, true); }          // bosses leave fire on the track behind them
    }
    // 6. knocked off course: turn back down the track and get going
    this.stuck = d.speed < 50 && race.state !== "countdown" && !d.out ? this.stuck + dt : 0; if (this.stuck > .8 || (d.stun <= 0 && d.wrongT > .4)) { d.heading += angDiff(Math.atan2(p.ty, p.tx), d.heading) * damp(4, dt); c.throttle = 1; c.brake = 0; }
  }
}

