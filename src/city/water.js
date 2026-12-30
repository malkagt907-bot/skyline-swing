// All water: the sea with its shallows, the park lakes and the waterfall. One small picture holds "how far is the shore", so the shader stays cheap.
import * as L from './layout.js';
import * as P from './parkPlan.js';
import * as Q from './harborPlan.js';
import { noiseTex } from '../island/mods/coast/sea.js';
const N = 384, NZ = 640, A = 1600, AZ = 2 * L.LONG.half + 600, CZ = L.LONG.z;                                             // picture of the shore: A metres wide
/** Metres to land, wall or sand (0 on land). */
export const shoreD = (x, z) => { return Math.min(Math.max(0, L.edge(x, z)), sandD(x, z)); };
/** Metres to the sand of the west beach (0 on it). */
const sandD = (x, z) => (x > L.BEACH.x + 1 || x < L.BEACH.x - 200 ? 255 : Math.max(0, Q.beachEdge(x, z)));
export function build(w) {
  w.custom((THREE, group, view) => {
    const d = new Uint8Array(N * NZ * 4); for (let j = 0; j < NZ; j++) for (let i = 0; i < N; i++) { const x = ((i + 0.5) / N - 0.5) * A, z = ((j + 0.5) / NZ - 0.5) * AZ + CZ, k = (j * N + i) * 4, s = shoreD(x, z), b = sandD(x, z); d[k] = Math.min(255, s * 6); d[k + 1] = Math.min(255, s); d[k + 2] = Math.min(255, b * 4); d[k + 3] = 255; }
    const map = new THREE.DataTexture(d, N, NZ); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
    const nz = noiseTex(THREE), U = { ...view.material.uniforms, nz: { value: nz }, shore: { value: map }, lake: { value: 0 } };
    const VERT = /* glsl */`out vec3 vP; out vec2 vT; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vT = uv; gl_Position = projectionMatrix * viewMatrix * w; }`;
    const HEAD = /* glsl */`uniform sampler2D nz; uniform sampler2D shore; uniform float time; in vec3 vP; in vec2 vT; layout(location = 0) out vec4 outColor; ${view.lightGLSL}
      /** Ripples, glints and the sky on the water. d = metres to the shore. */
      vec3 surface(vec3 c, vec2 p, float d, float dist, float lit) {
        vec4 n2 = texture(nz, p / 46.0 + time * vec2(0.010, 0.006)), n3 = texture(nz, p.yx / 19.0 + time * vec2(-0.012, 0.015));
        float near = 1.0 - smoothstep(60.0, 420.0, dist); vec3 V = (cameraPosition - vP) / dist, N = normalize(vec3((n3.r - 0.5) * 0.30 + (n2.r - 0.5) * 0.20, 1.0, (n3.b - 0.5) * 0.30 + (n2.g - 0.5) * 0.2));
        c *= 0.94 + 0.16 * n2.r; float net = texture(nz, p / 9.0 + n2.rg * 0.12 + time * vec2(0.013, -0.009)).g; c += vec3(0.16, 0.20, 0.13) * smoothstep(0.45, 0.95, net) * (1.0 - smoothstep(2.0, 26.0, d)) * (1.0 - smoothstep(40.0, 150.0, dist)) * lit;
        float fr = pow(1.0 - max(dot(N, V), 0.0), 4.0); c = mix(c, min(fogColor * vec3(0.80, 0.91, 0.99) / max(dayTone, 0.04), 1.6), fr * 0.40 * (1.0 - smoothstep(700.0, 2200.0, dist)));
        c += vec3(0.07, 0.13, 0.125) * smoothstep(0.36, 1.0, n2.g * 0.6 + n3.g * 0.4) * mix(0.35, 1.0, near);
        float gl = pow(max(dot(reflect(-V, N), sunDir), 0.0), 60.0); return c + sunCol * vec3(1.05, 1.12, 1.16) / max(dayTone, 0.08) * smoothstep(0.25, 0.75, gl) * 0.5 * lit * (1.0 - smoothstep(600.0, 1600.0, dist));
      }`;
    const mat = (f, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, vertexShader: VERT, fragmentShader: HEAD + f, ...o });
    const mesh = (pos, uv, idx, m, name) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); const o = new THREE.Mesh(g, m); o.matrixAutoUpdate = false; o.name = name; group.add(o); return o; };

    // ---- sea: tiles round the city (none under it), then rings to the horizon
    { const pos = [], uv = [], idx = [], S = 50, R = 750, RZ = 1150, C0 = 400, id = new Map(), v = (x, z) => { const k = x * 10000 + z; if (!id.has(k)) { id.set(k, pos.length / 3); pos.push(x, L.SEA, z); uv.push(0, 0); } return id.get(k); };
      for (let x = -R; x < R; x += S) for (let z = C0 - RZ; z < C0 + RZ; z += S) { let wet = false; for (let a = 0; a <= 4 && !wet; a++) for (let b = 0; b <= 4; b++) if (L.edge(x + (a * S) / 4, z + (b * S) / 4) > -2) { wet = true; break; } if (!wet) continue; const p = v(x, z + S), q = v(x + S, z + S), r = v(x + S, z), s = v(x, z); idx.push(p, q, r, p, r, s); }
      let ring = null; for (const D of [R, 1100, 1900, 4100, 11500]) { const now = []; for (let i = 0; i < 48; i++) { const s = Math.floor(i / 12), f = (i % 12) / 6 - 1, [x, z] = [[f, 1], [1, -f], [-f, -1], [-1, f]][s]; const k = D > 1500 ? 1 / Math.hypot(x, z) : 1; now.push(pos.length / 3); pos.push(x * D * k, L.SEA, C0 + z * (D + RZ - R) * k); uv.push(0, 0); } if (ring) for (let i = 0; i < 48; i++) { const j = (i + 1) % 48; idx.push(ring[i], now[i], now[j], ring[i], now[j], ring[j]); } ring = now; }
      mesh(pos, uv, idx, mat(/* glsl */`
        void main() {
          vec2 p = vP.xz; float dist = distance(vP, cameraPosition); vec2 s = vec2(p.x / ${A}.0, (p.y - ${CZ}.0) / ${AZ}.0) + 0.5, m = abs(vec2(p.x, p.y - ${CZ}.0)); vec3 k = texture(shore, s).rgb; float d = k.r < 0.98 ? k.r * 42.5 : k.g * 255.0;
          float off = max(smoothstep(${A / 2 - 170}.0, ${A / 2 - 8}.0, m.x), smoothstep(${AZ / 2 - 170}.0, ${AZ / 2 - 8}.0, m.y)); d = mix(d, 255.0, off); float db = mix(k.b * 63.75, 64.0, off);
          vec4 n1 = texture(nz, p / 310.0 + time * vec2(0.0006, 0.0004)); float e = max(0.0, d + (n1.r - 0.5) * min(d * 1.3, 90.0));
          vec3 c = mix(vec3(0.36, 0.80, 0.72), vec3(0.09, 0.64, 0.68), smoothstep(0.0, 16.0, e)); c = mix(c, vec3(0.02, 0.50, 0.64), smoothstep(26.0, 80.0, e)); c = mix(c, vec3(0.012, 0.36, 0.56), smoothstep(90.0, 250.0, e)); c = mix(c, vec3(0.012, 0.29, 0.51), smoothstep(400.0, 1400.0, max(max(m.x, m.y - 420.0) - 300.0, 0.0)));
          float reef = smoothstep(0.56, 0.68, n1.r) * smoothstep(12.0, 30.0, d) * (1.0 - smoothstep(100.0, 220.0, d)); c = mix(c, vec3(0.05, 0.36, 0.40), reef * 0.5);
          float lit = sunShade(vP, vec3(0.0, 1.0, 0.0)).x; c = surface(c, p, d, dist, lit); float swell = sin(dot(p, vec2(0.060, 0.034)) + n1.r * 9.0 + time * 0.55); c *= 1.0 + 0.045 * swell * smoothstep(10.0, 60.0, d);
          vec4 n3 = texture(nz, p.yx / 19.0 + time * vec2(-0.012, 0.015)); float ph = db / 8.5 + time * 0.10 + n1.r * 1.6, f = fract(ph), foam = smoothstep(0.80, 0.93, f) * (1.0 - smoothstep(0.95, 1.0, f)) * (1.0 - smoothstep(10.0, 30.0, db)) * step(0.5, db) * (0.55 + 0.6 * n3.b);
          foam = max(foam, (1.0 - smoothstep(0.4, 2.0 + 1.6 * n3.b, d + 0.5 * sin(time * 0.7 + p.x * 0.1 + p.y * 0.13))) * 0.9); c = mix(c, vec3(0.90, 0.97, 0.97), clamp(foam, 0.0, 1.0) * 0.9);
          c *= mix(vec3(0.62, 0.74, 0.84), vec3(1.04), lit) * dayTone * (1.0 - 0.42 * night); c += lampL * vec3(0.30, 0.32, 0.30); c = mix(c, fogColor, smoothstep(fogRange.x, fogRange.y, dist) * 0.45); c = mix(c, mix(fogColor, farSea(), 0.55), smoothstep(1500.0, 3600.0, dist)); c = mix(c, farSea(), smoothstep(3600.0, 8000.0, dist)); outColor = linearToOutputTexel(vec4(c, 1.0));
        }`), 'sea'); }

    // ---- park lakes: uv.x = metres to the shore
    { const pos = [], uv = [], idx = []; for (const l of P.LAKES) { const n = l.pts.length, cx = (l.x0 + l.x1) / 2, cz = (l.z0 + l.z1) / 2, rings = [1.5, 0, -2, -5, -9], o = pos.length / 3;
        for (const e of rings) for (const p of l.pts) { pos.push(p.x + p.nx * e, l.y, p.z + p.nz * e); uv.push(-e, 0); } const c = pos.length / 3; pos.push(cx, l.y, cz); uv.push(18, 0);
        for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) { const a = o + k * n + i, b = o + k * n + ((i + 1) % n); idx.push(a, a + n, b + n, a, b + n, b); } for (let i = 0; i < n; i++) idx.push(o + 4 * n + i, c, o + 4 * n + ((i + 1) % n)); }
      mesh(pos, uv, idx, mat(/* glsl */`
        void main() { vec2 p = vP.xz; float dist = distance(vP, cameraPosition), d = max(vT.x + 0.7, 0.0); vec3 c = mix(vec3(0.42, 0.80, 0.70), vec3(0.08, 0.60, 0.64), smoothstep(0.0, 5.0, d)); c = mix(c, vec3(0.03, 0.47, 0.58), smoothstep(5.0, 16.0, d));
          float lit = 0.5 + 0.5 * sunShade(vP, vec3(0.0, 1.0, 0.0)).x; c = surface(c, p * 1.6, d + 3.0, dist, lit); float n = texture(nz, p / 13.0 + time * 0.006).b; c = mix(c, vec3(0.90, 0.97, 0.95), (1.0 - smoothstep(0.05, 0.25 + 0.3 * n, d + 0.15 * sin(time * 0.8 + p.x * 0.4 + p.y * 0.5))) * 0.45);
          vec2 q = p - vec2(${P.FALL.x1 - 1.6}, ${P.FALL.z}.0); float r = length(q), rp = fract(r / 2.6 - time * 0.5); if (vP.y < 1.0) c = mix(c, vec3(0.93, 0.98, 0.98), clamp((1.0 - smoothstep(1.6, 4.6 + n * 2.0, r)) * 0.95 + smoothstep(0.7, 0.9, rp) * (1.0 - smoothstep(4.0, 13.0, r)) * 0.45, 0.0, 1.0));
          c *= mix(vec3(0.62, 0.74, 0.84), vec3(1.03), lit) * dayTone * (1.0 - 0.42 * night); c += lampL * vec3(0.30, 0.32, 0.30); outColor = linearToOutputTexel(vec4(islandFog(c, dist), 1.0)); }`, { side: THREE.DoubleSide }), 'lakes'); }

    // ---- the waterfall: a sheet that slides over the edge
    { const F = P.FALL, pos = [], uv = [], idx = [], X = [[F.x0 + 4, F.y0 + 0.02], [F.x0, F.y0 + 0.03], [F.x0 - 1.4, F.y0 - 0.1], [F.x0 - 3, F.y0 - 0.9], [95, 3.4], [93, 2.55], [91.4, 1.75], [89.8, 0.95], [88.2, 0.2], [F.x1 - 0.6, F.y1 - 0.1]], C = 6; let t = 0;
      X.forEach(([x, y], i) => { if (i) t += Math.hypot(x - X[i - 1][0], y - X[i - 1][1]); for (let j = 0; j <= C; j++) { const k = (j / C) * 2 - 1; pos.push(x, y + 0.42 * (i > 3 && i < 9 ? 1 : 0) * (1 - k * k * 0.3), F.z + (k * F.w) / 2); uv.push((k * F.w) / 2, t); } }); for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j < C; j++) { const a = i * (C + 1) + j, b = a + C + 1; idx.push(a, a + 1, b + 1, a, b + 1, b); }
      mesh(pos, uv, idx, mat(/* glsl */`void main() { float y = vT.y / 12.0 - time * 0.42, a = texture(nz, vec2(vT.x / 7.0, y)).a, b = texture(nz, vec2(vT.x / 3.3 + 0.4, y * 1.5)).a, s = smoothstep(0.36, 0.62, a * 0.6 + b * 0.4) * smoothstep(3.5, 6.5, vT.y); vec3 c = mix(vec3(0.16, 0.62, 0.68), vec3(0.95, 0.99, 1.0), s * 0.92); c = mix(c, vec3(1.0), smoothstep(1.0, -0.4, vP.y) * 0.7); c *= dayTone; outColor = linearToOutputTexel(vec4(islandFog(c, distance(vP, cameraPosition)), 1.0)); }`, { side: THREE.DoubleSide }), 'waterfall'); }
  });
}
