// Face animation (PURE, no three.js): what the monkey's mouth and eyes do, from your voice (voice/voice.js).
//   quiet  → small mouth, a little shy
//   normal → happy: smiles while talking, mouth corners up
//   shout  → mouth wide open, upper lip up, big eyes
//   silent → the smile stays a moment, then a calm face
// Springs make it snappy and alive. RENDER ONLY.
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const KEYS = ['jaw', 'smile', 'lift', 'round', 'eyes'];

export function createFace() {
  return { jaw: 0, smile: 0, lift: 0, round: 0, eyes: 1, vel: { jaw: 0, smile: 0, lift: 0, round: 0, eyes: 0 }, happy: 0 };
}
const _g = { jaw: 0, smile: 0, lift: 0, round: 0, eyes: 1 };

/** jaw 0..1 open, smile −1..1 (mouth corners), lift 0..1 (upper lip), round 0..1 ("oo"), eyes = height × (1 = normal). */
export function stepFace(f, voice, P, dt) {
  dt = Math.min(dt, 0.1);
  const talk = voice ? voice.level : 0, loud = voice ? voice.loud : 0, on = voice && voice.talking ? 1 : 0;
  const shout = smooth(0.6, 0.95, loud), normal = smooth(0.12, 0.4, loud) * (1 - shout);
  // good mood builds up while you talk and fades slowly
  f.happy += (on * normal - f.happy) * (1 - Math.exp(-dt / (on ? 0.25 : P.smileStay)));
  const sound = smooth(0, 0.25, talk);                       // the sound shapes only count while there is sound
  _g.jaw = Math.min(1, talk * (P.jawQuiet + (P.jawNormal - P.jawQuiet) * smooth(0.05, 0.45, loud) + (1 - P.jawNormal) * shout));
  _g.round = sound * smooth(0.45, 0.1, voice ? voice.wide : 0.5) * (1 - 0.6 * shout);
  _g.smile = f.happy * P.smile + sound * 0.35 * smooth(0.55, 0.95, voice ? voice.wide : 0.5) - 0.3 * shout * talk;
  _g.smile = Math.max(-1, Math.min(1, _g.smile * (1 - 0.7 * _g.round)));
  _g.lift = shout * talk + 0.25 * normal * talk;
  _g.eyes = 1 + P.eyesWide * shout - P.eyesHappy * f.happy - P.eyesShy * on * (1 - smooth(0.05, 0.25, loud));
  const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
  for (const k of KEYS) {
    const w = k === 'jaw' || k === 'lift' || k === 'round' ? P.speed : P.speed * 0.4, d = 2 * 0.8 * w;
    for (let i = 0; i < n; i++) { f.vel[k] += ((_g[k] - f[k]) * w * w - f.vel[k] * d) * h; f[k] += f.vel[k] * h; }
  }
  if (f.jaw < 0) { f.jaw = 0; f.vel.jaw = 0; }
  return f;
}
