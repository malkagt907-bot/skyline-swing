// Sky dome: soft blue gradient, sun glow, painted cumulus clouds that drift slowly. One draw call, one texture read.
import { rng } from '../../layout.js';
const W = 4096, H = 640, PD = W / 360;                        // clouds live in 0..56 degrees above the horizon
const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Paint the cloud band: R = coverage, G = light on the cloud. */
export function paintClouds() {
  const out = new Uint8Array(W * H * 2), r = rng(2024);
  const nT = Array.from({ length: 64 * 64 }, () => r() * 2 - 1), ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (a, b) => nT[((b & 63) << 6) | (a & 63)]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
  const LX = -0.42, LY = 0.72, LZ = 0.55;
  const cloud = (az, el, wd, ht) => {                         // degrees: centre azimuth, base elevation, width, height
    const k = 1 / Math.cos(((el + ht * 0.4) * Math.PI) / 180), w = wd * PD, h = ht * PD, S = [], lobes = 2 + Math.floor(r() * 2), L = Array.from({ length: lobes }, (_, i) => [(i + 0.5) / lobes - 0.5 + (r() - 0.5) * 0.15, 0.55 + r() * 0.45]); L[Math.floor(r() * lobes)][1] = 1;
    const env = (t) => { let e = 0; for (const [c, a] of L) e = Math.max(e, a * Math.exp(-Math.pow((t - c) * lobes * 1.25, 2))); return Math.max(e, 0.16) * Math.sqrt(Math.max(0, 1 - 4 * t * t)); };
    const n = Math.round(9 + wd * 0.5);
    for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n - 0.5) * 0.94 + (r() - 0.5) * 0.03, e = env(t), R = h * (0.10 + 0.22 * e); S.push([t * w, R * 0.75 + r() * h * 0.05, r() * h * 0.2, R]); for (let y = R * 1.4; y < e * h * 0.82; y += R * 0.8) S.push([t * w + (r() - 0.5) * R, y, (r() - 0.3) * h * 0.25, R * (1.05 - (0.4 * y) / h)]); }
    const big = S.length; for (let i = 0; i < big; i++) { const [x, y, z, R] = S[i]; for (let q = 0; q < 5; q++) { const a = -0.25 + r() * 3.64, f = r() * 0.9, s = R * (0.24 + r() * 0.24); S.push([x + Math.cos(a) * R * 0.86 * Math.cos(f * 0.6), y + Math.sin(a) * R * 0.86 * Math.cos(f * 0.6), z + Math.sin(f) * R * 0.75, s]); } }
    const bw = Math.ceil(w * 1.3), bh = Math.ceil(h * 1.45), ox = bw / 2, oy = h * 0.16, sum = new Float32Array(bw * bh), nx = new Float32Array(bw * bh), ny = new Float32Array(bw * bh), al = new Float32Array(bw * bh), K = 9 / h;
    const wx = new Float32Array(bw * bh), wy = new Float32Array(bw * bh), F = 9 / h; for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const i = y * bw + x; wx[i] = (ns(x * F + az, y * F) * 0.028 + ns(x * F * 2.7, y * F * 2.7 + az) * 0.014) * h; wy[i] = (ns(x * F + 31, y * F + az) * 0.028 + ns(x * F * 2.7 + 9, y * F * 2.7) * 0.014) * h; }
    for (const [X, Y, Z, R] of S) { const x0 = Math.max(0, Math.floor(ox + X - R * 1.25)), x1 = Math.min(bw - 1, Math.ceil(ox + X + R * 1.25)), y0 = Math.max(0, Math.floor(oy + Y - R * 1.25)), y1 = Math.min(bh - 1, Math.ceil(oy + Y + R * 1.25)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * bw + x, dx = (x - ox - X + wx[i]) / R, dy = (y - oy - Y + wy[i]) / R, q = dx * dx + dy * dy; if (q >= 1) continue; const nz = Math.sqrt(1 - q), e = Math.exp((Z + nz * R) * K), a = ss(0, 0.5, nz); sum[i] += e * a; nx[i] += dx * e * a; ny[i] += dy * e * a; if (a > al[i]) al[i] = a; } }
    const cx = (((az * PD) % W) + W) % W, cy = el * PD, pw = Math.ceil(bw * k);
    for (let y = 0; y < bh; y++) { const Y = Math.round(cy + y - oy); if (Y < 0 || Y >= H) continue; for (let x = 0; x < pw; x++) { const sx = Math.min(bw - 1, Math.floor(x / k)), i = y * bw + sx; if (al[i] < 0.004) continue; const g = (y - oy) / h, s = sum[i] + 1e-6, X = nx[i] / s, Yn = ny[i] / s, Zn = Math.sqrt(Math.max(0, 1 - X * X - Yn * Yn)), ndl = X * LX + Yn * LY + Zn * LZ;
      const soft = ns(x * F * 1.3 + 5, y * F * 1.3) * 0.12, A = al[i] * ss(-0.13, 0.15, g + soft), light = Math.max(0, Math.min(1, (0.16 + 0.80 * ndl) * (0.50 + 0.42 * ss(-0.05, 0.62, g + soft)) + 0.10 * ss(0.3, 0.95, g))), o = (Y * W + ((Math.round(cx + x - pw / 2) + W) % W)) * 2, a0 = out[o] / 255, a1 = A + a0 * (1 - A); if (a1 <= 0) continue; out[o + 1] = 255 * ((light * A + (out[o + 1] / 255) * a0 * (1 - A)) / a1); out[o] = 255 * a1; } }
  };
  // big friendly clouds all round (far ones first), small puffs between them
  for (let i = 0; i < 15; i++) cloud(i * 24 + r() * 14, 2.5 + r() * 2.5, 9 + r() * 10, 3 + r() * 2.5);
  for (let i = 0; i < 9; i++) cloud(i * 40 + 8 + r() * 18, 7 + r() * 8, 19 + r() * 12, 9 + r() * 5.5);
  for (let i = 0; i < 10; i++) cloud(i * 36 + 24 + r() * 14, 23 + r() * 14, 7 + r() * 9, 3.4 + r() * 2.6);
  return out;
}

export function sky(THREE, group, view) {
  const t = new THREE.DataTexture(paintClouds(), W, H, THREE.RGFormat); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  const pos = [], uv = [], idx = [], C = 64, E = [-90, -25, -4, 0, 5, 10, 16, 23, 31, 40, 50, 62, 76, 90];
  for (const e of E) for (let i = 0; i <= C; i++) { const a = (i / C) * Math.PI * 2, q = (e * Math.PI) / 180; pos.push(Math.cos(q) * Math.cos(a), Math.sin(q), Math.cos(q) * Math.sin(a)); uv.push(i / C, (e * PD) / H); }
  for (let k = 0; k + 1 < E.length; k++) for (let i = 0; i < C; i++) { const a = k * (C + 1) + i, b = a + C + 1; idx.push(a, a + 1, b + 1, a, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, depthWrite: false, uniforms: { map: { value: t }, time: view.material.uniforms.time, sunDir: view.material.uniforms.sunDir, fogColor: view.material.uniforms.fogColor },
    vertexShader: /* glsl */`out vec3 vD; out vec2 vT; void main() { vD = position; vT = uv; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position * 10.0, 1.0); gl_Position = vec4(p.xy, p.w * 0.999999, p.w); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D map; uniform float time; uniform vec3 sunDir; uniform vec3 fogColor; in vec3 vD; in vec2 vT; layout(location = 0) out vec4 outColor;
      void main() {
        vec3 d = normalize(vD); float h = d.y, s = max(dot(d, sunDir), 0.0);
        vec3 c = mix(fogColor, vec3(0.20, 0.53, 0.86), smoothstep(0.0, 0.34, h)); c = mix(c, vec3(0.065, 0.30, 0.72), smoothstep(0.2, 0.95, h));
        c += vec3(1.0, 0.80, 0.50) * (pow(s, 6.0) * 0.10 + pow(s, 40.0) * 0.22 + smoothstep(0.9975, 0.9992, s) * 0.8);
        vec2 k = texture(map, vec2(vT.x + time * 0.00006, vT.y)).rg;
        vec3 cl = mix(vec3(0.44, 0.60, 0.80), vec3(0.80, 0.88, 0.95), smoothstep(0.12, 0.5, k.g)); cl = mix(cl, vec3(1.0, 0.985, 0.95), smoothstep(0.45, 0.82, k.g)); cl += vec3(1.0, 0.8, 0.5) * pow(s, 8.0) * 0.12;
        cl = mix(fogColor, cl, smoothstep(-0.02, 0.22, h) * 0.6 + 0.4);
        c = mix(c, cl, k.r * step(0.0, vT.y) * step(vT.y, 0.995) * smoothstep(0.0, 0.05, h));
        c = mix(vec3(0.20, 0.56, 0.74), c, smoothstep(-0.004, 0.006, h));
        outColor = linearToOutputTexel(vec4(c, 1.0));
      }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 1; group.add(o);
}
