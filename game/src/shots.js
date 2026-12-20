// The screenshot scenes behind ?shot=cover|launch|rings|results. Each one flies the
// real model with a simple autopilot — release at a perfect needle, then hold or let
// go to meet each ring's centre and settle onto the last pad — so every frame is a
// moment a real throw reaches, and the same scene always gives the same frame.
import { STEP } from './config.js';
import { makeCourse, ringCentre, settleThrow, stepCourse, thermalAt } from './course.js';
import { launch, makePlane, stepPlane, sweepNeedle } from './physics.js';
import { SCREEN } from './render.js';

const NEEDLE_SPEED = 150;

function autopilotControl(p, course) {
  const next = course.rings.find((r) => !r.hit && !r.missed);
  if (p.y < 30 && p.vy < -2.5) return 1; // survival first: never spear the field for a ring
  if (p.y < 45 && (!next || next.x - p.x > 70)) return p.vy < -2 ? 1 : 0; // settle toward the pads
  if (next) {
    // Predictive aim: where will the plane be when it reaches the ring?
    const c = ringCentre(course, next);
    const tGo = Math.max(0, (c.x - p.x) / Math.max(6, p.vx));
    const yPred = p.y + p.vy * tGo;
    return yPred < c.y ? 1 : 0;
  }
  return p.vy < -2.2 ? 1 : 0; // flare onto the field
}

function flyThrow(throwIndex, needleAt, stopWhen) {
  const p = makePlane();
  const course = makeCourse(throwIndex);
  // Charge to the wanted needle, then let go.
  while (p.needle < needleAt) sweepNeedle(p, STEP, NEEDLE_SPEED);
  launch(p);
  for (let i = 0; i < 60 * 240; i += 1) {
    const control = autopilotControl(p, course);
    const thermal = thermalAt(course, p.x, p.y);
    const landed = stepPlane(p, control, STEP, course.windNow, thermal);
    stepCourse(course, p, STEP);
    if (stopWhen && stopWhen(p, course)) break;
    if (landed) break;
  }
  return { p, course };
}

/** Set up the named scene; returns everything main.js needs to draw one still frame. */
export function stageShot(name) {
  if (name === 'launch') {
    // A heartbeat after a perfect release: banner moment, arc just beginning.
    const { p, course } = flyThrow(0, 80, (p2) => p2.airtime > 1.1);
    return { p, course, screen: SCREEN.FLY, throwIndex: 0, results: [], flash: { text: 'PERFECT RELEASE!', colour: '#37b24d', until: 99 } };
  }
  if (name === 'rings') {
    // Threading the third ring on the storm throw, combo alive, thermal nearby.
    const { p, course } = flyThrow(2, 80, (p2, c2) => c2.ringsHit >= 3);
    return { p, course, screen: SCREEN.FLY, throwIndex: 2, results: [], flash: { text: `RING ×${Math.max(1, course.combo)}`, colour: '#e8a100', until: 99 } };
  }
  if (name === 'results') {
    // All three throws settled by the autopilot, final ledger up.
    const results = [];
    let last = null;
    for (let t = 0; t < 3; t += 1) {
      last = flyThrow(t, 80, null);
      results.push(settleThrow(last.course, last.p));
    }
    return { p: last.p, course: last.course, screen: SCREEN.RESULTS, throwIndex: 2, results, flash: null };
  }
  // cover: the rail, the meter mid-sweep in the green, the course waiting.
  const p = makePlane();
  const course = makeCourse(0);
  p.needle = 79;
  return { p, course, screen: SCREEN.TITLE, throwIndex: 0, results: [], flash: null };
}
