// panels.js — one job: the DOM inspect panels (clock, note, watches, painting,
// safe dial, door keypad). Every lock is solved here; panels report outcomes
// back through callbacks so main.js owns the state.

import { KEYPAD_CODE, DIAL_CODE } from './state.js';
import { sfx } from './audio.js';

export function openPanel(html) {
  const root = document.getElementById('panel-root');
  root.innerHTML = '';
  const veil = document.createElement('div');
  veil.className = 'panel-veil';
  const panel = document.createElement('div');
  panel.className = 'panel';
  panel.innerHTML = html;
  veil.appendChild(panel);
  root.appendChild(veil);
  const close = () => { root.innerHTML = ''; };
  veil.addEventListener('click', (e) => { if (e.target === veil) close(); });
  panel.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
  return { panel, close };
}

function toast(msg, ms = 4200) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), ms);
}

export const panels = {
  clock(onSeen) {
    const { panel } = openPanel(`
      <h2>The Wall Clock</h2>
      <div class="big-clock"><div class="face">&#128338;</div><div class="time">4:15</div></div>
      <p>The long hand points at three, the short hand just past four. The second hand
      has not moved in years — dust has settled on its face.</p>
      <p class="clue">It stopped at a quarter past four. The hour the master left.</p>
      <button class="close-btn" data-close>Step back</button>`);
    onSeen();
    return panel;
  },

  note(onFound) {
    const { panel } = openPanel(`
      <h2>A Torn Note</h2>
      <p>Behind a book pulled half out of the shelf, a folded slip of paper:</p>
      <p class="clue">&ldquo;The clock stopped when the master left. Remember the hour,
      and the door will remember you.&rdquo; &mdash; E.</p>
      <p>The note goes into your inventory. The clock on the wall might say more.</p>
      <button class="close-btn" data-close>Keep the note</button>`);
    onFound();
    return panel;
  },

  watches(onSeen) {
    const { panel } = openPanel(`
      <h2>Three Pocket Watches</h2>
      <p>On the desk lie three brass pocket watches, each stopped on a single number —
      as if the clockmaker was testing them one by one.</p>
      <div class="watches">
        <div class="watch"><div class="face">&#8986;</div><div class="num">7</div><div class="tag">first</div></div>
        <div class="watch"><div class="face">&#8986;</div><div class="num">2</div><div class="tag">second</div></div>
        <div class="watch"><div class="face">&#8986;</div><div class="num">9</div><div class="tag">third</div></div>
      </div>
      <p class="clue">Seven, two, nine — in the order they lie.</p>
      <button class="close-btn" data-close>Step back</button>`);
    onSeen();
    return panel;
  },

  painting(onOpen) {
    const { panel } = openPanel(`
      <h2>The Valley at Dusk</h2>
      <p>A landscape in a brass frame — mountains, a low sun, three birds. The frame
      hangs crooked. Behind it, the wall sounds hollow.</p>
      <p class="clue">Something is hidden behind this painting. Push it aside?</p>
      <button class="close-btn" id="swing-btn">Swing it aside</button>
      <button class="close-btn" data-close>Leave it</button>`);
    panel.querySelector('#swing-btn').addEventListener('click', () => {
      sfx.safeOpen();
      onOpen();
    });
    return panel;
  },

  safe(onSolved) {
    const digits = [0, 0, 0];
    const { panel } = openPanel(`
      <h2>The Wall Safe</h2>
      <p>Behind the painting: a small iron safe with a three-digit dial. Three watches
      on the desk stopped on three numbers — in the order they lie.</p>
      <div class="dial-row">
        ${[0, 1, 2].map((i) => `
        <div class="dial">
          <button type="button" data-dial="${i}" data-dir="1" aria-label="digit ${i + 1} up">&#9650;</button>
          <div class="digit" id="digit-${i}">0</div>
          <button type="button" data-dial="${i}" data-dir="-1" aria-label="digit ${i + 1} down">&#9660;</button>
        </div>`).join('')}
      </div>
      <p style="text-align:center"><button class="close-btn" id="dial-try">Try the combination</button>
      <button class="close-btn" data-close>Step back</button></p>`);
    panel.querySelectorAll('[data-dial]').forEach((b) => b.addEventListener('click', () => {
      const i = +b.dataset.dial;
      digits[i] = (digits[i] + (+b.dataset.dir) + 10) % 10;
      panel.querySelector(`#digit-${i}`).textContent = digits[i];
      sfx.dialClick();
    }));
    panel.querySelector('#dial-try').addEventListener('click', () => {
      if (digits.join('') === DIAL_CODE) {
        sfx.safeOpen();
        onSolved();
      } else {
        sfx.error();
        toast('The dial clicks, but nothing opens. Those are not the numbers.');
      }
    });
    return panel;
  },

  keypad(onSolved) {
    let entry = '';
    const { panel } = openPanel(`
      <h2>The Door Keypad</h2>
      <p>A brass keypad beside the oak door. Four digits. The clock stopped at a
      quarter past four — the hour the master left.</p>
      <div id="keypad-display">_ _ _ _</div>
      <div class="keypad">
        ${['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map((k) =>
          `<button type="button" data-key="${k}" class="${k === 'OK' ? 'wide' : ''}">${k}</button>`).join('')}
      </div>
      <p style="text-align:center"><button class="close-btn" data-close>Step back</button></p>`);
    const disp = panel.querySelector('#keypad-display');
    const render = () => {
      disp.textContent = (entry + '____').slice(0, 4).split('').join(' ');
      disp.classList.remove('error');
    };
    panel.querySelectorAll('[data-key]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.key;
      if (k === 'C') { entry = ''; sfx.click(); render(); return; }
      if (k === 'OK') {
        if (entry === KEYPAD_CODE) { sfx.bolt(); onSolved(); }
        else {
          sfx.error();
          disp.classList.add('error');
          disp.textContent = 'WRONG';
          setTimeout(() => { entry = ''; render(); }, 700);
        }
        return;
      }
      if (entry.length < 4) { entry += k; sfx.click(); render(); }
    }));
    return panel;
  },

  window() {
    openPanel(`
      <h2>The Moonlit Window</h2>
      <p>Rain on the glass, a low moon over the valley. The window is painted shut —
      the clockmaker sealed it years ago. No way out here.</p>
      <p class="clue">The only way out is the oak door — and its three locks.</p>
      <button class="close-btn" data-close>Step back</button>`);
  },

  rug() {
    toast('A worn rug, thin in the middle. Nothing hidden under it — you checked twice.');
  },

  blueprint() {
    openPanel(`
      <h2>Blueprint No. 7</h2>
      <p>A framed drawing, yellowed at the edges: three gears meshed in a triangle,
      dimensioned in the clockmaker's tight hand.</p>
      <p class="clue">&ldquo;Perpetual Movement — E. Horologe, 1897. The seventh attempt.
      The clock that would never need winding, if only the gears agreed.&rdquo;</p>
      <p>Beautiful, unfinished, and no help at all with the door.</p>
      <button class="close-btn" data-close>Step back</button>`);
  },
};

export { toast };
