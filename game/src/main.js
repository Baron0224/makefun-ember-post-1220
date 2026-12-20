// PERFECT RELEASE — boot, the fixed-step loop, and the flow between the rail, the
// flight and the results. Rules live in physics.js and course.js; drawing lives in
// render.js and hud.js. This file only wires the one button to the model.
import { GRADES, NEEDLE_SPEED, STEP } from './config.js';
import { makeCourse, settleThrow, stepCourse, thermalAt } from './course.js';
import { drawHud, drawResults, drawTitle } from './hud.js';
import { makeInput } from './input.js';
import { launch, makePlane, stepPlane, sweepNeedle } from './physics.js';
import { SCREEN, drawScene, makeCamera } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = makeInput(canvas);

let cam = makeCamera(window.innerWidth, window.innerHeight);
function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  cam = makeCamera(canvas.width, canvas.height);
}
window.addEventListener('resize', resize);
resize();

let plane = makePlane();
let course = makeCourse(0);
let throwIndex = 0;
let screen = SCREEN.TITLE;
let results = [];
let best = 0;
let flash = null;
let charging = false;

function totalScore() {
  return results.reduce((sum, r) => sum + r.total, 0);
}

function gradeOf(total) {
  return GRADES.find((g) => total >= g.at).grade;
}

function startThrow(index) {
  throwIndex = index;
  plane = makePlane();
  course = makeCourse(index);
  screen = SCREEN.TITLE;
  charging = false;
  flash = null;
  status.textContent = `${course.spec.name}. Hold to charge, release in the green.`;
}

function announce(text, colour, seconds = 1.4) {
  flash = { text, colour, until: course.t + seconds };
}

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  // Screenshot scenes render at a fixed 1280x800, whatever the window size.
  canvas.width = 1280;
  canvas.height = 800;
  cam = makeCamera(canvas.width, canvas.height);
  const staged = stageShot(shotName);
  plane = staged.p;
  course = staged.course;
  screen = staged.screen;
  throwIndex = staged.throwIndex;
  results = staged.results;
  flash = staged.flash;
  drawFrame();
  if (params.has('export')) {
    const names = { cover: '1-cover.jpg', launch: '2-launch.jpg', rings: '3-rings.jpg', results: '4-results.jpg' };
    canvas.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = names[shotName] || 'shot.jpg';
      a.click();
    }, 'image/jpeg', 0.88);
  }
} else {
  let last = performance.now();
  let acc = 0;
  const frame = (now) => {
    acc += Math.min(0.25, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      tick();
      acc -= STEP;
    }
    drawFrame();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function tick() {
  if (screen === SCREEN.TITLE) {
    if (input.pressed.has('space')) charging = true;
    if (charging && input.held) sweepNeedle(plane, STEP, NEEDLE_SPEED);
    if (charging && input.released) {
      const grade = launch(plane);
      charging = false;
      screen = SCREEN.FLY;
      if (grade === 'perfect') announce('PERFECT RELEASE!', '#37b24d', 1.6);
      else if (grade === 'great') announce('GREAT RELEASE', '#e8a100', 1.4);
      else if (grade === 'overthrow') announce('OVERTHROWN!', '#c92a2a', 1.4);
      status.textContent = 'Airborne. Hold to climb, let go to dive.';
    }
  } else if (screen === SCREEN.FLY) {
    const control = input.held ? 1 : 0;
    const thermal = thermalAt(course, plane.x, plane.y);
    const landed = stepPlane(plane, control, STEP, course.windNow, thermal);
    const events = stepCourse(course, plane, STEP);
    for (const ev of events) {
      if (ev.kind === 'ring') announce(`RING ×${ev.combo}  +${ev.points}`, '#e8a100', 1.1);
    }
    if (landed) {
      const result = settleThrow(course, plane);
      results.push(result);
      screen = SCREEN.RESULTS;
      if (results.length === 3 && totalScore() > best) best = totalScore();
      status.textContent = `Throw settled: ${result.distance} metres, ${result.total} points.`;
    }
  } else if (screen === SCREEN.RESULTS) {
    if (results.length < 3 && input.pressed.has('space')) startThrow(results.length);
    else if (results.length === 3 && (input.pressed.has('r') || input.pressed.has('R'))) {
      results = [];
      startThrow(0);
    }
  }
  input.clearEdges();
}

function drawFrame() {
  drawScene(ctx, cam, plane, course);
  if (screen === SCREEN.TITLE) drawTitle(ctx, cam, plane, throwIndex, best);
  if (screen === SCREEN.FLY) drawHud(ctx, cam, plane, course, flash);
  if (screen === SCREEN.RESULTS) {
    drawResults(ctx, cam, results, totalScore(), gradeOf(totalScore()), results.length === 3);
  }
}
