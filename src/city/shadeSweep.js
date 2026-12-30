// Shadow picture for any place of the sun. PURE. H = highest point per pixel (W x D, row = z), answer = how high the shadow reaches there.
// The same work can run in a worker (makeSweeper), so the game does not stop while the sun moves on.
export function sweepShade(H, W, D, step, sun, S = new Float32Array(W * D)) {
  const alongX = Math.abs(sun[0]) >= Math.abs(sun[2]), n = alongX ? W : D, m = alongX ? D : W, p = alongX ? sun[0] : sun[2], q = alongX ? sun[2] : sun[0], sI = alongX ? 1 : W, sJ = alongX ? W : 1;
  const back = p > 0, slope = (q / p) * (back ? -1 : 1), drop = (step * sun[1]) / Math.abs(p); S.fill(-4);      // walk away from the sun, one ray after the other
  const off = new Int32Array(n); let lo = 0, hi = 0; for (let i = 0; i < n; i++) { off[i] = Math.round(slope * i); lo = Math.min(lo, off[i]); hi = Math.max(hi, off[i]); }
  for (let c = -hi; c < m - lo; c++) {
    let top = -4;
    for (let i = 0; i < n; i++) { const j = c + off[i]; if (j < 0 || j >= m) { top = Math.max(-4, top - drop); continue; } const k = (back ? n - 1 - i : i) * sI + j * sJ; S[k] = top; top = Math.max(-4, Math.max(top, H[k]) - drop); }
  }
  return S;
}
/** Writes heights as 16-bit half floats into every second number of out (side 0 or 1). */
export function toHalf(S, out, side) {
  const f = new Float32Array(1), u = new Uint32Array(f.buffer);
  for (let i = 0; i < S.length; i++) { f[0] = S[i]; const x = u[0], e = ((x >>> 23) & 255) - 112; out[i * 2 + side] = ((x >>> 16) & 0x8000) | (e <= 0 ? 0 : (e << 10) | ((x >>> 13) & 1023)); }
  return out;
}
/** ask(sun, side, then): then(picture) with both sides filled; false when it is still busy. Without workers it runs here. */
export function makeSweeper(H, W, D, step, both) {
  let busy = null, worker = null, S = null;
  const here = (sun, side) => { S = sweepShade(H, W, D, step, sun, S || undefined); return toHalf(S, both, side); };
  try {
    const code = `${sweepShade.toString()}\n${toHalf.toString()}\nlet H,W,D,step,S;onmessage=(e)=>{const m=e.data;if(m.H){({H,W,D,step}=m);S=new Float32Array(W*D);return;}sweepShade(H,W,D,step,m.sun,S);toHalf(S,m.both,m.side);postMessage(m.both,[m.both.buffer]);};`;
    worker = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))); worker.onmessage = (e) => { const f = busy; busy = null; if (f) f(e.data); }; worker.onerror = () => { worker = null; busy = null; }; worker.postMessage({ H, W, D, step });
  } catch (e) { worker = null; }
  return { here, busy: () => !!busy, ask(sun, side, now, then) { if (busy) return false; if (!worker) { then(here(sun, side)); return true; } busy = then; const copy = now.slice(); worker.postMessage({ sun, side, both: copy }, [copy.buffer]); return true; } };
}
