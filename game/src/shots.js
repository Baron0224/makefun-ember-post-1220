// The screenshot scenes behind ?shot=cover|beacon|fault|ledger. Each one flies the real model
// forward with a simple autopilot — steer at the objective, hold the beacon's altitude, ease
// the throttle when the flame gutters, answer faults the way a good pilot would — so every
// frame is a moment a real sortie reaches, and the same scene always gives the same frame.
import { STEP } from './config.js';
import { bestFaultChoice } from './faults.js';
import { makePlane, stepPlane } from './flight.js';
import { dropMarker, makeSortie, objectiveOf, stepSortie } from './missions.js';
import { SCREEN } from './render.js';

function autopilot(p, objective, cruiseSpeed) {
  if (!objective) return { throttleDelta: 0, pitch: 0, bank: 0, drop: false };
  const bearing = Math.atan2(objective.x - p.x, objective.z - p.z);
  let rel = bearing - p.heading;
  rel = Math.atan2(Math.sin(rel), Math.cos(rel));
  const bank = Math.max(-1, Math.min(1, rel * 1.6));
  const altErr = (objective.alt || 240) - p.alt;
  const pitch = Math.max(-1, Math.min(1, altErr / 90));
  const speedErr = cruiseSpeed - p.speed;
  return { throttleDelta: Math.max(-1, Math.min(1, speedErr / 12)), pitch, bank, drop: false };
}

function fly(sortieIndex, seconds, cruiseSpeed, dropAtMarker, until, answerFaults = true) {
  const p = makePlane();
  const s = makeSortie(sortieIndex);
  const steps = Math.floor(seconds / STEP);
  let extra = -1;
  for (let i = 0; i < steps; i += 1) {
    const objective = objectiveOf(s, p);
    const input = autopilot(p, objective, cruiseSpeed);
    let dropped = false;
    if (dropAtMarker && objective) {
      const m = dropMarker(p);
      if (Math.hypot(m.x - objective.x, m.z - objective.z) < 90) dropped = true;
    }
    // The autopilot answers a fault after a beat, the way the fault scene must not.
    let choice = -1;
    if (answerFaults && s.faults.active && s.faults.active.age > 1.2) choice = bestFaultChoice(s.faults);
    const events = stepPlane(p, input, STEP);
    stepSortie(s, p, events, dropped, choice);
    if (s.done) break;
    if (until && extra < 0 && until(s, p)) extra = 1;
    if (extra > 0) { extra -= 1; if (extra === 0) break; }
  }
  return { p, s };
}

/** Set up the named scene; returns everything main.js needs to draw one still frame. */
export function stageShot(name) {
  if (name === 'beacon') {
    // Mid-chain: two beacons lit, flown on until the third ring is close enough to fill the view.
    const { p, s } = fly(0, 600, 48, false, (s2, p2) => {
      if (s2.beaconNext < 2 || s2.faults.active) return false; // the ring shot stays banner-free
      const o = objectiveOf(s2, p2);
      return o && Math.hypot(o.x - p2.x, o.z - p2.z) < 720;
    });
    return { p, s, screen: SCREEN.FLY, marker: null, cockpit: false };
  }
  if (name === 'fault') {
    // The engine sputters mid-chain: banner up, window draining, next ring ahead.
    const { p, s } = fly(0, 300, 48, false, (s2) => s2.faults.active && s2.faults.active.age > 2.5, false);
    return { p, s, screen: SCREEN.FLY, marker: null, cockpit: false };
  }
  if (name === 'drop') {
    // On the run-in to the first village, marker ahead on the ground and the square in frame.
    const { p, s } = fly(1, 47, 48, false);
    return { p, s, screen: SCREEN.FLY, marker: dropMarker(p), cockpit: false };
  }
  if (name === 'ledger') {
    // A finished Beacon Chain settlement, flown the whole way by the autopilot.
    const { p, s } = fly(0, 900, 50, false);
    return { p, s, screen: SCREEN.LEDGER, marker: null, cockpit: false };
  }
  // cover: the title over a live valley, plane in frame, first beacon ahead.
  const { p, s } = fly(0, 14, 46, false);
  return { p, s, screen: SCREEN.TITLE, marker: null, cockpit: false };
}
