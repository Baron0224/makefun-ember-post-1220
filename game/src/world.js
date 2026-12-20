// The night valley: a river bend, six beacon towers, three dark villages and the home strip.
// Everything is placed by a fixed seed so every pilot flies the same valley and every
// screenshot scene is reproducible.
import { WORLD } from './config.js';

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const BEACONS = [
  { x: -1400, z: 1900, alt: 240 },
  { x: 900, z: 3100, alt: 320 },
  { x: 2600, z: 1400, alt: 210 },
  { x: 2100, z: -1500, alt: 380 },
  { x: -600, z: -2700, alt: 260 },
  { x: -2500, z: -600, alt: 300 },
];
export const VILLAGES = [
  { x: 1500, z: 2300, name: 'Low Fen' },
  { x: -1900, z: 600, name: 'Kettleford' },
  { x: 400, z: -2100, name: 'Ashwick' },
];
export const RIVER = [
  [-4200, 3600], [-2600, 2600], [-1200, 2900], [200, 2100], [1200, 1200],
  [900, 100], [1500, -1100], [700, -2300], [1300, -3600],
];

export function makeWorld() {
  const rand = seededRandom(20261220);
  const fields = [];
  for (let i = 0; i < 90; i += 1) {
    fields.push({
      x: (rand() - 0.5) * WORLD.size,
      z: (rand() - 0.5) * WORLD.size,
      w: 260 + rand() * 520,
      d: 220 + rand() * 460,
      tone: rand(),
      rot: rand() * Math.PI,
    });
  }
  const lights = [];
  for (const v of VILLAGES) {
    for (let i = 0; i < 26; i += 1) {
      lights.push({ x: v.x + (rand() - 0.5) * 420, z: v.z + (rand() - 0.5) * 420, r: 2 + rand() * 3 });
    }
  }
  for (let i = 0; i < 40; i += 1) {
    lights.push({ x: (rand() - 0.5) * WORLD.size, z: (rand() - 0.5) * WORLD.size, r: 1.5 + rand() * 2 });
  }
  const clouds = [];
  for (let i = 0; i < 22; i += 1) {
    clouds.push({ x: (rand() - 0.5) * WORLD.size, z: (rand() - 0.5) * WORLD.size, alt: 520 + rand() * 420, w: 500 + rand() * 900 });
  }
  const stars = [];
  for (let i = 0; i < 160; i += 1) stars.push({ a: rand() * Math.PI * 2, e: rand() * 0.9 + 0.08, r: 0.6 + rand() * 1.5 });
  return { fields, lights, clouds, stars };
}

/** Terrain height under a point: valley floor near the river, rising to the rim hills. */
export function groundHeight(x, z) {
  const d = Math.hypot(x, z);
  const rim = Math.max(0, (d - 2600) / 1900);
  return rim * rim * 340 + Math.sin(x * 0.0011) * Math.cos(z * 0.0009) * 14;
}

export function onStrip(x, z) {
  return Math.abs(x - WORLD.stripX) <= WORLD.stripWidth / 2 + 6
    && Math.abs(z - WORLD.stripZ) <= WORLD.stripLength / 2;
}
