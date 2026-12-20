// The instrument deck: speed and altitude tapes, a heading compass, an attitude ball, and
// throttle / fuel / flame / hull gauges. Every number is read straight from the flight state,
// so the deck never promises what the model is not doing.
import { FLAME, PLANE } from './config.js';

const KT = 1.94384;
const FT = 3.28084;

export function drawHud(ctx, cam, p, sortie, objective) {
  drawTape(ctx, 26, cam.h * 0.30, Math.round(p.speed * KT), 'KT', p.speed < PLANE.stallSpeed ? '#ff6a5e' : '#eaf2ff');
  drawTape(ctx, cam.w - 26, cam.h * 0.30, Math.round(p.alt * FT), 'FT', '#eaf2ff');
  drawCompass(ctx, cam, p);
  drawAttitude(ctx, cam, p);
  drawGauges(ctx, cam, p);
  drawObjective(ctx, cam, p, sortie, objective);
  drawWarnings(ctx, cam, p, sortie);
  drawFaultBanner(ctx, cam, sortie);
}

/** The fault decision panel: what struck, the three answers, and the window closing. */
export function drawFaultBanner(ctx, cam, sortie) {
  const a = sortie.faults && sortie.faults.active;
  if (!a) return;
  const w = Math.min(620, cam.w - 80);
  const x = cam.w / 2 - w / 2;
  const y = cam.h * 0.30;
  ctx.fillStyle = 'rgba(46,26,8,0.92)';
  ctx.strokeStyle = '#ffb056';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.rect(x, y, w, 118); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb056';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(`⚠ ${a.title} — ${a.symptom}`, cam.w / 2, y + 32);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = '#eaf2ff';
  if (a.answered < 0) {
    a.choices.forEach((c, i) => ctx.fillText(`[${i + 1}] ${c}`, cam.w / 2, y + 60 + i * 20));
    // The decision window, draining.
    ctx.fillStyle = '#232c42';
    ctx.fillRect(x + 24, y + 104, w - 48, 7);
    ctx.fillStyle = a.left < 3 ? '#ff6a5e' : '#ffb056';
    ctx.fillRect(x + 24, y + 104, (w - 48) * Math.max(0, a.left / 9), 7);
  } else {
    ctx.fillText(sortie.faults.note || 'Fault answered.', cam.w / 2, y + 66);
  }
}

function drawTape(ctx, x, y, value, unit, colour) {
  ctx.fillStyle = 'rgba(8,12,22,0.72)';
  ctx.strokeStyle = 'rgba(157,180,221,0.7)';
  ctx.lineWidth = 1;
  const w = 74; const h = 52;
  ctx.beginPath(); ctx.rect(x - w / 2, y - h / 2, w, h); ctx.fill(); ctx.stroke();
  ctx.fillStyle = colour;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(value), x, y + 4);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#9db4dd';
  ctx.fillText(unit, x, y + 20);
}

function drawCompass(ctx, cam, p) {
  const cx = cam.w / 2; const y = 30;
  const deg = ((p.heading * 180 / Math.PI) % 360 + 360) % 360;
  ctx.fillStyle = 'rgba(8,12,22,0.72)';
  ctx.strokeStyle = 'rgba(157,180,221,0.7)';
  ctx.beginPath(); ctx.rect(cx - 150, y - 18, 300, 36); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = -60; d <= 60; d += 15) {
    const hd = ((Math.round(deg / 15) * 15 + d) % 360 + 360) % 360;
    const x = cx + (hd - deg) * 2.4;
    if (x < cx - 146 || x > cx + 146) continue;
    ctx.fillText(names[hd] || String(hd), x, y + 5);
  }
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.moveTo(cx - 6, y + 18); ctx.lineTo(cx + 6, y + 18); ctx.lineTo(cx, y + 10); ctx.closePath(); ctx.fill();
}

function drawAttitude(ctx, cam, p) {
  const cx = cam.w / 2; const cy = cam.h * 0.88; const r = 34;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-p.bank * 0.8);
  ctx.fillStyle = '#27406e';
  ctx.fillRect(-r, -r + p.pitch * 22, r * 2, r);
  ctx.fillStyle = '#5a4230';
  ctx.fillRect(-r, p.pitch * 22, r * 2, r);
  ctx.strokeStyle = '#eaf2ff';
  ctx.beginPath(); ctx.moveTo(-r, p.pitch * 22); ctx.lineTo(r, p.pitch * 22); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#9db4dd';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy); ctx.lineTo(cx - 6, cy); ctx.lineTo(cx, cy + 5); ctx.lineTo(cx + 6, cy); ctx.lineTo(cx + 20, cy);
  ctx.stroke();
  ctx.lineWidth = 1;
}

function drawGauges(ctx, cam, p) {
  const rows = [
    ['THR', p.throttle, '#9db4dd'],
    ['FUEL', p.fuel, p.fuel < 0.2 ? '#ff6a5e' : '#7dff9a'],
    ['FLAME', p.flame, p.flame < FLAME.lowWarning ? '#ff6a5e' : '#ffd98a'],
    ['HULL', 1 - p.damage / 100, p.damage > 60 ? '#ff6a5e' : '#cfe0ff'],
  ];
  const x = cam.w - 176; const y0 = cam.h - 118;
  ctx.fillStyle = 'rgba(8,12,22,0.72)';
  ctx.strokeStyle = 'rgba(157,180,221,0.7)';
  ctx.beginPath(); ctx.rect(x - 10, y0 - 12, 168, 104); ctx.fill(); ctx.stroke();
  rows.forEach(([label, frac, colour], i) => {
    const y = y0 + i * 24;
    ctx.fillStyle = '#9db4dd';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y + 4);
    ctx.fillStyle = '#232c42';
    ctx.fillRect(x + 52, y - 6, 96, 10);
    ctx.fillStyle = colour;
    ctx.fillRect(x + 52, y - 6, 96 * Math.max(0, Math.min(1, frac)), 10);
  });
  // The flame's safe-speed mark, drawn where the pilot can act on it.
  ctx.fillStyle = '#eaf2ff';
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillText(`flame gutters over ${Math.round(FLAME.safeSpeed * KT)} kt`, x, y0 + 100);
}

function drawObjective(ctx, cam, p, sortie, objective) {
  ctx.fillStyle = 'rgba(8,12,22,0.72)';
  ctx.strokeStyle = 'rgba(157,180,221,0.7)';
  ctx.beginPath(); ctx.rect(16, 16, 264, 58); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(sortie.name.toUpperCase(), 28, 40);
  ctx.fillStyle = '#eaf2ff';
  ctx.font = '13px system-ui, sans-serif';
  if (objective) {
    const d = Math.hypot(objective.x - p.x, objective.z - p.z);
    const bearing = Math.atan2(objective.x - p.x, objective.z - p.z);
    let rel = bearing - p.heading;
    rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    const arrow = rel < -0.35 ? '◀' : rel > 0.35 ? '▶' : '▲';
    ctx.fillText(`${objective.label}  ${arrow} ${(d / 1000).toFixed(1)} km`, 28, 62);
  } else {
    ctx.fillText('SORTIE COMPLETE', 28, 62);
  }
  ctx.fillStyle = '#9db4dd';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`score ${sortie.score}`, 196, 40);
}

function drawWarnings(ctx, cam, p, sortie) {
  const msgs = [];
  if (p.stalled && !p.crashed) msgs.push(['STALL — nose down, add throttle', '#ff6a5e']);
  if (p.flame <= 0) msgs.push(['LANTERN OUT — thread a beacon ring', '#ff6a5e']);
  else if (p.flame < FLAME.lowWarning) msgs.push(['FLAME GUTTERING — ease the speed', '#ffb056']);
  if (p.fuel < 0.15 && p.fuel > 0) msgs.push(['FUEL LOW', '#ffb056']);
  if (p.fuel <= 0) msgs.push(['TANK DRY — glide her home', '#ff6a5e']);
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px system-ui, sans-serif';
  msgs.forEach(([text, colour], i) => {
    ctx.fillStyle = colour;
    ctx.fillText(text, cam.w / 2, cam.h * 0.20 + i * 24);
  });
  if (sortie.note) {
    ctx.fillStyle = '#cfe0ff';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(sortie.note, cam.w / 2, cam.h - 22);
  }
}

export function drawTitle(ctx, cam, best) {
  ctx.fillStyle = 'rgba(6,9,18,0.55)';
  ctx.fillRect(0, 0, cam.w, cam.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('EMBER POST', cam.w / 2, cam.h * 0.30);
  ctx.fillStyle = '#eaf2ff';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('Night Lantern Run — three sorties over a dark valley', cam.w / 2, cam.h * 0.37);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#cfe0ff';
  const lines = [
    '1  Beacon Chain — thread the rings, mind the flame',
    '2  Ember Drop — pots on the villages, marker shows the fall',
    '3  Dawn Return — land her smooth before the tank runs dry',
    '',
    'W/S throttle · ↑/↓ pitch · A/D bank · Space drop · C cockpit · P pause · R restart',
    'Faults strike mid-sortie — answer them with 1 / 2 / 3 before the window closes',
    'Press 1–3 to choose a sortie, Enter to fly',
  ];
  lines.forEach((line, i) => ctx.fillText(line, cam.w / 2, cam.h * 0.47 + i * 24));
  if (best > 0) {
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(`best settlement so far: ${best}`, cam.w / 2, cam.h * 0.47 + lines.length * 24 + 14);
  }
}

export function drawLedger(ctx, cam, sortie) {
  ctx.fillStyle = 'rgba(6,9,18,0.68)';
  ctx.fillRect(0, 0, cam.w, cam.h);
  const w = 440; const h = 360;
  const x = cam.w / 2 - w / 2; const y = cam.h / 2 - h / 2;
  ctx.fillStyle = '#101830';
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('SETTLEMENT LEDGER', cam.w / 2, y + 44);
  ctx.fillStyle = '#eaf2ff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`${sortie.name} — ${sortie.note}`, cam.w / 2, y + 72);
  const L = sortie.ledger;
  ctx.font = '16px system-ui, sans-serif';
  L.rows.forEach(([label, value], i) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cfe0ff';
    ctx.fillText(label, x + 48, y + 118 + i * 30);
    ctx.textAlign = 'right';
    ctx.fillStyle = value < 0 ? '#ff9a8a' : '#eaf2ff';
    ctx.fillText(String(value), x + w - 48, y + 118 + i * 30);
  });
  ctx.strokeStyle = '#9db4dd';
  ctx.beginPath(); ctx.moveTo(x + 40, y + 118 + L.rows.length * 30 - 16); ctx.lineTo(x + w - 40, y + 118 + L.rows.length * 30 - 16); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('TOTAL', x + 48, y + 118 + L.rows.length * 30 + 16);
  ctx.textAlign = 'right';
  ctx.fillText(String(L.total), x + w - 48, y + 118 + L.rows.length * 30 + 16);
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(L.grade, cam.w / 2, y + h - 56);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#9db4dd';
  ctx.fillText(`flight time ${Math.floor(L.time / 60)}:${String(Math.floor(L.time % 60)).padStart(2, '0')} · Enter for the next sortie`, cam.w / 2, y + h - 26);
}
