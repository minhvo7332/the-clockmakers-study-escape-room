// textures.js — one job: canvas-drawn textures for the room (no image files, no network).
// The wall clock is drawn stopped at 4:15; the painting hides the safe behind it.

import * as THREE from 'three';

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function woodTexture() {
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#6b4a26'; g.fillRect(0, 0, w, h);
    for (let p = 0; p < 8; p++) {
      const y = p * 64;
      g.fillStyle = p % 2 ? '#75542c' : '#654520';
      g.fillRect(0, y, w, 62);
      g.strokeStyle = 'rgba(40,22,8,.6)'; g.lineWidth = 2;
      g.strokeRect(-2, y, w + 4, 62);
      g.strokeStyle = 'rgba(90,60,25,.5)';
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        const yy = y + 8 + Math.random() * 46;
        g.moveTo(0, yy); g.bezierCurveTo(150, yy + 4, 300, yy - 4, w, yy + 2);
        g.stroke();
      }
    }
  });
}

export function wallpaperTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#14383d'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(201,162,39,.12)';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      g.beginPath(); g.arc(x * 64 + 32, y * 64 + 32, 6, 0, 7); g.fill();
      g.beginPath(); g.arc(x * 64 + 32, y * 64 + 32, 2, 0, 7); g.fillStyle = 'rgba(201,162,39,.2)'; g.fill();
      g.fillStyle = 'rgba(201,162,39,.12)';
    }
    g.fillStyle = '#0e2a2e'; g.fillRect(0, h - 26, w, 26);
  });
}

export function clockFaceTexture() {
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#f2e6c9'; g.beginPath(); g.arc(256, 256, 248, 0, 7); g.fill();
    g.strokeStyle = '#8a6d1f'; g.lineWidth = 10; g.beginPath(); g.arc(256, 256, 240, 0, 7); g.stroke();
    g.fillStyle = '#221a10'; g.font = 'bold 52px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const nums = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    nums.forEach((n, i) => {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      g.fillText(n, 256 + Math.cos(a) * 188, 256 + Math.sin(a) * 188);
    });
    g.fillStyle = '#7a2d1d'; g.font = 'italic 30px Georgia';
    g.fillText('E. HOROLOGE', 256, 330);
    // Hands STOPPED at 4:15 — the clue, in plain sight.
    const hourA = ((4 + 15 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    const minA = (15 / 60) * Math.PI * 2 - Math.PI / 2;
    g.strokeStyle = '#221a10'; g.lineCap = 'round';
    g.lineWidth = 16; g.beginPath(); g.moveTo(256, 256);
    g.lineTo(256 + Math.cos(hourA) * 120, 256 + Math.sin(hourA) * 120); g.stroke();
    g.lineWidth = 11; g.beginPath(); g.moveTo(256, 256);
    g.lineTo(256 + Math.cos(minA) * 185, 256 + Math.sin(minA) * 185); g.stroke();
    g.fillStyle = '#c9a227'; g.beginPath(); g.arc(256, 256, 14, 0, 7); g.fill();
  });
}

export function paintingTexture() {
  return canvasTexture(512, 384, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#2c4a6b'); sky.addColorStop(0.6, '#c98a4b'); sky.addColorStop(1, '#7a4a26');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2e6c9'; g.beginPath(); g.arc(400, 90, 42, 0, 7); g.fill();
    g.fillStyle = '#3a2c1e';
    g.beginPath(); g.moveTo(0, 300); g.lineTo(140, 150); g.lineTo(300, 300); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(180, 300); g.lineTo(340, 120); g.lineTo(512, 300); g.closePath(); g.fill();
    g.fillStyle = '#1d2f22'; g.fillRect(0, 300, w, 84);
    g.strokeStyle = '#221a10'; g.lineWidth = 5;
    [[120, 80], [180, 65], [230, 90]].forEach(([x, y]) => {
      g.beginPath(); g.moveTo(x - 14, y); g.quadraticCurveTo(x, y - 10, x + 14, y); g.stroke();
    });
    g.fillStyle = '#f2e6c9'; g.font = 'italic 22px Georgia'; g.textAlign = 'center';
    g.fillText('The Valley at Dusk', w / 2, h - 18);
  });
}

export function watchFaceTexture(num) {
  return canvasTexture(128, 128, (g) => {
    g.fillStyle = '#f7ecd2'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
    g.strokeStyle = '#8a6d1f'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.stroke();
    g.fillStyle = '#7a2d1d'; g.font = 'bold 64px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(num), 64, 68);
  });
}

export function blueprintTexture() {
  return canvasTexture(384, 512, (g, w, h) => {
    g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#5a4a28'; g.lineWidth = 2;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.strokeStyle = '#7a2d1d'; g.lineWidth = 3;
    // gear studies
    const gear = (cx, cy, r) => {
      g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
      g.beginPath(); g.arc(cx, cy, r * 0.55, 0, 7); g.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        g.lineTo(cx + Math.cos(a) * (r + 12), cy + Math.sin(a) * (r + 12));
        g.stroke();
      }
    };
    gear(150, 170, 62); gear(270, 260, 44); gear(130, 330, 36);
    g.strokeStyle = '#5a4a28'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(150, 170); g.lineTo(270, 260); g.stroke();
    g.beginPath(); g.moveTo(270, 260); g.lineTo(130, 330); g.stroke();
    g.fillStyle = '#221a10'; g.font = 'bold 24px Georgia'; g.textAlign = 'center';
    g.fillText('No. 7', w / 2, 70);
    g.font = 'italic 20px Georgia';
    g.fillText('Perpetual Movement', w / 2, 100);
    g.font = '16px Georgia';
    g.fillText('E. Horologe, 1897', w / 2, h - 40);
  });
}

export function rugTexture() {
  return canvasTexture(512, 340, (g, w, h) => {
    g.fillStyle = '#7a2d1d'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c9a227'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
    g.strokeStyle = '#c9a227'; g.lineWidth = 3; g.strokeRect(34, 34, w - 68, h - 68);
    g.fillStyle = '#c9a227';
    for (let x = 60; x < w - 40; x += 60) for (let y = 60; y < h - 40; y += 60) {
      g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-9, -9, 18, 18); g.restore();
    }
  });
}

