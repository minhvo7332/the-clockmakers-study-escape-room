// timer.js — one job: the 60-minute countdown, win/lose overlays, restart.

import { formatTime } from './state.js';
import { sfx } from './audio.js';

export function createTimer(state, onTimeout) {
  const el = document.getElementById('timer');
  let lastWhole = state.timeLeft;
  return {
    render() {
      el.textContent = formatTime(state.timeLeft);
      el.classList.toggle('low', state.timeLeft <= 300 && state.timeLeft > 0);
    },
    tick(dt) {
      if (state.frozen || !state.running || state.over) return;
      state.timeLeft -= dt;
      state.elapsed += dt;
      const whole = Math.ceil(state.timeLeft);
      if (whole !== lastWhole) {
        lastWhole = whole;
        if (whole <= 10 && whole > 0) sfx.tick();
      }
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        state.over = true;
        onTimeout();
      }
      this.render();
    },
  };
}

export function showEnd(state, won) {
  const overlay = document.getElementById('end-overlay');
  const title = document.getElementById('end-title');
  const text = document.getElementById('end-text');
  const stats = document.getElementById('end-stats');
  const used = 3600 - Math.max(0, state.timeLeft);
  const mm = String(Math.floor(used / 60)).padStart(2, '0');
  const ss = String(Math.floor(used % 60)).padStart(2, '0');
  if (won) {
    title.textContent = 'You escaped!';
    text.textContent = 'The oak door swings open onto the moonlit valley. The clockmaker\'s study keeps its secrets — but not you.';
    stats.textContent = `Escaped with ${formatTime(state.timeLeft)} to spare · ${mm}:${ss} inside · ${Object.values(state.solved).filter(Boolean).length} of 6 clues solved`;
    sfx.win();
  } else {
    title.textContent = 'The clock struck…';
    text.textContent = 'Sixty minutes gone. Somewhere below, the clockmaker\'s workshop locks itself for another night. The study keeps you.';
    stats.textContent = `Time out · ${Object.values(state.solved).filter(Boolean).length} of 6 clues solved`;
    sfx.lose();
  }
  overlay.classList.remove('hidden');
  document.getElementById('restart-btn').addEventListener('click', () => location.reload(), { once: true });
}

export function updateLockChips(state) {
  const map = { keypad: 'chip-keypad', safe: 'chip-safe', key: 'chip-key' };
  for (const [key, id] of Object.entries(map)) {
    document.getElementById(id).dataset.done = state.solved[key] ? 'true' : 'false';
  }
}
