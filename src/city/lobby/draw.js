// The lobby as three.js meshes: one piece per area with light painted into the corners + one mesh for all portal discs. While you are inside, the whole city is switched off (and the other way round).
import { discs, swirl } from './portal.js';
import { LOBBY, POOLS } from './plan.js';
import { inLobby } from './teleport.js';
import { signMesh } from './signs.js';
import { cosmetics } from './cosmetics.js';
/** Like toGeometry in island/view.js (not imported: this file must also load without three.js, for the tests). */
function solidGeometry(THREE, b, lit) {
  const g = new THREE.BufferGeometry(), A = (n, a, k, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, k, norm)); A('position', new Float32Array(b.pos), 3, false); A('normal', Int8Array.from(b.nor, (v) => Math.round(v * 127)), 3, true); A('uv', new Float32Array(b.uvs), 2, false); A('aCol', new Uint8Array(b.col), 4, true); A('aFx', new Uint8Array(b.fx), 4, false); A('aLit', lit, 3, true);
  g.setIndex(new THREE.BufferAttribute(b.vertexCount > 65535 ? new Uint32Array(b.idx) : new Uint16Array(b.idx), 1)); g.computeBoundingSphere(); return g;
}
/** The same mesh in n pie slices round the middle (shared points, own index and bounds), so the slices behind you are not drawn. */
function slices(THREE, g, n) {
  const P = g.attributes.position.array, I = g.index.array, L = Array.from({ length: n }, () => []); for (let i = 0; i < I.length; i += 3) { const x = P[I[i] * 3] + P[I[i + 1] * 3] + P[I[i + 2] * 3], z = P[I[i] * 3 + 2] + P[I[i + 1] * 3 + 2] + P[I[i + 2] * 3 + 2]; L[Math.min(n - 1, Math.floor(((Math.atan2(z, x) / Math.PI + 1) / 2) * n))].push(I[i], I[i + 1], I[i + 2]); }
  return L.map((l) => { const q = new THREE.BufferGeometry(), v = new THREE.Vector3(), box = new THREE.Box3(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(new I.constructor(l), 1)); for (const i of l) box.expandByPoint(v.fromArray(P, i * 3)); q.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); return q; });
}
/** parts = [{ name, b (Builder), lit (Uint8 rgb) }], list = teleports, data = w.data.lobby */
export function draw(parts, list, data) {
  return (THREE, group, view) => {
    const room = new THREE.Group(), U = view.material.uniforms; room.name = 'lobby'; room.position.y = LOBBY.y; room.visible = false; (group.parent || group).add(room);
    const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { atlas: U.atlas, time: U.time },      // from both sides (v111): in a crown of leaves or behind a sign you never look through
      vertexShader: /* glsl */`in vec4 aCol; in vec4 aFx; in vec3 aLit; uniform float time; out vec4 vC; out vec2 vT; out vec3 vL; out float vG; flat out float vF;
        void main() { vec4 w = modelMatrix * vec4(position, 1.0); float s = aFx.z / 255.0; if (s > 0.0) w.xyz += vec3(sin(time * 1.1 + w.x), 0.0, cos(time * 0.9 + w.z)) * 0.6 * s; vT = uv; vL = aLit * 2.0; vC = vec4(pow(aCol.rgb, vec3(2.2)), aCol.a); vF = aFx.x; vG = aFx.y / 255.0; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`precision highp sampler2DArray; uniform sampler2DArray atlas; in vec4 vC; in vec2 vT; in vec3 vL; in float vG; flat in float vF; layout(location = 0) out vec4 outColor;
        void main() { vec4 t = texture(atlas, vec3(vT, floor(vF + 0.5))); vec3 c = t.rgb * mix(vec3(1.0), vC.rgb, t.a) * mix(vL, vec3(1.15), vG); outColor = linearToOutputTexel(vec4(c, 1.0)); }` });
    const near = []; for (const p of parts) for (const g of p.slices ? slices(THREE, solidGeometry(THREE, p.b, p.lit), p.slices) : [solidGeometry(THREE, p.b, p.lit)]) { const m = new THREE.Mesh(g, mat); m.name = 'lobby ' + p.name; m.matrixAutoUpdate = false; room.add(m); if (p.near) near.push([m, p.near]);  }
    for (const p of parts) p.b = null;
    // the pool under the swing canyon
    for (const q of POOLS) { const g = new THREE.PlaneGeometry(q.x1 - q.x0, q.z1 - q.z0); g.rotateX(-Math.PI / 2); g.translate((q.x0 + q.x1) / 2, q.y, (q.z0 + q.z1) / 2); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { time: U.time },
      vertexShader: 'out vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */`in vec3 vP; uniform float time; layout(location = 0) out vec4 outColor; void main() { vec2 p = vP.xz; vec3 V = normalize(cameraPosition - vP); vec2 q = p * 1.1; for (int i = 0; i < 3; i++) { float f = float(i) * 1.7 + 1.0; q += vec2(sin(q.y * 0.9 + time * 0.6 + f), cos(q.x * 0.8 - time * 0.5 + f)) * 0.55; }
        float net = pow(1.0 - abs(sin(q.x) * cos(q.y)), 6.0), edge = min(min(p.x - ${q.x0.toFixed(1)}, ${q.x1.toFixed(1)} - p.x), min(p.y - ${q.z0.toFixed(1)}, ${q.z1.toFixed(1)} - p.y)); vec3 c = mix(vec3(0.30, 0.78, 0.74), vec3(0.05, 0.50, 0.62), smoothstep(0.0, 3.5, edge)); c += vec3(0.20, 0.26, 0.22) * net * 0.6; vec3 N = normalize(vec3(sin(q.x) * 0.10, 1.0, cos(q.y) * 0.10)); float fr = pow(1.0 - max(dot(N, V), 0.0), 3.0); c = mix(c, vec3(0.62, 0.84, 0.93), fr * 0.6); c = mix(c, vec3(0.92, 0.99, 0.98), (1.0 - smoothstep(0.08, 0.3 + 0.1 * sin(time + p.x), edge)) * 0.6); outColor = linearToOutputTexel(vec4(c, 1.0)); }` })); m.name = 'lobby pool'; room.add(m); }
    room.add(signMesh(THREE)); const glow = swirl(THREE, view), add = (to, l, dy) => { if (!l.length) return; const m = new THREE.Mesh(discs(THREE, l.map((p) => ({ ...p, y: p.y - dy }))), glow); m.name = 'portal discs'; m.matrixAutoUpdate = false; to.add(m); };
    add(room, list.filter((p) => inLobby(p.y)), LOBBY.y); add(group, list.filter((p) => !inLobby(p.y)), 0);
    cosmetics(THREE, room, view, data); const eye = new THREE.Vector3(); view.onFrame((t, dt, camera) => { const low = inLobby(camera.getWorldPosition(eye).y); room.visible = low; group.visible = !low; if (low) for (const [m, [x, y, z, r]] of near) m.visible = Math.hypot(eye.x - x, eye.y - LOBBY.y - y, eye.z - z) < r; });
  };
}
