// Dev page helper (not loaded by the game): draws many weapons in the monkey's hand at once, posed like on the Quest.
// In the browser console or a test: const s = await import('/tools/gripSheet.js'); await s.sheet(['ak47', 'katana'], { side: 1, view: 'side' });
import * as THREE from 'three';

const P = { x: 0, y: 60, z: 0 };
/** names = weapons, cols = tiles per row, view = side | front | top | eye | palm, trig = Trigger held, aim = where the hand points (rad down). */
export async function sheet(names, { cols = 5, side = 1, view = 'side', trig = 0, aim = 0, near = 0.42, order = 'new', settle = 40, dist = 1 } = {}) {
  const g = window.game, { renderer, scene, player, arms, hands } = g; renderer.setAnimationLoop(null); await arms.load();
  g.menu?.state && (g.menu.state.mode = 'closed');
  const grips = ['left', 'right'].map((s) => { const o = new THREE.Object3D(); player.setGrip(s, o); return o; });
  // Quest: the pointing line is about 45° below the axis of the handle you hold
  const ray = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -aim), grip = ray.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 4));
  const eye = { x: P.x, y: P.y + 0.42, z: P.z + 0.45 }, at = [-1, 1].map((k) => ({ x: P.x + k * 0.2, y: P.y, z: P.z })), fwd = { x: 0, y: 0, z: -1 }, Q0 = new THREE.Quaternion(), fx = { vel: { x: 0, y: 0, z: 0 }, webs: g.webs, grabs: [0, 1].map(() => ({ on: false })), holds: [null, null] };
  for (let i = 0; i < 2; i++) { const h = hands[i]; h.connected = i === side; h.turn = ray.clone(); h.gripTurn = grip.clone(); grips[i].quaternion.copy(grip); h.trigger = i === side ? trig : 0; h.triggerDown = false; h.grip = 1; h.thumb = 0; h.indexTouch = 0; h.aimDir.x = 0; h.aimDir.y = -Math.sin(aim); h.aimDir.z = -Math.cos(aim); }
  const cam = new THREE.PerspectiveCamera(32, 1, 0.02, 300); cam.layers.enable(7);
  const W = renderer.domElement.clientWidth, H = renderer.domElement.clientHeight, rows = Math.ceil(names.length / cols), w = W / cols, h = H / rows, c = at[side], k = side ? 1 : -1;
  document.querySelectorAll('.gs').forEach((e) => e.remove()); document.querySelectorAll('body > *:not(canvas):not(script)').forEach((e) => { e.style.display = 'none'; });
  renderer.setScissorTest(true); renderer.autoClear = true;
  for (let n = 0; n < names.length; n++) {
    arms.carry.hands[1 - side].take(null); arms.carry.hands[side].take(names[n]); arms.use[side] = true; arms.use[1 - side] = false;
    const body = () => player.update(1 / 72, eye, fwd, Q0, at, true, fx), tools = () => { fx.holds = arms.carry.hands.map((q) => q.W ? q.W.use : null); arms.update(1 / 72, P, at, eye, [true, true]); };
    for (let q = 0; q < settle; q++) { if (order === 'new') { fx.arms = arms.pose(); fx.holds = arms.carry.hands.map((q) => q.W ? q.W.use : null); body(); tools(); } else { tools(); body(); } }
    const size = near * dist, look = new THREE.Vector3(c.x, c.y + 0.02, c.z - (view === 'palm' ? 0 : 0.04)), d = { side: [k, 0.12, 0.05], palm: [-k, 0.12, 0.05], front: [-k * 0.35, 0.15, -1], top: [0, 1, 0.12], eye: [-k * 0.35, 0.8, 0.9], quarter: [-k, 0.45, -0.75] }[view];
    cam.position.copy(look).add(new THREE.Vector3(...d).normalize().multiplyScalar(size * 2)); cam.lookAt(look); cam.aspect = w / h; cam.updateProjectionMatrix();
    const x = (n % cols) * w, y = H - (Math.floor(n / cols) + 1) * h; renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h); renderer.render(scene, cam);
    const t = document.createElement('div'); t.className = 'gs'; t.textContent = names[n]; t.style.cssText = `position:fixed;left:${x + 4}px;top:${Math.floor(n / cols) * h + 2}px;font:12px sans-serif;color:#000;background:#fff8;z-index:9`; document.body.append(t);
  }
  renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
  return names.length;
}
export const ALL = ['ak47', 'm4', 'glock', 'desert_eagle', 'revolver', 'uzi', 'mp5', 'p90', 'tommy_gun', 'pump_shotgun', 'double_barrel', 'sniper', 'minigun', 'rocket_launcher', 'grenade_launcher', 'banana_blaster', 'crossbow', 'slingshot', 'grenade', 'dynamite', 'shuriken', 'katana', 'combat_knife', 'kitchen_knife', 'cleaver', 'machete', 'sword', 'axe', 'kunai', 'baseball_bat', 'hammer', 'sledgehammer', 'mace', 'nunchucks', 'crowbar', 'wrench', 'brass_knuckles', 'pen', 'pencil', 'frying_pan', 'banana', 'umbrella', 'guitar', 'plunger', 'fish', 'baguette', 'keyboard', 'stop_sign', 'lollipop', 'scissors'];
