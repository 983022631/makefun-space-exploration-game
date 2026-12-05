// Game state and simulation for Lanternfall Survey. Pure logic, no drawing:
// the renderer reads this state, the input layer feeds it keys, and the
// screenshot scenes set it up directly.

import { BEACON, HOME, MISSIONS, PLANETS, SHIP, STATION, SURFACE, WORLD } from './config.js';
import { makeRng, range } from './random.js';

export function createWorld(seed = 7) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 420; i += 1) {
    stars.push({ x: rng() * WORLD.width, y: rng() * WORLD.height, s: rng() * 1.8 + 0.4, tw: rng() * 6.28 });
  }
  const asteroids = [];
  for (let i = 0; i < 26; i += 1) {
    asteroids.push({
      x: range(rng, 500, WORLD.width - 200),
      y: range(rng, 150, WORLD.height - 150),
      vx: range(rng, -14, 14),
      vy: range(rng, -10, 10),
      r: range(rng, 10, 24),
      spin: range(rng, -0.6, 0.6),
      a: rng() * 6.28,
    });
  }
  const rocks = [];
  for (let i = 0; i < 40; i += 1) {
    rocks.push({ x: rng() * SURFACE.width, y: rng() * SURFACE.height, r: range(rng, 6, 20) });
  }
  const samples = [];
  for (let i = 0; i < 5; i += 1) {
    samples.push({ x: range(rng, 180, SURFACE.width - 180), y: range(rng, 140, SURFACE.height - 140), taken: false });
  }
  return {
    seed,
    mode: 'title',
    time: 0,
    stars,
    asteroids,
    rocks,
    samples,
    ship: { x: HOME.x + 90, y: HOME.y, vx: 0, vy: 0, angle: 0, fuel: SHIP.fuelMax, oxygen: SHIP.oxygenMax, hull: SHIP.hullMax },
    rover: { x: SURFACE.width / 2, y: SURFACE.height / 2 + 60, angle: -1.57, samples: 0 },
    mission: 0,
    scanned: new Set(),
    beaconHold: 0,
    scan: null,
    data: 0,
    log: [{ t: 0, text: 'Petrel undocked from Lantern Dock. Survey contract open.' }],
    message: '',
    messageUntil: 0,
    navTarget: null,
    landed: false,
    result: null,
    hurtCooldown: 0,
  };
}

function addLog(world, text) {
  world.log.push({ t: Math.floor(world.time), text });
  if (world.log.length > 40) world.log.shift();
}

function say(world, text, seconds = 4) {
  world.message = text;
  world.messageUntil = world.time + seconds;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function speedOf(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function objectivePoint(world) {
  const mission = MISSIONS[world.mission];
  if (!mission) return null;
  if (mission.id === 'beacon') return BEACON;
  if (mission.id === 'scan') {
    let best = null;
    let bestD = Infinity;
    for (const planet of PLANETS) {
      if (world.scanned.has(planet.id)) continue;
      const d = dist(world.ship.x, world.ship.y, planet.x, planet.y);
      if (d < bestD) { bestD = d; best = planet; }
    }
    return best;
  }
  if (mission.id === 'dock') return STATION;
  if (mission.id === 'land') return PLANETS[0];
  return HOME;
}

function advanceMission(world) {
  world.mission += 1;
  if (world.mission >= MISSIONS.length) {
    world.mode = 'won';
    world.result = { data: world.data, time: Math.floor(world.time), finds: world.log.length };
    addLog(world, 'Survey handed in at Lantern Dock. Contract complete.');
  } else {
    say(world, MISSIONS[world.mission].title, 5);
    addLog(world, `New leg: ${MISSIONS[world.mission].title}`);
  }
}

function lose(world, reason) {
  world.mode = 'lost';
  world.result = { reason, data: world.data, time: Math.floor(world.time) };
  addLog(world, reason);
}

function nearPlanet(world) {
  let best = null;
  let bestD = Infinity;
  for (const planet of PLANETS) {
    const d = dist(world.ship.x, world.ship.y, planet.x, planet.y) - planet.r;
    if (d < bestD) { bestD = d; best = planet; }
  }
  return { planet: best, gap: bestD };
}

export function updateSpace(world, input, dt) {
  const ship = world.ship;
  world.time += dt;
  world.hurtCooldown = Math.max(0, world.hurtCooldown - dt);

  const boosting = input.boost && ship.fuel > 0;
  const thrust = boosting ? SHIP.boostThrust : SHIP.thrust;
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= thrust;
  if (input.right) ax += thrust;
  if (input.up) ay -= thrust;
  if (input.down) ay += thrust;
  if ((ax !== 0 || ay !== 0) && ship.fuel > 0) {
    ship.vx += ax * dt;
    ship.vy += ay * dt;
    ship.fuel = Math.max(0, ship.fuel - (boosting ? SHIP.boostFuelPerSecond : SHIP.fuelPerSecond) * dt);
    ship.angle = Math.atan2(ay, ax);
  }
  const dragK = Math.exp(-SHIP.drag * dt);
  ship.vx *= dragK;
  ship.vy *= dragK;
  const sp = speedOf(ship);
  if (sp > SHIP.maxSpeed) {
    ship.vx = (ship.vx / sp) * SHIP.maxSpeed;
    ship.vy = (ship.vy / sp) * SHIP.maxSpeed;
  }
  ship.x = Math.min(WORLD.width - 20, Math.max(20, ship.x + ship.vx * dt));
  ship.y = Math.min(WORLD.height - 20, Math.max(20, ship.y + ship.vy * dt));
  ship.oxygen = Math.max(0, ship.oxygen - SHIP.oxygenPerSecond * dt);

  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.a += rock.spin * dt;
    if (rock.x < 30 || rock.x > WORLD.width - 30) rock.vx *= -1;
    if (rock.y < 30 || rock.y > WORLD.height - 30) rock.vy *= -1;
    if (world.hurtCooldown <= 0 && dist(ship.x, ship.y, rock.x, rock.y) < rock.r + 14) {
      ship.hull = Math.max(0, ship.hull - 12);
      ship.vx += (ship.x - rock.x) * 2.2;
      ship.vy += (ship.y - rock.y) * 2.2;
      world.hurtCooldown = 1.2;
      say(world, 'Asteroid strike! Hull damaged.', 3);
      addLog(world, 'Asteroid strike. Hull at ' + Math.round(ship.hull) + '%.');
    }
  }

  const mission = MISSIONS[world.mission];
  if (mission && mission.id === 'beacon') {
    if (dist(ship.x, ship.y, BEACON.x, BEACON.y) < BEACON.r + 30) {
      world.beaconHold += dt;
      if (world.beaconHold >= 2) {
        world.data += 40;
        addLog(world, 'Beacon L-1 calibrated. +40 data.');
        advanceMission(world);
      }
    } else {
      world.beaconHold = Math.max(0, world.beaconHold - dt);
    }
  }

  if (input.scan && !world.scan) {
    const { planet, gap } = nearPlanet(world);
    if (planet && gap < SHIP.scanRange && !world.scanned.has(planet.id)) {
      world.scan = { planetId: planet.id, left: SHIP.scanSeconds };
      say(world, `Scanning ${planet.name}…`, 3);
    } else if (planet && world.scanned.has(planet.id)) {
      say(world, `${planet.name} already scanned.`, 2);
    } else {
      say(world, 'No planet in scan range.', 2);
    }
  }
  if (world.scan) {
    const planet = PLANETS.find((p) => p.id === world.scan.planetId);
    const gap = dist(ship.x, ship.y, planet.x, planet.y) - planet.r;
    if (gap > SHIP.scanRange + 40) {
      world.scan = null;
      say(world, 'Scan lost — too far away.', 3);
    } else {
      world.scan.left -= dt;
      if (world.scan.left <= 0) {
        world.scan = null;
        world.scanned.add(planet.id);
        world.data += planet.data;
        addLog(world, planet.find + ` +${planet.data} data.`);
        say(world, `${planet.name} scanned. +${planet.data} data.`, 4);
        if (mission && mission.id === 'scan' && world.scanned.size >= 3) advanceMission(world);
      }
    }
  }

  if (input.interact) {
    const dStation = dist(ship.x, ship.y, STATION.x, STATION.y);
    const dHome = dist(ship.x, ship.y, HOME.x, HOME.y);
    const verdant = PLANETS[0];
    const dVerdant = dist(ship.x, ship.y, verdant.x, verdant.y) - verdant.r;
    if (dStation < SHIP.dockRange) {
      if (speedOf(ship) > SHIP.dockMaxSpeed) {
        say(world, 'Too fast to dock — slow below 70.', 3);
      } else {
        ship.fuel = SHIP.fuelMax;
        ship.oxygen = SHIP.oxygenMax;
        ship.hull = SHIP.hullMax;
        ship.vx = 0;
        ship.vy = 0;
        addLog(world, 'Docked at Waystation Kite. Tanks full, hull patched.');
        say(world, 'Docked. Fuel, oxygen and hull restored.', 4);
        if (mission && mission.id === 'dock') advanceMission(world);
      }
    } else if (dVerdant < SHIP.landRange) {
      if (speedOf(ship) > SHIP.landMaxSpeed) {
        say(world, 'Too fast to land — slow below 60.', 3);
      } else {
        world.mode = 'surface';
        world.landed = true;
        world.rover = { x: SURFACE.width / 2, y: SURFACE.height / 2 + 60, angle: -1.57, samples: world.rover.samples };
        addLog(world, 'Landed on Verdant. Rover rolling out.');
        say(world, 'Touchdown on Verdant. Collect 3 samples.', 4);
      }
    } else if (dHome < SHIP.dockRange) {
      if (mission && mission.id === 'home') {
        if (speedOf(ship) > SHIP.dockMaxSpeed) say(world, 'Too fast to dock — slow below 70.', 3);
        else advanceMission(world);
      } else {
        ship.fuel = SHIP.fuelMax;
        ship.oxygen = SHIP.oxygenMax;
        say(world, 'Lantern Dock: tanks topped up. Contract still open.', 3);
      }
    } else {
      say(world, 'Nothing to dock with here.', 2);
    }
  }

  if (ship.hull <= 0) lose(world, 'Hull breached. The Petrel drifts silent.');
  else if (ship.oxygen <= 0) lose(world, 'Oxygen exhausted. The survey ends early.');
  else if (ship.fuel <= 0 && speedOf(ship) < 4 && dist(ship.x, ship.y, STATION.x, STATION.y) > SHIP.dockRange && dist(ship.x, ship.y, HOME.x, HOME.y) > SHIP.dockRange) {
    lose(world, 'Fuel exhausted, adrift between worlds.');
  }
}

export function updateSurface(world, input, dt) {
  world.time += dt;
  const rover = world.rover;
  let dx = 0;
  let dy = 0;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  if (dx !== 0 || dy !== 0) {
    const len = Math.hypot(dx, dy);
    rover.x = Math.min(SURFACE.width - 16, Math.max(16, rover.x + (dx / len) * SURFACE.roverSpeed * dt));
    rover.y = Math.min(SURFACE.height - 16, Math.max(16, rover.y + (dy / len) * SURFACE.roverSpeed * dt));
    rover.angle = Math.atan2(dy, dx);
  }
  world.ship.oxygen = Math.max(0, world.ship.oxygen - SHIP.surfaceOxygenPerSecond * dt);

  if (input.scan) {
    const sample = world.samples.find((s) => !s.taken && dist(rover.x, rover.y, s.x, s.y) < 42);
    if (sample) {
      sample.taken = true;
      rover.samples += 1;
      world.data += 60;
      addLog(world, `Verdant sample ${rover.samples} sealed. +60 data.`);
      say(world, `Sample ${rover.samples} of ${SURFACE.samplesNeeded} collected.`, 3);
    } else {
      say(world, 'No sample in reach — drive over a glowing site.', 2);
    }
  }

  const landerX = SURFACE.width / 2;
  const landerY = SURFACE.height / 2;
  if (input.interact && dist(rover.x, rover.y, landerX, landerY) < 70) {
    world.mode = 'space';
    world.landed = false;
    world.ship.x = PLANETS[0].x + PLANETS[0].r + 60;
    world.ship.y = PLANETS[0].y;
    world.ship.vx = 30;
    world.ship.vy = 0;
    world.ship.fuel = Math.max(0, world.ship.fuel - 8);
    addLog(world, 'Lifted off Verdant with the samples aboard.');
    const mission = MISSIONS[world.mission];
    if (mission && mission.id === 'land' && rover.samples >= SURFACE.samplesNeeded) advanceMission(world);
    else if (mission && mission.id === 'land') say(world, 'You still need samples — land again to finish Leg 4.', 4);
  }

  if (world.ship.oxygen <= 0) lose(world, 'Oxygen exhausted on the surface of Verdant.');
}

export function update(world, input, dt) {
  if (world.mode === 'space') updateSpace(world, input, dt);
  else if (world.mode === 'surface') updateSurface(world, input, dt);
}
