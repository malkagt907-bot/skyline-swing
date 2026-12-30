// Island map board for the lobby wall: drawn once into a canvas from the generated city data.
// North is up. Buildings in their own colors, trees as dots, a pin where the portal drops you.

import * as THREE from 'three';
import { outline } from './cityGen.js';

const hex = (c) => '#' + c.toString(16).padStart(6, '0');

/** Island map, 2:1 canvas (the island is long). */
export function drawCityMap(city, px = 1024) {
  const cv = document.createElement('canvas');
  cv.width = px; cv.height = px / 2;
  const g = cv.getContext('2d');
  const Sh = city.shape, pad = 34, S = Math.min((px - pad * 2) / ((Sh.A + Sh.beach) * 2 + 20), (px / 2 - pad * 2 - 30) / ((Sh.B + Sh.beach) * 2 + 140));
  const X = (x) => px / 2 + x * S, Z = (z) => px / 4 + 6 + (z - 30) * S;
  g.fillStyle = '#2aa7e8'; g.fillRect(0, 0, px, px / 2);                                     // ocean
  const poly = (grow, col) => { g.fillStyle = col; g.beginPath(); outline(Sh, grow).forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); g.fill(); };
  poly(Sh.beach + 4, '#e9f7ff'); poly(Sh.beach, '#f2d79b'); poly(10, '#6cc04a');
  for (const it of city.islets) { g.fillStyle = '#f2d79b'; g.beginPath(); g.arc(X(it.x), Z(it.z), it.r * S, 0, 7); g.fill(); }
  for (const s of city.slabs) { if (s.y0 > 0) continue; g.fillStyle = hex(s.color); g.fillRect(X(s.x0), Z(s.z0), (s.x1 - s.x0) * S, (s.z1 - s.z0) * S); }
  for (const b of city.buildings) {
    g.fillStyle = hex(b.color); g.fillRect(X(b.min.x), Z(b.min.z), (b.max.x - b.min.x) * S, (b.max.z - b.min.z) * S);
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.strokeRect(X(b.min.x), Z(b.min.z), (b.max.x - b.min.x) * S, (b.max.z - b.min.z) * S);
  }
  g.fillStyle = '#3f9a34';
  for (const t of city.trees) if (t.kind !== 'rock' && t.kind !== 'bush') { g.beginPath(); g.arc(X(t.x), Z(t.z), 2.4, 0, 7); g.fill(); }

  g.textAlign = 'center'; g.textBaseline = 'middle';
  const label = (txt, x, z, size = 30, col = '#ffffff') => {
    g.font = `900 ${size}px system-ui, sans-serif`;
    g.lineWidth = 7; g.strokeStyle = '#1b2433'; g.strokeText(txt, x, z);
    g.fillStyle = col; g.fillText(txt, x, z);
  };
  const L = city.landmarks;
  if (L.tower) { g.fillStyle = '#ffd36b'; g.beginPath(); g.arc(X(L.tower.x), Z(L.tower.z), 10, 0, 7); g.fill(); label('GIANT TOWER', X(L.tower.x), Z(L.tower.z) - 24, 22); }
  if (L.lighthouse) label('LIGHTHOUSE', X(L.lighthouse.x) + 40, Z(L.lighthouse.z) - 18, 16);
  if (city.spawn) {
    const x = X(city.spawn.x), z = Z(city.spawn.z);
    g.fillStyle = '#ff4f7a'; g.beginPath(); g.arc(x, z, 10, 0, 7); g.fill();
    g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
    label('YOU ARRIVE HERE', x, z + 24, 18, '#ffe14d');
  }
  if (L.lagoon) label('LAGOON', X(L.lagoon.x), Z(L.lagoon.z), 20);
  label('SKYLINE ISLAND', px / 2, 30, 34);
  label('N ↑', px - 44, 30, 24);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
