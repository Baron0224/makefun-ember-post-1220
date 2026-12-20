// Drawing the throw: a bright morning sky, rooftops sliding past below, gold rings
// hanging over the course, and one white paper plane. Side view throughout — the
// whole game reads in a single glance: how far, how high, what is next.
import { headingOf } from './physics.js';
import { ringCentre } from './course.js';

export const SCREEN = { TITLE: 'title', FLY: 'fly', RESULTS: 'results' };

// World metres to pixels: the camera keeps the plane left-of-centre and the ground
// in frame until the climb earns a higher view.
export function makeCamera(w, h) {
  return { w, h, scale: h / 150 };
}

function viewOf(cam, p) {
  const groundY = cam.h * 0.86;
  const camX = p.x - (cam.w * 0.32) / cam.scale;
  const liftPx = Math.max(0, (p.y - 55)) * cam.scale * 0.55;
  return {
    toX: (wx) => (wx - camX) * cam.scale,
    toY: (wy) => groundY - wy * cam.scale + liftPx,
    groundY: groundY + liftPx,
    camX,
  };
}

function sky(ctx, cam) {
  const g = ctx.createLinearGradient(0, 0, 0, cam.h);
  g.addColorStop(0, '#7ec8f7');
  g.addColorStop(0.55, '#bfe6fb');
  g.addColorStop(1, '#fdf3d8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, cam.w, cam.h);
  // Sun, top right, with a soft halo.
  const sx = cam.w * 0.86; const sy = cam.h * 0.14;
  const halo = ctx.createRadialGradient(sx, sy, 10, sx, sy, 130);
  halo.addColorStop(0, 'rgba(255,236,170,0.85)');
  halo.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sx - 140, sy - 140, 280, 280);
  ctx.fillStyle = '#ffe98a';
  ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
}

function hills(ctx, cam, view) {
  // Two parallax ridges; the far one is a fixed sine skyline, the near one rooftops.
  ctx.fillStyle = '#9fd3a8';
  ctx.beginPath();
  ctx.moveTo(0, view.groundY);
  for (let px = 0; px <= cam.w; px += 16) {
    const wx = view.camX * 0.4 + px / cam.scale;
    const y = view.groundY - (26 + 14 * Math.sin(wx * 0.011) + 8 * Math.sin(wx * 0.037)) * cam.scale * 0.32;
    ctx.lineTo(px, y);
  }
  ctx.lineTo(cam.w, view.groundY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5da86e';
  ctx.fillRect(0, view.groundY, cam.w, cam.h - view.groundY);
  ctx.fillStyle = '#4c945e';
  ctx.fillRect(0, view.groundY, cam.w, 5);
  // Distance boards every 100 m.
  ctx.font = `bold ${Math.max(13, cam.scale * 3.2)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  const first = Math.floor(view.camX / 100) * 100;
  for (let d = first; d < view.camX + cam.w / cam.scale + 100; d += 100) {
    if (d <= 0) continue;
    const px = view.toX(d);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px - 1, view.groundY - 16, 2, 16);
    ctx.fillStyle = '#1d4d2b';
    ctx.fillText(`${d} m`, px, view.groundY + 22);
  }
}

function launchRail(ctx, view) {
  const x0 = view.toX(-4); const x1 = view.toX(10);
  const y = view.toY(6);
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x0, y + 8); ctx.lineTo(x1, y - 6); ctx.stroke();
  ctx.fillStyle = '#a06a3c';
  ctx.fillRect(x0, y + 8, 6, view.groundY - y);
  ctx.fillRect(x1 - 6, y - 6, 6, view.groundY - y);
}

function thermals(ctx, cam, view, course) {
  for (const th of course.thermals) {
    const px = view.toX(th.x);
    const w = th.w * cam.scale;
    if (px + w < 0 || px - w > cam.w) continue;
    const g = ctx.createLinearGradient(0, view.toY(150), 0, view.groundY);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(255,255,255,0.35)');
    ctx.fillStyle = g;
    ctx.fillRect(px - w / 2, view.toY(150), w, view.groundY - view.toY(150));
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 3; i += 1) {
      const yy = view.groundY - ((course.t * 26 + i * 52 + th.x) % 170) * cam.scale * 0.55;
      ctx.beginPath();
      ctx.arc(px + Math.sin(course.t * 2 + i * 2.2) * w * 0.22, yy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function rings(ctx, cam, view, course) {
  for (const ring of course.rings) {
    const c = ringCentre(course, ring);
    const px = view.toX(c.x); const py = view.toY(c.y);
    const r = ring.r * cam.scale;
    if (px + r < 0 || px - r > cam.w) continue;
    ctx.lineWidth = Math.max(4, cam.scale * 1.1);
    ctx.strokeStyle = ring.hit ? 'rgba(120,200,130,0.55)' : ring.missed ? 'rgba(150,150,150,0.4)' : '#f5b921';
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.stroke();
    if (!ring.hit && !ring.missed) {
      ctx.strokeStyle = 'rgba(255,240,190,0.9)';
      ctx.lineWidth = Math.max(2, cam.scale * 0.45);
      ctx.beginPath(); ctx.arc(px, py, r * 0.82, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

function pads(ctx, cam, view, course) {
  for (const pad of course.pads) {
    const px = view.toX(pad.x);
    if (px < -80 || px > cam.w + 80) continue;
    const w = 28 * cam.scale;
    ctx.fillStyle = '#e4572e';
    ctx.fillRect(px - w / 2, view.groundY - 4, w, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px - w * 0.18, view.groundY - 4, w * 0.36, 5);
    ctx.fillStyle = '#1d4d2b';
    ctx.font = `bold ${Math.max(12, cam.scale * 3)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(pad.label, px, view.groundY + 40);
  }
}

function planeShape(ctx, px, py, heading, scale, stalled) {
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-heading);
  const s = scale * 2.6;
  ctx.fillStyle = stalled ? '#f2d5d5' : '#ffffff';
  ctx.strokeStyle = '#33506b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(2.2 * s, 0);
  ctx.lineTo(-1.7 * s, -0.95 * s);
  ctx.lineTo(-0.9 * s, 0);
  ctx.lineTo(-1.7 * s, 0.95 * s);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2.2 * s, 0);
  ctx.lineTo(-0.9 * s, 0);
  ctx.stroke();
  ctx.restore();
}

export function drawScene(ctx, cam, p, course) {
  const view = viewOf(cam, p);
  sky(ctx, cam);
  hills(ctx, cam, view);
  thermals(ctx, cam, view, course);
  pads(ctx, cam, view, course);
  rings(ctx, cam, view, course);
  launchRail(ctx, view);
  // The dotted trail: where the throw has been is part of its story.
  ctx.fillStyle = 'rgba(51,80,107,0.5)';
  for (let i = 0; i < p.trail.length; i += 4) {
    const t = p.trail[i];
    ctx.beginPath();
    ctx.arc(view.toX(t.x), view.toY(t.y), 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  planeShape(ctx, view.toX(p.x), view.toY(p.y), headingOf(p), cam.scale, p.stalled);
  return view;
}
