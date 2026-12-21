// interact.js — one job: drag-to-look, hover glow, click-to-inspect.
// A click is a pointer press + release with almost no movement, so a look-drag
// never fires an inspect. Hovering a hotspot glows it and shows its name.

import * as THREE from 'three';

export function attachInteract({ canvas, view, hotspots, onHotspot, onHover }) {
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let dragging = false;
  let moved = 0;
  let lastX = 0, lastY = 0;
  let hovered = null;

  const meshes = hotspots.flatMap((h) => h.meshes);

  function setPointer(e) {
    const r = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  }

  function pick(e) {
    setPointer(e);
    ray.setFromCamera(pointer, view.camera);
    const hits = ray.intersectObjects(meshes, true);
    if (!hits.length) return null;
    let obj = hits[0].object;
    while (obj && !obj.userData.hotspot) obj = obj.parent;
    return obj ? hotspots.find((h) => h.id === obj.userData.hotspot) : null;
  }

  function glow(hotspot, on) {
    // Hover feedback is the cursor + tip + label highlight (main.js), not a
    // material change: hotspot meshes share materials with the rest of the
    // room, so an emissive change would light up every brass object at once.
  }

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* synthetic or released pointer */ }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (dragging) {
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      moved += Math.abs(dx) + Math.abs(dy);
      lastX = e.clientX; lastY = e.clientY;
      view.look.yaw = THREE.MathUtils.clamp(view.look.yaw - dx * 0.0032, -1.05, 1.05);
      view.look.pitch = THREE.MathUtils.clamp(view.look.pitch - dy * 0.0028, -0.42, 0.5);
      view.applyLook();
    } else {
      const h = pick(e);
      if (h !== hovered) {
        glow(hovered, false);
        hovered = h;
        glow(hovered, true);
        canvas.style.cursor = h ? 'pointer' : 'grab';
        onHover(h);
      }
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    dragging = false;
    if (moved < 6) {
      const h = pick(e);
      if (h) onHotspot(h);
    }
  });
  canvas.addEventListener('pointerleave', () => {
    glow(hovered, false); hovered = null; onHover(null);
  });

  return { clearHover() { glow(hovered, false); hovered = null; } };
}
