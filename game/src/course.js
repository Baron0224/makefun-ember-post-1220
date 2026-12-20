// The course a throw flies over: golden rings to thread, thermals to ride, and landing
// pads to aim for. Built from a seed, so every run of the same throw is the same course
// and the autopilot's screenshots are honest frames of real play.
import {
  BULLSEYE_HALF_WIDTH, CRASH_KEEP, GREAT_BONUS, PAD_BULLSEYE, PAD_HALF_WIDTH,
  PAD_HIT, PERFECT_BONUS, RING_BASE, SOFT_DESCENT, SOFT_FIELD, THROWS,
} from './config.js';

// A small deterministic generator (mulberry32): same seed, same course, everywhere.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCourse(throwIndex) {
  const spec = THROWS[throwIndex];
  const rand = rng(spec.seed * 7919 + 13);
  const rings = [];
  let x = 90;
  let y = 42;
  for (let i = 0; i < 9; i += 1) {
    rings.push({ x, y, r: 11, hit: false, phase: rand() * Math.PI * 2 });
    x += 62 + rand() * 46;
    y = Math.max(16, Math.min(96, y + (rand() - 0.48) * 44));
  }
  const thermals = [
    { x: 210 + rand() * 40, w: 26, lift: 7.5 },
    { x: 430 + rand() * 50, w: 30, lift: 8.5 },
    { x: 660 + rand() * 50, w: 30, lift: 9.5 },
  ];
  const pads = [
    { x: 320, label: '300 m pad' },
    { x: 610, label: '600 m pad' },
    { x: 910, label: '900 m pad' },
  ];
  return {
    throwIndex, spec, rings, thermals, pads,
    combo: 0, ringsHit: 0, ringPoints: 0,
    windNow: spec.wind, t: 0,
    result: null,
  };
}

/** A ring's live centre: storm rings drift on a slow sine. */
export function ringCentre(course, ring) {
  const drift = course.spec.ringDrift * Math.sin(course.t * 0.7 + ring.phase);
  return { x: ring.x, y: ring.y + drift };
}

/** Thermal lift at a point, 0 outside every column. */
export function thermalAt(course, x, y) {
  if (y > 150) return 0;
  for (const th of course.thermals) {
    if (Math.abs(x - th.x) <= th.w / 2) return th.lift;
  }
  return 0;
}

/**
 * Advance the course one step against the plane: wind gusts, ring threading.
 * Returns the events that happened ('ring' with its combo) for the HUD to announce.
 */
export function stepCourse(course, p, dt) {
  course.t += dt;
  const gust = course.spec.gust * Math.sin(course.t * 0.9 + course.throwIndex * 2.1);
  course.windNow = course.spec.wind + gust;
  const events = [];
  if (p.phase !== 'flight') return events;
  for (const ring of course.rings) {
    if (ring.hit) continue;
    const c = ringCentre(course, ring);
    const dx = p.x - c.x;
    if (dx > -4 && dx < 4 && Math.abs(p.y - c.y) <= ring.r) {
      ring.hit = true;
      course.combo += 1;
      course.ringsHit += 1;
      const pts = RING_BASE * course.combo;
      course.ringPoints += pts;
      events.push({ kind: 'ring', combo: course.combo, points: pts, x: c.x, y: c.y });
    } else if (dx >= 3 && !ring.missed) {
      ring.missed = true;
      course.combo = 0;
      events.push({ kind: 'miss', x: c.x, y: c.y });
    }
  }
  return events;
}

/** Settle a landed throw: distance, rings, release, landing — one honest ledger. */
export function settleThrow(course, p) {
  const distance = Math.floor(p.x);
  const releaseBonus = p.release === 'perfect' ? PERFECT_BONUS : p.release === 'great' ? GREAT_BONUS : 0;
  let landing = 'field';
  let landingPoints = SOFT_FIELD;
  const soft = p.vy > -SOFT_DESCENT;
  for (const pad of course.pads) {
    const d = Math.abs(p.x - pad.x);
    if (d <= BULLSEYE_HALF_WIDTH) { landing = 'bullseye'; landingPoints = PAD_BULLSEYE; break; }
    if (d <= PAD_HALF_WIDTH) { landing = 'pad'; landingPoints = PAD_HIT; break; }
  }
  let total = distance + course.ringPoints + releaseBonus + landingPoints;
  let crashed = false;
  if (!soft) {
    crashed = true;
    landing = 'crash';
    total = Math.floor(total * CRASH_KEEP);
  }
  course.result = {
    distance, ringsHit: course.ringsHit, ringPoints: course.ringPoints,
    release: p.release, releaseBonus, landing, landingPoints, crashed, total,
    airtime: p.airtime,
  };
  return course.result;
}
