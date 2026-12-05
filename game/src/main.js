// Lanternfall Survey entry point: keyboard and mouse input, the fixed-step
// game loop, and the deterministic screenshot scenes used to capture the
// entry's screenshots from the real game.

import { render } from './render.js';
import { createWorld, update } from './world.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

let world = createWorld(seed);
world.paused = false;

const keys = new Set();
let interactQueued = false;
let scanQueued = false;
let pointerHeld = false;
let pointerX = 640;
let pointerY = 360;

function currentInput() {
  const input = {
    left: keys.has('arrowleft') || keys.has('a'),
    right: keys.has('arrowright') || keys.has('d'),
    up: keys.has('arrowup') || keys.has('w'),
    down: keys.has('arrowdown') || keys.has('s'),
    boost: keys.has('shift'),
    scan: scanQueued,
    interact: interactQueued,
  };
  // Mouse play: hold the button and the ship (or rover) thrusts toward the
  // pointer, measured from the centre of the view where the player sits.
  if (pointerHeld && (world.mode === 'space' || world.mode === 'surface')) {
    const dx = pointerX - 640;
    const dy = pointerY - 360;
    if (Math.abs(dx) > 24) {
      input.left = input.left || dx < 0;
      input.right = input.right || dx > 0;
    }
    if (Math.abs(dy) > 24) {
      input.up = input.up || dy < 0;
      input.down = input.down || dy > 0;
    }
  }
  scanQueued = false;
  interactQueued = false;
  return input;
}

function restart() {
  world = createWorld(seed);
  world.mode = 'space';
  world.paused = false;
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(key)) event.preventDefault();
  if (key === ' ') scanQueued = true;
  if (key === 'e') interactQueued = true;
  if (key === 'p' && (world.mode === 'space' || world.mode === 'surface')) world.paused = !world.paused;
  if (key === 'r' && world.mode !== 'title') restart();
  if (key === 'enter') {
    if (world.mode === 'title') world.mode = 'space';
    else if (world.mode === 'won' || world.mode === 'lost') restart();
  }
  keys.add(key);
});

window.addEventListener('keyup', (event) => {
  keys.delete(event.key.toLowerCase());
});

canvas.addEventListener('click', () => {
  if (world.mode === 'title') world.mode = 'space';
  else if (world.mode === 'won' || world.mode === 'lost') restart();
});

function trackPointer(event) {
  const rect = canvas.getBoundingClientRect();
  pointerX = ((event.clientX - rect.left) / rect.width) * 1280;
  pointerY = ((event.clientY - rect.top) / rect.height) * 720;
}

canvas.addEventListener('pointerdown', (event) => {
  trackPointer(event);
  pointerHeld = true;
});
canvas.addEventListener('pointermove', trackPointer);
window.addEventListener('pointerup', () => {
  pointerHeld = false;
});

if (shot) {
  applyShot(world, shot);
  render(ctx, world);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let accumulator = 0;
  const step = 1 / 60;
  function frame(now) {
    accumulator += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (accumulator >= step) {
      if (!world.paused) update(world, currentInput(), step);
      accumulator -= step;
    }
    render(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
