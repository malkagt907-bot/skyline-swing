// The picture of the world on the map page and your mark on it. Drawn once from the buildings that are really there (createWorldPicture),
// so the map is always right; another picture (the island city) fits in the same place: { image, perMetre, range }.
import { AREA, toPoint } from './mapCore.js';

const ROOFS = [['#f2b98a', '#e89f6c'], ['#f6d08a', '#eab95f'], ['#8fc6e8', '#6cabd6'], ['#a9d48a', '#86bd66'], ['#e9a3a0', '#d6817e']];
export const PIN = '#ff4f5e';

export function createWorldPicture(boxes, range) {
  const wide = range.x1 - range.x0, long = range.z1 - range.z0, k = Math.min(3, 2048 / Math.max(wide, long)), image = document.createElement('canvas');
  image.width = Math.round(wide * k); image.height = Math.round(long * k);
  const c = image.getContext('2d'); c.scale(k, k); c.translate(-range.x0, -range.z0);
  const box = (b, grow, r, fill, dy = 0) => { c.fillStyle = fill; c.beginPath(); c.roundRect(b.min.x - grow, b.min.z - grow + dy, b.max.x - b.min.x + 2 * grow, b.max.z - b.min.z + 2 * grow, r); c.fill(); };
  c.fillStyle = '#8f98a5'; c.fillRect(range.x0, range.z0, wide, long);                                                          // streets
  for (const b of boxes) if (b.min.y < 1) box(b, 4, 5, '#e9dcc0');                                                              // pavements
  const byHeight = boxes.map((b, i) => [b, i]).sort((a, b) => a[0].max.y - b[0].max.y);
  for (const [b, i] of byHeight) {                                                                                              // houses: tall ones throw a longer shadow
    const [light, side] = ROOFS[(i * 7 + (i >> 2)) % ROOFS.length], up = Math.min(4, 0.8 + (b.max.y - b.min.y) * 0.04), r = Math.min(3, (b.max.x - b.min.x) / 4, (b.max.z - b.min.z) / 4);
    box(b, 0, r, 'rgba(60,50,70,0.28)', up); box(b, 0, r, side); box({ min: b.min, max: { x: b.max.x, z: b.max.z - up * 0.7 } }, -0.6, r, light);
  }
  return { image, perMetre: k, range };
}

/** Paints the part you look at, with your pin. */
export function paintMap(c, map, pic) {
  const { cx, cz, zoom } = map.view, r = pic.range, k = pic.perMetre, w = AREA.w / zoom, h = AREA.h / zoom;
  c.save(); c.beginPath(); c.roundRect(AREA.x, AREA.y, AREA.w, AREA.h, 34); c.clip(); c.fillStyle = '#7fc47a'; c.fillRect(AREA.x, AREA.y, AREA.w, AREA.h);   // green around the city
  const x0 = Math.max(r.x0, cx - w / 2), x1 = Math.min(r.x1, cx + w / 2), z0 = Math.max(r.z0, cz - h / 2), z1 = Math.min(r.z1, cz + h / 2), a = toPoint(map, x0, z0);
  c.drawImage(pic.image, (x0 - r.x0) * k, (z0 - r.z0) * k, (x1 - x0) * k, (z1 - z0) * k, a.x, a.y, (x1 - x0) * zoom, (z1 - z0) * zoom);
  if (map.mark) {
    const p = toPoint(map, map.mark.x, map.mark.z); c.fillStyle = 'rgba(50,30,20,0.35)'; c.beginPath(); c.ellipse(p.x, p.y, 17, 7, 0, 0, 7); c.fill();
    c.fillStyle = '#ffffff'; pinShape(c, p.x, p.y + 4, 33); c.fillStyle = PIN; pinShape(c, p.x, p.y - 4, 26); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(p.x, p.y - 42, 11, 0, 7); c.fill();
  }
  c.restore();
}
/** A round pin with its point at (x, y). */
export function pinShape(c, x, y, r) { const top = y - r * 1.55; c.beginPath(); c.arc(x, top, r, Math.PI * 0.86, Math.PI * 0.14); c.quadraticCurveTo(x + r * 0.45, y - r * 0.45, x, y); c.quadraticCurveTo(x - r * 0.45, y - r * 0.45, x - r * Math.cos(Math.PI * 0.14), top + r * Math.sin(Math.PI * 0.14)); c.fill(); }
