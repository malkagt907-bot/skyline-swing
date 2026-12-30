// Ocean, shore wash and waterfall (own shaders). 4 draw calls: sea, wash strip, fall + stream, splash.
import { rng, onOutline, ANCHOR } from '../../layout.js';
import { SHORE_GLSL, PER, beachPoint, profileY, isletR, isletProfile, sEast } from './shape.js';
import { FALL } from './cliffs.js';

// one small tiling noise picture: R soft blotches, G rounded wave web, B fine lace, A streaks along v
export function noiseTex(THREE) {
  const N = 256, d = new Uint8Array(N * N * 4), r = rng(41), tab = (n) => Array.from({ length: n * n }, () => r());
  const val = (T, n, m = n) => (x, y) => { const X = x * n, Y = y * m, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (a, b) => T[(b % m) * n + (a % n)]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
  const v4 = val(tab(4), 4), v9 = val(tab(9), 9), v20 = val(tab(20), 20), st = val(tab(32), 32, 3), st2 = val(tab(64), 64, 4);
  const web = (n) => { const P = Array.from({ length: n * n }, () => [r(), r()]); return (x, y) => { let a = 9, b = 9; const X = x * n, Y = y * n, i = Math.floor(X), j = Math.floor(Y); for (let q = -1; q < 2; q++) for (let k = -1; k < 2; k++) { const p = P[((j + q + n) % n) * n + ((i + k + n) % n)], e = Math.hypot(i + k + p[0] - X, j + q + p[1] - Y); if (e < a) { b = a; a = e; } else if (e < b) b = e; } return b - a; }; };
  const w7 = web(7), w15 = web(15);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, i = (y * N + x) * 4, wx = u + 0.02 * Math.sin(v * 12.566), wy = v + 0.02 * Math.sin(u * 12.566); d[i] = 255 * (0.5 * v4(u, v) + 0.32 * v9(u, v) + 0.18 * v20(u, v)); d[i + 1] = 255 * Math.max(0, 1 - w7((wx + 1) % 1, (wy + 1) % 1) * 2.1); d[i + 2] = 255 * Math.max(0, 1 - w15((wx + 1) % 1, (wy + 1) % 1) * 2.2); d[i + 3] = 255 * (0.6 * st(u, v) + 0.4 * st2(u, v)); }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export function sea(THREE, group, view) {
  const nz = noiseTex(THREE), A = ANCHOR.airfield, U = { ...view.material.uniforms, nz: { value: nz }, far: { value: 2700 } };      // shares time, shade, sun and fog values with the land
  const VERT = /* glsl */`out vec3 vP; out vec2 vT; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vT = uv; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const HEAD = /* glsl */`uniform sampler2D nz; uniform float time; uniform float far; in vec3 vP; in vec2 vT; layout(location = 0) out vec4 outColor; ${view.lightGLSL} ${SHORE_GLSL}`;
  const mat = (fragmentShader, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, vertexShader: VERT, fragmentShader: HEAD + fragmentShader, ...o });
  const geo = (pos, uv, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); return g; };
  const add = (g, m, order = 0) => { const o = new THREE.Mesh(g, m); o.matrixAutoUpdate = false; o.renderOrder = order; group.add(o); return o; };

  // ---- ocean: rings that start under the sand, so nothing is painted below the island
  { const D = [38, 70, 160, 420, 1100, 3000], n = 72, pos = [], uv = [], idx = []; for (const d of D) for (let i = 0; i <= n; i++) { const p = onOutline(d, (i / n) * (1240 + 2 * Math.PI * (160 + d))); pos.push(p.x, -2, p.z); uv.push(0, 0); }
    for (let k = 0; k + 1 < D.length; k++) for (let i = 0; i < n; i++) { const a = k * (n + 1) + i, b = a + n + 1; idx.push(a, b, b + 1, a, b + 1, a + 1); }
    add(geo(pos, uv, idx), mat(/* glsl */`
      float box(vec2 p, vec2 c, vec2 h) { vec2 q = abs(p - c) - h; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
      void main() {
        vec2 p = vP.xz; float dist = distance(vP, cameraPosition);
        float dm = shoreMain(p), di = shoreIslet(p), dp = box(p, vec2(${A.x}.0, ${A.z}.0), vec2(${A.w / 2}.0, ${A.d / 2}.0)), dc = length((p - vec2(497.0, 0.0)) / vec2(1.0, 2.3)) - 21.5;
        vec4 n1 = texture(nz, p / 310.0 + time * vec2(0.0006, 0.0004));
        vec4 n2 = texture(nz, p / 46.0 + time * vec2(0.010, 0.006));
        vec4 n3 = texture(nz, p.yx / 19.0 + time * vec2(-0.012, 0.015));
        float d = max(0.0, min(min(dm, di * 1.5), min(dp * 1.15 + 9.0, dc * 1.2 + 6.0)));
        d = max(0.0, d + (n1.r - 0.5) * min(d * 1.5, 70.0));
        vec3 c = mix(vec3(0.34, 0.74, 0.68), vec3(0.10, 0.58, 0.64), smoothstep(0.0, 13.0, d));
        c = mix(c, vec3(0.018, 0.44, 0.60), smoothstep(24.0, 58.0, d));
        c = mix(c, vec3(0.010, 0.33, 0.535), smoothstep(80.0, 300.0, d));
        c = mix(c, vec3(0.010, 0.235, 0.46), smoothstep(350.0, 1300.0, d));
        float reef = smoothstep(0.56, 0.68, n1.r * 0.8 + n2.r * 0.2 + 0.05) * smoothstep(12.0, 30.0, d) * (1.0 - smoothstep(90.0, 190.0, d));
        c = mix(c, vec3(0.06, 0.29, 0.31) * (0.85 + 0.5 * n2.r), reef * 0.6);
        float web = n2.g * 0.6 + n3.g * 0.4, near = 1.0 - smoothstep(60.0, 420.0, dist);
        c *= 0.94 + 0.16 * n2.r;
        // small waves: light nets in the shallows, sky on the far water, sun glitter
        vec2 e = vec2(0.45, 0.0); float h0 = n3.r + n2.r * 1.6;
        vec2 sl = vec2(texture(nz, (p + e.xy).yx / 19.0 + time * vec2(-0.012, 0.015)).r + texture(nz, (p + e.xy) / 46.0 + time * vec2(0.010, 0.006)).r * 1.6 - h0, texture(nz, (p + e.yx).yx / 19.0 + time * vec2(-0.012, 0.015)).r + texture(nz, (p + e.yx) / 46.0 + time * vec2(0.010, 0.006)).r * 1.6 - h0);
        vec3 V = (cameraPosition - vP) / dist, N = normalize(vec3(-sl.x * 1.7, 1.0, -sl.y * 1.7)); float lit = sunShade(vP, vec3(0.0, 1.0, 0.0)).x;
        float net = texture(nz, p / 9.0 + n2.rg * 0.12 + time * vec2(0.013, -0.009)).g; c += vec3(0.16, 0.20, 0.13) * smoothstep(0.45, 0.95, net) * (1.0 - smoothstep(2.0, 26.0, d)) * (1.0 - smoothstep(40.0, 150.0, dist)) * lit;
        float fr = pow(1.0 - max(dot(N, V), 0.0), 4.0); c = mix(c, vec3(0.36, 0.68, 0.86), fr * 0.42 * (1.0 - smoothstep(500.0, 1500.0, dist)));
        float swell = sin(dot(p, vec2(0.060, 0.034)) + n1.r * 9.0 + time * 0.55); c *= 1.0 + 0.045 * swell * smoothstep(10.0, 60.0, d);
        c += vec3(0.07, 0.13, 0.125) * smoothstep(0.36, 1.0, web) * mix(0.35, 1.0, near);
        float gl = pow(max(dot(reflect(-V, N), sunDir), 0.0), 90.0); c += vec3(1.0, 0.93, 0.74) * smoothstep(0.25, 0.75, gl) * (0.35 + 0.65 * smoothstep(0.35, 0.8, n3.b)) * 0.75 * lit * (1.0 - smoothstep(500.0, 1400.0, dist));
        // foam: rolling lines that run in to the beach, and a lapping edge on hard shores
        float db = min(dm, di), ph = db / 8.5 + time * 0.10 + n1.r * 1.6, f = fract(ph), line = smoothstep(0.80, 0.93, f) * (1.0 - smoothstep(0.95, 1.0, f));
        float brk = smoothstep(0.34, 0.62, texture(nz, p / 95.0 + vec2(floor(ph) * 0.37, time * 0.004)).r);
        float foam = line * brk * (1.0 - smoothstep(10.0, 30.0, db)) * step(0.5, db) * (0.55 + 0.6 * n3.b);
        foam = max(foam, 1.0 - smoothstep(0.5, 2.4 + 1.6 * n3.b, db + 0.5 * sin(time * 0.7 + p.x * 0.1 + p.y * 0.13)));
        float dh = min(dp, dc); foam = max(foam, (1.0 - smoothstep(0.3, 1.1 + 1.6 * n3.b, dh + 0.35 * sin(time * 0.9 + p.x * 0.17 + p.y * 0.11))) * 0.85);
        vec2 q = p - vec2(512.5, 0.0); float pool = length(q / vec2(1.0, 1.25)), rp = fract(pool / 3.4 - time * 0.45);
        foam = max(foam, (1.0 - smoothstep(3.0, 6.5 + n3.b * 3.0, pool)) * 0.95); foam = max(foam, smoothstep(0.7, 0.9, rp) * (1.0 - smoothstep(6.0, 16.0, pool)) * (0.35 + 0.65 * n3.b));
        c = mix(c, vec3(0.90, 0.97, 0.97), clamp(foam, 0.0, 1.0) * 0.92);
        c *= mix(vec3(0.62, 0.74, 0.84), vec3(1.04), sunShade(vP, vec3(0.0, 1.0, 0.0)).x);
        c = mix(c, fogColor, smoothstep(fogRange.x, fogRange.y, dist) * 0.30);
        c = mix(c, vec3(0.20, 0.56, 0.74), smoothstep(far * 0.35, far * 0.98, dist));
        outColor = linearToOutputTexel(vec4(c, 1.0));
      }`)); }

  // ---- wash: a thin sheet of water and lace foam that slides up and down the sand. uv = metres along, metres past the waterline
  { const pos = [], uv = [], idx = [], Q = [-6.2, -4.6, -3, -1.5, 0, 2.5, 5];
    const strip = (n, at, len) => { const st = pos.length / 3, C = Q.length; for (let i = 0; i <= n; i++) for (const q of Q) { const [x, y, z] = at(i / n, q); pos.push(x, Math.max(y, -2) + 0.035, z); uv.push((i / n) * len, q); } for (let i = 0; i < n; i++) for (let k = 0; k + 1 < C; k++) { const a = st + i * C + k, b = a + C; idx.push(a, a + 1, b + 1, a, b + 1, b); } };
    const from = sEast + 46, len = PER - 92; strip(Math.round(len / 7.5), (t, q) => { const p = beachPoint(from + t * len, 46 + q); return [p.x, profileY(46 + q), p.z]; }, len);
    const I = ANCHOR.islet; strip(40, (t, q) => { const a = -t * 6.28319, R = isletR(24 + q, -a); return [I.x + Math.cos(-a) * R, isletProfile(24 + q), I.z - Math.sin(-a) * R]; }, 152);
    add(geo(pos, uv, idx), mat(/* glsl */`
      void main() {
        float s = vT.x, d = vT.y, k = texture(nz, vec2(s / 210.0, 0.3)).r * 9.0;
        vec4 a = texture(nz, vP.xz / 7.0 + time * vec2(0.01, -0.008)); float big = texture(nz, vP.xz / 23.0).r;
        float w = sin(time * 0.55 + k), front = -2.6 - 2.1 * w + (big - 0.5) * 3.2, e = d - front;
        float film = smoothstep(0.0, 0.25, e), edge = film * (1.0 - smoothstep(0.35, 1.1 + a.b, e)), lace = smoothstep(0.62, 0.9, a.b) * (1.0 - smoothstep(1.0, 5.5, e)) * film;
        float foam = clamp(edge + lace * 0.7, 0.0, 1.0), wet = smoothstep(-5.9, -4.6, d + (big - 0.5) * 1.5) * 0.20;
        vec3 c = mix(vec3(0.42, 0.76, 0.69), vec3(0.93, 0.98, 0.97), foam);
        float al = max(foam * 0.95, film * mix(0.40, 0.75, smoothstep(-2.5, 0.5, d)));
        c = mix(vec3(0.30, 0.22, 0.13), c, clamp(al / (al + wet * (1.0 - al) + 1e-4), 0.0, 1.0)); al = al + wet * (1.0 - al);
        al *= 1.0 - smoothstep(1.5, 4.8, d);
        c *= mix(vec3(0.62, 0.74, 0.84), vec3(1.0), sunShade(vP + vec3(0.0, 0.1, 0.0), vec3(0.0, 1.0, 0.0)).x);
        outColor = linearToOutputTexel(vec4(islandFog(c, distance(vP, cameraPosition)), al));
      }`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), 2); }

  // ---- stream on the shelf, then the fall. uv.x across (metres), uv.y metres travelled; from the lip on it drops
  { const pos = [], uv = [], idx = [], P = [[488.6, 13.72], [493, 13.7], [498, 13.68], [503, 13.66], [506.2, 13.6], [507.9, 13.25], [509.1, 12.3], [510, 10.6], [510.8, 8], [511.4, 4.6], [511.9, 1], [512.3, -2.1]], C = 8; let t = 0;
    P.forEach(([x, y], i) => { if (i) t += Math.hypot(x - P[i - 1][0], y - P[i - 1][1]); for (let j = 0; j <= C; j++) { const k = (j / C) * 2 - 1, wd = i === 0 ? 2.2 : i < 4 ? 3.9 : FALL.w + Math.max(0, i - 6) * 0.2; pos.push(x + (i > 5 ? (1 - k * k) * 0.9 : 0), y, -k * wd); uv.push(k * wd, t); } });
    for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j < C; j++) { const a = i * (C + 1) + j, b = a + C + 1; idx.push(a, a + 1, b + 1, a, b + 1, b); }
    add(geo(pos, uv, idx), mat(/* glsl */`
      void main() {
        float fall = smoothstep(17.6, 20.0, vT.y), sp = mix(0.07, 0.34, fall), y = vT.y / mix(14.0, 26.0, fall) - time * sp;
        float a = texture(nz, vec2(vT.x / 11.0, y)).a, b = texture(nz, vec2(vT.x / 5.0 + 0.4, y * 1.4 - time * 0.06)).a, g = texture(nz, vP.xz / 6.0 - vec2(time * 0.12, 0.0)).b;
        float s = smoothstep(0.40, 0.66, a * 0.6 + b * 0.4);
        vec3 c = mix(vec3(0.10, 0.55, 0.64), vec3(0.28, 0.74, 0.80), smoothstep(0.25, 0.6, b)); c = mix(c, vec3(0.93, 0.98, 1.0), s * mix(0.0, 0.92, fall));
        c = mix(c, vec3(0.75, 0.93, 0.94), g * 0.35 * (1.0 - fall));
        c = mix(c, vec3(0.95, 0.99, 1.0), max(smoothstep(16.6, 18.4, vT.y) * (1.0 - smoothstep(18.6, 21.0, vT.y)) * 0.75, smoothstep(0.5, -2.0, vP.y) * 0.9));
        c *= mix(0.80, 1.02, smoothstep(0.2, 0.5, b)) * mix(1.0, 0.95, fall);
        outColor = linearToOutputTexel(vec4(islandFog(c, distance(vP, cameraPosition)), 1.0));
      }`, { side: THREE.DoubleSide })); }

  // ---- splash: soft white puffs that swell and sink at the foot of the fall
  { const g = new THREE.IcosahedronGeometry(1, 2), n = 18, m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, vertexShader: /* glsl */`uniform float time; out vec3 vP; out vec3 vN; void main() { float s = instanceMatrix[3][2] * 7.3 + instanceMatrix[3][0] * 3.1, a = fract(time * 0.55 + fract(s)); mat4 M = instanceMatrix; float k = sin(a * 3.1416); vec4 w = M * vec4(position * (0.25 + 0.75 * k), 1.0); w.y += a * 1.5 - 0.5; vP = w.xyz; vN = normalize(position); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`in vec3 vP; in vec3 vN; layout(location = 0) out vec4 outColor; ${view.lightGLSL} void main() { vec3 c = mix(vec3(0.62, 0.85, 0.92), vec3(0.97, 1.0, 1.0), smoothstep(-0.5, 0.7, vN.y + dot(vN, sunDir) * 0.3)); outColor = linearToOutputTexel(vec4(islandFog(c, distance(vP, cameraPosition)), 1.0)); }` }), n), r = rng(5), M = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { const s = 0.55 + r() * 0.75, z = (r() * 2 - 1) * 4.4; M.makeScale(s, s * 0.85, s); M.setPosition(512.4 + r() * 1.8, -1.9, z); m.setMatrixAt(i, M); } m.frustumCulled = false; group.add(m); }
  view.onFrame((t, dt, cam) => { U.far.value = Math.min(2700, (cam.far || 3000) * 0.9); });
}
