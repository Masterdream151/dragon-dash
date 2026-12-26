/* ============================== 8b. CONTROLLER ==============================
   Bluetooth or USB gamepads through the browser's Gamepad API, read once a frame. Buttons use
   the standard layout, by position: 0 bottom, 1 right, 2 left, 3 top, 4/5 bumpers, 6/7 triggers,
   9 start, 12-15 d-pad. Browsers only reveal a controller after one of its buttons is pressed. */
const PAD_NAMES = {
  xbox: { label: "Xbox controller", low: "A", right: "B", left: "X", top: "Y", start: "Menu" },
  ps: { label: "PlayStation controller", low: "Cross", right: "Circle", left: "Square", top: "Triangle", start: "Options" },
  nintendo: { label: "Nintendo controller", low: "B", right: "A", left: "Y", top: "X", start: "Plus" }
};
class Controller {
  constructor(game) {
    this.game = game; this.index = -1; this.was = []; this.dir = null; this.wait = 0; this.at = null; this.seen = false;
    addEventListener("gamepaddisconnected", e => { if (e.gamepad.index !== this.index) return; const on = !!game.input.gp; this.index = -1; this.was = []; if (!on) return; game.pause(true); game.input.setTouch(matchMedia("(pointer: coarse)").matches); this.toast("Controller disconnected"); });
  }
  static brand(id) { return PAD_NAMES[/dualsense|dualshock|playstation|054c|^wireless controller/i.test(id) ? "ps" : /nintendo|joy-?con|switch|057e/i.test(id) ? "nintendo" : "xbox"]; }
  /* live readout in Settings, for working out why a controller is not responding */
  report(pads) {
    const p = pads && (pads.find(q => q.buttons.some(b => b.pressed || b.value > .4)) || pads[0]), down = p ? p.buttons.map((b, i) => b.pressed || b.value > .4 ? i : -1).filter(i => i >= 0) : [];
    const t = !pads ? "Controller: this page isn't allowed to use one. Open the website in Safari or Chrome." : !p ? "Controller: none found yet. Press any button on it." : "Controller: found " + p.id.slice(0, 60) + ". " + (down.length ? "Pressing button " + down.join(", ") : "Stick " + (p.axes[0] || 0).toFixed(1) + ", " + (p.axes[1] || 0).toFixed(1)) + ".";
    if ($("padInfo").textContent !== t) $("padInfo").textContent = t;
  }
  toast(t) { const e = $("toast"); e.textContent = t; e.hidden = false; this.toastT = 2.6; }
  poll(dt) {
    if (this.toastT > 0 && (this.toastT -= dt) <= 0) $("toast").hidden = true;
    let pads; try { pads = [...navigator.getGamepads()].filter(Boolean); } catch (e) { pads = null; } if (this.game.screen === "settings") this.report(pads); if (!pads || !pads.length) return;
    const held = p => p.buttons.map(b => b.pressed || b.value > .4), busy = p => p.buttons.some(b => b.pressed || b.value > .4) || Math.abs(p.axes[0] || 0) > .4 || Math.abs(p.axes[1] || 0) > .4;
    const g = this.game, I = g.input, p = (I.gp && pads.find(q => q.index === this.index)) || pads.find(busy); if (!p) return;
    if (!I.gp) { if (!busy(p)) return; if (this.index !== p.index) this.toast(Controller.brand(p.id).label + " connected"); this.index = p.index; this.was = held(p); I.useController(Controller.brand(p.id)); if (!I.active || g.paused) this.settle(); return; }   // the press that wakes it does nothing else
    const now = held(p), hit = i => now[i] && !this.was[i], x = Math.abs(p.axes[0]) > .14 ? p.axes[0] : 0, y = Math.abs(p.axes[1]) > .14 ? p.axes[1] : 0; this.pad = p;
    if (I.active && !g.paused) {
      const a = clamp((Math.abs(x) - .14) / .82, 0, 1) ** 1.5 * Math.sign(x); I.gp.steer = now[14] ? -1 : now[15] ? 1 : a; I.gp.brake = now[1] || now[6] ? 1 : 0; I.gp.boost = now[0] || now[7];
      if (hit(2) || hit(5)) I.bashQ = true; if (hit(3) || hit(4)) I.abilQ = true; if (hit(9)) g.pause(true);
    } else this.menu(dt, now, hit, x, y);
    this.was = now;
  }
  rumble(strong, weak, ms) { if (!this.game.input.gp || REDUCED) return; const v = this.pad && this.pad.vibrationActuator; if (v && v.playEffect) try { v.playEffect("dual-rumble", { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {}); } catch (e) {} }
  event(n) { const r = { hit: [.7, .5, 160], ko: [1, .8, 320], bump: [.25, .2, 70], ring: [.2, .5, 180], nitro: [.4, .7, 400], fire: [.2, .4, 90], boing: [.4, .3, 120], perfect: [0, .4, 90], finish: [.6, .8, 500] }[n]; if (r) this.rumble(...r); }
  /* ---- menus: move to the nearest button in the direction pushed ---- */
  root() { for (const i of ["pause", "results", "settings", "code", "account"]) if (!$(i).hidden) return $(i); return $(this.game.screen); }
  list() { const r = this.root(); return r ? [...r.querySelectorAll("button")].filter(b => !b.disabled && b.getClientRects().length) : []; }
  focus(b) { if (!b) return; b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest", inline: "center" }); this.at = b.getBoundingClientRect(); }
  settle() { const L = this.list(); if (L.includes(document.activeElement)) return; this.focus(L.find(b => b.id === "go") || L.find(b => b.matches(".big:not(.bad)")) || L[0]); }
  nearest() { const a = this.at, L = this.list(); if (!a || L.includes(document.activeElement)) return; const d = b => { const r = b.getBoundingClientRect(); return Math.hypot(r.x + r.width / 2 - a.x - a.width / 2, r.y + r.height / 2 - a.y - a.height / 2); }; this.focus(L.sort((p, q) => d(p) - d(q))[0]); }
  move(dx, dy) {
    const L = this.list(), f = document.activeElement; if (!L.includes(f)) return this.settle(); const a = f.getBoundingClientRect(); let best = null, score = 1e9;
    for (const b of L) { if (b === f) continue; const r = b.getBoundingClientRect(), gap = (lo, hi, s) => s > 0 ? r[lo] - a[hi] : a[lo] - r[hi], main = dx ? gap("left", "right", dx) : gap("top", "bottom", dy), over = dx ? Math.max(0, r.top - a.bottom, a.top - r.bottom) : Math.max(0, r.left - a.right, a.left - r.right), mid = dx ? Math.abs(r.y + r.height / 2 - a.y - a.height / 2) : Math.abs(r.x + r.width / 2 - a.x - a.width / 2); if (main < -6) continue; const s = Math.max(0, main) + over * 3 + mid * .3; if (s < score) { score = s; best = b; } }
    if (best) { this.focus(best); this.game.sound.play("tap"); }
  }
  press() {
    const g = this.game, b = document.activeElement, screen = g.screen; if (!this.list().includes(b)) return this.settle(); this.at = b.getBoundingClientRect();
    if (b.id === "aGoogle" || b.id === "copy") { this.toast("Tap that button on the screen"); return; }        // browsers only allow these from a real tap
    if (b.classList.contains("trk") && b.getAttribute("aria-checked") === "true") g.start(); else b.click();
    if (g.input.active && !g.paused) return; g.screen === screen ? this.nearest() : this.settle();
  }
  menu(dt, now, hit, x, y) {
    const g = this.game, s = g.screen, home = () => { g.sound.play("tap"); if (g.paused) return g.pause(false); if (s === "title") return; g.go(["shop", "stats", "dragon"].includes(s) ? "back" : s === "results" ? "map" : "title"); this.settle(); };
    if (s === "race" && !g.paused) return; if (!this.list().includes(document.activeElement)) this.at && this.last === s ? this.nearest() : this.settle(); this.last = s;
    const d = now[12] || y < -.55 ? "u" : now[13] || y > .55 ? "d" : now[14] || x < -.55 ? "l" : now[15] || x > .55 ? "r" : null; this.wait -= dt;
    if (d && (d !== this.dir || this.wait <= 0)) { this.wait = d !== this.dir ? .38 : .13; this.move(d === "l" ? -1 : d === "r" ? 1 : 0, d === "u" ? -1 : d === "d" ? 1 : 0); } this.dir = d;
    if (hit(0)) return this.press(); if (hit(1)) return home();
    if (hit(9)) { if (g.paused) g.pause(false); else if (s === "title") { g.go("map"); this.settle(); } else if (s === "map") g.start(); else if (s === "results") this.press(); return; }
    const t = hit(5) ? 1 : hit(4) ? -1 : 0; if (t && (s === "map" || s === "shop")) { const T = [...(s === "map" ? $$("#worlds button") : $$("[data-tab]"))], i = T.findIndex(b => b.getAttribute("aria-selected") === "true"); T[mod(i + t, T.length)].click(); s === "map" ? this.focus($("go").disabled ? null : $("go")) : this.nearest(); }
  }
}

