// Ember Post: Night Lantern Run — boot, the fixed-step loop, and the screen flow between
// title, flight and the settlement ledger. Rendering and rules live in their own files;
// this one only wires input to the model and the model to the canvas.
import { STEP } from './config.js';
import { makePlane, stepPlane } from './flight.js';
import { drawHud, drawLedger, drawTitle } from './hud.js';
import { makeInput } from './input.js';
import { dropMarker, makeSortie, objectiveOf, stepSortie } from './missions.js';
import { SCREEN, drawScene, makeCamera } from './render.js';
import { stageShot } from './shots.js';
import { makeWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const world = makeWorld();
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
let sortie = makeSortie(0);
let screen = SCREEN.TITLE;
let cockpit = false;
let paused = false;
let best = 0;

function startSortie(index) {
  plane = makePlane();
  sortie = makeSortie(index);
  screen = SCREEN.FLY;
  paused = false;
  status.textContent = `${sortie.name}. ${sortie.goal}`;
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
  sortie = staged.s;
  screen = staged.screen;
  cockpit = staged.cockpit;
  drawFrame(staged.marker);
  if (params.has('export')) {
    // Maker's screenshot export: the canvas itself, saved as a JPEG download.
    const names = { cover: '1-cover.jpg', beacon: '2-beacon.jpg', fault: '3-fault.jpg', ledger: '4-ledger.jpg' };
    canvas.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = names[shotName] || 'shot.jpg';
      a.click();
    }, 'image/jpeg', 0.85);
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
    drawFrame(null);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function tick() {
  const pressed = input.pressed;
  if (pressed.has('c') || pressed.has('C')) cockpit = !cockpit;
  if (pressed.has('p') || pressed.has('P')) paused = !paused;
  if (screen === SCREEN.TITLE) {
    if (pressed.has('1')) startSortie(0);
    else if (pressed.has('2')) startSortie(1);
    else if (pressed.has('3')) startSortie(2);
    else if (pressed.has('Enter')) startSortie(sortie.index);
  } else if (screen === SCREEN.LEDGER) {
    if (pressed.has('Enter')) {
      if (sortie.index < 2) startSortie(sortie.index + 1);
      else { screen = SCREEN.TITLE; }
    } else if (pressed.has('r') || pressed.has('R')) startSortie(sortie.index);
  } else if (!paused) {
    if (pressed.has('r') || pressed.has('R')) { startSortie(sortie.index); }
    else {
      const state = input.read();
      if (state.brake) state.throttleDelta = -1;
      // A live fault takes the pilot's 1/2/3 answer this step.
      const faultChoice = pressed.has('1') ? 0 : pressed.has('2') ? 1 : pressed.has('3') ? 2 : -1;
      const events = stepPlane(plane, state, STEP);
      stepSortie(sortie, plane, events, state.drop, faultChoice);
      if (sortie.done) {
        screen = SCREEN.LEDGER;
        if (sortie.ledger && sortie.ledger.total > best) best = sortie.ledger.total;
        status.textContent = `Sortie settled. ${sortie.note}`;
      }
    }
  }
  input.clearPressed();
}

function drawFrame(shotMarker) {
  const objective = objectiveOf(sortie, plane);
  const marker = shotMarker || (sortie.id === 'embers' && screen === SCREEN.FLY ? dropMarker(plane) : null);
  drawScene(ctx, cam, world, plane, sortie, marker, cockpit);
  if (screen === SCREEN.FLY) drawHud(ctx, cam, plane, sortie, objective);
  if (screen === SCREEN.TITLE) drawTitle(ctx, cam, best);
  if (screen === SCREEN.LEDGER && sortie.ledger) drawLedger(ctx, cam, sortie);
  if (paused && screen === SCREEN.FLY) {
    ctx.fillStyle = '#eaf2ff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — P to resume', cam.w / 2, cam.h / 2);
  }
}
