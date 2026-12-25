/* ============================== 9. FX / AUDIO ============================== */
class Particles {
  constructor() { this.list = []; }
  add(p) { if (this.list.length > 420) this.list.shift(); p.max = p.life; this.list.push(p); }
  update(dt) { const L = this.list; for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.life -= dt; if (p.life <= 0) { L[i] = L[L.length - 1]; L.pop(); continue; } const k = Math.exp(-(p.drag || 0) * dt); const G = (p.g || 0) * dt; p.vx = p.vx * k - View.ux * G; p.vy = p.vy * k - View.uy * G; p.x += p.vx * dt; p.y += p.vy * dt; p.rot = (p.rot || 0) + (p.vr || 0) * dt; } }
  draw(g) {
    for (const p of this.list) {
      const k = p.life / p.max; g.globalAlpha = Math.min(1, k * 1.6) * (p.a || 1); g.fillStyle = g.strokeStyle = p.c;
      if (p.kind === "line") { g.lineCap = "round"; g.lineWidth = p.r * k + .6; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .045, p.y - p.vy * .045); g.stroke(); }
      else if (p.kind === "leaf") { g.beginPath(); g.ellipse(p.x, p.y, p.r, p.r * .5, p.rot, 0, TAU); g.fill(); }
      else if (p.kind === "star") { g.beginPath(); for (let i = 0; i < 8; i++) { const a = p.rot + i * TAU / 8, q = p.r * k * (i % 2 ? .35 : 1.2); g.lineTo(p.x + Math.cos(a) * q, p.y + Math.sin(a) * q); } g.fill(); }
      else if (p.kind === "shock") { g.lineWidth = 16 * k + 1; g.beginPath(); g.arc(p.x, p.y, p.r * (1 - k * k), 0, TAU); g.stroke(); }
      else if (p.kind === "ring") { g.lineWidth = 7 * k; g.beginPath(); g.arc(p.x, p.y, p.r * (1.9 - k), 0, TAU); g.stroke(); }
      else { g.beginPath(); g.arc(p.x, p.y, p.r * (p.grow ? 1.7 - k : k), 0, TAU); g.fill(); }
    }
    g.globalAlpha = 1;
  }
  sparks(x, y, nx, ny, n, c) { for (let i = 0; i < n; i++) { const a = Math.atan2(ny, nx) + rand(-1.2, 1.2), v = rand(120, 460); this.add({ kind: "line", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 4, g: 260, life: rand(.2, .5), r: 4, c: i % 3 ? c : "#fff" }); } this.add({ x, y, vx: 0, vy: 0, life: .16, r: 20, c: "#fff6c4", a: .7 }); }
  sparkle(x, y) { for (let i = 0; i < 7; i++) this.add({ kind: "star", x, y, vx: rand(-130, 130), vy: rand(-150, 90), drag: 3, life: rand(.3, .55), r: rand(5, 9), c: i % 2 ? "#ffe66b" : "#fff", vr: 5 }); }
  leaves(x, y) { for (let i = 0; i < 5; i++) this.add({ kind: "leaf", x, y, vx: rand(-150, 150), vy: rand(-170, 60), g: 240, drag: 2, life: rand(.4, .8), r: rand(5, 9), rot: rand(TAU), vr: rand(-8, 8), c: ["#3f8a35", "#6fc04a", "#ff6fa0"][i % 3] }); }
  ring(e, d) { this.add({ kind: "ring", x: e.x + View.ux * 24, y: e.y + View.uy * 24, vx: 0, vy: 0, life: .4, r: e.r, c: "#bdf6ff" }); if (d.isPlayer) for (let i = 0; i < 16; i++) { const a = d.heading + Math.PI + rand(-.7, .7); this.add({ kind: "line", x: e.x + View.ux * 24, y: e.y + View.uy * 24, vx: Math.cos(a) * rand(200, 620), vy: Math.sin(a) * rand(200, 620), drag: 3, life: rand(.25, .5), r: 5, c: i % 2 ? "#8ff0ff" : "#fff" }); } }
  burst(x, y, c, n) { for (let i = 0; i < n; i++) { const a = rand(TAU), v = rand(60, 260); this.add({ x: x + View.ux * 22, y: y + View.uy * 22, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 4, life: rand(.3, .6), r: rand(4, 9), c: i % 3 ? c : "#fff" }); } }
  puff(x, y, c, n) { for (let i = 0; i < n; i++) this.add({ x: x + rand(-14, 14), y: y + rand(-14, 14), vx: rand(-70, 70), vy: rand(-70, 70), drag: 2, life: rand(.4, .8), r: rand(8, 16), grow: true, c, a: .6 }); }
  scales(x, y, c, n) { for (let i = 0; i < n; i++) this.add({ kind: "leaf", x: x + View.ux * 20, y: y + View.uy * 20, vx: rand(-240, 240), vy: rand(-240, 240), g: 330, drag: 1.6, life: rand(.5, .95), r: rand(4, 8), rot: rand(TAU), vr: rand(-12, 12), c: i % 3 ? c : "#fff6da" }); }
  shock(x, y, R, c) { this.add({ kind: "shock", x, y, vx: 0, vy: 0, life: .5, r: R, c }); this.add({ kind: "shock", x, y, vx: 0, vy: 0, life: .36, r: R * .7, c: "#fff" }); }
  confetti(x, y) { for (let i = 0; i < 60; i++) { const a = rand(TAU), v = rand(150, 620); this.add({ kind: "leaf", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2, life: rand(.8, 1.8), r: rand(5, 9), rot: rand(TAU), vr: rand(-14, 14), c: ["#ff5a3c", "#ffc62e", "#4cc3f5", "#7be05a", "#ff8fc6"][i % 5] }); } }
  dragon(d, dt) {
    const t = d.tail[6], cx = Math.cos(d.heading), sy = Math.sin(d.heading), near = d.isPlayer ? 1 : .5;
    if (d.boosting && Math.random() < dt * 60 * near) this.add({ x: t.x + View.ux * d.alt + rand(-5, 5), y: t.y + View.uy * d.alt + rand(-5, 5), vx: -cx * 90 + rand(-40, 40), vy: -sy * 90 + rand(-40, 40), life: rand(.25, .5), r: rand(5, 11), c: ["#fff2a0", d.spec.trail, d.spec.core || "#ff6a1f"][Math.random() * 3 | 0], a: .85 });
    if ((d.stun > 0 || d.tumble > 0) && Math.random() < dt * 34) this.add({ x: d.x + View.ux * d.alt, y: d.y + View.uy * d.alt, vx: rand(-30, 30), vy: rand(-30, 30), life: rand(.5, .9), r: rand(9, 16), grow: true, c: "#4a4450", a: .5 });
    if (d.drifting && Math.random() < dt * 38 * near) this.add({ x: d.x - cx * 22, y: d.y - sy * 22, vx: rand(-40, 40), vy: rand(-40, 20), life: rand(.3, .6), r: rand(7, 13), grow: true, c: "#fff3cf", a: .5 });
  }
}
