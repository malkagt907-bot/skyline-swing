// Cartoon city textures, painted with code at start-up (no image files to download).
//   facadeAtlas(): 4 × 4 tiles, one "bay" each (one window column × one floor). RGB = paint,
//     A = 1 where the building's own color tints it (walls, bricks), 0 where it keeps its color
//     (windows, frames, sills, railings). The FIRE tile is an overlay: A = 0 marks the black fire escape.
//   billboardAtlas(): 8 cartoon ads (2 × 4), no real brands.
//   awningTexture(): white/grey stripes, tinted per awning.

import * as THREE from 'three';

const T = 512, N = 4;          // tile size, tiles per row
export const ATLAS_PAD = 10 / T; // fraction of a tile kept as a border (stops mipmap bleeding)

function twoCanvases(w, h) {
  const a = document.createElement('canvas'), b = document.createElement('canvas');
  a.width = b.width = w; a.height = b.height = h;
  return [a.getContext('2d'), b.getContext('2d')];
}

/** Merge color + mask canvases into a non-premultiplied RGBA DataTexture (rows flipped: v up). */
function toTexture(gc, gm, w, h) {
  const c = gc.getImageData(0, 0, w, h).data, m = gm.getImageData(0, 0, w, h).data;
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const src = y * w * 4, dst = (h - 1 - y) * w * 4;
    for (let x = 0; x < w * 4; x += 4) {
      out[dst + x] = c[src + x]; out[dst + x + 1] = c[src + x + 1]; out[dst + x + 2] = c[src + x + 2];
      out[dst + x + 3] = m[src + x];
    }
  }
  const tex = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function facadeAtlas() {
  // Painted like the character: soft gradients, chunky rounded shapes, soft shadows, cuff-style metal.
  const W = T * N;
  const [g, m] = twoCanvases(W, W);
  m.fillStyle = '#000'; m.fillRect(0, 0, W, W);
  let ox = 0, oy = 0;
  const rnd = (() => { let s = 12345; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const X = (x) => ox + x * T, Y = (y) => oy + y * T;
  const rr = (c, x, y, w, h, r) => {   // rounded rect path (tile units)
    const px = X(x), py = Y(y), pw = w * T, ph = h * T, pr = Math.min(r * T, pw / 2, ph / 2);
    c.beginPath(); c.moveTo(px + pr, py); c.arcTo(px + pw, py, px + pw, py + ph, pr); c.arcTo(px + pw, py + ph, px, py + ph, pr);
    c.arcTo(px, py + ph, px, py, pr); c.arcTo(px, py, px + pw, py, pr); c.closePath();
  };
  const vgrad = (y, h, stops) => { const gr = g.createLinearGradient(0, Y(y), 0, Y(y + h)); stops.forEach(([t, c]) => gr.addColorStop(t, c)); return gr; };
  // fill a shape on both canvases: color (style) and tint mask (0..1)
  const shape = (x, y, w, h, r, style, tint) => {
    rr(g, x, y, w, h, r); g.fillStyle = style; g.fill();
    rr(m, x, y, w, h, r); const t = Math.round(tint * 255); m.fillStyle = `rgb(${t},${t},${t})`; m.fill();
  };
  const softShadow = (x, y, w, h, r, blur = 0.03, alpha = 0.35, dy = 0.02) => {   // on the paint only
    // the shape is drawn far outside the tile (clipped away); only its blurred shadow lands here
    g.save(); g.shadowColor = `rgba(40,25,10,${alpha})`; g.shadowBlur = blur * T; g.shadowOffsetX = 4 * W; g.shadowOffsetY = dy * T;
    g.translate(-4 * W, 0); rr(g, x, y, w, h, r); g.fillStyle = '#000'; g.fill(); g.restore();
  };

  // --- walls (tinted by the building color) ---
  const plasterWall = () => {
    g.fillStyle = vgrad(0, 1, [[0, '#ffffff'], [0.85, '#eeebe6'], [1, '#dedad3']]); g.fillRect(ox, oy, T, T);
    m.fillStyle = '#fff'; m.fillRect(ox, oy, T, T);
    for (let i = 0; i < 14; i++) {   // soft painted blotches
      const x = X(rnd()), y = Y(rnd()), r = (0.08 + rnd() * 0.14) * T, v = rnd() < 0.5 ? '255,255,255' : '120,100,80';
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${v},0.10)`); gr.addColorStop(1, `rgba(${v},0)`);
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    shape(0, 0.93, 1, 0.07, 0, vgrad(0.93, 0.07, [[0, '#ffffff'], [0.6, '#f1eee9'], [1, '#c9c3ba']]), 0.45);   // floor ledge
  };
  const brickWall = () => {
    g.fillStyle = '#e8dcc9'; g.fillRect(ox, oy, T, T);                // mortar keeps its cream color
    m.fillStyle = '#000'; m.fillRect(ox, oy, T, T);
    const rows = 13, bh = 0.93 / rows, bw = 1 / 3.5;
    for (let r = 0; r < rows; r++) for (let k = -1; k < 5; k++) {
      const x = k * bw + (r % 2) * bw / 2, y = r * bh, v = 0.84 + rnd() * 0.16;
      const top = Math.round(255 * Math.min(1, v + 0.08)), mid = Math.round(235 * v), bot = Math.round(200 * v);
      shape(x + 0.008, y + 0.008, bw - 0.016, bh - 0.016, 0.018,
        vgrad(y, bh, [[0, `rgb(${top},${top},${top})`], [0.5, `rgb(${mid},${mid},${mid - 4})`], [1, `rgb(${bot},${bot - 3},${bot - 8})`]]), 1);
    }
    shape(0, 0.93, 1, 0.07, 0.01, vgrad(0.93, 0.07, [[0, '#fffaf0'], [0.6, '#efe5d3'], [1, '#c8bca8']]), 0);   // stone ledge
  };
  // --- windows: chunky rounded cream frame, gradient glass, soft highlight, optional curtains ---
  const glass = (x, y, w, h, r = 0.03) => {
    shape(x, y, w, h, r, vgrad(y, h, [[0, '#cdeeff'], [0.35, '#79c3f2'], [1, '#2f78c4']]), 0);
    g.save(); rr(g, x, y, w, h, r); g.clip();
    g.fillStyle = vgrad(y, 0.06, [[0, 'rgba(20,40,70,0.45)'], [1, 'rgba(20,40,70,0)']]); g.fillRect(X(x), Y(y), w * T, 0.06 * T);   // inner shadow
    g.fillStyle = 'rgba(255,255,255,0.55)';                                                                                        // soft reflection
    g.beginPath(); g.ellipse(X(x + w * 0.3), Y(y + h * 0.3), w * 0.16 * T, h * 0.38 * T, 0.5, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(X(x + w * 0.72), Y(y + h * 0.18), 0.022 * T, 0, 7); g.fill();
    g.restore();
  };
  const curtains = (x, y, w, h, c1, c2) => {
    for (const side of [0, 1]) {
      g.save(); rr(g, x, y, w, h, 0.03); g.clip();
      const cx = side ? x + w : x, gr = g.createLinearGradient(X(cx), 0, X(side ? cx - w * 0.3 : cx + w * 0.3), 0);
      gr.addColorStop(0, c2); gr.addColorStop(0.5, c1); gr.addColorStop(1, c2);
      g.fillStyle = gr; g.beginPath(); g.moveTo(X(cx), Y(y)); g.lineTo(X(side ? cx - w * 0.34 : cx + w * 0.34), Y(y));
      g.quadraticCurveTo(X(side ? cx - w * 0.1 : cx + w * 0.1), Y(y + h * 0.5), X(cx), Y(y + h * 0.75)); g.fill();
      g.restore();
    }
  };
  const frameGrad = (y, h) => vgrad(y, h, [[0, '#ffffff'], [0.5, '#fbf3e4'], [1, '#d9cbb2']]);
  const window_ = (x, y, w, h, opts = {}) => {
    const f = 0.045, r = opts.arch ? w / 2 + f : 0.05;
    softShadow(x - f, y - f, w + 2 * f, h + 2 * f, r, 0.05, 0.4, 0.025);
    shape(x - f, y - f, w + 2 * f, h + 2 * f, r, frameGrad(y - f, h + 2 * f), 0);
    glass(x, y, w, h, opts.arch ? w / 2 : 0.03);
    if (opts.curtains) curtains(x, y, w, h, opts.curtains[0], opts.curtains[1]);
    if (opts.cross !== false) {
      shape(x + w / 2 - 0.016, y, 0.032, h, 0.01, frameGrad(y, h), 0);
      shape(x, y + h * 0.45 - 0.016, w, 0.032, 0.01, '#f6eddc', 0);
    }
    softShadow(x - 0.08, y + h + f - 0.005, w + 0.16, 0.06, 0.025, 0.035, 0.45, 0.03);                         // sill
    shape(x - 0.08, y + h + f - 0.005, w + 0.16, 0.06, 0.025, vgrad(y + h + f, 0.06, [[0, '#ffffff'], [0.5, '#f3ead9'], [1, '#c9b99c']]), 0);
  };
  // --- metal like the character's wrist cuffs: light grey-blue, highlight on top, dark bottom, rivets ---
  const metalGrad = (y, h) => vgrad(y, h, [[0, '#eef2f6'], [0.45, '#b4bcc6'], [1, '#6b7480']]);
  const metal = (x, y, w, h, r = 0.008) => shape(x, y, w, h, r, metalGrad(y, h), 0);
  const rivet = (x, y) => { g.fillStyle = '#5b636e'; g.beginPath(); g.arc(X(x), Y(y), 0.011 * T, 0, 7); g.fill(); g.fillStyle = '#f4f7fa'; g.beginPath(); g.arc(X(x) - 1.5, Y(y) - 1.5, 0.005 * T, 0, 7); g.fill(); };
  const tile = (i, fn) => { ox = (i % N) * T; oy = Math.floor(i / N) * T; g.save(); g.beginPath(); g.rect(ox, oy, T, T); g.clip(); m.save(); m.beginPath(); m.rect(ox, oy, T, T); m.clip(); fn(); g.restore(); m.restore(); };

  tile(0, () => { plasterWall(); window_(0.3, 0.2, 0.4, 0.55, { curtains: ['#ff5a4e', '#b8302a'] }); });                    // PLASTER
  tile(1, () => {                                                                                                          // BRICK
    brickWall();
    softShadow(0.24, 0.1, 0.52, 0.07, 0.02, 0.03, 0.35); shape(0.24, 0.1, 0.52, 0.07, 0.02, vgrad(0.1, 0.07, [[0, '#fffaf0'], [1, '#cdbfa8']]), 0);   // lintel
    window_(0.3, 0.2, 0.4, 0.55, { curtains: ['#4f9cf0', '#2c63b0'] });
  });
  tile(2, () => {                                                                                                          // BALCONY
    plasterWall(); window_(0.3, 0.12, 0.4, 0.66, { cross: false, arch: true });
    softShadow(0.14, 0.8, 0.72, 0.07, 0.02, 0.04, 0.5, 0.03);
    shape(0.14, 0.8, 0.72, 0.07, 0.02, vgrad(0.8, 0.07, [[0, '#ffffff'], [1, '#c9bda8']]), 0);                         // slab
    for (const [px, c] of [[0.2, '#ff5a4e'], [0.74, '#ffc93c']]) {                                                     // flower pots
      shape(px - 0.04, 0.72, 0.08, 0.08, 0.02, vgrad(0.72, 0.08, [[0, '#e9895a'], [1, '#a5502d']]), 0);
      g.fillStyle = '#4caf3c'; for (const [dx, dy] of [[-0.03, -0.01], [0.03, -0.01], [0, -0.04]]) { g.beginPath(); g.arc(X(px + dx), Y(0.72 + dy), 0.03 * T, 0, 7); g.fill(); }
      g.fillStyle = c; g.beginPath(); g.arc(X(px), Y(0.68), 0.02 * T, 0, 7); g.fill();
    }
    for (let x = 0.16; x <= 0.84; x += 0.068) metal(x - 0.011, 0.6, 0.022, 0.2);
    metal(0.14, 0.58, 0.72, 0.035, 0.015);
  });
  tile(3, () => {                                                                                                          // FIRE escape (overlay)
    m.fillStyle = '#fff'; m.fillRect(ox, oy, T, T);
    const sh = (x, y, w, h) => { rr(g, x, y, w, h, 0.01); g.fillStyle = '#1e140a'; g.fill(); rr(m, x, y, w, h, 0.01); m.fillStyle = 'rgb(190,190,190)'; m.fill(); };
    const k = (x, y, w, h) => { metal(x, y, w, h); };
    sh(0.03, 0.92, 0.96, 0.05); sh(0.64, 0.03, 0.03, 0.9);                       // soft shadow on the wall
    k(0.0, 0.86, 1, 0.06); for (let x = 0.06; x < 1; x += 0.15) rivet(x, 0.89);  // platform
    k(0.0, 0.6, 1, 0.03); for (let x = 0.02; x < 1; x += 0.1) k(x, 0.6, 0.018, 0.27);   // railing
    for (let s = 0; s < 7; s++) k(0.6 + s * 0.05, 0.84 - s * 0.12, 0.1, 0.022);         // stairs
    k(0.6, 0.0, 0.022, 0.87); k(0.975, 0.0, 0.022, 0.87);
  });
  tile(4, () => {                                                                                                          // GLASS tower
    g.fillStyle = vgrad(0, 1, [[0, '#ffffff'], [1, '#e4e8ec']]); g.fillRect(ox, oy, T, T); m.fillStyle = '#fff'; m.fillRect(ox, oy, T, T);
    for (const [x, y] of [[0.05, 0.05], [0.52, 0.05], [0.05, 0.52], [0.52, 0.52]]) { softShadow(x, y, 0.43, 0.43, 0.04, 0.03, 0.3, 0.015); glass(x, y, 0.43, 0.43, 0.04); }
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(X(0.3), Y(0.75), 0.2 * T, 0.07 * T, 0, 0, 7); g.fill();   // cloud reflection
  });
  tile(5, () => {                                                                                                          // OFFICE band
    plasterWall(); softShadow(0, 0.18, 1, 0.58, 0.03, 0.04, 0.35);
    shape(0, 0.16, 1, 0.62, 0.0, frameGrad(0.16, 0.62), 0); glass(0.03, 0.2, 0.455, 0.54); glass(0.515, 0.2, 0.455, 0.54);
  });
  const shop = (brick) => {
    if (brick) brickWall(); else plasterWall();
    shape(0, 0.88, 1, 0.12, 0, vgrad(0.88, 0.12, [[0, '#a9a39a'], [1, '#6f6a63']]), 0);                                 // stone base
    softShadow(0.03, 0.26, 0.94, 0.64, 0.04, 0.05, 0.45);
    shape(0.03, 0.26, 0.94, 0.64, 0.04, vgrad(0.26, 0.64, [[0, '#9a6a44'], [1, '#5e3b22']]), 0);                       // wooden shopfront (fur brown)
    glass(0.07, 0.3, 0.58, 0.46, 0.03);
    g.save(); rr(g, 0.07, 0.3, 0.58, 0.46, 0.03); g.clip();                                                              // warm inside + shelf of fruit
    g.fillStyle = 'rgba(255,214,140,0.55)'; g.fillRect(X(0.07), Y(0.52), 0.58 * T, 0.24 * T);
    g.fillStyle = '#8a5a34'; g.fillRect(X(0.07), Y(0.62), 0.58 * T, 0.02 * T);
    for (let i = 0; i < 7; i++) { g.fillStyle = ['#ffd21f', '#ff6a4d', '#7ccf4a'][i % 3]; g.beginPath(); g.arc(X(0.12 + i * 0.075), Y(0.59), 0.026 * T, 0, 7); g.fill(); }
    g.restore();
    shape(0.07, 0.78, 0.58, 0.08, 0.02, vgrad(0.78, 0.08, [[0, '#7a4e2e'], [1, '#4e3019']]), 0);                         // panel under window
    shape(0.69, 0.3, 0.24, 0.6, 0.03, vgrad(0.3, 0.6, [[0, '#c78a52'], [1, '#8a5530']]), 0);                             // door
    glass(0.72, 0.34, 0.18, 0.22, 0.02);
    shape(0.72, 0.6, 0.18, 0.26, 0.02, vgrad(0.6, 0.26, [[0, '#b87a46'], [1, '#7e4b28']]), 0);
    g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(X(0.875), Y(0.66), 0.018 * T, 0, 7); g.fill();
    softShadow(0, 0.04, 1, 0.17, 0.02, 0.03, 0.4);
    shape(0, 0.04, 1, 0.17, 0.02, vgrad(0.04, 0.17, [[0, '#ffffff'], [1, '#d8d2c8']]), 0.6);                             // sign band (pale building color)
  };
  tile(6, () => shop(false)); tile(7, () => shop(true));
  tile(8, () => {                                                                                                          // LOBBY doors
    plasterWall(); softShadow(0.04, 0.06, 0.92, 0.94, 0.05, 0.05, 0.4);
    shape(0.04, 0.06, 0.92, 0.94, 0.05, frameGrad(0.06, 0.94), 0); glass(0.09, 0.11, 0.39, 0.85); glass(0.52, 0.11, 0.39, 0.85);
    metal(0.43, 0.45, 0.03, 0.14, 0.01); metal(0.54, 0.45, 0.03, 0.14, 0.01);
  });
  return toTexture(g, m, W, W);
}

export function billboardAtlas() {
  const W = 1024, H = 1024, cw = 512, ch = 256;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const designs = [
    ['#ffe14d', '#3a2a10', 'GO BANANAS!', banana], ['#7fd6ff', '#0f3550', 'SMOOTHIES', cup],
    ['#ff8fb1', '#4a0f25', 'SWING CITY', vine], ['#9be36b', '#1f4010', 'JUNGLE FM 99', radio],
    ['#ffb04a', '#40200a', 'COCO COOL', coconut], ['#c7a3ff', '#2a1050', 'TIRE SWING CLUB', tire],
    ['#ff6b5e', '#ffffff', 'HOT DOGS', hotdog], ['#5fe0c0', '#0b3a30', 'ICE CREAM', icecream],
  ];
  designs.forEach(([bg, fg, text, icon], i) => {
    const x = (i % 2) * cw, y = Math.floor(i / 2) * ch;
    g.fillStyle = bg; g.fillRect(x, y, cw, ch);
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x, y, cw, ch * 0.18);
    g.strokeStyle = '#ffffff'; g.lineWidth = 12; g.strokeRect(x + 10, y + 10, cw - 20, ch - 20);
    icon(g, x + 110, y + ch / 2);
    g.fillStyle = fg; g.font = `900 ${text.length > 11 ? 40 : 52}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, x + 340, y + ch / 2);
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;

  function banana(g, x, y) {
    for (const [dx, rot] of [[-22, -0.5], [0, -0.2], [22, 0.15]]) {
      g.save(); g.translate(x + dx, y); g.rotate(rot);
      g.fillStyle = '#ffd21f'; g.strokeStyle = '#8a5a10'; g.lineWidth = 6;
      g.beginPath(); g.arc(0, -40, 70, 0.35 * Math.PI, 0.75 * Math.PI); g.arc(0, -70, 70, 0.72 * Math.PI, 0.38 * Math.PI, true); g.closePath(); g.fill(); g.stroke();
      g.restore();
    }
  }
  function cup(g, x, y) {
    g.fillStyle = '#ff6fa0'; g.beginPath(); g.moveTo(x - 40, y - 50); g.lineTo(x + 40, y - 50); g.lineTo(x + 28, y + 70); g.lineTo(x - 28, y + 70); g.fill();
    g.fillStyle = '#fff'; g.fillRect(x - 46, y - 62, 92, 16); g.fillStyle = '#3ac'; g.fillRect(x + 8, y - 100, 8, 44);
  }
  function vine(g, x, y) {
    g.strokeStyle = '#2f8f2f'; g.lineWidth = 10; g.beginPath(); g.moveTo(x - 70, y - 80); g.quadraticCurveTo(x, y + 60, x + 70, y - 80); g.stroke();
    g.fillStyle = '#4fbf3f'; for (let t = 0.1; t < 1; t += 0.2) { g.beginPath(); g.ellipse(x - 70 + 140 * t, y - 80 + 140 * 4 * t * (1 - t) * 0.5 + 10, 16, 9, t * 3, 0, 7); g.fill(); }
    g.fillStyle = '#6b4a2a'; g.beginPath(); g.arc(x, y + 20, 26, 0, 7); g.fill(); g.fillStyle = '#e8c49a'; g.beginPath(); g.arc(x, y + 26, 15, 0, 7); g.fill();
  }
  function radio(g, x, y) {
    g.fillStyle = '#2f3a44'; g.fillRect(x - 70, y - 40, 140, 90); g.fillStyle = '#ffe14d'; g.beginPath(); g.arc(x - 30, y + 5, 26, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.fillRect(x + 15, y - 20, 40, 12); g.strokeStyle = '#2f3a44'; g.lineWidth = 6; g.beginPath(); g.moveTo(x + 40, y - 40); g.lineTo(x + 70, y - 90); g.stroke();
  }
  function coconut(g, x, y) {
    g.fillStyle = '#7a4a24'; g.beginPath(); g.arc(x, y + 10, 60, 0, 7); g.fill(); g.fillStyle = '#fff8e8'; g.beginPath(); g.ellipse(x, y - 20, 44, 16, 0, 0, 7); g.fill();
    g.fillStyle = '#ff6fa0'; g.fillRect(x + 10, y - 90, 8, 70);
  }
  function tire(g, x, y) {
    g.strokeStyle = '#8a6a3c'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y - 110); g.lineTo(x, y - 40); g.stroke();
    g.fillStyle = '#23272e'; g.beginPath(); g.arc(x, y + 10, 55, 0, 7); g.fill(); g.fillStyle = '#c7a3ff'; g.beginPath(); g.arc(x, y + 10, 26, 0, 7); g.fill();
  }
  function hotdog(g, x, y) {
    g.fillStyle = '#e8b060'; g.beginPath(); g.ellipse(x, y + 10, 80, 30, 0, 0, 7); g.fill();
    g.fillStyle = '#c0442f'; g.beginPath(); g.ellipse(x, y, 88, 16, 0, 0, 7); g.fill();
    g.strokeStyle = '#ffd21f'; g.lineWidth = 6; g.beginPath(); for (let i = -70; i <= 70; i += 14) g.lineTo(x + i, y + (i % 28 ? -6 : 6)); g.stroke();
  }
  function icecream(g, x, y) {
    g.fillStyle = '#e8b060'; g.beginPath(); g.moveTo(x - 36, y); g.lineTo(x + 36, y); g.lineTo(x, y + 90); g.fill();
    for (const [dy, c] of [[-10, '#ff8fb1'], [-50, '#fff3c4'], [-88, '#7fd6ff']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y + dy, 36, 0, 7); g.fill(); }
  }
}

export function awningTexture() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 32;
  const g = cv.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#d9d9d9'; g.fillRect(i * 16, 0, 16, 32); }
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 26, 128, 6);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

// ---------------------------------------------------------------------------------------------
// Sign atlas (shop signs, vertical HOTEL/OPEN, STOP, crossing, BUS, graffiti, posters).
// Transparent background: the sign material cuts out empty pixels (alphaTest), so a STOP sign is
// an octagon and graffiti sits on the wall like paint. SIGNS[name] = [u, v, w, h] in the atlas.
export const SIGNS = {};
let _signTex = null;
export function signAtlas() {
  if (_signTex) return _signTex;
  const S = 128, W = 1024;   // 8 × 8 squares of 128 px
  const cv = document.createElement('canvas'); cv.width = cv.height = W;
  const g = cv.getContext('2d');
  let col = 0, row = 0;
  const place = (name, cw, ch, draw) => {   // simple row packer
    if (col + cw > 8) { col = 0; row += ch > 1 ? 1 : 1; }
    while (taken(col, row, cw, ch)) { col++; if (col + cw > 8) { col = 0; row++; } }
    mark(col, row, cw, ch);
    const x = col * S, y = row * S, w = cw * S, h = ch * S;
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(w, h); g.restore();
    SIGNS[name] = [x / W, 1 - (y + h) / W, w / W, h / W];
    col += cw;
  };
  const used = new Set();
  const taken = (c0, r0, cw, ch) => { for (let i = 0; i < cw; i++) for (let j = 0; j < ch; j++) if (used.has((c0 + i) + ',' + (r0 + j))) return true; return false; };
  const mark = (c0, r0, cw, ch) => { for (let i = 0; i < cw; i++) for (let j = 0; j < ch; j++) used.add((c0 + i) + ',' + (r0 + j)); };
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const grad = (y0, y1, a, b) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
  const text = (t, x, y, size, fill, stroke, font = 'system-ui, sans-serif') => {
    g.font = `900 ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (stroke) { g.lineWidth = size * 0.16; g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(t, x, y); }
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillText(t, x + size * 0.04, y + size * 0.06);
    g.fillStyle = fill; g.fillText(t, x, y);
  };
  const board = (w, h, top, bot, rim) => {
    rr(4, 4, w - 8, h - 8, 18); g.fillStyle = rim; g.fill();
    rr(12, 12, w - 24, h - 24, 12); g.fillStyle = grad(12, h - 12, top, bot); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.25)'; rr(16, 14, w - 32, (h - 28) * 0.38, 10); g.fill();
  };
  const shops = [
    ['SHOP', '#ff5a4e', '#c8302a', '#fff4e0', '#ffffff'], ['CAFE', '#9a6a44', '#5e3b22', '#ffe2b8', '#fff3dc'],
    ['PIZZA', '#3aa65a', '#1f6b35', '#fff4e0', '#ff5a4e'], ['BAKERY', '#ff9ecb', '#d9608f', '#ffffff', '#ffffff'],
    ['BANANAS', '#ffd21f', '#e0a800', '#6b4a10', '#5a3a08'], ['TOYS', '#8a5ad8', '#5a34a0', '#ffe14d', '#ffe14d'],
    ['BOOKS', '#2f8fd8', '#1b5c99', '#ffffff', '#ffffff'], ['DONUTS', '#ff7fb1', '#c94a7e', '#fff4e0', '#fff3c4'],
    ['SURF', '#25c0c0', '#147f86', '#fff4e0', '#ffffff'], ['ARCADE', '#3b2a6b', '#1d1238', '#ff5ad1', '#7ff0ff'],
    ['FLOWERS', '#7acb4a', '#3f8a2e', '#ffffff', '#ffffff'], ['GYM', '#f39a3c', '#c0641a', '#2a2a2e', '#2a2a2e'],
  ];
  for (const [name, top, bot, rim, fg] of shops) place(name, 2, 1, (w, h) => { board(w, h, top, bot, rim); text(name, w / 2, h / 2 + 2, name.length > 6 ? 54 : 70, fg, 'rgba(0,0,0,0.35)'); });
  for (const [name, top, bot] of [['HOTEL', '#ff5a8a', '#c02f5e'], ['OPEN', '#2f8fd8', '#1b5c99']]) place(name, 2, 1, (w, h) => {
    board(w, h, top, bot, '#fff4e0');
    const n = name.length, step = (w - 50) / n;
    for (let i = 0; i < n; i++) {   // letters turned a quarter, so they stand upright when the board is hung vertically
      g.save(); g.translate(w - 25 - step * (i + 0.5), h / 2); g.rotate(Math.PI / 2); text(name[i], 0, 2, 66, '#ffffff', 'rgba(0,0,0,0.3)'); g.restore();
    }
  });
  const octagon = (cx, cy, r) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); };
  place('STOP', 1, 1, (w) => {
    octagon(w / 2, w / 2, w / 2 - 2); g.fillStyle = '#ffffff'; g.fill();
    octagon(w / 2, w / 2, w / 2 - 9); g.fillStyle = grad(0, w, '#ff4b3e', '#c41f17'); g.fill();
    text('STOP', w / 2, w / 2 + 2, 36, '#ffffff');
  });
  place('STOP_BACK', 1, 1, (w) => { octagon(w / 2, w / 2, w / 2 - 2); g.fillStyle = grad(0, w, '#c9cfd6', '#8f969e'); g.fill(); });
  place('WALK', 1, 1, (w) => {
    rr(4, 4, w - 8, w - 8, 14); g.fillStyle = '#ffffff'; g.fill();
    rr(10, 10, w - 20, w - 20, 10); g.fillStyle = grad(10, w - 10, '#3a8ff0', '#1d5fb8'); g.fill();
    g.beginPath(); g.moveTo(w / 2, 22); g.lineTo(w - 22, w - 24); g.lineTo(22, w - 24); g.closePath(); g.fillStyle = '#ffffff'; g.fill();
    g.fillStyle = '#1b2433'; g.beginPath(); g.arc(w / 2 + 2, 52, 7, 0, 7); g.fill();
    g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = '#1b2433'; g.beginPath();
    g.moveTo(w / 2, 62); g.lineTo(w / 2 - 4, 82); g.lineTo(w / 2 - 14, 98); g.moveTo(w / 2 - 4, 82); g.lineTo(w / 2 + 10, 97);
    g.moveTo(w / 2 - 12, 74); g.lineTo(w / 2 + 12, 70); g.stroke();
  });
  place('BUS', 1, 1, (w) => {
    g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 3, 0, 7); g.fillStyle = '#ffffff'; g.fill();
    g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 10, 0, 7); g.fillStyle = grad(0, w, '#3aa65a', '#1f6b35'); g.fill();
    text('BUS', w / 2, w / 2 + 2, 38, '#ffffff');
  });
  const graffiti = [['G_JUNGLE', 'JUNGLE', '#ff5ad1', '#7ff0ff'], ['G_SWING', 'SWING!', '#ffd21f', '#ff5a4e'], ['G_MONKEY', 'MONKEY', '#7ff07a', '#2f8fd8'], ['G_WOW', 'WOW!', '#ff8a3c', '#8a5ad8']];
  for (const [name, t, fill, edge] of graffiti) place(name, 2, 1, (w, h) => {
    for (let i = 0; i < 9; i++) { g.fillStyle = `hsla(${(i * 47) % 360},90%,60%,0.85)`; g.beginPath(); g.arc(30 + Math.random() * (w - 60), 25 + Math.random() * (h - 50), 6 + Math.random() * 10, 0, 7); g.fill(); }
    g.save(); g.translate(w / 2, h / 2); g.rotate(-0.08); g.scale(1, 1.25);
    g.font = '900 64px "Comic Sans MS", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 18; g.strokeStyle = '#1b1b24'; g.strokeText(t, 0, 0);
    g.lineWidth = 9; g.strokeStyle = edge; g.strokeText(t, 0, 0);
    g.fillStyle = grad(-30, 30, '#ffffff', fill); g.fillText(t, 0, 0);
    g.restore();
  });
  place('P_DREAM', 1, 2, (w, h) => {
    rr(3, 3, w - 6, h - 6, 8); g.fillStyle = grad(0, h, '#5a2fd0', '#c43fd8'); g.fill();
    for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1.5 + Math.random() * 2, 0, 7); g.fill(); }
    text('DREAM', w / 2, h * 0.38, 28, '#ffffff', '#2a1050'); text('BIG', w / 2, h * 0.56, 40, '#ffe14d', '#2a1050');
  });
  place('P_SWING', 1, 2, (w, h) => {
    rr(3, 3, w - 6, h - 6, 8); g.fillStyle = grad(0, h, '#7fd6ff', '#2f8fd8'); g.fill();
    g.strokeStyle = '#2f8f2f'; g.lineWidth = 6; g.beginPath(); g.moveTo(10, 30); g.quadraticCurveTo(w / 2, 120, w - 10, 30); g.stroke();
    g.fillStyle = '#7a4a24'; g.beginPath(); g.arc(w / 2, 120, 22, 0, 7); g.fill(); g.fillStyle = '#f0b89a'; g.beginPath(); g.arc(w / 2, 126, 13, 0, 7); g.fill();
    g.fillStyle = '#e8332e'; g.fillRect(w / 2 - 20, 110, 40, 8);
    text('SWING', w / 2, h * 0.72, 30, '#ffffff', '#0f3550'); text('CITY', w / 2, h * 0.86, 30, '#ffe14d', '#0f3550');
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  _signTex = tex;
  return tex;
}
