// Canvas rendering for Lanternfall Survey: the star map, the Verdant surface,
// the HUD (resources, mission card, discovery log, minimap) and the title,
// victory and loss screens. Everything is drawn with plain canvas shapes.

import { BEACON, HOME, MISSIONS, PLANETS, SHIP, STATION, SURFACE, WORLD } from './config.js';
import { objectivePoint } from './world.js';

const VIEW_W = 1280;
const VIEW_H = 720;

function fmtTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,14,28,0.82)';
  ctx.strokeStyle = 'rgba(120,180,255,0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, label, value, max, color) {
  ctx.fillStyle = '#cfe3ff';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 4);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = value / max < 0.25 ? '#ff6b5e' : color;
  ctx.fillRect(x, y, Math.max(0, (w * value) / max), 10);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(Math.round(value)), x + w + 6, y + 9);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      if (lines >= maxLines) return lines;
      line = word;
    } else {
      line = test;
    }
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
  return lines + 1;
}

function drawShip(ctx, x, y, angle, thrusting) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (thrusting) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.lineTo(-24 - Math.random() * 6, 0);
    ctx.lineTo(-12, 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8f2ff';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5ea8ff';
  ctx.beginPath();
  ctx.arc(4, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlanet(ctx, planet, x, y, scanned) {
  const grad = ctx.createRadialGradient(x - planet.r * 0.4, y - planet.r * 0.4, planet.r * 0.2, x, y, planet.r);
  grad.addColorStop(0, planet.color);
  grad.addColorStop(1, planet.shade);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, planet.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = scanned ? '#7dffb0' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = scanned ? 2 : 1;
  ctx.beginPath();
  ctx.arc(x, y, planet.r + 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#eaf3ff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(planet.name, x, y + planet.r + 22);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#a9c4e8';
  ctx.fillText(scanned ? `${planet.kind} · scanned` : planet.kind, x, y + planet.r + 36);
}

function drawSpace(ctx, world) {
  const ship = world.ship;
  const camX = Math.min(WORLD.width - VIEW_W, Math.max(0, ship.x - VIEW_W / 2));
  const camY = Math.min(WORLD.height - VIEW_H, Math.max(0, ship.y - VIEW_H / 2));
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const star of world.stars) {
    const x = star.x - camX;
    const y = star.y - camY;
    if (x < -4 || y < -4 || x > VIEW_W + 4 || y > VIEW_H + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(world.time * 2 + star.tw);
    ctx.fillStyle = `rgba(210,230,255,${tw})`;
    ctx.fillRect(x, y, star.s, star.s);
  }
  // Home dock
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(HOME.x - camX, HOME.y - camY, HOME.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(HOME.name, HOME.x - camX, HOME.y - camY + HOME.r + 20);
  // Beacon
  const pulse = 1 + 0.12 * Math.sin(world.time * 3);
  ctx.strokeStyle = '#7dffb0';
  ctx.beginPath();
  ctx.arc(BEACON.x - camX, BEACON.y - camY, BEACON.r * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#7dffb0';
  ctx.fillText(BEACON.name, BEACON.x - camX, BEACON.y - camY + BEACON.r + 20);
  if (world.beaconHold > 0) {
    ctx.fillStyle = '#7dffb0';
    ctx.fillRect(BEACON.x - camX - 30, BEACON.y - camY - BEACON.r - 18, 60 * Math.min(1, world.beaconHold / 2), 5);
  }
  // Station
  ctx.fillStyle = '#d7e6ff';
  ctx.fillRect(STATION.x - camX - 22, STATION.y - camY - 8, 44, 16);
  ctx.fillRect(STATION.x - camX - 4, STATION.y - camY - 26, 8, 52);
  ctx.strokeStyle = '#8fc3ff';
  ctx.beginPath();
  ctx.arc(STATION.x - camX, STATION.y - camY, STATION.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#cfe3ff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(STATION.name, STATION.x - camX, STATION.y - camY + STATION.r + 20);
  for (const planet of PLANETS) {
    drawPlanet(ctx, planet, planet.x - camX, planet.y - camY, world.scanned.has(planet.id));
  }
  for (const rock of world.asteroids) {
    ctx.save();
    ctx.translate(rock.x - camX, rock.y - camY);
    ctx.rotate(rock.a);
    ctx.fillStyle = '#8a7a63';
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const rr = rock.r * (0.75 + 0.25 * Math.sin(i * 2.3));
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  if (world.scan) {
    const planet = PLANETS.find((p) => p.id === world.scan.planetId);
    ctx.strokeStyle = '#7dffb0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(planet.x - camX, planet.y - camY, planet.r + 16 + 6 * Math.sin(world.time * 6), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7dffb0';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('SCANNING', planet.x - camX, planet.y - camY - planet.r - 24);
  }
  // Nav arrow to objective
  const target = objectivePoint(world);
  if (target) {
    const dx = target.x - ship.x;
    const dy = target.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d > 60) {
      const a = Math.atan2(dy, dx);
      const ax = ship.x - camX + Math.cos(a) * 54;
      const ay = ship.y - camY + Math.sin(a) * 54;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(a);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-6, -6);
      ctx.lineTo(-6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#ffd166';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(`${Math.round(d)}m`, ax, ay - 14);
    }
  }
  drawShip(ctx, ship.x - camX, ship.y - camY, ship.angle, Math.hypot(ship.vx, ship.vy) > 12);
}

function drawSurface(ctx, world) {
  const rover = world.rover;
  const camX = Math.min(SURFACE.width - VIEW_W, Math.max(0, rover.x - VIEW_W / 2));
  const camY = Math.min(SURFACE.height - VIEW_H, Math.max(0, rover.y - VIEW_H / 2));
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#14301f');
  grad.addColorStop(1, '#0a1f14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let gx = 0; gx < SURFACE.width; gx += 120) ctx.fillRect(gx - camX, 0, 1, VIEW_H);
  for (let gy = 0; gy < SURFACE.height; gy += 120) ctx.fillRect(0, gy - camY, VIEW_W, 1);
  for (const rock of world.rocks) {
    ctx.fillStyle = '#4c5b4a';
    ctx.beginPath();
    ctx.arc(rock.x - camX, rock.y - camY, rock.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const sample of world.samples) {
    if (sample.taken) continue;
    const pulse = 1 + 0.2 * Math.sin(world.time * 4);
    ctx.fillStyle = '#b6ff7d';
    ctx.beginPath();
    ctx.arc(sample.x - camX, sample.y - camY, 9 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dfffc9';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('sample site', sample.x - camX, sample.y - camY - 16);
  }
  const lx = SURFACE.width / 2 - camX;
  const ly = SURFACE.height / 2 - camY;
  ctx.fillStyle = '#e8f2ff';
  ctx.beginPath();
  ctx.moveTo(lx, ly - 22);
  ctx.lineTo(lx - 16, ly + 14);
  ctx.lineTo(lx + 16, ly + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#cfe3ff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PETREL LANDER — press E here to lift off', lx, ly + 34);
  ctx.save();
  ctx.translate(rover.x - camX, rover.y - camY);
  ctx.rotate(rover.angle);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-13, -8, 26, 16);
  ctx.fillStyle = '#333';
  ctx.fillRect(-13, -12, 8, 4);
  ctx.fillRect(5, -12, 8, 4);
  ctx.fillRect(-13, 8, 8, 4);
  ctx.fillRect(5, 8, 8, 4);
  ctx.fillStyle = '#5ea8ff';
  ctx.fillRect(2, -3, 8, 6);
  ctx.restore();
  ctx.fillStyle = '#eaf3ff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('VERDANT SURFACE', 292, 40);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#b9d9c2';
  ctx.fillText(`Samples sealed: ${rover.samples} of ${SURFACE.samplesNeeded} · SPACE collects · oxygen drains faster down here`, 292, 62);
}

function drawHud(ctx, world) {
  const ship = world.ship;
  panel(ctx, 16, 16, 250, 132);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PETREL — SURVEY SKIFF', 28, 38);
  bar(ctx, 28, 56, 170, 'FUEL', ship.fuel, SHIP.fuelMax, '#ffb347');
  bar(ctx, 28, 84, 170, 'OXYGEN', ship.oxygen, SHIP.oxygenMax, '#5ea8ff');
  bar(ctx, 28, 112, 170, 'HULL', ship.hull, SHIP.hullMax, '#7dffb0');
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText(`DATA ${world.data} · TIME ${fmtTime(world.time)} · SPEED ${Math.round(Math.hypot(ship.vx, ship.vy))}`, 28, 140);

  const mission = MISSIONS[world.mission];
  panel(ctx, VIEW_W - 356, 16, 340, 104);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(mission ? mission.title : 'Contract complete', VIEW_W - 344, 40);
  ctx.fillStyle = '#eaf3ff';
  ctx.font = '12px system-ui, sans-serif';
  if (mission) wrapText(ctx, mission.brief, VIEW_W - 344, 60, 318, 16, 3);
  ctx.fillStyle = '#a9c4e8';
  ctx.fillText(`Worlds scanned: ${world.scanned.size} of ${PLANETS.length} · Samples: ${world.rover.samples}`, VIEW_W - 344, 108);

  panel(ctx, 16, VIEW_H - 176, 430, 160);
  ctx.fillStyle = '#7dffb0';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('DISCOVERY LOG', 28, VIEW_H - 152);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#d9e8ff';
  const entries = world.log.slice(-6);
  entries.forEach((entry, i) => {
    wrapText(ctx, `[${fmtTime(entry.t)}] ${entry.text}`, 28, VIEW_H - 132 + i * 20, 408, 13, 1);
  });

  // Minimap
  const mx = VIEW_W - 216;
  const my = VIEW_H - 146;
  panel(ctx, mx, my, 200, 130);
  const sx = 184 / WORLD.width;
  const sy = 100 / WORLD.height;
  for (const planet of PLANETS) {
    ctx.fillStyle = world.scanned.has(planet.id) ? '#7dffb0' : planet.color;
    ctx.beginPath();
    ctx.arc(mx + 8 + planet.x * sx, my + 20 + planet.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(mx + 8 + HOME.x * sx - 3, my + 20 + HOME.y * sy - 3, 6, 6);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + 8 + ship.x * sx, my + 20 + ship.y * sy, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillStyle = '#a9c4e8';
  ctx.fillText('CHART OF THE LANTERN REACH', mx + 8, my + 14);

  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#a9c4e8';
  ctx.textAlign = 'center';
  ctx.fillText('WASD / arrows thrust · SHIFT boost · SPACE scan or sample · E dock / land / lift off · P pause · R restart', VIEW_W / 2, VIEW_H - 10);

  if (world.message && world.time < world.messageUntil) {
    ctx.font = 'bold 17px system-ui, sans-serif';
    const w = ctx.measureText(world.message).width + 36;
    panel(ctx, VIEW_W / 2 - w / 2, 132, w, 38);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(world.message, VIEW_W / 2, 157);
  }
}

function drawTitle(ctx, world) {
  drawSpace(ctx, { ...world, mode: 'space' });
  ctx.fillStyle = 'rgba(3,6,14,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('LANTERNFALL SURVEY', VIEW_W / 2, 190);
  ctx.fillStyle = '#eaf3ff';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Chart five worlds, land on Verdant, and bring the data home.', VIEW_W / 2, 232);
  panel(ctx, VIEW_W / 2 - 330, 262, 660, 220);
  ctx.textAlign = 'left';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#d9e8ff';
  const lines = [
    'You fly the survey skiff Petrel for Lantern Dock.',
    'Five legs: beacon, scans, a waystation dock, a landing, the flight home.',
    'Fuel burns when you thrust. Oxygen always drains. Asteroids bite.',
    '',
    'WASD / arrow keys — thrust        SHIFT — boost',
    'SPACE — scan a planet / collect a sample',
    'E — dock, land, or lift off        P — pause        R — restart',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2 - 300, 300 + i * 26));
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7dffb0';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to launch', VIEW_W / 2, 545);
}

function drawEnd(ctx, world) {
  drawSpace(ctx, { ...world, mode: 'space' });
  ctx.fillStyle = 'rgba(3,6,14,0.7)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  const won = world.mode === 'won';
  ctx.fillStyle = won ? '#7dffb0' : '#ff8a7d';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(won ? 'SURVEY COMPLETE' : 'SURVEY LOST', VIEW_W / 2, 210);
  ctx.fillStyle = '#eaf3ff';
  ctx.font = '18px system-ui, sans-serif';
  if (won) {
    ctx.fillText(`The Petrel hands in ${world.data} data in ${fmtTime(world.time)}. Lantern Dock pays in full.`, VIEW_W / 2, 252);
  } else {
    ctx.fillText(world.result ? world.result.reason : 'The survey ends.', VIEW_W / 2, 252);
    ctx.fillText(`Data gathered before the end: ${world.data}`, VIEW_W / 2, 282);
  }
  panel(ctx, VIEW_W / 2 - 320, 310, 640, 190);
  ctx.textAlign = 'left';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#d9e8ff';
  world.log.slice(-7).forEach((entry, i) => {
    wrapText(ctx, `[${fmtTime(entry.t)}] ${entry.text}`, VIEW_W / 2 - 300, 340 + i * 22, 600, 14, 1);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press R or ENTER to fly again', VIEW_W / 2, 565);
}

export function render(ctx, world) {
  if (world.mode === 'title') {
    drawTitle(ctx, world);
    return;
  }
  if (world.mode === 'won' || world.mode === 'lost') {
    drawEnd(ctx, world);
    return;
  }
  if (world.mode === 'surface') drawSurface(ctx, world);
  else drawSpace(ctx, world);
  drawHud(ctx, world);
  if (world.paused) {
    ctx.fillStyle = 'rgba(3,6,14,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press P to resume', VIEW_W / 2, VIEW_H / 2);
  }
}
