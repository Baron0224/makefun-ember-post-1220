// Mid-sortie faults and the pilot's answer to them. A fault strikes on a fixed schedule,
// opens a nine-second decision window, and then lives with whatever the pilot chose —
// or with the worst outcome if the window closed unanswered. The flight model reads the
// effects (power, drag, turn authority, fuel leak) straight off the plane each step.
export const FAULT_WINDOW = 9; // seconds to answer before the fault decides for you

export const FAULT_KINDS = {
  sputter: {
    title: 'ENGINE SPUTTER',
    symptom: 'power fading in pulses',
    choices: ['Pump the primer', 'Firewall the throttle', 'Ride it out'],
    best: 0,
  },
  icing: {
    title: 'WING ICING',
    symptom: 'controls going heavy, sink growing',
    choices: ['Climb through it', 'Descend to warm air', 'Cycle the boots'],
    best: 1,
  },
  leak: {
    title: 'FUEL LEAK',
    symptom: 'the tank gauge is falling on its own',
    choices: ['Ignore it', 'Nurse the throttle', 'Switch to the reserve tank'],
    best: 2,
  },
  gear: {
    title: 'GEAR FAULT',
    symptom: 'gear stuck half-down, drag rising',
    choices: ['Cycle the gear', 'Shake it loose with a bank', 'Land as-is'],
    best: 0,
  },
};

// One fault director per sortie: which faults strike, and when (seconds into the sortie).
const SCHEDULES = [
  [{ at: 55, kind: 'sputter' }, { at: 150, kind: 'icing' }],
  [{ at: 40, kind: 'leak' }, { at: 110, kind: 'sputter' }],
  [{ at: 35, kind: 'gear' }, { at: 95, kind: 'icing' }],
];

export function makeFaultDirector(sortieIndex) {
  return {
    schedule: (SCHEDULES[sortieIndex] || []).map((f) => ({ ...f, fired: false })),
    active: null,      // { kind, title, symptom, choices, best, left, age }
    handled: 0,        // faults answered with the best response
    partial: 0,        // faults answered with the middle response
    mishandled: 0,     // faults answered badly, or not at all
    struck: 0,
    note: '',
  };
}

/** The response the director would pick — used by the screenshot autopilot. */
export function bestFaultChoice(director) {
  return director.active ? director.active.best : -1;
}

/**
 * Advance the director one step. `choice` is 0, 1 or 2 when the pilot pressed that
 * answer this step, else -1. Writes the live effects onto the plane: powerScale,
 * dragExtra (m/s bled per second), turnScale, fuelLeak (tank fraction per second),
 * gearStuck and shake (0..1, for the airframe shudder the renderer draws).
 */
export function stepFaults(director, p, dt, choice) {
  p.powerScale = 1;
  p.dragExtra = 0;
  p.turnScale = 1;
  p.fuelLeak = 0;
  p.shake = 0;

  for (const f of director.schedule) {
    if (!f.fired && p.time >= f.at && !director.active && !p.crashed && !p.landed) {
      f.fired = true;
      const kind = FAULT_KINDS[f.kind];
      director.active = { kind: f.kind, ...kind, left: FAULT_WINDOW, age: 0, answered: -1, clearing: 0 };
      director.struck += 1;
      director.note = `${kind.title} — answer with 1, 2 or 3.`;
    }
  }

  const a = director.active;
  if (!a) return;
  a.age += dt;

  if (a.answered < 0) {
    if (choice >= 0 && choice <= 2) {
      resolveFaultChoice(director, p, choice);
    } else {
      a.left -= dt;
      applyUnansweredFault(a, p);
      if (a.left <= 0) resolveFaultChoice(director, p, worstChoice(a));
    }
  } else {
    applyAnsweredFault(a, p, dt);
    if (a.clearing > 0) {
      a.clearing -= dt;
      if (a.clearing <= 0) director.active = null;
    }
  }
}

function worstChoice(a) {
  // The answer that helps least: sputter/gear 2, icing 0, leak 0.
  return a.kind === 'icing' || a.kind === 'leak' ? 0 : 2;
}

/** Score the pilot's answer and set up the fault's remaining life. */
export function resolveFaultChoice(director, p, choice) {
  const a = director.active;
  if (!a || a.answered >= 0) return;
  a.answered = choice;
  if (choice === a.best) {
    director.handled += 1;
    director.note = `${a.title} handled — ${a.choices[choice].toLowerCase()}.`;
  } else if (choice === worstChoice(a)) {
    director.mishandled += 1;
    director.note = `${a.title} mishandled — she will feel that.`;
  } else {
    director.partial += 1;
    director.note = `${a.title} steadied, not fixed.`;
  }
  // Immediate costs of acting, paid whatever the fault does next.
  if (a.kind === 'sputter' && choice === 0) p.fuel = Math.max(0, p.fuel - 0.03);
  if (a.kind === 'sputter' && choice === 1) p.damage = Math.min(100, p.damage + 6);
  if (a.kind === 'leak' && choice === 2) p.fuel = Math.max(0, p.fuel - 0.04);
  if (a.kind === 'gear' && choice === 1) p.damage = Math.min(100, p.damage + 4);
  a.clearing = a.kind === 'gear' && choice === 2 ? 1e9 : 14; // land-as-is drag stays to touchdown
  if (a.kind === 'gear' && choice === 0) a.clearing = 4;    // the gear cycles, then locks
}

function applyUnansweredFault(a, p) {
  // While the window runs, the fault already bites — deciding slowly is a decision.
  if (a.kind === 'sputter') { p.powerScale = 0.72 + 0.2 * Math.sin(a.age * 7); p.shake = 0.7; }
  if (a.kind === 'icing') { p.turnScale = 0.62; p.dragExtra = 1.1; }
  if (a.kind === 'leak') { p.fuelLeak = 0.0016; }
  if (a.kind === 'gear') { p.dragExtra = 1.6; }
}

function applyAnsweredFault(a, p, dt) {
  const good = a.answered === a.best;
  const bad = a.answered === worstChoice(a);
  if (a.kind === 'sputter') {
    if (good) { p.powerScale = 0.92; p.shake = 0.15; }
    else if (bad) { p.powerScale = 0.55; p.shake = 0.8; }
    else { p.powerScale = 0.85; p.shake = 0.35; p.flame = Math.max(0, p.flame - 0.02 * dt); }
  }
  if (a.kind === 'icing') {
    if (good) { p.turnScale = 0.9; p.dragExtra = 0.3; if (p.alt > 150) p.alt -= 2.2 * dt; } // warm air is downhill
    else if (bad) { p.turnScale = 0.4; p.dragExtra = 2.0; }
    else { p.turnScale = 0.7; p.dragExtra = 0.8; }
  }
  if (a.kind === 'leak') {
    if (good) { p.fuelLeak = 0; }
    else if (bad) { p.fuelLeak = 0.0016; }
    else { p.fuelLeak = 0.0008; }
  }
  if (a.kind === 'gear') {
    p.gearStuck = bad;
    if (good) { p.dragExtra = a.clearing > 0 ? 1.6 : 0; }
    else if (bad) { p.dragExtra = 1.6; }
    else { p.dragExtra = 0.8; }
  }
}
