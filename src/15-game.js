/* ============================== 15. GAME ============================== */
const $ = id => document.getElementById(id), $$ = q => document.querySelectorAll(q);
const PAGES = ["title", "map", "shop", "stats"];          // full pages; settings, pause and results are panels
class Game {
  constructor() {
    Art.init(); this.canvas = $("game"); this.camera = new Camera(); this.view = new Renderer(this.canvas); this.hud = new HUD(this.view); this.input = new Input(this.canvas); this.sound = new SoundEngine(); this.cache = new Map(); this.outlines = []; this.sel = Math.min(Save.data.last, 24); this.world = TRACKS[this.sel].world; this.back = "title"; this.tab = "abilities"; this.pend = null; this.paused = false; this.t = 0; this.slow = 0; this.after = null; this.quipT = 0; this.pics = [];
    this.input.onMode = () => this.syncTouch(); addEventListener("resize", () => this.view.resize(this.camera)); this.view.resize(this.camera); this.wire(); this.ctrl = new Controller(this); this.go("title");
    let last = performance.now(); const loop = now => { const ms = now - last; last = now; this.tick(ms / 1000); if (!document.hidden && ms < 200) this.view.adapt(ms, this.camera); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
  track(i) { let T = this.cache.get(i); if (!T) { T = new Track(TRACKS[i]); this.cache.set(i, T); if (this.cache.size > 2) this.cache.delete(this.cache.keys().next().value); } return T; }
  outline(i) { return this.outlines[i] || (this.outlines[i] = new Track(TRACKS[i], true)); }
  /* dt is clamped, then cut into small equal steps: same handling at 30, 60 or 120 Hz.
     Every delay in the game (`after`, slow motion, hit-stop) counts down here, so leaving
     a screen can never leave a timer behind. */
  tick(raw) {
    const real = clamp(raw, 0, CONFIG.maxDt); this.t += real; this.ctrl.poll(real); this.sound.music(); for (const p of this.pics) p(this.t);
    if (this.screen === "shop" && (this.quipT -= real) < 0) { this.quipT = 6; this.quipN = ((this.quipN ?? Math.floor(rand(QUIPS.length))) + 1) % QUIPS.length; $("quip").textContent = QUIPS[this.quipN]; }
    if (this.screen === "map" || this.screen === "shop" || this.screen === "stats") { this.sound.wind(0); return; }
    const R = this.race; let dt = this.paused ? 0 : real; if (dt) { if (this.after && (this.after.t -= dt) <= 0) { const f = this.after.f; this.after = null; f(); if (this.race !== R) return; } if (this.slow > 0) { this.slow -= dt; dt *= .25; } if (R.freeze > 0) { R.freeze -= real; dt = 0; } }
    if (dt > 0) { const n = Math.ceil(dt / CONFIG.step), h = dt / n; for (let i = 0; i < n && !(R.freeze > 0); i++) R.update(h); R.frame(); }
    this.view.world(R, this.camera, this.t); this.hud.draw(R, this.paused ? 0 : real, this.input.touch, this.input, this.camera);
    const p = R.player; this.sound.wind(this.paused || R.state === "attract" || this.screen === "results" ? 0 : p.speed, p.boosting);
    if (this.input.active && this.input.touch) { const g = $("bAbil").firstChild.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 152, 152); this.hud.ability(g, 76, 76, 60, p); }
    if (this.screen === "results" && (this.resT = (this.resT || 0) + real) > .4) { this.resT = 0; this.standings(); }
  }
  event(n, d) {
    if (n === "flap") return this.sound.flap(d.speed); this.ctrl.event(n); if (n === "ring") { this.camera.kick(2.6); this.race.say(d, "BOOST!", "#8ff0ff", 28); } if (n === "pad") this.camera.kick(1.4); if (n === "dash") this.camera.kick(.5); if (n === "nitro") this.camera.kick(3);
    if (n === "go") this.hud.say("Go!", .9, "#7be05a"); if (n === "lap") this.hud.say("Lap " + (d.laps + 1), 1.1); if (n === "finalLap") this.hud.say("Final lap!", 1.4, "#ff8a3a"); if (n === "orb") $("bAbil").classList.remove("on"); this.sound.play(n === "finalLap" ? "lap" : n);
  }
  /* ---- end of race: slow motion, then pay out ---- */
  finish(race) {
    const p = race.player, D = race.track.def, id = D.id, place = p.place_, d = Save.data, t = race.tally, pay = 1 + D.world * .15, wasOpen = D.index < 24 && unlocked(D.index + 1), rows = [];
    const add = (n, c, x) => rows.push([n, Math.round(c), Math.round(x)]); add("Placement, " + ORD[place], [0, 120, 80, 55, 30, 20, 10][place] * pay, [0, 120, 90, 70, 45, 35, 25][place] * pay);
    if (p.finished <= race.track.target) add("Beat " + fmtTime(race.track.target), 25, 60); if (t.bash) add("Bashes x" + t.bash, t.bash * 3, t.bash * 15); if (t.ko) add("Knockouts x" + t.ko, t.coins - t.bash * 3, t.ko * 50); if (t.perfect) add("Perfect turns x" + t.perfect, 0, t.perfect * 5); add("Scales x" + t.pick, t.pick, t.pick);
    if (d.gear.goblet) add("Golden Goblet", rows.reduce((a, r) => a + r[1], 0) * .25, 0); const coins = rows.reduce((a, r) => a + r[1], 0), xp = rows.reduce((a, r) => a + r[2], 0), stars = Math.max(0, 4 - place), old = d.stars[id] || 0;
    d.coins += coins; const ups = Bank.addXp(xp); if (stars > old) d.stars[id] = stars; const nb = !d.best[id] || p.finished < d.best[id]; if (nb) d.best[id] = p.finished; d.races++; Save.store();
    if (D.index < 24 && unlocked(D.index + 1)) { this.sel = D.index + 1; this.world = TRACKS[this.sel].world; }
    this.res = { race, place, stars, rows, coins, xp, ups, nb, opened: D.index < 24 && !wasOpen && unlocked(D.index + 1), done: D.index === 24 && place <= 3 };
    this.hud.say("Finish!", 1.6); this.ctrl.event("finish"); this.sound.play(place <= 3 ? "finish" : "lose"); this.input.active = false; this.input.clear(); $("pads").hidden = $("bPause").hidden = true; this.slow = REDUCED ? 0 : 1.1; this.camera.kick(2); race.fx.confetti(p.x + View.ux * 60, p.y + View.uy * 60); this.after = { t: 2.5, f: () => this.results() };
  }
  results() {
    const r = this.res, d = Save.data, D = r.race.track.def; this.screen = "results"; $("results").hidden = false; $("results").scrollTop = 0; $("rTitle").textContent = r.done ? "Diabalon falls!" : r.place === 1 ? "You win!" : ORD[r.place] + " place"; $("rStars").innerHTML = this.starHtml(r.stars);
    $("rSub").textContent = fmtTime(r.race.player.finished) + (r.nb ? ", your best yet." : ", best " + fmtTime(d.best[D.id]) + ".") + (r.done ? " You've finished the campaign." : r.opened ? " " + TRACKS[D.index + 1].name + " unlocked!" : r.place > 3 && D.index < 24 && !unlocked(D.index + 1) ? " Finish in the top 3 to unlock the next track." : "");
    $("lvup").hidden = !r.ups; if (r.ups) { $("lvup").textContent = "Level up! Dart is level " + d.level + ". " + d.points + " stat points to spend."; this.sound.play("level"); }
    $("sum").innerHTML = [["", "Coins", "XP"], ...r.rows, ["Total", r.coins, r.xp]].map(q => "<span>" + q.map(v => `<i style="font-style:normal">${v}</i>`).join("") + "</span>").join("");
    $("next").textContent = r.ups ? "Spend points" : "Next track"; $("next").hidden = !r.ups && (D.index === 24 || !unlocked(D.index + 1)); $("again").className = $("next").hidden ? "big" : "big alt"; this.podium = null; this.standings();
  }
  starHtml(n) { return [1, 2, 3].map(i => i <= n ? "<i>★</i>" : "☆").join(""); }
  standings() {
    const L = this.res.race.standings, top = [L[1], L[0], L[2]], key = top.map(d => d.spec.id).join(); $("results").querySelector("#rList").innerHTML = L.map((d, i) => `<li class="${d === this.res.race.player ? "me" : ""}"><b>${i + 1}</b><i style="background:${d.spec.body}"></i><span>${d.spec.name}</span><span>${d.finished ? fmtTime(d.finished) : "flying"}</span></li>`).join("");
    if (this.podium !== key) { this.podium = key; $("pod").innerHTML = top.map((d, i) => `<div><canvas width="184" height="184"></canvas><small>${d.spec.name.replace("Diabalon Knight", "Knight")}</small><b class="p${[2, 1, 3][i]}">${[2, 1, 3][i]}</b></div>`).join(""); this.pics = [...$$("#pod canvas")].map((c, i) => t => Art.portrait(c, top[i].spec, t + i, .92)); }
  }
  /* ---- screens ---- */
  go(name) {
    if (name === "back") name = this.back; if (name === "shop" || name === "stats") { if (this.screen !== "shop" && this.screen !== "stats") this.back = this.screen === "title" ? "title" : "map"; }
    for (const i of [...PAGES, "settings", "code", "account", "pause", "results", "pads", "bPause"]) $(i).hidden = true; this.input.active = false; this.input.clear(); this.paused = false; this.after = null; this.slow = 0; this.hud.msg = null; this.pics = []; this.pend = null; this.screen = name; $("bSound").hidden = name !== "title";
    $("bAcct").hidden = true; if (name === "race") return; $(name).hidden = false; $(name).scrollTop = 0; $$(".coins").forEach(e => { e.innerHTML = '<canvas width="36" height="40"></canvas>' + Save.data.coins; e.firstChild.getContext("2d").drawImage(Art.sprites.scale, 0, 0, 36, 40); });
    const over = name === "settings" || name === "code" || name === "account"; if (name === "title" || over) { if (over) $("title").hidden = false; if (!this.race || this.race.state !== "attract") this.race = new Race(this.track(this.sel), this.camera, this, this.input, true); } else this.race = null;
    if (name === "settings") { $("sure").hidden = true; $("reset").hidden = false; } this.switches(); this.sound.setSong(this.screen === "map" ? this.world : TRACKS[this.sel].world, 0);
    if (this.cloud) { name === "account" ? this.cloud.open() : this.cloud.draw(); if (name !== "account" && this.cloud.state === "waiting") this.cloud.later(); } if (name === "code") this.drawCode(); if (name === "map") this.drawMap(true); if (name === "shop") { this.quipT = 0; this.pics = [t => Art.toasty($("toasty"), t)]; this.drawShop(); } if (name === "stats") this.drawStats();
  }
  start(i = this.sel) {
    if (!unlocked(i)) return; this.sel = i; this.world = TRACKS[i].world; Save.data.last = i; Save.store(); this.go("race"); this.sound.wake(); this.sound.setSong(TRACKS[i].world, 1); this.sound.step = 0; this.input.active = true; $("bPause").hidden = false; this.race = new Race(this.track(i), this.camera, this, this.input, false); if (this.input.gp && !this.ctrl.seen) this.race.hint = this.ctrl.seen = true; this.syncTouch(); if (document.activeElement) document.activeElement.blur(); this.canvas.focus({ preventScroll: true });
  }
  pause(on) { if (!this.input.active || on === this.paused) return; this.paused = on; $("pause").hidden = !on; this.input.clear(); this.switches(); if (on) $("resume").focus({ preventScroll: true }); else this.canvas.focus({ preventScroll: true }); }
  syncTouch() {
    const t = this.input.touch, N = this.input.gp && this.input.gp.names, h = N ? "Left stick or d-pad turns, and Dart flies by himself. " + N.low + " boosts, " + N.left + " bashes, " + N.top + " uses your ability, " + N.right + " brakes, " + N.start + " pauses. The triggers and bumpers work too." : t ? "Use the left/right pad to turn, or drag anywhere. Pull down to brake. Boost burns fire, Bash slams rivals, and the purple button fires your ability." : "A and D turn, W flies, S brakes. Space boosts, Shift bashes, E uses your ability. Or hold the mouse left or right of Dart."; $$(".how").forEach(e => e.textContent = h); $("pads").hidden = !(t && this.input.active);
  }
  switches() { const d = Save.data, w = { sfx: d.sfx ? "On" : "Off", music: d.music ? "On" : "Off", touch: { auto: "Auto", on: "On", off: "Off" }[d.touch] }; $$("[data-steer]").forEach(b => b.setAttribute("aria-checked", b.dataset.steer === d.steer)); $$(".sw").forEach(b => { const k = b.dataset.sw; b.lastChild.textContent = w[k]; b.setAttribute("aria-pressed", w[k] !== "Off"); }); const on = d.sfx || d.music; $("sndOn").style.display = on ? "" : "none"; $("sndOff").style.display = on ? "none" : ""; $("bSound").setAttribute("aria-pressed", on); }
  /* ---- world map ---- */
  drawMap(tabs) {
    const d = Save.data; if (!unlocked(this.sel) || TRACKS[this.sel].world !== this.world) { const L = TRACKS.filter(t => t.world === this.world && unlocked(t.index)); this.sel = L.length ? L[L.length - 1].index : this.world * 5; }
    $("worlds").innerHTML = WORLDS.map((w, i) => { const got = TRACKS.filter(t => t.world === i).reduce((a, t) => a + (d.stars[t.id] || 0), 0); return `<button role="tab" data-w="${i}" aria-selected="${i === this.world}" style="background:${w.color}">${w.name}<small>${unlocked(i * 5) ? got + " of 15 stars" : "Locked"}</small></button>`; }).join("");
    $("list").innerHTML = TRACKS.filter(t => t.world === this.world).map(t => { const o = unlocked(t.index), b = d.best[t.id]; return `<button class="trk ${o ? "" : "lock"}" role="radio" aria-checked="${t.index === this.sel}" data-t="${t.index}" ${o ? "" : "disabled"}><canvas width="176" height="176"></canvas><b>${t.index + 1}. ${t.name}</b><small>${o ? t.level + (t.boss ? ", boss race" : "") + (b ? ". Best " + fmtTime(b) : "") : "Top 3 on track " + t.index + " to unlock"}</small><span class="stars">${this.starHtml(d.stars[t.id] || 0)}</span></button>`; }).join("");
    $$(".trk").forEach(e => { const i = +e.dataset.t, g = e.firstChild.getContext("2d"), th = THEMES[TRACKS[i].theme]; g.fillStyle = th.grass; g.fillRect(0, 0, 176, 176); HUD.outline(g, this.outline(i), 6, 6, 164, 13, th.path, th.wallSide); e.onclick = () => { this.sel = i; this.sound.play("tap"); $$(".trk").forEach(q => q.setAttribute("aria-checked", q === e)); this.goLabel(); }; });
    $$("#worlds button").forEach(b => b.onclick = () => { this.world = +b.dataset.w; this.sound.setSong(this.world, 0); this.drawMap(true); }); if (tabs) { const b = $("worlds").children[this.world]; $("worlds").scrollLeft = b.offsetLeft - ($("worlds").clientWidth - b.offsetWidth) / 2; } this.goLabel();
  }
  goLabel() { const o = unlocked(this.sel); $("go").disabled = !o; $("go").textContent = o ? "Race " + TRACKS[this.sel].name : "World locked"; }
  /* ---- Toasty's Shop ---- */
  drawShop() {
    const d = Save.data, icon = id => c => { const g = c.getContext("2d"); g.setTransform(2.6, 0, 0, 2.6, 76, 76); Art.icon(g, id); }, pics = [], card = (name, text, btns, extra = "") => `<div class="box good"><canvas width="152" height="152"></canvas><div><b>${name}</b>${extra}</div><p>${text}</p><div class="row">${btns}</div></div>`, buy = (act, id, price, word) => `<button class="big" data-act="${act}" data-id="${id}" ${d.coins < price ? "disabled" : ""}>${word} ${price}</button>`;
    $$("[data-tab]").forEach(b => b.setAttribute("aria-selected", b.dataset.tab === this.tab)); $$(".coins").forEach(e => e.lastChild.textContent = d.coins); let h = "";
    if (this.tab === "abilities") for (const id in ABILITIES) { const a = ABILITIES[id], l = d.abilities[id], on = d.equip === id; pics.push(icon(id)); h += card(a.name, a.text + " " + (l ? a.info(l) + (l < 5 ? ". Next: " + a.info(l + 1).toLowerCase() : "") : a.info(1)) + ".", (l ? `<button class="big alt" data-act="equip" data-id="${id}" ${on ? "disabled" : ""}>${on ? "Equipped" : "Equip"}</button>` : "") + (l >= 5 ? '<button class="big" disabled>Max level</button>' : buy("abil", id, upgradePrice(id, l), l ? "Upgrade" : "Unlock")), `<span class="pips">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= l ? "on" : ""}"></i>`).join("")}</span>`); }
    if (this.tab === "gear") for (const id in GEAR) { const a = GEAR[id]; pics.push(icon(id)); h += card(a.name, a.text + ".", d.gear[id] ? '<button class="big alt" disabled>Owned and worn</button>' : buy("gear", id, a.price, "Buy")); }
    if (this.tab === "looks") for (const id in SKINS) { const a = SKINS[id], on = d.skin === id; pics.push(null); h += card(a.name, a.trailName + ".", d.skins[id] ? `<button class="big alt" data-act="wear" data-id="${id}" ${on ? "disabled" : ""}>${on ? "Wearing" : "Wear"}</button>` : buy("skin", id, a.price, "Buy")); }
    $("goods").innerHTML = h; this.pics.length = 1; [...$$("#goods canvas")].forEach((c, i) => { if (pics[i]) pics[i](c); else { const s = { ...DART, ...SKINS[Object.keys(SKINS)[i]] }; this.pics.push(t => Art.portrait(c, s, t + i)); } }); $$("[data-act]").forEach(b => b.onclick = () => this.shopAct(b.dataset.act, b.dataset.id));
  }
  shopAct(act, id) {
    const d = Save.data, pay = p => { const ok = Bank.spend(p); this.sound.play(ok ? "buy" : "no"); return ok; };
    if (act === "equip") { d.equip = id; this.sound.play("tap"); } if (act === "wear") { d.skin = id; this.sound.play("tap"); } if (act === "abil" && d.abilities[id] < 5 && pay(upgradePrice(id, d.abilities[id]))) { if (!d.abilities[id]) d.equip = id; d.abilities[id]++; } if (act === "gear" && !d.gear[id] && pay(GEAR[id].price)) d.gear[id] = 1; if (act === "skin" && !d.skins[id] && pay(SKINS[id].price)) { d.skins[id] = 1; d.skin = id; }
    Save.store(); this.drawShop();
  }
  /* ---- Dart's stats: points are pending until confirmed ---- */
  drawStats() {
    const d = Save.data, p = this.pend || (this.pend = { speed: 0, strength: 0, agility: 0 }), used = p.speed + p.strength + p.agility, left = d.points - used, plus = {}; for (const k in STATS) plus[k] = d.stats[k] + p[k]; const now = dartStats(d.stats), then = dartStats(plus), need = xpNeed(d.level), max = d.level >= MAX_LEVEL;
    $("lvl").textContent = "Level " + d.level; $("xpbar").style.width = (max ? 100 : d.xp / need * 100) + "%"; $("xptext").textContent = max ? "Top level reached" : d.xp + " of " + need + " XP to level " + (d.level + 1); $("pts").textContent = left + (left === 1 ? " stat point" : " stat points") + " to spend";
    $("srows").innerHTML = Object.entries(STATS).map(([k, s]) => { const A = s.rows(now), B = s.rows(then), preview = left > 0 && !p[k] && d.stats[k] < 20 ? s.rows(dartStats({ ...plus, [k]: plus[k] + 1 })) : null; return `<div class="box stat" style="--c:${s.color}"><h3><span>${s.name}</span><span>${plus[k]}/20</span></h3><div class="lv">${Array.from({ length: 20 }, (_, i) => `<i class="${i < d.stats[k] ? "on" : i < plus[k] ? "new" : ""}"></i>`).join("")}</div><ul>${A.map((r, i) => { const b = p[k] ? B[i][1] : preview ? preview[i][1] : r[1]; return `<li><span>${r[0]}</span><b>${b !== r[1] ? r[1] + " → " + b : r[1]}</b></li>`; }).join("")}</ul><div class="pm"><button class="big alt" data-pm="-1" data-k="${k}" aria-label="Take a point from ${s.name}" ${p[k] ? "" : "disabled"}>−</button><button class="big" data-pm="1" data-k="${k}" aria-label="Add a point to ${s.name}" ${left > 0 && plus[k] < 20 ? "" : "disabled"}>+</button></div></div>`; }).join("");
    $("save").disabled = !used; $("save").textContent = used ? "Confirm " + used + (used === 1 ? " point" : " points") : left ? "Add points above" : "Win XP to level up"; $$("[data-pm]").forEach(b => b.onclick = () => { p[b.dataset.k] += +b.dataset.pm; this.sound.play("tap"); this.drawStats(); }); const spec = { ...DART, ...SKINS[d.skin] }; this.pics = [t => Art.portrait($("dartPic"), spec, t)];
  }
  /* ---- save codes: carry progress to another browser or phone ---- */
  brief(d) { return "Level " + d.level + ", " + d.coins + (d.coins === 1 ? " coin, " : " coins, ") + Object.values(d.stars).reduce((a, b) => a + b, 0) + " stars, " + TRACKS.filter(t => d.stars[t.id]).length + " of 25 tracks beaten"; }
  drawCode() { $("mine").textContent = this.brief(Save.data) + ". Copy a new code whenever you want to save this point."; $("out").value = Save.code(); $("codeIn").value = ""; $("copy").textContent = "Copy code"; this.readCode(); }
  readCode() { const t = $("codeIn").value.trim(), d = t ? Save.decode(t) : null; this.incoming = d; $("found").hidden = !t; $("found").className = d ? "" : "err"; $("found").textContent = d ? "Found: " + this.brief(d) + ". Loading it replaces the progress in this browser." : "That code isn't complete. Copy the whole thing and paste it again."; $("load").disabled = !d; }
  wire() {
    $("codeIn").oninput = () => this.readCode(); $("out").onfocus = () => $("out").select();
    $("copy").onclick = async () => { let ok = false; try { await navigator.clipboard.writeText($("out").value); ok = true; } catch (e) { $("out").focus(); $("out").setSelectionRange(0, 9999); try { ok = document.execCommand("copy"); } catch (_) {} } $("copy").textContent = ok ? "Copied!" : "Hold the code to copy it"; };
    $("load").onclick = () => { if (!this.incoming) return; Save.data = this.incoming; Save.store(); this.sound.apply(); this.sound.play("level"); this.sel = Math.min(Save.data.last, 24); this.world = TRACKS[this.sel].world; this.race = null; this.go("map"); };
    const d = () => Save.data; if (d().touch !== "auto") this.input.touch = d().touch === "on"; this.syncTouch();
    $$("[data-go]").forEach(b => b.onclick = () => { this.sound.play("tap"); this.go(b.dataset.go); }); $("go").onclick = () => this.start(); $("again").onclick = $("restart").onclick = () => this.start(this.race.track.def.index); $("next").onclick = () => this.res.ups ? this.go("stats") : this.start(this.res.race.track.def.index + 1); $("resume").onclick = () => this.pause(false); $("bPause").onclick = () => this.pause(!this.paused);
    $("save").onclick = () => { for (const k in this.pend) { d().stats[k] += this.pend[k]; d().points -= this.pend[k]; } this.pend = null; Save.store(); this.sound.play("level"); this.drawStats(); }; $$("[data-tab]").forEach(b => b.onclick = () => { this.tab = b.dataset.tab; this.sound.play("tap"); this.drawShop(); });
    $$("[data-steer]").forEach(b => b.onclick = () => { d().steer = b.dataset.steer; Save.store(); this.sound.play("tap"); this.switches(); });
    $$(".sw").forEach(b => b.onclick = () => { const k = b.dataset.sw; if (k === "touch") { d().touch = { auto: "on", on: "off", off: "auto" }[d().touch]; this.input.setTouch(matchMedia("(pointer: coarse)").matches); this.syncTouch(); } else d()[k] = !d()[k]; Save.store(); this.sound.wake(); this.sound.apply(); this.switches(); }); $("bSound").onclick = () => { const on = !(d().sfx || d().music); d().sfx = d().music = on; Save.store(); this.sound.wake(); this.sound.apply(); this.switches(); };
    $("reset").onclick = () => { $("reset").hidden = true; $("sure").hidden = false; $("no").focus(); }; $("no").onclick = () => { $("reset").hidden = false; $("sure").hidden = true; }; $("yes").onclick = () => { Save.reset(); this.sel = this.world = 0; this.race = null; this.go("title"); };
    for (const n of ["pointerup", "touchend", "click", "keydown"]) addEventListener(n, () => this.sound.wake(), { passive: true });
    addEventListener("keydown", e => { if (e.repeat) return; if (e.code === "Escape" || e.code === "KeyP") { if (this.input.active) this.pause(!this.paused); else if (["map", "settings", "code", "account"].includes(this.screen)) this.go("title"); else if (["shop", "stats"].includes(this.screen)) this.go("back"); } const f = document.activeElement; if (e.code === "Enter" && !(f && f.closest("button,input,textarea"))) { if (this.screen === "title") this.go("map"); else if (this.screen === "map") this.start(); } if (this.screen === "map" && /Arrow(Up|Down|Left|Right)/.test(e.code)) { const s = /Up|Left/.test(e.code) ? -1 : 1, n = clamp(this.sel + s, 0, 24); if (unlocked(n)) { e.preventDefault(); this.sel = n; this.world = TRACKS[n].world; this.drawMap(true); } } });
    document.addEventListener("visibilitychange", () => { if (document.hidden) this.pause(true); this.sound.hush(document.hidden); }); addEventListener("blur", () => { if (!this.input.touch) this.pause(true); });
  }
}
/* a new version of the page reopens on the screen you were on; progress itself lives in Save */
const boot = d => { Save.load(); const g = window.DragonDash = new Game(); g.cloud = new Cloud(g); g.api = { Controller, TRACKS, Save, AIPilot, Track, dartStats, View, Bank, STEER }; if (d && ["map", "shop", "stats"].includes(d.s)) g.go(d.s); };
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ s: window.DragonDash ? window.DragonDash.screen : "title" }));
hot && hot.ready ? hot.ready(boot) : boot(hot && hot.data);
