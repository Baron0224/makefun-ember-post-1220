// The view: a chase camera over a projected night valley. World points are rotated into the
// plane's frame and perspective-projected; terrain patches, the river, beacon rings and the
// runway all come through the same projection, so what the HUD promises is what the eye sees.
import { WORLD } from './config.js';
import { BEACONS, RIVER, VILLAGES, groundHeight } from './world.js';

export const SCREEN = { TITLE: 0, FLY: 1, LEDGER: 2 };

export function makeCamera(w, h) {
  return { w, h, focal: h * 1.05, horizon: h * 0.44 };
}

function project(cam, p, x, z, alt, clampFwd) {
  const dx = x - p.x;
  const dz = z - p.z;
  let fwd = dx * Math.sin(p.heading) + dz * Math.cos(p.heading);
  const right = dx * Math.cos(p.heading) - dz * Math.sin(p.heading);
  if (fwd < 18) {
    if (!clampFwd) return null;
    fwd = 18; // ground patches slide under the nose instead of vanishing at the frame edge
  }
  const scale = cam.focal / fwd;
  return {
    x: cam.w / 2 + right * scale,
    y: cam.horizon + (p.alt - alt) * scale * 0.62 + p.pitch * cam.h * 0.10,
    scale, fwd,
  };
}

export function drawScene(ctx, cam, world, p, sortie, marker, cockpit) {
  drawSky(ctx, cam, world, p);
  drawTerrain(ctx, cam, world, p);
  drawRiver(ctx, cam, p);
  drawStrip(ctx, cam, p);
  drawVillages(ctx, cam, p, sortie);
  drawBeacons(ctx, cam, p, sortie);
  drawClouds(ctx, cam, world, p);
  if (marker) drawMarker(ctx, cam, p, marker);
  if (!cockpit) drawPlane(ctx, cam, p);
  else drawCockpitFrame(ctx, cam, p);
}

function drawSky(ctx, cam, world, p) {
  const g = ctx.createLinearGradient(0, 0, 0, cam.horizon + 60);
  g.addColorStop(0, '#0a1026');
  g.addColorStop(0.55, '#1c2450');
  g.addColorStop(0.85, '#4a3560');
  g.addColorStop(1, '#8a5a4a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, cam.w, cam.horizon + 60);
  ctx.fillStyle = 'rgba(255,244,214,0.9)';
  for (const s of world.stars) {
    let a = s.a - p.heading;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    if (Math.abs(a) > 1.1) continue;
    const x = cam.w / 2 + a * cam.focal * 0.9;
    const y = cam.horizon - s.e * cam.h * 0.42;
    ctx.globalAlpha = 0.35 + s.r * 0.3;
    ctx.fillRect(x, y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // A low moon the pilot can steer by.
  const mx = cam.w * 0.78 - Math.sin(p.heading) * 40;
  ctx.fillStyle = '#f4ead0';
  ctx.beginPath(); ctx.arc(mx, cam.h * 0.16, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(244,234,208,0.18)';
  ctx.beginPath(); ctx.arc(mx, cam.h * 0.16, 30, 0, Math.PI * 2); ctx.fill();
  // Rim hills on the horizon.
  ctx.fillStyle = '#131a33';
  ctx.beginPath();
  ctx.moveTo(0, cam.horizon + 4);
  for (let x = 0; x <= cam.w; x += 24) {
    const a = p.heading + (x - cam.w / 2) / cam.focal;
    ctx.lineTo(x, cam.horizon + 4 - (Math.sin(a * 3.1) * 14 + Math.sin(a * 7.7) * 7 + 20));
  }
  ctx.lineTo(cam.w, cam.horizon + 4);
  ctx.closePath(); ctx.fill();
}

function drawTerrain(ctx, cam, world, p) {
  ctx.fillStyle = '#141c2e';
  ctx.fillRect(0, cam.horizon, cam.w, cam.h - cam.horizon);
  const sorted = world.fields
    .map((f) => ({ f, d: Math.hypot(f.x - p.x, f.z - p.z) }))
    .sort((a, b) => b.d - a.d);
  for (const { f, d } of sorted) {
    if (d > 5200) continue;
    const corners = [
      [f.x - f.w / 2, f.z - f.d / 2], [f.x + f.w / 2, f.z - f.d / 2],
      [f.x + f.w / 2, f.z + f.d / 2], [f.x - f.w / 2, f.z + f.d / 2],
    ].map(([x, z]) => project(cam, p, x, z, groundHeight(x, z), true));
    if (corners.some((c) => !c)) continue;
    const tones = ['#2a3a5e', '#2e4a4a', '#3a3358', '#274a5e', '#42355e', '#2c4a3a'];
    ctx.fillStyle = tones[Math.floor(f.tone * tones.length)];
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    for (let i = 1; i < 4; i += 1) ctx.lineTo(corners[i].x, corners[i].y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(160,190,240,0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd98a';
  for (const l of world.lights) {
    const q = project(cam, p, l.x, l.z, groundHeight(l.x, l.z));
    if (!q || q.fwd > 4200) continue;
    ctx.globalAlpha = Math.max(0.15, 1 - q.fwd / 4200);
    ctx.fillRect(q.x - l.r * q.scale * 0.12, q.y - 1, Math.max(1.4, l.r * q.scale * 0.24), 1.6);
  }
  ctx.globalAlpha = 1;
}

function drawRiver(ctx, cam, p) {
  ctx.strokeStyle = 'rgba(120,180,230,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  let pen = false;
  for (const [x, z] of RIVER) {
    const q = project(cam, p, x, z, groundHeight(x, z));
    if (!q) { pen = false; continue; }
    if (!pen) { ctx.moveTo(q.x, q.y); pen = true; } else ctx.lineTo(q.x, q.y);
  }
  ctx.stroke();
}

function drawStrip(ctx, cam, p) {
  const hw = WORLD.stripWidth / 2;
  const hl = WORLD.stripLength / 2;
  const corners = [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]]
    .map(([x, z]) => project(cam, p, WORLD.stripX + x, WORLD.stripZ + z, 0));
  if (corners.some((c) => !c)) return;
  ctx.fillStyle = '#2c3140';
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (let i = 1; i < 4; i += 1) ctx.lineTo(corners[i].x, corners[i].y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#e8e4d8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,138,0.95)';
  for (let i = 0; i <= 10; i += 1) {
    const z = WORLD.stripZ - hl + (i / 10) * WORLD.stripLength;
    const a = project(cam, p, WORLD.stripX - hw - 6, z, 0);
    const b = project(cam, p, WORLD.stripX + hw + 6, z, 0);
    if (!a || !b) continue;
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(a.x - 1.5, a.y - 1.5, 3, 3);
    ctx.fillRect(b.x - 1.5, b.y - 1.5, 3, 3);
  }
  const c1 = project(cam, p, WORLD.stripX, WORLD.stripZ - hl, 0);
  const c2 = project(cam, p, WORLD.stripX, WORLD.stripZ + hl, 0);
  if (c1 && c2) {
    ctx.strokeStyle = 'rgba(232,228,216,0.8)';
    ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.moveTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawVillages(ctx, cam, p, sortie) {
  VILLAGES.forEach((v, i) => {
    const q = project(cam, p, v.x, v.z, 0);
    if (!q) return;
    const dropped = sortie && sortie.potsDropped[i];
    const r = Math.max(3, 130 * q.scale);
    ctx.fillStyle = dropped ? 'rgba(255,170,80,0.20)' : 'rgba(140,170,220,0.13)';
    ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = dropped ? '#ffb056' : '#8fb4e8';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, Math.PI * 2); ctx.stroke();
    if (q.scale > 0.05) {
      ctx.fillStyle = '#cfe0ff';
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(v.name.toUpperCase(), q.x, q.y - r - 5);
    }
  });
}

function drawBeacons(ctx, cam, p, sortie) {
  BEACONS.forEach((b, i) => {
    const base = project(cam, p, b.x, b.z, 0);
    const ring = project(cam, p, b.x, b.z, b.alt);
    if (!ring) return;
    const lit = sortie && sortie.beaconsLit[i];
    const isNext = sortie && sortie.id === 'beacons' && sortie.beaconNext === i;
    if (base) {
      ctx.strokeStyle = 'rgba(90,100,130,0.8)';
      ctx.lineWidth = Math.max(1, 3 * ring.scale);
      ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(ring.x, ring.y); ctx.stroke();
    }
    const r = Math.max(4, 62 * ring.scale);
    const glow = ctx.createRadialGradient(ring.x, ring.y, 0, ring.x, ring.y, r * 2.4);
    const warm = lit ? '255,190,90' : isNext ? '255,220,140' : '150,170,220';
    glow.addColorStop(0, `rgba(${warm},${lit || isNext ? 0.55 : 0.18})`);
    glow.addColorStop(1, `rgba(${warm},0)`);
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(ring.x, ring.y, r * 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = lit ? '#ffc46a' : isNext ? '#ffe9a8' : '#93a8d8';
    ctx.lineWidth = isNext ? 3.2 : 2;
    ctx.beginPath(); ctx.arc(ring.x, ring.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = lit ? '#fff3cf' : '#dbe7ff';
    ctx.beginPath(); ctx.arc(ring.x, ring.y, Math.max(1.6, r * 0.10), 0, Math.PI * 2); ctx.fill();
    if (isNext) {
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`BEACON ${i + 1}`, ring.x, ring.y - r - 8);
    }
  });
}

function drawClouds(ctx, cam, world, p) {
  for (const c of world.clouds) {
    const q = project(cam, p, c.x, c.z, c.alt);
    if (!q || q.fwd > 6000) continue;
    const w = c.w * q.scale;
    ctx.fillStyle = 'rgba(200,210,240,0.10)';
    ctx.beginPath(); ctx.ellipse(q.x, q.y, w / 2, w * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawMarker(ctx, cam, p, marker) {
  const q = project(cam, p, marker.x, marker.z, 0);
  if (!q) return;
  const r = Math.max(4, 60 * q.scale);
  ctx.strokeStyle = '#5fe8e0';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(q.x - r * 1.5, q.y); ctx.lineTo(q.x + r * 1.5, q.y);
  ctx.moveTo(q.x, q.y - r * 1.5); ctx.lineTo(q.x, q.y + r * 1.5);
  ctx.stroke();
}

function drawPlane(ctx, cam, p) {
  // A sputtering engine shudders the whole airframe; the shake is the fault you can see.
  const shudder = (p.shake ?? 0) * Math.sin(p.time * 41) * 3;
  const cx = cam.w / 2 + p.bank * cam.w * 0.05 + shudder;
  const cy = cam.h * 0.72 - p.pitch * cam.h * 0.05 + shudder * 0.6;
  const s = cam.h * 0.0016;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(p.bank * 0.55);
  // Lantern glow under the wing — the flame gauge you can see.
  if (p.flame > 0) {
    const g = ctx.createRadialGradient(0, 10 * s, 0, 0, 10 * s, 90 * s * (0.5 + p.flame));
    g.addColorStop(0, `rgba(255,200,110,${0.35 * p.flame})`);
    g.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 10 * s, 90 * s * (0.5 + p.flame), 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#31405e';
  ctx.strokeStyle = '#9db4dd';
  ctx.lineWidth = 1.6;
  // Wings and tail.
  ctx.beginPath();
  ctx.moveTo(-120 * s, 6 * s); ctx.lineTo(-16 * s, -4 * s); ctx.lineTo(16 * s, -4 * s); ctx.lineTo(120 * s, 6 * s);
  ctx.lineTo(112 * s, 16 * s); ctx.lineTo(-112 * s, 16 * s);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-34 * s, 44 * s); ctx.lineTo(0, 30 * s); ctx.lineTo(34 * s, 44 * s); ctx.lineTo(26 * s, 52 * s); ctx.lineTo(-26 * s, 52 * s);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Fuselage, canopy, fin.
  ctx.fillStyle = '#3d5176';
  ctx.beginPath();
  ctx.moveTo(0, -34 * s); ctx.quadraticCurveTo(13 * s, -6 * s, 9 * s, 34 * s); ctx.lineTo(-9 * s, 34 * s);
  ctx.quadraticCurveTo(-13 * s, -6 * s, 0, -34 * s);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#bfe0ff';
  ctx.beginPath(); ctx.ellipse(0, -10 * s, 6.5 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#31405e';
  ctx.beginPath(); ctx.moveTo(0, 26 * s); ctx.lineTo(0, 50 * s); ctx.lineTo(9 * s, 50 * s); ctx.closePath(); ctx.fill();
  // Navigation lights and the lantern itself.
  ctx.fillStyle = '#ff6a5e'; ctx.beginPath(); ctx.arc(-118 * s, 9 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7dff9a'; ctx.beginPath(); ctx.arc(118 * s, 9 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.flame > 0 ? '#ffd98a' : '#5a6274';
  ctx.beginPath(); ctx.arc(0, 14 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawCockpitFrame(ctx, cam, p) {
  ctx.fillStyle = '#10151f';
  ctx.beginPath();
  ctx.moveTo(0, cam.h);
  ctx.lineTo(0, cam.h * 0.80);
  ctx.quadraticCurveTo(cam.w / 2, cam.h * 0.70, cam.w, cam.h * 0.80);
  ctx.lineTo(cam.w, cam.h);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3d5176';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = p.flame > 0 ? '#ffd98a' : '#5a6274';
  ctx.beginPath(); ctx.arc(cam.w / 2, cam.h * 0.80, 6, 0, Math.PI * 2); ctx.fill();
}
