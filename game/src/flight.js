// The flight model: throttle, pitch and bank in; speed, altitude, heading, fuel, flame and
// hull damage out. Deliberately readable rather than exact — every gauge on the HUD is a
// direct function of this state, and the settlement ledger reads the same numbers.
import { FLAME, PLANE, WORLD } from './config.js';
import { groundHeight, onStrip } from './world.js';

export const EVENT = { NONE: 0, STALL: 1, FLAME_OUT: 2, TOUCHDOWN: 4, CRASH: 8, SCRAPE: 16 };

export function makePlane() {
  return {
    x: WORLD.stripX, z: WORLD.stripZ - 1200, alt: PLANE.startAltitude,
    heading: 0, speed: PLANE.startSpeed, throttle: 0.62,
    pitch: 0, bank: 0, fuel: PLANE.startFuel, flame: 1, damage: 0,
    airborne: true, landed: false, crashed: false, stalled: false,
    sink: 0, time: 0,
  };
}

/**
 * Advance the plane one step. input: {throttleDelta, pitch (-1..1), bank (-1..1), brake}.
 * Returns an EVENT bitmask for sounds, warnings and the ledger.
 */
export function stepPlane(p, input, dt) {
  let events = EVENT.NONE;
  if (p.crashed || p.landed) return events;
  p.time += dt;
  p.throttle = clamp(p.throttle + input.throttleDelta * dt * 0.9, 0, 1);
  p.pitch += (input.pitch - p.pitch) * Math.min(1, dt * 5);
  p.bank += (input.bank - p.bank) * Math.min(1, dt * 4);

  // Speed chases the throttle, gravity always argues: climbing bleeds speed, diving gains it,
  // and an empty tank means the engine stops arguing back. There is no hover. A live fault
  // (faults.js) scales the engine's power and adds its own drag on top.
  const target = p.fuel > 0 ? p.throttle * PLANE.maxSpeed * (p.powerScale ?? 1) : 0;
  p.speed += (target - p.speed) * Math.min(1, dt * (PLANE.accel / Math.max(12, p.speed)));
  p.speed -= p.pitch * 9 * dt;
  p.speed -= (p.dragExtra ?? 0) * dt;
  p.speed = clamp(p.speed, 0, PLANE.maxSpeed + 26);

  const authority = clamp(p.speed / 46, 0.25, 1); // controls fade when slow, never vanish
  p.stalled = p.speed < PLANE.stallSpeed;
  if (p.stalled) events |= EVENT.STALL;

  p.heading += p.bank * PLANE.turnRate * authority * (p.turnScale ?? 1) * dt;
  let climb = p.pitch * PLANE.climbRate * authority;
  if (p.stalled) climb = -7 - (PLANE.stallSpeed - p.speed) * 0.5;
  if (p.speed < 8) climb = -9; // parked in the air is not a state this wing offers
  p.sink = -climb;
  p.alt += climb * dt;
  p.alt = Math.min(p.alt, WORLD.ceiling);

  p.x += Math.sin(p.heading) * p.speed * dt;
  p.z += Math.cos(p.heading) * p.speed * dt;
  const bound = WORLD.size / 2 - 120;
  p.x = clamp(p.x, -bound, bound);
  p.z = clamp(p.z, -bound, bound);

  // Fuel and flame: the two clocks every sortie is flown against. A fuel leak runs its own.
  if (p.fuel > 0) p.fuel = Math.max(0, p.fuel - PLANE.fuelBurn * p.throttle * dt / 100 - (p.fuelLeak ?? 0) * dt);
  if (p.flame > 0) {
    if (p.speed > FLAME.safeSpeed) p.flame -= FLAME.gutterRate * ((p.speed - FLAME.safeSpeed) / 10) * dt;
    else p.flame += FLAME.feedRate * dt;
    p.flame = clamp(p.flame, 0, 1);
    if (p.flame <= 0) events |= EVENT.FLAME_OUT;
  }

  const ground = groundHeight(p.x, p.z);
  if (p.alt <= ground + 2) {
    p.alt = ground + 2;
    if (onStrip(p.x, p.z) && Math.abs(p.bank) < 0.35) {
      events |= EVENT.TOUCHDOWN;
      p.landed = true;
    } else if (p.sink > 6 || Math.abs(p.bank) > 0.6 || p.speed > 62) {
      events |= EVENT.CRASH;
      p.crashed = true;
      p.damage = 100;
    } else {
      events |= EVENT.SCRAPE;
      p.damage = Math.min(100, p.damage + 14);
      p.speed *= 0.55;
      p.alt = ground + 26; // bounced back into the air, poorer for it
      p.pitch = 0.4;
    }
  }
  return events;
}

/** Grade a touchdown the way the settlement ledger prints it. */
export function gradeTouchdown(p) {
  const centre = Math.abs(p.x - WORLD.stripX);
  if (p.crashed) return { word: 'CRASHED', points: 0 };
  let points = 1000;
  points -= Math.max(0, p.sink - 1.2) * 130;
  points -= Math.max(0, p.speed - 34) * 9;
  points -= Math.abs(p.bank) * 260;
  points -= centre * 7;
  if (p.gearStuck) points = Math.min(points, 560); // half-down gear never earns a feather
  points = Math.max(0, Math.round(points));
  const word = points >= 820 ? 'FEATHER' : points >= 620 ? 'SMOOTH' : points >= 420 ? 'FIRM' : 'HARD';
  return { word, points };
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
