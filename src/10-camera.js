/* ============================== 10. CAMERA ==============================
   Chase view: Dart is pinned to one spot on screen, nose always up, and the world
   turns and scrolls around him.                                               */
class Camera {
  constructor() { this.x = this.y = 0; this.rot = 0; this.zoom = 1; this.punch = this.punchV = 0; this.shk = 0; this.w = this.h = 1; this.ox = this.oy = 0; this.intro = 0; this.anchor = CONFIG.camera.anchor; }
  base() { const C = CONFIG.camera; return Math.min(Math.sqrt(this.w * this.h) / C.viewDiv, this.h / C.viewH); }
  snap(d) { this.zoom = this.base(); this.rot = -Math.PI / 2 - d.heading; this.pin(d); }
  kick(v) { if (!REDUCED) this.punchV += v; }
  shake(v) { if (!REDUCED) this.shk = Math.max(this.shk, v); }
  pin(d) { const off = (this.anchor - .5) * this.h / this.z, u = -Math.sin(this.rot), v = -Math.cos(this.rot); this.x = d.x + u * off; this.y = d.y + v * off; View.set(this.rot, this.x, this.y); }
  follow(d, dt, locked) {
    const C = CONFIG.camera, to = -Math.PI / 2 - d.heading;
    if (this.intro > 0) { const e = this.intro * this.intro; this.rot = to + e * (REDUCED ? 0 : 1.7); } else this.rot = locked ? to : this.rot + angDiff(to, this.rot) * damp(7, dt);      // locked = you are flying: no lag at all
    this.punchV += (-this.punch * 130 - this.punchV * 15) * dt; this.punch += this.punchV * dt;
    const want = this.base() * (1 - C.zoomOut * clamp((d.speed - 250) / 600, 0, 1)) * (1 - this.intro * .5); this.zoom += (want - this.zoom) * damp(this.intro > 0 ? 6 : 3.2, dt);
    this.shk *= Math.exp(-9 * dt); this.ox = rand(-1, 1) * this.shk; this.oy = rand(-1, 1) * this.shk; this.pin(d);
  }
  get z() { return this.zoom * (1 - this.punch); }
  toScreen(x, y) { const c = Math.cos(this.rot), s = Math.sin(this.rot), dx = (x - this.x) * this.z, dy = (y - this.y) * this.z; return { x: dx * c - dy * s + this.w / 2, y: dx * s + dy * c + this.h / 2 }; }
}
