// "Real look" textures, made with code at start-up (no image files):
//   grainTexture(): one small tiling texture that gives every surface real-world detail —
//     R = fine grain (asphalt grit, grass blades, sand), G = big soft patches (wear, dry grass, stains),
//     B = paving stones (each stone its own shade, dark joints between them).
//   skyPanorama(): a painted sky picture all around you (soft lit cumulus clouds, hazy horizon),
//     like the skybox of a VR game, instead of 3D cloud blobs.

import * as THREE from 'three';

function hash(x, y, s) {
  let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Tileable value noise (period p cells), smooth. */
function vnoise(x, y, p, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const h = (i, j) => hash(((xi + i) % p + p) % p, ((yi + j) % p + p) % p, s);
  return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v;
}
function fbm(x, y, p, s, oct) {
  let a = 0, w = 0.5, t = 0;
  for (let o = 0; o < oct; o++) { a += vnoise(x, y, p, s + o) * w; t += w; x *= 2; y *= 2; p *= 2; w *= 0.5; }
  return a / t;
}

let _grain = null;
export function grainTexture() {
  if (_grain) return _grain;
  const S = 256, d = new Uint8Array(S * S * 4), tiles = 4;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    const fine = fbm(x / 4, y / 4, S / 4, 1, 3) * 0.6 + hash(x, y, 9) * 0.4;
    const big = fbm(x / 64, y / 64, S / 64, 5, 3);
    // paving stones: a 4 x 4 grid, every other row shifted half a stone (running bond)
    const ty = Math.floor(y / (S / tiles)), sx = x + (ty % 2) * (S / tiles / 2);
    const tx = Math.floor(sx / (S / tiles)) % tiles;
    const lx = (sx % (S / tiles)) / (S / tiles), ly = (y % (S / tiles)) / (S / tiles);
    const joint = Math.min(lx, 1 - lx, ly, 1 - ly);
    const stone = 0.55 + hash(tx, ty, 3) * 0.35 + (fine - 0.5) * 0.15;
    d[i] = Math.round(fine * 255);
    d[i + 1] = Math.round(big * 255);
    d[i + 2] = Math.round((joint < 0.035 ? 0.12 : joint < 0.06 ? 0.4 : stone) * 255);
    d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, S, S);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return (_grain = t);
}

/** Painted sky, 360° around, horizon (bottom row) to straight up (top row). */
export function skyPanorama(o = {}) {
  const W = 2048, H = 640;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const sky = g.createLinearGradient(0, H, 0, 0);
  sky.addColorStop(0, o.horizon || '#d6ecfb');
  sky.addColorStop(0.12, '#a9d6f6');
  sky.addColorStop(0.45, '#5aa7ea');
  sky.addColorStop(1, o.top || '#2a6fd0');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  let seed = 11;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const wrap = (x, draw) => { for (const dx of [-W, 0, W]) draw(x + dx); };

  // high thin streaks (cirrus)
  g.globalAlpha = 0.18;
  for (let i = 0; i < 30; i++) {
    const x = r() * W, y = H * (0.25 + r() * 0.45), len = 120 + r() * 260, th = 3 + r() * 7;
    wrap(x, (xx) => { const gr = g.createLinearGradient(xx, 0, xx + len, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(xx + len / 2, y, len / 2, th, -0.05, 0, 7); g.fill(); });
  }
  g.globalAlpha = 1;

  // one cumulus cloud: many puffs, lit from above, grey-blue flat underside, soft edges
  function cloud(cx, base, w, h) {
    const puffs = [];
    const n = Math.round(10 + w / 14);
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1), x = cx + (t - 0.5) * w * (0.85 + r() * 0.2);
      const hump = Math.sin(t * Math.PI) * (0.6 + r() * 0.5);
      const rad = (h * 0.35 + h * 0.45 * hump) * (0.7 + r() * 0.5);
      puffs.push([x, base - rad * 0.55 - hump * h * 0.35, rad]);
    }
    for (let k = 0; k < n * 0.6; k++) {   // second layer of puffs on top
      const p = puffs[Math.floor(r() * puffs.length)];
      puffs.push([p[0] + (r() - 0.5) * p[2], p[1] - p[2] * (0.3 + r() * 0.4), p[2] * (0.5 + r() * 0.4)]);
    }
    wrap(0, (dx) => {
      g.save();
      g.beginPath(); g.rect(dx + cx - w, 0, w * 2, base + 2); g.clip();   // flat bottom
      for (const [x, y, rad] of puffs) {   // shadow body
        const gr = g.createRadialGradient(dx + x, y + rad * 0.35, rad * 0.1, dx + x, y, rad);
        gr.addColorStop(0, 'rgba(170,190,215,0.95)'); gr.addColorStop(0.8, 'rgba(185,203,225,0.85)'); gr.addColorStop(1, 'rgba(200,215,235,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(dx + x, y, rad, 0, 7); g.fill();
      }
      for (const [x, y, rad] of puffs) {   // sun-lit tops
        const gr = g.createRadialGradient(dx + x - rad * 0.2, y - rad * 0.35, rad * 0.05, dx + x, y - rad * 0.1, rad * 0.95);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(250,252,255,0.9)'); gr.addColorStop(1, 'rgba(240,246,252,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(dx + x, y - rad * 0.08, rad * 0.92, 0, 7); g.fill();
      }
      const fade = g.createLinearGradient(0, base - h * 0.25, 0, base);   // soft hazy bottom edge
      fade.addColorStop(0, 'rgba(198,214,232,0)'); fade.addColorStop(1, 'rgba(198,214,232,0.55)');
      g.fillStyle = fade; g.fillRect(dx + cx - w, base - h * 0.25, w * 2, h * 0.25);
      g.restore();
    });
  }
  // far clouds near the horizon (small, many) → nearer ones higher up (bigger)
  for (let i = 0; i < 26; i++) cloud(r() * W, H * (0.9 + r() * 0.06), 60 + r() * 120, 26 + r() * 30);
  for (let i = 0; i < 14; i++) cloud(r() * W, H * (0.72 + r() * 0.12), 140 + r() * 200, 50 + r() * 50);
  for (let i = 0; i < 5; i++) cloud(r() * W, H * (0.6 + r() * 0.1), 170 + r() * 160, 60 + r() * 40);
  // horizon haze band (melts into the fog)
  const haze = g.createLinearGradient(0, H, 0, H * 0.82);
  haze.addColorStop(0, o.horizon || '#d6ecfb'); haze.addColorStop(1, 'rgba(214,236,251,0)');
  g.fillStyle = haze; g.fillRect(0, H * 0.82, W, H * 0.18);

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Sky dome material that shows the painted panorama (+ the sun glow). */
export function panoramaSkyMaterial(tex, sunDir, sunColor, horizon) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { pano: { value: tex }, sunDir: { value: sunDir.clone().normalize() }, sun: { value: new THREE.Color(sunColor) }, horizon: { value: new THREE.Color(horizon) } },
    vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D pano; uniform vec3 sunDir; uniform vec3 sun; uniform vec3 horizon; varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float u = atan(d.z, d.x) / 6.2831853 + 0.5;
        float v = asin(clamp(d.y, 0.0, 1.0)) / 1.5707963;
        vec3 col = texture2D(pano, vec2(u, v)).rgb;
        col = mix(horizon, col, smoothstep(-0.02, 0.03, d.y));
        float s = max(dot(d, sunDir), 0.0);
        col += sun * (pow(s, 900.0) * 2.5 + pow(s, 40.0) * 0.25 + pow(s, 6.0) * 0.08);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
