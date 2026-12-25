/* Sound engine: everything is synthesised, no files. SFX and music have their own volume.
   Music is scheduled a few notes ahead from the frame loop, never from a timer, so it can
   not double up or keep playing after a screen change. */
/* Funk book. Everything is written in 16th notes, one string per bar. A character is semitones
   above the root (0-9, then a=10, b=11, c=12 ... ), "." is a rest. `move` shifts the bass and
   chord for each bar, `chord` is the clavinet shape used there, `swing` delays the off 16ths. */
const M7 = [3, 7, 10], D7 = [4, 7, 10], SONGS = [
  { name: "Tailfeather Strut", bpm: 106, root: 40, swing: .2, voice: "sawtooth",                  // forest: the main theme
    move: [0, 0, 5, 0, 0, 0, 5, 7], chord: [M7, M7, D7, M7, M7, M7, D7, D7], bass: ["0..0..c.a..7.a..", "0..0..c...357.a."], clav: "..x..xx...x..x..",
    lead: ["c.a.c..7..a.c...", "................", "f.e.c..a..c.7...", "3.5.7..a.7.5.3.0", "c.a.c..7..a.c...", "......h.f.c.a...", "c..c..a..7..a.c.", "7.5.3.0...7.a.b."] },
  { name: "Cloud Nine Cruise", bpm: 98, root: 43, swing: .24, voice: "triangle",                  // peaks: breezy and major
    move: [0, 0, 5, 5, 0, 0, 5, 7], chord: [D7, D7, D7, D7, D7, D7, D7, D7], bass: ["0.....7.a..c..9.", "0..0....7.9.a.7."], clav: "...x..x....x..x.",
    lead: ["g...e.c...9.c...", "....e.g...j.g...", "h...e.c...9.7...", "9.c.e...c.......", "g...e.c...9.c...", "..e.g.j...l.j...", "h..h..e..c..9...", "a.9.7.4...2.4.7."] },
  { name: "Sandstone Shuffle", bpm: 110, root: 38, swing: .16, voice: "square",                   // canyons: spicy flat second
    move: [0, 0, 1, 0, 0, 0, 5, 1], chord: [D7, D7, D7, D7, D7, D7, M7, D7], bass: ["0.0..0c...a.8.7.", "0.0..0c.7.8.5.4."], clav: "..x...x..x..x...",
    lead: ["c..d.c.a.8.a.7..", "........4.5.7...", "c..d.g.d.c.a.c..", "7.8.7.5.4...1.0.", "c..d.c.a.8.a.7..", "....g.h.g.d.c...", "f..f..c..8..c...", "d.c.a.8.7.5.4.1."] },
  { name: "Swamp Stomp", bpm: 90, root: 36, swing: .32, voice: "triangle",                        // bog: slow, greasy, bluesy
    move: [0, 0, 0, 5, 0, 0, 7, 5], chord: [M7, M7, M7, D7, M7, M7, D7, D7], bass: ["0..0..3.5.6.7..a", "0..0..c.a.7.6.5."], clav: "....x..x....x.x.",
    lead: ["....f.h.i.h.f...", "c...a.c.........", "....f.h.i.h.f.c.", "a.7...5.3.......", "o...m.j.h...f...", "....c.f.h.f.c...", "a..c..a..7..5...", "6.5.3.0........."] },
  { name: "Throne Room Throwdown", bpm: 118, root: 41, swing: .08, voice: "sawtooth",             // stronghold: hard and driving
    move: [0, 0, 0, 3, 0, 0, 8, 7], chord: [M7, M7, M7, D7, M7, M7, D7, D7], bass: ["00.0c.00.0a.7.3.", "00.0c.00.3.5.6.7"], clav: "x..x..x...x..x..",
    lead: ["c.cf..c.a.c.7...", "..7.a.c...f.h.i.", "j.j.h.f..h.f.c..", "f.c.a.7...a.b...", "c.cf..c.a.c.7...", "..j...h.f.h.c...", "k..k..j..h..f...", "e.e.b.b.7.7.4.b."] }
];
const DRUMS = { kick: ["x..x..x...x.....", "x..x...x..x..x.."], snare: "....x..g.g..x..g", hat: "x.xxx.xxx.xxx.o." };
class SoundEngine {
  constructor() { this.ac = null; this.song = 0; this.step = 0; this.next = 0; this.level = 1; this.combo = 0; this.last = -9; }
  get now() { return this.ac ? this.ac.currentTime : 0; }
  wake() {                                              // call from a tap, click or key press
    if (this.ac) { if (this.ac.state !== "running" && !document.hidden) this.ac.resume().catch(() => {}); return; }
    try {
      const A = window.AudioContext || window.webkitAudioContext, ac = this.ac = new A(), gain = to => { const g = ac.createGain(); g.connect(to); return g; }; const lim = ac.createDynamicsCompressor(); lim.connect(ac.destination); this.sfx = gain(lim); this.mus = gain(lim); this.apply();
      const b = this.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const w = ac.createBufferSource(); w.buffer = b; w.loop = true; this.windF = ac.createBiquadFilter(); this.windF.type = "bandpass"; this.windF.frequency.value = 400; this.windG = gain(this.sfx); this.windG.gain.value = 0; w.connect(this.windF).connect(this.windG); w.start();
    } catch (e) { this.ac = null; }
  }
  apply() { if (!this.ac) return; this.sfx.gain.value = Save.data.sfx ? .5 : 0; this.mus.gain.value = Save.data.music ? .24 : 0; }
  hush(on) { if (this.ac) (on ? this.ac.suspend() : this.ac.resume()).catch(() => {}); }
  tone(f, t, type = "square", v = .12, slide = 0, wait = 0, out = this.sfx) { const ac = this.ac; if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), n = Math.max(ac.currentTime, wait > 100 ? 0 : ac.currentTime + wait); o.type = type; o.frequency.setValueAtTime(f, n); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(g).connect(out); o.start(n); o.stop(n + t); }
  hiss(f0, f1, t, v, wait = 0, out = this.sfx) { const ac = this.ac; if (!ac) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), n = ac.currentTime + wait; s.buffer = this.noise; f.type = "bandpass"; f.Q.value = .8; f.frequency.setValueAtTime(f0, n); f.frequency.exponentialRampToValueAtTime(f1, n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + t); s.connect(f).connect(g).connect(out); s.start(n, Math.random() * .5); s.stop(n + t); }
  wind(speed, boost) { if (!this.ac) return; this.windG.gain.value = lerp(this.windG.gain.value, clamp(speed / 900, 0, 1) * .1 + (boost ? .1 : 0), .1); this.windF.frequency.value = 260 + speed * .9; }
  flap(speed) { this.hiss(260 + speed * .5, 140 + speed * .2, .13, .1 + speed / 6000); }
  /* music */
  setSong(i, level = 1) { this.level = level; if (this.song !== i) { this.song = i; this.step = 0; this.next = 0; } }
  music() {
    const ac = this.ac; if (!ac || ac.state !== "running" || !Save.data.music) { this.next = 0; return; } if (!this.next || this.next < ac.currentTime - .2) this.next = ac.currentTime + .06;
    while (this.next < ac.currentTime + .16) { const d = 15 / SONGS[this.song].bpm; this.sixteenth(this.step++, d, this.next - ac.currentTime); this.next += d; }
  }
  /* a plucked, filtered note: the filter snapping shut is what makes it sound slapped */
  pluck(midi, t, type, v, at, open, shut, q = 3) {
    const ac = this.ac, n = ac.currentTime + at, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = type; o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    f.type = "lowpass"; f.Q.value = q; f.frequency.setValueAtTime(open, n); f.frequency.exponentialRampToValueAtTime(shut, n + t * .7); g.gain.setValueAtTime(.001, n); g.gain.linearRampToValueAtTime(v, n + .006); g.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(f).connect(g).connect(this.mus); o.start(n); o.stop(n + t);
  }
  /* One 16th of the groove. 16 bars per cycle: the tune plays for 8, then the band vamps with a
     thinner lead and a wah clav for 8, so it doesn't wear out. Menus get the light kit. */
  sixteenth(step, d, at) {
    const S = SONGS[this.song], i = step % 16, bar = Math.floor(step / 16) % 16, b = bar % 8, vamp = bar > 7, race = this.level > 0, mv = S.move[b], val = c => c === "." || !c ? -1 : parseInt(c, 36); if (i % 2) at += d * S.swing;
    let n = val(S.bass[bar % 2][i]); if (n >= 0) { const pop = n >= 10; this.pluck(S.root + mv + n, d * (pop ? 1.1 : 1.9), "sawtooth", .5, at, pop ? 3400 : 1700, 240, 5); this.pluck(S.root + mv + n + 12, d * 1.1, "square", .09, at, 2200, 400); }
    if (S.clav[i] === "x") for (const c of S.chord[b]) this.pluck(S.root + 24 + mv + c, d * (vamp ? 1.5 : .9), "square", .075, at, vamp ? 900 + 1500 * Math.abs(Math.sin(step * .4)) : 2600, 500, vamp ? 9 : 2);
    n = val(S.lead[b][i]); if (n >= 0 && (!vamp || b % 4 > 1)) { this.pluck(S.root + 24 + n, d * 2.1, S.voice, S.voice === "triangle" ? .34 : .17, at, 4200, 1100, 1); this.pluck(S.root + 24 + n - 12, d * 1.8, "square", .06, at, 2000, 700, 1); }
    if (race && DRUMS.kick[bar % 2][i] === "x") this.tone(140, .15, "sine", .75, -98, at, this.mus);
    const sn = DRUMS.snare[i]; if (sn === "x") { this.hiss(1900, 1100, race ? .15 : .07, race ? .6 : .25, at, this.mus); if (race) this.tone(210, .09, "triangle", .3, -80, at, this.mus); } else if (sn === "g" && race) this.hiss(1700, 1400, .035, .16, at, this.mus);
    if (race && bar % 8 === 7 && i > 11) this.hiss(1500 + i * 60, 900, .08, .4, at, this.mus);
    const h = DRUMS.hat[i]; if (h !== ".") this.hiss(8500, 7500, h === "o" ? .16 : .035, (i % 4 === 2 ? .2 : .12) * (race ? 1 : .6), at, this.mus);
  }
  play(n) {
    if (!this.ac) return; const run = (notes, gap, t, v = .09, type = "square") => notes.forEach((f, i) => this.tone(f, t, type, v, 0, i * gap));
    switch (n) {
      case "scale": { this.combo = this.now - this.last < .7 ? Math.min(11, this.combo + 1) : 0; this.last = this.now; const f = 784 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][this.combo] / 12); this.tone(f, .08, "square", .05); this.tone(f * 1.5, .15, "square", .05, 0, .05); break; }
      case "ring": this.hiss(300, 3200, .6, .5); this.tone(330, .5, "sawtooth", .07, 700); this.tone(660, .4, "triangle", .1, 900, .06); break;
      case "pad": this.hiss(400, 2200, .35, .35); this.tone(260, .3, "square", .05, 400); break;
      case "orb": run([523, 784, 1047, 1568], .05, .14, .07, "triangle"); break;
      case "dash": this.hiss(1500, 300, .22, .4); break;
      case "bump": this.tone(130, .16, "triangle", .35, -80); this.hiss(900, 200, .1, .25); break;
      case "hit": this.tone(150, .24, "triangle", .6, -110); this.hiss(1800, 200, .16, .5); for (const f of [2130, 3170, 4410]) this.tone(f, .16, "square", .03, -300, .01); break;
      case "ko": this.tone(220, .5, "sawtooth", .2, -180); this.hiss(1200, 80, .5, .6); run([392, 523, 784], .07, .2, .08); break;
      case "fire": this.hiss(500, 2600, .28, .5); this.tone(420, .28, "sawtooth", .12, -260); break;
      case "boom": this.tone(110, .45, "triangle", .7, -75); this.hiss(1400, 90, .45, .7); break;
      case "gust": this.hiss(200, 2400, .5, .8); this.tone(180, .4, "sine", .4, 320); break;
      case "shield": this.hiss(700, 1500, .5, .35); run([392, 494, 587], .06, .3, .06, "sawtooth"); break;
      case "nitro": this.hiss(250, 4200, .9, .7); this.tone(160, .8, "sawtooth", .16, 640); break;
      case "block": run([1760, 2350], .03, .12, .06); break;
      case "boing": this.tone(180, .28, "sine", .5, 420); break;
      case "totem": this.tone(240, .25, "triangle", .3, -160); break;
      case "briar": this.hiss(2600, 1800, .2, .18); break;
      case "mud": this.hiss(320, 140, .2, .5); break;
      case "perfect": run([988, 1319, 1976], .06, .16, .06); break;
      case "beep": this.tone(440, .22, "square", .12); break;
      case "go": this.tone(880, .55, "square", .13); this.tone(1320, .5, "square", .06); break;
      case "lap": run([660, 880, 1175], .09, .18); break;
      case "finish": run([523, 659, 784, 1047, 784, 1047, 1319], .13, .28, .1); run([262, 330, 392, 523], .26, .4, .12, "triangle"); break;
      case "lose": run([523, 494, 440, 392], .16, .3, .08, "triangle"); break;
      case "level": run([523, 659, 784, 1047, 1319, 1568], .08, .3, .09); break;
      case "buy": run([1047, 1568], .07, .2, .08); this.hiss(5000, 7000, .1, .15); break;
      case "no": this.tone(170, .18, "square", .09, -40); break;
      case "tap": this.tone(620, .05, "square", .05); break;
    }
  }
}

