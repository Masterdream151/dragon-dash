/* ============================== 8. INPUT ============================== */
class Input {
  constructor(canvas) {
    this.keys = new Set(); this.btn = { boost: false }; this.bashQ = this.abilQ = false; this.ptr = null; this.touch = matchMedia("(pointer: coarse)").matches; this.active = false; this.gp = null;      // gp: { steer, brake, boost, names } while a controller is in use
    const map = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", Space: "boost", ShiftLeft: "bash", ShiftRight: "bash", KeyE: "abil", KeyF: "abil" };
    addEventListener("keydown", e => { const k = map[e.code]; if (!k || !this.active) return; e.preventDefault(); this.setTouch(false); if (!e.repeat) { if (k === "bash") this.bashQ = true; if (k === "abil") this.abilQ = true; } this.keys.add(k); });
    addEventListener("keyup", e => { const k = map[e.code]; if (k) this.keys.delete(k); });
    addEventListener("blur", () => this.clear());
    canvas.addEventListener("pointerdown", e => { if (!this.active) return; e.preventDefault(); canvas.focus({ preventScroll: true }); if (e.pointerType === "mouse" && e.button) { this.bashQ = true; return; } if (this.ptr) return; this.setTouch(e.pointerType !== "mouse"); try { canvas.setPointerCapture(e.pointerId); } catch (_) {} const P = this.pad(), on = e.pointerType !== "mouse" && Math.abs(e.clientX - P.x) < 100 && Math.abs(e.clientY - P.y) < 80; this.ptr = { id: e.pointerId, mouse: e.pointerType === "mouse", fixed: on, ox: on ? P.x : e.clientX, oy: on ? P.y : e.clientY, x: e.clientX, y: e.clientY }; });
    canvas.addEventListener("pointermove", e => { const p = this.ptr; if (!p || p.id !== e.pointerId) return; p.x = e.clientX; p.y = e.clientY; if (!p.mouse && !p.fixed) { const dx = p.x - p.ox, dy = p.y - p.oy, q = Math.hypot(dx, dy), R = 58; if (q > R) { p.ox = p.x - dx / q * R; p.oy = p.y - dy / q * R; } } });
    const up = e => { if (this.ptr && this.ptr.id === e.pointerId) this.ptr = null; }; canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up); canvas.addEventListener("contextmenu", e => e.preventDefault());
    const hold = (id, on, off) => { const b = document.getElementById(id); b.addEventListener("pointerdown", e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} b.classList.add("on"); on(); }); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, () => { b.classList.remove("on"); off(); }); b.addEventListener("contextmenu", e => e.preventDefault()); };
    hold("bBoost", () => this.btn.boost = true, () => this.btn.boost = false); hold("bBash", () => this.bashQ = true, () => {}); hold("bAbil", () => this.abilQ = true, () => {});
  }
  pad() { return { x: 94, y: innerHeight - 72 }; }        // centre of the left/right steering pad
  useController(names) { this.gp = { steer: 0, brake: 0, boost: false, names }; this.ptr = null; this.touch = false; document.body.classList.add("gp"); if (this.onMode) this.onMode(); }
  setTouch(on) { const was = this.gp; this.gp = null; document.body.classList.remove("gp"); if (was) this.touch = null; if (Save.data.touch !== "auto") on = Save.data.touch === "on"; if (on !== this.touch) { this.touch = on; this.onMode && this.onMode(); } }
  clear() { this.keys.clear(); this.btn.boost = false; if (this.gp) Object.assign(this.gp, { steer: 0, brake: 0, boost: false }); this.ptr = null; this.bashQ = this.abilQ = false; }
  down(k) { return this.keys.has(k); }
  steer() { return (this.down("right") ? 1 : 0) - (this.down("left") ? 1 : 0); }
  takeBash() { const b = this.bashQ; this.bashQ = false; return b; }
  takeAbility() { const b = this.abilQ; this.abilQ = false; return b; }
  /* Steering is a wheel: how far left or right you push is how hard Dart turns. Pull down to brake.
     Touch measures from the pad (or from where the thumb landed), mouse from Dart. */
  aim(cam, d) {
    const p = this.ptr; if (!p) return this.gp;
    const q = p.mouse ? cam.toScreen(d.x, d.y) : { x: p.ox, y: p.oy }, dx = p.x - q.x, dy = p.y - q.y, full = p.mouse ? Math.min(cam.w * .28, 260) : p.fixed ? 72 : 78, dead = p.mouse ? 12 : 5;
    const a = clamp((Math.abs(dx) - dead) / (full - dead), 0, 1); return { steer: Math.sign(dx) * a ** 1.7, brake: dy > (p.mouse ? cam.h * .2 : 40) && Math.abs(dx) < full * .7 ? .8 : 0 };
  }
}

