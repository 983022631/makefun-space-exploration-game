// Lanternfall Survey world data: one charted reach, five worlds worth reaching,
// a waystation, and a five-leg survey contract. All names are original to this game.

export const WORLD = { width: 2600, height: 1700 };

export const HOME = { x: 240, y: 850, r: 46, name: 'Lantern Dock' };

export const STATION = { x: 1980, y: 360, r: 34, name: 'Waystation Kite' };

export const BEACON = { x: 720, y: 620, r: 26, name: 'Orbit Beacon L-1' };

export const PLANETS = [
  { id: 'verdant', name: 'Verdant', x: 1250, y: 980, r: 64, color: '#3fae6a', shade: '#1d5c3a', kind: 'garden world', data: 120, landable: true,
    find: 'Verdant: chlorophyll seas under a green sky. Safe to land.' },
  { id: 'cinder', name: 'Cinder', x: 1750, y: 1250, r: 48, color: '#c96a3b', shade: '#6e3418', kind: 'ember world', data: 90, landable: false,
    find: 'Cinder: basalt plains still warm from a young crust.' },
  { id: 'pale', name: 'Pale Sister', x: 900, y: 300, r: 40, color: '#b9c7d9', shade: '#5d7089', kind: 'ice world', data: 90, landable: false,
    find: 'Pale Sister: nitrogen frost over a buried ocean.' },
  { id: 'umber', name: 'Umber', x: 2250, y: 900, r: 56, color: '#a9834f', shade: '#5b421f', kind: 'dune world', data: 110, landable: false,
    find: 'Umber: dune seas moving a metre a year.' },
  { id: 'violet', name: 'Violet Deep', x: 1550, y: 520, r: 34, color: '#8a6fd6', shade: '#46306e', kind: 'gas giant', data: 100, landable: false,
    find: 'Violet Deep: storm bands wider than continents.' },
];

export const MISSIONS = [
  { id: 'beacon', title: 'Leg 1 — Reach Orbit Beacon L-1',
    brief: 'Fly the survey skiff Petrel to the beacon ring and hold inside it for two seconds.' },
  { id: 'scan', title: 'Leg 2 — Scan three worlds',
    brief: 'Get close to any three planets and press SPACE to run a survey scan.' },
  { id: 'dock', title: 'Leg 3 — Dock at Waystation Kite',
    brief: 'Approach slowly, then press E to dock. Fuel, oxygen and hull are restored.' },
  { id: 'land', title: 'Leg 4 — Land on Verdant and sample',
    brief: 'Approach Verdant slowly and press E to land. Drive the rover, collect 3 samples with SPACE, return to the lander and press E.' },
  { id: 'home', title: 'Leg 5 — Bring the data home',
    brief: 'Return to Lantern Dock and press E to hand in the survey.' },
];

export const SHIP = {
  thrust: 240,
  boostThrust: 420,
  drag: 0.35,
  maxSpeed: 320,
  fuelMax: 100,
  oxygenMax: 100,
  hullMax: 100,
  fuelPerSecond: 2.6,
  boostFuelPerSecond: 6.5,
  oxygenPerSecond: 0.55,
  surfaceOxygenPerSecond: 1.15,
  scanSeconds: 2.2,
  scanRange: 190,
  dockRange: 120,
  dockMaxSpeed: 70,
  landRange: 150,
  landMaxSpeed: 60,
};

export const SURFACE = {
  width: 1500,
  height: 900,
  samplesNeeded: 3,
  roverSpeed: 190,
};
