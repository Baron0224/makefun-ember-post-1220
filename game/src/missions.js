// The three sorties and the settlement ledger. Each sortie is a small state machine over the
// flight state: beacons to thread, ember pots to drop, a runway to come home to. The ledger
// is the same arithmetic the HUD warns about all flight — fuel kept, flame relights, damage.
import { FLAME, SCORE, SORTIES, STEP } from './config.js';
import { makeFaultDirector, stepFaults } from './faults.js';
import { gradeTouchdown } from './flight.js';
import { BEACONS, VILLAGES } from './world.js';

export function makeSortie(index) {
  const base = SORTIES[index];
  return {
    index, id: base.id, name: base.name, goal: base.goal,
    beaconsLit: BEACONS.map(() => false),
    beaconNext: 0,
    potsLeft: 3, potsDropped: [],
    relights: 0, flameOuts: 0,
    faults: makeFaultDirector(index),
    score: 0, done: false, failed: false, note: '',
    ledger: null,
  };
}

export function objectiveOf(s, p) {
  if (s.id === 'beacons') {
    const b = BEACONS[s.beaconNext];
    return b ? { x: b.x, z: b.z, alt: b.alt, label: `BEACON ${s.beaconNext + 1}/${BEACONS.length}` } : null;
  }
  if (s.id === 'embers') {
    const v = VILLAGES[s.potsDropped.length];
    return v ? { x: v.x, z: v.z, alt: 0, label: `DROP OVER ${v.name.toUpperCase()}` } : null;
  }
  return { x: 0, z: 0, alt: 0, label: 'HOME STRIP' };
}

/** Where a dropped ember pot will land, flown forward from the plane's current state. */
export function dropMarker(p) {
  const fall = Math.sqrt(Math.max(0, p.alt) / 4.9);
  return { x: p.x + Math.sin(p.heading) * p.speed * fall, z: p.z + Math.cos(p.heading) * p.speed * fall };
}

export function stepSortie(s, p, events, dropped, faultChoice = -1) {
  if (s.done) return;
  stepFaults(s.faults, p, STEP, faultChoice);
  if (s.faults.note) s.note = s.faults.note;
  if (events & 2) { // flame out
    s.flameOuts += 1;
    s.note = 'The lantern is out. Thread a beacon ring to relight it.';
  }
  if (p.crashed) { finish(s, p, false, 'The aircraft did not come home.'); return; }

  if (s.id === 'beacons') {
    const b = BEACONS[s.beaconNext];
    if (b) {
      const d = Math.hypot(p.x - b.x, p.z - b.z);
      const ringAlt = Math.abs(p.alt - b.alt) < 55;
      if (d < 90 && ringAlt) {
        if (p.flame > 0) {
          s.beaconsLit[s.beaconNext] = true;
          s.score += SCORE.beaconLit;
          p.flame = Math.min(1, p.flame + FLAME.beaconFeed);
          s.note = `Beacon ${s.beaconNext + 1} lit.`;
          s.beaconNext += 1;
          if (s.beaconNext >= BEACONS.length) finish(s, p, true, 'Every beacon on the chain is burning.');
        } else {
          p.flame = 0.6; // a dark pass through the ring relights, at a price
          s.relights += 1;
          s.note = 'Relit at the beacon — that costs the ledger.';
        }
      }
    }
  }

  if (s.id === 'embers' && dropped && s.potsLeft > 0) {
    const m = dropMarker(p);
    const v = VILLAGES[s.potsDropped.length];
    const d = Math.hypot(m.x - v.x, m.z - v.z);
    s.potsLeft -= 1;
    s.potsDropped.push({ x: m.x, z: m.z, dist: d });
    if (d < 130) { s.score += SCORE.emberNear; s.note = `Ember pot in ${v.name}'s square.`; }
    else if (d < 340) { s.score += SCORE.emberFar; s.note = `Ember pot near ${v.name}.`; }
    else s.note = `That one fell in the fields short of ${v.name}.`;
    if (s.potsDropped.length >= VILLAGES.length) finish(s, p, true, 'All three villages have their embers.');
  }

  if (s.id === 'return' && p.landed) {
    const g = gradeTouchdown(p);
    s.score += g.points;
    finish(s, p, true, `Touchdown: ${g.word.toLowerCase()}.`);
  }
  if (s.id !== 'return' && p.landed) finish(s, p, s.done, 'You put her down early.');
  if (p.fuel <= 0 && p.alt < 60 && !p.landed) finish(s, p, false, 'The tank ran dry short of the strip.');
}

function finish(s, p, won, note) {
  s.done = true;
  s.failed = !won;
  s.note = note;
  const fuelBonus = Math.round(SCORE.fuelBonus * p.fuel);
  const damageCost = Math.round(SCORE.damagePenalty * p.damage);
  const relightCost = SCORE.relightPenalty * s.relights;
  const faultPoints = SCORE.faultHandled * s.faults.handled + SCORE.faultSteadied * s.faults.partial;
  const total = Math.max(0, s.score + faultPoints + fuelBonus - damageCost - relightCost);
  s.ledger = {
    rows: [
      ['Sortie score', s.score],
      [`Faults handled (${s.faults.handled}/${s.faults.struck})`, faultPoints],
      [`Fuel kept (${Math.round(p.fuel * 100)}%)`, fuelBonus],
      ['Hull damage', -damageCost],
      ['Lantern relights', -relightCost],
    ],
    total,
    grade: total >= 2200 ? 'S' : total >= 1600 ? 'A' : total >= 1000 ? 'B' : total >= 450 ? 'C' : 'D',
    time: p.time,
  };
}
