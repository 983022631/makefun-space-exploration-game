// Deterministic screenshot scenes. Each one puts the real game into a real
// mid-play state — same simulation, same renderer — so the entry's
// screenshots are honest renders of gameplay, never mockups.

import { PLANETS } from './config.js';

export function applyShot(world, shot) {
  if (shot === 'title') {
    world.mode = 'title';
    world.time = 12;
    return;
  }
  if (shot === 'cover') {
    world.mode = 'space';
    world.time = 96;
    world.mission = 1;
    world.scanned = new Set(['pale']);
    world.data = 130;
    const verdant = PLANETS[0];
    world.ship.x = verdant.x - 190;
    world.ship.y = verdant.y - 40;
    world.ship.vx = 80;
    world.ship.vy = 30;
    world.ship.angle = 0.35;
    world.ship.fuel = 74;
    world.ship.oxygen = 82;
    world.ship.hull = 88;
    world.scan = { planetId: 'verdant', left: 1.1 };
    world.log = [
      { t: 0, text: 'Petrel undocked from Lantern Dock. Survey contract open.' },
      { t: 31, text: 'Beacon L-1 calibrated. +40 data.' },
      { t: 78, text: 'Pale Sister: nitrogen frost over a buried ocean. +90 data.' },
      { t: 94, text: 'Closing on Verdant for a survey scan.' },
    ];
    world.message = 'Scanning Verdant…';
    world.messageUntil = world.time + 30;
    return;
  }
  if (shot === 'surface') {
    world.mode = 'surface';
    world.time = 240;
    world.mission = 3;
    world.scanned = new Set(['pale', 'verdant', 'cinder']);
    world.data = 430;
    world.ship.fuel = 52;
    world.ship.oxygen = 64;
    world.ship.hull = 100;
    world.rover.samples = 2;
    world.samples[0].taken = true;
    world.samples[1].taken = true;
    world.rover.x = world.samples[2].x - 90;
    world.rover.y = world.samples[2].y + 30;
    world.rover.angle = -0.3;
    world.log = [
      { t: 0, text: 'Petrel undocked from Lantern Dock. Survey contract open.' },
      { t: 160, text: 'Docked at Waystation Kite. Tanks full, hull patched.' },
      { t: 205, text: 'Landed on Verdant. Rover rolling out.' },
      { t: 231, text: 'Verdant sample 2 sealed. +60 data.' },
    ];
    world.message = 'Sample 2 of 3 collected.';
    world.messageUntil = world.time + 30;
    return;
  }
  if (shot === 'victory') {
    world.mode = 'won';
    world.time = 412;
    world.mission = 5;
    world.scanned = new Set(['pale', 'verdant', 'cinder', 'violet']);
    world.data = 690;
    world.rover.samples = 3;
    world.result = { data: 690, time: 412, finds: 9 };
    world.log = [
      { t: 31, text: 'Beacon L-1 calibrated. +40 data.' },
      { t: 78, text: 'Pale Sister: nitrogen frost over a buried ocean. +90 data.' },
      { t: 150, text: 'Cinder: basalt plains still warm from a young crust. +90 data.' },
      { t: 205, text: 'Landed on Verdant. Rover rolling out.' },
      { t: 260, text: 'Verdant sample 3 sealed. +60 data.' },
      { t: 412, text: 'Survey handed in at Lantern Dock. Contract complete.' },
    ];
    return;
  }
  world.mode = 'space';
}
