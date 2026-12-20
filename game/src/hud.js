// The words on screen: the title with its power meter, the flight readouts, and the
// results ledger. One button does everything, so the instructions fit in one line —
// the meter is the game, and it is drawn big enough to read at a glance.
import { GREAT_HI, PERFECT_HI, PERFECT_LO, THROWS } from './config.js';

const INK = '#173a52';

function meter(ctx, cam, needle) {
  const w = Math.min(620, cam.w * 0.62);
  const x = (cam.w - w) / 2;
  const y = cam.h * 0.68;
  const h = 34;
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x - 10, y - 34, w + 20, h + 58, 14);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOLD to charge — RELEASE in the green', cam.w / 2, y - 10);
  // Track with its three bands: plain, perfect green, great gold, overthrow red.
  const bands = [
    [0, PERFECT_LO, '#cfe3ef'], [PERFECT_LO, PERFECT_HI, '#37b24d'],
    [PERFECT_HI, GREAT_HI, '#f5b921'], [GREAT_HI, 100, '#e4572e'],
  ];
  for (const [lo, hi, colour] of bands) {
    ctx.fillStyle = colour;
    ctx.fillRect(x + (lo / 100) * w, y, ((hi - lo) / 100) * w, h);
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('PERFECT', x + ((PERFECT_LO + PERFECT_HI) / 200) * w, y + 22);
  // The needle.
  const nx = x + (needle / 100) * w;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(nx - 7, y - 6); ctx.lineTo(nx + 7, y - 6); ctx.lineTo(nx, y + 6);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 1.5, y, 3, h);
}

export function drawTitle(ctx, cam, p, throwIndex, best) {
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = `900 ${Math.min(84, cam.w * 0.075)}px system-ui, sans-serif`;
  ctx.fillText('PERFECT RELEASE', cam.w / 2, cam.h * 0.16);
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillText('One button. One paper plane. Three throws.', cam.w / 2, cam.h * 0.16 + 38);
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(THROWS[throwIndex].name, cam.w / 2, cam.h * 0.16 + 72);
  meter(ctx, cam, p.needle);
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText('In flight: HOLD to climb · let go to dive · thread the gold rings · land soft on a pad', cam.w / 2, cam.h * 0.68 + 96);
  if (best > 0) ctx.fillText(`Best total: ${best}`, cam.w / 2, cam.h * 0.68 + 126);
}

export function drawHud(ctx, cam, p, course, flash) {
  ctx.fillStyle = INK;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${Math.max(0, Math.floor(p.x))} m`, 22, 40);
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText(`alt ${Math.max(0, Math.round(p.y))} m · rings ${course.ringsHit}/9 · combo ×${Math.max(1, course.combo)}`, 22, 68);
  const wind = course.windNow;
  ctx.fillText(`wind ${wind >= 0 ? '→' : '←'} ${Math.abs(wind).toFixed(1)} m/s`, 22, 94);
  ctx.textAlign = 'right';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${Math.floor(p.x) + course.ringPoints}`, cam.w - 22, 40);
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('points so far', cam.w - 22, 64);
  if (p.stalled) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c92a2a';
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText('STALL — let go to dive!', cam.w / 2, 70);
  }
  if (flash && flash.until > course.t) {
    ctx.textAlign = 'center';
    ctx.fillStyle = flash.colour;
    ctx.font = '900 40px system-ui, sans-serif';
    ctx.fillText(flash.text, cam.w / 2, cam.h * 0.3);
  }
}

const LANDING_WORDS = {
  bullseye: 'BULLSEYE', pad: 'PAD', field: 'SOFT', crash: 'CRASH',
};

export function drawResults(ctx, cam, results, total, grade, done) {
  const w = Math.min(640, cam.w * 0.7);
  const x = (cam.w - w) / 2;
  const y = cam.h * 0.14;
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, cam.h * 0.72, 16);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = '900 38px system-ui, sans-serif';
  ctx.fillText(done ? 'FINAL RESULTS' : 'THROW SETTLED', cam.w / 2, y + 54);
  let ly = y + 100;
  ctx.font = '600 20px system-ui, sans-serif';
  results.forEach((r, i) => {
    ctx.textAlign = 'left';
    ctx.fillText(`Throw ${i + 1}: ${r.distance} m · ${r.ringsHit} rings · ${r.release} · ${LANDING_WORDS[r.landing]}`, x + 30, ly);
    ctx.textAlign = 'right';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`${r.total}`, x + w - 30, ly);
    ctx.font = '600 20px system-ui, sans-serif';
    ly += 36;
  });
  ctx.strokeStyle = INK;
  ctx.beginPath(); ctx.moveTo(x + 30, ly + 4); ctx.lineTo(x + w - 30, ly + 4); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText('TOTAL', x + 30, ly + 48);
  ctx.textAlign = 'right';
  ctx.fillText(`${total}`, x + w - 30, ly + 48);
  if (done) {
    ctx.textAlign = 'center';
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.fillStyle = grade === 'S' ? '#e8a100' : INK;
    ctx.fillText(`GRADE ${grade}`, cam.w / 2, ly + 124);
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillStyle = INK;
    ctx.fillText('Press R to throw again', cam.w / 2, ly + 162);
  } else {
    ctx.textAlign = 'center';
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText('Press SPACE for the next throw', cam.w / 2, ly + 96);
  }
}
