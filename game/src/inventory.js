// inventory.js — one job: render the inventory bar and item selection.

export function renderInventory(state, onSelect) {
  const bar = document.getElementById('inventory');
  bar.querySelectorAll('.inv-item').forEach((el) => el.remove());
  const empty = document.getElementById('inv-empty');
  empty.style.display = state.inventory.length ? 'none' : '';
  for (const item of state.inventory) {
    const el = document.createElement('div');
    el.className = 'inv-item' + (state.selectedItem === item.id ? ' selected' : '');
    el.title = item.text;
    el.innerHTML = `<span class="glyph">${item.glyph}</span><span class="name">${item.name}</span>`;
    el.addEventListener('click', () => {
      state.selectedItem = state.selectedItem === item.id ? null : item.id;
      renderInventory(state, onSelect);
      if (onSelect) onSelect(item);
    });
    bar.appendChild(el);
  }
}
