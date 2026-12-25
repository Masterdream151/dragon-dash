/* ============================== 1. CONFIG ============================== */
const CONFIG = {
  laps: 3, sectors: 12, maxDt: 0.05, step: 1 / 120,
  flight: {
    thrust: 640, top: 520,            // cruise: drag is derived from thrust / top
    boostTop: 1.5, boostThrust: 1.9,  // multipliers while boosting
    brake: 760, turn: 3.5, turnSnap: 9,
    grip: 4.4, driftGrip: 2.3,        // how fast sideways slide bleeds away
    slideToSpeed: 0.55,               // share of the slide handed back as forward speed
    radius: 23, altitude: 24
  },
  boost: { burn: 0.42, trickle: 0.045, drift: 0.34, perScale: 0.05 },
  bash: { time: 0.24, cooldown: 1.15, kick: 440, lunge: 90, knock: 430, damage: 34, hitStop: .04 },
  stamina: { regen: 9, wait: 2.2, tumble: 1.15, wake: .6 },
  wall: { bounce: 0.5, width: 26, height: 18 },
  camera: { viewDiv: 900, viewH: 760, anchor: 0.66, zoomOut: 0.17 }   // anchor: how far down the screen Dart sits
};

