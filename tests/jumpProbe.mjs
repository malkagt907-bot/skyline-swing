// Jump heights for a natural arm stroke (avg over 12 timings). Usage: node tests/jumpProbe.mjs file:///<project> ['{"gravity":-13.5}']
const P = process.argv[2];
const { CONFIG } = await import(P + '/src/config.js');
const { set } = await import(P + '/src/physics/vec.js');
const { createRig, createHand } = await import(P + '/src/rig.js');
const { createGrid } = await import(P + '/src/physics/collision.js');
const { createWeb } = await import(P + '/src/physics/web.js');
const { createSimState, runFrame } = await import(P + '/src/physics/step.js');
const { arenaBoxes } = await import(P + '/src/world/arenaLayout.js');
Object.assign(CONFIG, process.argv[3] ? JSON.parse(process.argv[3]) : {});
const F = 1 / 72, out = [], T0 = 0.3;
for (const sp of [2, 2.5, 3, 3.5, 4, 5]) {
  let sum = 0, n = 0;
  for (let k = 0; k < 12; k++) {
    const rig = createRig({ x: 0, y: 0, z: 0 }), hands = [createHand('left', CONFIG.handVelocitySmoothingFrames), createHand('right', CONFIG.handVelocitySmoothingFrames)];
    const s = createSimState(rig, hands, [createWeb('l'), createWeb('r')], { grid: createGrid(arenaBoxes(), 8), groundY: 0 }, CONFIG);
    s.headLocal.y = CONFIG.playerEyeHeight; let y = sp * T0 * 0.35 + k * 0.01;
    const at = () => hands.forEach((h, i) => { set(h.gripPos, i ? 0.2 : -0.2, y, -0.3); h.connected = true; });
    at(); for (let i = 0; i < 14; i++) runFrame(s, F);
    let peak = 0;
    for (let t = 0; t < 2; t += F) { const T = 0.3; if (t < T) y -= sp * Math.PI / 2 * Math.sin(Math.PI * t / T) * F; else y += 2 * F; at(); runFrame(s, F); peak = Math.max(peak, rig.position.y); }
    sum += peak; n++;
  }
  out.push(`${sp}:${(sum / n).toFixed(2)}`);
}
console.log('hand m/s:avg peak m  ', out.join('  '));
