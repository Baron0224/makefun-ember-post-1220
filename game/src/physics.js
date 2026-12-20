// The paper plane itself: a launch and a glide, nothing else. Pure functions over a
// plain state object, so the test harness and the screenshot autopilot fly the exact
// same model the player does.
import {
  CLIMB_DRAG, CLIMB_LIFT, DIVE_LIFT, DRAG_K, GRAVITY, GREAT_HI, LAUNCH_ANGLE,
  LAUNCH_MAX_SPEED, LAUNCH_MIN_SPEED, LIFT_K, MAX_ALT, OVERTHROW_PITCH,
  PERFECT_HI, PERFECT_LO, PERFECT_SPEED_BONUS, STALL_DROP, STALL_SPEED,
} from './config.js';

/** Grade a needle reading at the moment of release. */
export function gradeRelease(needle) {
  if (needle >= PERFECT_LO && needle <= PERFECT_HI) return 'perfect';
  if (needle > PERFECT_HI && needle <= GREAT_HI) return 'great';
  if (needle > GREAT_HI) return 'overthrow';
  return 'plain';
}

/** A plane on the rail, waiting for the button. */
export function makePlane() {
  return {
    phase: 'rail', // rail -> flight -> landed
    x: 0, y: 6, vx: 0, vy: 0,
    needle: 0, needleDir: 1,
    release: null, // 'perfect' | 'great' | 'overthrow' | 'plain'
    stalled: false,
    airtime: 0,
    trail: [],
  };
}

/** Sweep the needle while the button is held; it bounces at both ends. */
export function sweepNeedle(p, dt, speed) {
  p.needle += p.needleDir * speed * dt;
  if (p.needle >= 100) { p.needle = 100; p.needleDir = -1; }
  if (p.needle <= 0) { p.needle = 0; p.needleDir = 1; }
}

/** Let go: needle becomes airspeed and a first climb. */
export function launch(p) {
  const grade = gradeRelease(p.needle);
  const t = p.needle / 100;
  let speed = LAUNCH_MIN_SPEED + (LAUNCH_MAX_SPEED - LAUNCH_MIN_SPEED) * t;
  if (grade === 'perfect') speed *= PERFECT_SPEED_BONUS;
  const angle = LAUNCH_ANGLE + (grade === 'overthrow' ? OVERTHROW_PITCH : 0);
  p.vx = Math.cos(angle) * speed;
  p.vy = Math.sin(angle) * speed;
  p.release = grade;
  p.phase = 'flight';
  p.airtime = 0;
  return grade;
}

/**
 * One glide step. `control` is 1 while the button is held (climb), 0 released (dive).
 * `wind` is the throw's air movement in m/s (positive pushes the plane forward),
 * `thermal` is extra upward acceleration inside a thermal column, else 0.
 * Returns 'landed' on the step the plane touches the ground, else null.
 */
export function stepPlane(p, control, dt, wind, thermal) {
  if (p.phase !== 'flight') return null;
  p.airtime += dt;
  const speed = Math.hypot(p.vx, p.vy);
  const liftMul = control > 0 ? CLIMB_LIFT : DIVE_LIFT;
  // Holding the button also works the elevator directly: a paper plane flares on
  // command even at low speed, which is what makes a soft landing a skill, not luck.
  let lift = LIFT_K * speed * speed * liftMul + (control > 0 ? 3.4 : 0);
  p.stalled = speed < STALL_SPEED && p.vy > -2;
  if (p.stalled) lift *= 0.25;
  const ay = -GRAVITY + lift + thermal - (p.stalled ? STALL_DROP : 0);
  const drag = DRAG_K * speed * speed + (control > 0 ? CLIMB_DRAG : 0);
  const dragX = speed > 0 ? (p.vx / speed) * drag : 0;
  const dragY = speed > 0 ? (p.vy / speed) * drag : 0;
  p.vx += (-dragX + wind * 0.12) * dt;
  p.vy += (ay - dragY) * dt;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (p.y > MAX_ALT) { p.y = MAX_ALT; p.vy = Math.min(p.vy, 0); }
  p.trail.push({ x: p.x, y: p.y });
  if (p.trail.length > 240) p.trail.shift();
  if (p.y <= 0) {
    p.y = 0;
    p.phase = 'landed';
    return 'landed';
  }
  return null;
}

/** Heading for the renderer: where the nose points, from velocity alone. */
export function headingOf(p) {
  if (p.phase === 'rail') return LAUNCH_ANGLE;
  return Math.atan2(p.vy, Math.max(1, p.vx));
}
