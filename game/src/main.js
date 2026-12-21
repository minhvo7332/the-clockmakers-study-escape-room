// main.js — one job: wire the room, panels, inventory and timer together.
// The puzzle chain: note (bookshelf) -> clock 4:15 -> keypad 0415;
// watches 7-2-9 -> safe dial -> brass key -> door lock -> escape.

import { buildScene } from './scene.js';
import { attachInteract } from './interact.js';
import { panels, openPanel, toast } from './panels.js';
import { renderInventory } from './inventory.js';
import { createTimer, showEnd, updateLockChips } from './timer.js';
import { createState, addItem, hasItem, markSolved, nextHint, applyShot } from './state.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const state = createState();
if (shot) applyShot(state, shot);

const canvas = document.getElementById('scene');
const view = buildScene(canvas);
const timer = createTimer(state, () => showEnd(state, false));

if (state.shot === 'win') {
  view.setPaintingOpen(true);
  view.setSafeOpen(true);
  view.setDoorOpen(true);
  view.setKeypadSolved();
  view.setBoltReleased();
  view.takeSafeKey();
  view.look.yaw = -0.35;
  view.applyLook();
  showEnd(state, true);
} else if (state.shot === 'peak') {
  view.setPaintingOpen(true);
  view.setSafeOpen(true);
  view.takeSafeKey();
  view.look.yaw = 0.45;
  view.look.pitch = 0.08;
  view.applyLook();
} else if (state.shot === 'safe') {
  view.setPaintingOpen(true);
  view.look.yaw = 0.55;
  view.applyLook();
}
updateLockChips(state);
renderInventory(state);
timer.render();

function startClock() {
  if (!state.running && !state.frozen && !state.over) {
    state.running = true;
    toast('Sixty minutes. The door has three locks — and the room is watching.', 5000);
  }
}

function solved(key) {
  markSolved(state, key);
  updateLockChips(state);
}

function onHotspot(h) {
  if (state.over) return;
  startClock();
  const s = state.solved;
  switch (h.action) {
    case 'clock':
      panels.clock(() => { solved('clock'); });
      break;
    case 'bookshelf':
      if (!s.note) {
        panels.note(() => {
          addItem(state, { id: 'note', glyph: '\uD83D\uDCDD', name: 'Torn Note', text: 'The clock stopped when the master left. — E.' });
          solved('note');
          renderInventory(state);
          sfx.pickup();
        });
      } else {
        toast('Rows of clocks, gears and ledgers. The torn note is already in your inventory.');
      }
      break;
    case 'desk':
      panels.watches(() => { solved('watches'); });
      break;
    case 'painting':
      if (!state.paintingOpen) {
        panels.painting(() => {
          state.paintingOpen = true;
          view.setPaintingOpen(true);
          openPanel(`<h2>Behind the Painting</h2>
            <p>The painting swings aside on a hidden hinge. Set into the wall behind it:
            a small iron safe with a three-digit dial.</p>
            <button class="close-btn" data-close>Look at the safe</button>`);
        });
      } else {
        toast('The painting hangs open, revealing the wall safe behind it.');
      }
      break;
    case 'safe':
      if (!state.paintingOpen) { toast('Something is hidden behind the painting.'); break; }
      if (s.safe) { toast('The safe stands open and empty. Its brass key is already yours.'); break; }
      panels.safe(() => {
        solved('safe');
        view.setSafeOpen(true);
        view.takeSafeKey();
        addItem(state, { id: 'key', glyph: '\uD83D\uDD11', name: 'Brass Key', text: 'Heavy, warm, cut for one lock.' });
        solved('key');
        renderInventory(state);
        sfx.pickup();
        openPanel(`<h2>The Safe Opens</h2>
          <p>Inside, on green felt: a heavy brass key, still warm from the clockmaker's hand.</p>
          <p class="clue">It fits one lock — the keyhole in the oak door.</p>
          <button class="close-btn" data-close>Take the key</button>`);
      });
      break;
    case 'keypad':
      if (s.keypad) { toast('The keypad glows green. The bolt is already released.'); break; }
      panels.keypad(() => {
        solved('keypad');
        view.setKeypadSolved();
        view.setBoltReleased();
        toast('CLUNK. The bolt slides back. One lock left — the keyhole.', 5000);
      });
      break;
    case 'door':
      if (state.doorOpen) break;
      if (!s.keypad) { toast('The door is bolted. A brass keypad glows beside it.'); sfx.error(); break; }
      if (!hasItem(state, 'key')) { toast('The bolt is released, but the keyhole is locked. The key must be somewhere in this room.'); break; }
      sfx.keyTurn();
      setTimeout(() => {
        state.doorOpen = true;
        state.over = true;
        state.won = true;
        view.setDoorOpen(true);
        sfx.doorCreak();
        setTimeout(() => showEnd(state, true), 900);
      }, 450);
      break;
    case 'window':
      panels.window();
      break;
    case 'rug':
      panels.rug();
      break;
    case 'blueprint':
      panels.blueprint();
      break;
    default:
      break;
  }
}

const hoverTip = document.getElementById('hover-tip');
attachInteract({
  canvas,
  view,
  hotspots: view.hotspots,
  onHotspot,
  onHover: (h) => {
    hoverTip.textContent = h ? `Click: ${h.label}` : '';
    for (const [id, el] of labelEls) el.classList.toggle('hot', !!h && h.id === id);
  },
});

// Floating hotspot labels, re-projected every frame.
const labelRoot = document.getElementById('labels');
const labelEls = new Map();
for (const h of view.hotspots) {
  const el = document.createElement('div');
  el.className = 'hotspot-label';
  el.textContent = h.label;
  labelRoot.appendChild(el);
  labelEls.set(h.id, el);
}

function updateLabels() {
  for (const h of view.hotspots) {
    const el = labelEls.get(h.id);
    // The safe only exists once the painting is open; the keypad label hides after solving.
    const visible = h.id !== 'safe' || state.paintingOpen;
    if (!visible) { el.style.display = 'none'; continue; }
    const p = view.project(h.anchor);
    const inView = !p.behind && p.x > 40 && p.x < innerWidth - 40 && p.y > 90 && p.y < innerHeight - 90;
    el.style.display = inView ? '' : 'none';
    el.style.left = `${p.x}px`;
    el.style.top = `${p.y}px`;
  }
}

// Hint: only once the room has stalled (75s without a solve), then on demand.
const hintBtn = document.getElementById('hint-btn');
hintBtn.disabled = true;
hintBtn.addEventListener('click', () => {
  sfx.hint();
  state.hintLevel += 1;
  toast(`Hint: ${nextHint(state)}`, 6000);
});

function resize() {
  view.resize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();
view.applyLook();

if (shot === 'safe') {
  // Seeded screenshot state: dial panel already open.
  setTimeout(() => panels.safe(() => {}), 400);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  timer.tick(dt);
  if (!state.frozen && state.running && !state.over) {
    const stalled = state.elapsed - state.lastSolveAt;
    hintBtn.disabled = state.hintLevel === 0 && stalled < 75;
    hintBtn.classList.toggle('ready', stalled >= 75);
  }
  updateLabels();
  view.tick(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') document.getElementById('panel-root').innerHTML = '';
});

// Signal for screenshot automation: first frame rendered.
window.__ready = true;
