// PERFECT RELEASE — every number the game runs on, in one place. The model files read
// these and nothing else, so a test can replay a throw exactly and a screenshot scene
// always lands on the same frame.

export const STEP = 1 / 60; // fixed simulation step, seconds

// The power needle sweeps 0..100 and back while the button is held. Release inside the
// green band for a PERFECT throw, the gold band for GREAT, past gold and the plane
// overthrows: it leaves hot, pitches up, and stalls.
export const NEEDLE_SPEED = 150; // needle units per second
export const PERFECT_LO = 72;
export const PERFECT_HI = 88;
export const GREAT_HI = 96;

export const LAUNCH_ANGLE = 0.62; // radians above horizontal at release
export const LAUNCH_MIN_SPEED = 13; // m/s at needle 0
export const LAUNCH_MAX_SPEED = 44; // m/s at needle 100
export const PERFECT_SPEED_BONUS = 1.14;
export const OVERTHROW_PITCH = 0.55; // extra nose-up radians on an overthrow

// Glide model: lift grows with airspeed, the button trades speed for height.
export const GRAVITY = 9.8;
export const LIFT_K = 0.0165; // lift acceleration per (m/s)^2 at neutral pitch
export const CLIMB_LIFT = 1.85; // lift multiplier while holding (climb)
export const DIVE_LIFT = 0.35; // lift multiplier while released (dive)
export const DRAG_K = 0.00085; // quadratic drag on airspeed
export const CLIMB_DRAG = 0.45; // extra speed bleed per second while climbing hard
export const STALL_SPEED = 8.5; // below this the nose drops on its own
export const STALL_DROP = 6.5; // extra downward acceleration while stalled
export const MAX_ALT = 260;

// Scoring. Distance is the spine; rings and the landing dress it.
export const RING_BASE = 50; // times the current combo
export const PERFECT_BONUS = 100;
export const GREAT_BONUS = 40;
export const PAD_BULLSEYE = 300;
export const PAD_HIT = 150;
export const SOFT_FIELD = 50;
export const CRASH_KEEP = 0.5; // a nose-in crash keeps half the throw's points
export const SOFT_DESCENT = 6.0; // m/s downward at touchdown counts as soft (a paper plane thumps, it does not spear, at 5)
export const PAD_HALF_WIDTH = 14; // metres either side of a pad centre
export const BULLSEYE_HALF_WIDTH = 5;

// Three throws, one ladder: calm air, a crosswind, then a storm with drifting rings.
export const THROWS = [
  { name: 'Throw 1 — Calm Morning', wind: 0, gust: 0, ringDrift: 0, seed: 11 },
  { name: 'Throw 2 — Crosswind', wind: -2.2, gust: 0.8, ringDrift: 0, seed: 23 },
  { name: 'Throw 3 — Storm Front', wind: 3.0, gust: 2.4, ringDrift: 6, seed: 37 },
];

export const GRADES = [
  { grade: 'S', at: 3200 },
  { grade: 'A', at: 2200 },
  { grade: 'B', at: 1500 },
  { grade: 'C', at: 900 },
  { grade: 'D', at: 0 },
];
