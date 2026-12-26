/* ============================== 14b. CLOUD ==============================
   Optional accounts. Everything here is an extra: with no Firebase config, no network, or
   inside a page that can't load the bundle, the button stays hidden and the game plays on
   the local save as always.

   Syncing compares three codes: this device, the account, and the last code both agreed on.
     only this device changed  -> upload       only the account changed -> download
     both changed              -> ask the player, never guess                              */
class Cloud {
  constructor(game) { this.game = game; this.fb = null; this.user = null; this.state = "idle"; this.busy = false; this.again = false; this.timer = 0; this.ask = null; this.start(); }
  async start() {
    try { const m = await import("./firebase.bundle.js"); if (!m.ready) return; this.fb = m; } catch (e) { return; }
    this.wire(); Save.onStore = () => this.later(); this.fb.watchUser(u => { this.user = u; this.ask = null; this.state = "idle"; this.draw(); if (u) this.sync(); });
  }
  /* what counts as progress: sound, steering and last-picked track are left out of comparisons */
  static progress(code) { const d = code && Save.decode(code); if (!d) return null; const { sfx, music, touch, steer, last, ...p } = d; return JSON.stringify(p); }
  get mark() { try { return JSON.parse(localStorage.getItem("dragon-dash-cloud")) || {}; } catch (e) { return {}; } }
  agree(code) { try { localStorage.setItem("dragon-dash-cloud", JSON.stringify({ uid: this.user.uid, code })); } catch (e) {} }
  later() { if (!this.user || this.ask) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.sync(), 2500); }
  async sync() {
    clearTimeout(this.timer); if (!this.user || this.ask) return; if (this.busy) { this.again = true; return; } this.busy = true; this.state = "saving"; this.draw(); const uid = this.user.uid;
    try {
      const cloud = await this.fb.loadGame(uid); if (!this.user || this.user.uid !== uid) return;
      const P = Cloud.progress, local = Save.code(), L = P(local), C = P(cloud), m = this.mark, mine = m.uid === uid, B = mine ? P(m.code) : null, blank = P(Save.blankCode());
      if (cloud && !C) { this.state = "unreadable"; return; }                         // written by a newer game: leave it alone
      if (L === C) { if (local !== cloud) await this.fb.saveGame(uid, local); this.agree(local); }
      else if (!cloud) { if (L !== blank && m.uid && !mine) return this.choose(null); await this.fb.saveGame(uid, local); this.agree(local); }   // someone else's progress may be on this device
      else if (B === C) { await this.fb.saveGame(uid, local); this.agree(local); }
      else if (B === L || (!mine && L === blank)) { if (this.game.race && this.game.race.state !== "attract") { this.state = "waiting"; return; } this.take(cloud); }
      else return this.choose(cloud);
      this.state = "saved";
    } catch (e) { this.state = navigator.onLine === false ? "offline" : "error"; }
    finally { this.busy = false; this.draw(); if (this.again) { this.again = false; this.later(); } }
  }
  take(code) { const g = this.game, d = Save.decode(code), { sfx, music, touch } = Save.data; Save.data = { ...d, sfx, music, touch }; Save.quiet(); this.agree(code); g.sel = Math.min(Save.data.last, 24); g.world = TRACKS[g.sel].world; if (["title", "map", "shop", "stats", "dragon", "code", "account"].includes(g.screen)) { g.race = null; g.go(g.screen); } }
  choose(code) { this.ask = { code: code || Save.blankCode(), fresh: !code }; this.state = "choose"; if (this.game.screen === "title") this.game.go("account"); }
  async keep(which) {
    const a = this.ask; if (!a || !this.user) return; this.ask = null; const code = which === "cloud" ? a.code : Save.code(); this.state = "saving"; this.draw();
    try { if (which === "cloud") this.take(code); if (which === "device" || a.fresh) await this.fb.saveGame(this.user.uid, code); this.agree(code); this.state = "saved"; } catch (e) { this.ask = which === "device" || a.fresh ? a : null; this.state = "error"; } this.draw();
  }
  /* ---- the account panel ---- */
  static why(e) {
    return ({ "auth/invalid-email": "That email doesn't look right.", "auth/missing-password": "Type your password.", "auth/invalid-credential": "That email and password don't match.", "auth/wrong-password": "That password isn't right.", "auth/user-not-found": "There's no account with that email.", "auth/email-already-in-use": "That email already has an account. Tap Sign in instead.", "auth/weak-password": "Use a longer password, at least 6 characters.", "auth/password-does-not-meet-requirements": "That password is too simple. Try a longer one.",
      "auth/popup-blocked": "Your browser blocked the Google window. Allow pop-ups for this site, then try again.", "auth/popup-closed-by-user": "The Google window closed before you finished.", "auth/cancelled-popup-request": "The Google window closed before you finished.", "auth/network-request-failed": "Can't reach the internet. Your progress is still saved on this device.", "auth/too-many-requests": "Too many tries. Wait a few minutes, then try again.", "auth/unauthorized-domain": "Sign-in isn't switched on for this web address yet.", "auth/operation-not-allowed": "That way of signing in isn't switched on yet.", "auth/user-mismatch": "That's a different Google account." })[e && e.code] || "That didn't work. Try again in a moment.";
  }
  draw() {
    if (!this.fb) return; const u = this.user, g = this.game, S = { saving: "Saving...", saved: "Progress saved to your account", waiting: "Newer progress found. It loads when you finish this race.", offline: "You're offline. Saving to this device for now.", error: "Couldn't reach your account. Saving to this device for now.", unreadable: "Your account's save is from a newer version. Refresh the page.", choose: "Pick which progress to keep", idle: "" };
    $("bAcct").hidden = g.screen !== "title"; $("bAcct").textContent = !u ? "Sign in" : this.state === "choose" ? "Choose save" : ["offline", "error", "unreadable"].includes(this.state) ? "Not synced" : "Account";
    $("aOut").hidden = !!u; $("aPick").hidden = !this.ask; $("aIn").hidden = !u || !!this.ask; if (u) { $("aWho").textContent = u.email || u.displayName || "Signed in"; $("aState").textContent = S[this.state]; $("aPass2").hidden = !this.fb.usesPassword(u); }
    if (this.ask) { $("aAsk").textContent = this.ask.fresh ? "This device already has progress on it. Is it yours?" : "This device and your account have different progress. Which one do you want to keep? The other is replaced."; $("aDev").textContent = g.brief(Save.data); $("aCloud").textContent = this.ask.fresh ? "Start a new game" : g.brief(Save.decode(this.ask.code)); }
  }
  open() { $("aErr").hidden = true; $("aPass").value = $("aPass2").value = ""; $("aSure").hidden = true; $("aDel").hidden = false; this.draw(); }
  note(t, bad = true) { $("aErr").textContent = t; $("aErr").className = bad ? "err" : ""; $("aErr").hidden = false; }
  wire() {
    const run = (b, f, done) => async () => { $("aErr").hidden = true; b.disabled = true; try { await f(); $("aPass").value = $("aPass2").value = ""; done && this.note(done, false); } catch (e) { this.note(Cloud.why(e)); } b.disabled = false; }, cred = () => [$("aMail").value.trim(), $("aPass").value], on = (id, f, done) => { $(id).onclick = run($(id), f, done); };
    on("aGoogle", () => this.fb.signInGoogle()); on("aNew", () => this.fb.signUpEmail(...cred())); $("aForm").onsubmit = e => { e.preventDefault(); run($("aGo"), () => this.fb.signInEmail(...cred()))(); };
    on("aForgot", () => this.fb.resetPassword($("aMail").value.trim()), "If that email has an account, a reset link is on its way. Check spam too.");
    on("aSave", () => this.sync()); on("aOff", async () => { await this.sync(); await this.fb.logOut(); }, "Signed out. Your progress is still on this device.");
    $("aDel").onclick = () => { $("aDel").hidden = true; $("aSure").hidden = false; }; $("aKeep").onclick = () => { $("aDel").hidden = false; $("aSure").hidden = true; }; on("aErase", async () => { clearTimeout(this.timer); await this.fb.deleteAccount($("aPass2").value); try { localStorage.removeItem("dragon-dash-cloud"); } catch (e) {} $("aSure").hidden = true; $("aDel").hidden = false; }, "Your account and its saved progress are deleted. This device still has its own copy.");
    $("aDevB").onclick = () => this.keep("device"); $("aCloudB").onclick = () => this.keep("cloud"); addEventListener("online", () => this.sync()); document.addEventListener("visibilitychange", () => { this.sync(); });
  }
}

