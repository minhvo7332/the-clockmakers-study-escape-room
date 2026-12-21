// state.js — one job: the game's state, puzzle chain and seeded shot states.
// Puzzle chain (all clues in plain sight):
//   bookshelf -> torn note ("The clock stopped when the master left")
//   wall clock -> stopped at 4:15  => door keypad code 0415
//   desk watches -> three numbers 7, 2, 9 => safe dial code 729
//   safe (behind the painting) -> brass key
//   keypad 0415 -> door bolt released; brass key -> door lock -> escape.

export const KEYPAD_CODE = '0415';
export const DIAL_CODE = '729';
export const START_SECONDS = 60 * 60;

export function createState() {
  return {
    timeLeft: START_SECONDS,
    frozen: false,          // true for seeded screenshot states
    running: false,         // countdown active (starts on first interaction)
    over: false,
    won: false,
    solved: { note: false, clock: false, watches: false, safe: false, keypad: false, key: false },
    inventory: [],          // { id, glyph, name, text }
    selectedItem: null,
    hintLevel: 0,           // how many hints have been handed out
    lastSolveAt: 0,         // seconds elapsed at last solve, for hint stalling
    elapsed: 0,
    paintingOpen: false,
    safeOpen: false,
    doorOpen: false,
    shot: null,
  };
}

export function addItem(state, item) {
  if (state.inventory.some((i) => i.id === item.id)) return false;
  state.inventory.push(item);
  return true;
}

export function hasItem(state, id) {
  return state.inventory.some((i) => i.id === id);
}

export function markSolved(state, key) {
  if (state.solved[key]) return false;
  state.solved[key] = true;
  state.lastSolveAt = state.elapsed;
  return true;
}

export function solvedCount(state) {
  return Object.values(state.solved).filter(Boolean).length;
}

// Next hint in the chain, based on what is still unsolved.
export function nextHint(state) {
  const s = state.solved;
  if (!s.note) return 'Something on the bookshelf does not belong. Pull a book and look behind it.';
  if (!s.clock) return 'The note says the clock stopped when the master left. Look at the wall clock.';
  if (!s.watches) return 'Three pocket watches rest on the desk. Each one stopped on a single number.';
  if (!s.safe) return 'A painting hides more than a landscape. The safe behind it wants three digits.';
  if (!s.keypad) return 'The clock stopped at a quarter past four. The door keypad wants four digits.';
  if (!s.key) return 'The brass key from the safe fits the door\'s keyhole. Click the door lock.';
  return 'Turn the key. Walk out.';
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

// Seeded states for screenshots (?shot=...). Deterministic, no countdown.
export function applyShot(state, shot) {
  state.shot = shot;
  state.frozen = true;
  const note = { id: 'note', glyph: '\uD83D\uDCDD', name: 'Torn Note', text: 'The clock stopped when the master left. — E.' };
  const key = { id: 'key', glyph: '\uD83D\uDD11', name: 'Brass Key', text: 'Heavy, warm, cut for one lock.' };
  if (shot === 'peak') {
    // Mid-game peak: note + key found, safe open, painting swung aside.
    state.timeLeft = 41 * 60 + 23;
    state.solved = { note: true, clock: true, watches: true, safe: true, keypad: false, key: true };
    state.inventory = [note, key];
    state.paintingOpen = true;
    state.safeOpen = true;
  } else if (shot === 'start') {
    state.timeLeft = START_SECONDS;
  } else if (shot === 'safe') {
    // Painting swung, safe dial panel open (opened by panels.js on load).
    state.timeLeft = 52 * 60 + 10;
    state.solved = { note: true, clock: true, watches: true, safe: false, keypad: false, key: false };
    state.inventory = [note];
    state.paintingOpen = true;
  } else if (shot === 'win') {
    state.timeLeft = 38 * 60 + 47;
    state.solved = { note: true, clock: true, watches: true, safe: true, keypad: true, key: true };
    state.inventory = [note, key];
    state.paintingOpen = true;
    state.safeOpen = true;
    state.doorOpen = true;
    state.won = true;
    state.over = true;
  }
}
