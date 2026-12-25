// node sounds/build-wind-page.cjs → sounds/wind-test.html (one file: the new wind next to the wind of v74)
const fs = require('fs'), p = (f) => __dirname + '/' + f, b64 = (f) => fs.readFileSync(p(f)).toString('base64');
const cfg = fs.readFileSync(p('../src/config.js'), 'utf8').match(/    wind: (\{[\s\S]*?\n    \})/)[1];
const engine = `const WIND = ${cfg};\n` + fs.readFileSync(p('../src/windReal.js'), 'utf8').replace(/^export /gm, '');
fs.writeFileSync(p('wind-test.html'), `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Wind: new and today</title>
<style>body{background:#111;color:#eee;font:18px system-ui;margin:24px;max-width:760px}h1{font-size:28px;margin:0 0 8px}h2{font-size:20px;margin:24px 0 8px}
.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}button{font:inherit;padding:16px 10px;border:0;border-radius:10px;background:#eee;color:#111;cursor:pointer}
button.on{background:#4c6}button:focus-visible{outline:3px solid #6bf;outline-offset:2px}#bar{height:14px;background:#333;border-radius:7px;overflow:hidden;margin-top:8px}#fill{height:100%;width:0;background:#4c6}#stop{margin-top:24px;width:100%;background:#444;color:#fff}</style>
<h1>Wind</h1><div id="now">Press a button. Headphones are best.</div><div id="bar"><div id="fill"></div></div>
<h2>New wind</h2><div class="row" data-w="new"></div><h2>Today's wind (in the game now)</h2><div class="row" data-w="old"></div><button id="stop">Stop</button>
<script type="module">
${engine}
const FILES = { soft: '${b64('wind2/wind-soft.ogg')}', rush: '${b64('wind2/wind-rush.ogg')}' };
const LISTEN = 0.8 * 2;   // the game's own volume (0.8), doubled here for BOTH winds so that you hear them without the game around them
// one swing after another: drop in, fast at the bottom, slower at the top; then you slow down
const swing = (t) => { const s = t < 3 ? 3 + 5 * t : t < 13 ? 17 + 6 * Math.sin((t - 3) * 1.5) : Math.max(0, 20 - (t - 13) * 6); return s; };
const PLAYS = { Slow: [() => 9, 7], Medium: [() => 15, 7], Fast: [() => 23, 7], 'Swing: slow to fast': [swing, 17] };
/** Today's wind: src/audio.js of v74 (windFlow + windCalm), copied. */
function oldWind(ctx, out) {
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.value = 300; g.gain.value = 0;
  s.connect(f); f.connect(g); g.connect(out); s.start();
  return (speed) => {
    const t = ctx.currentTime, w = Math.min(1, Math.max(0, (speed - 3) / 25)), gust = 1 + 0.22 * Math.sin(t * (3 + 5 * w)) * Math.sin(t * 1.7) + 0.1 * Math.sin(t * 13) * w;
    g.gain.setTargetAtTime(0.26 * w ** 1.5 * gust, t, 0.1); f.frequency.setTargetAtTime((250 + 1900 * w) * (0.9 + 0.1 * gust), t, 0.1);
  };
}
const bytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer;
async function make(kind, ctx, out) {
  if (kind === 'old') return oldWind(ctx, out);
  return createRealWind(ctx, out, await ctx.decodeAudioData(bytes(FILES.soft)), await ctx.decodeAudioData(bytes(FILES.rush)), WIND);
}
let ctx = null, winds = null, playing = null;
const $ = (q) => document.querySelector(q);
async function start() {
  if (!ctx) {
    ctx = new AudioContext(); winds = (async () => {
      const o = {}; for (const k of ['new', 'old']) { const g = ctx.createGain(); g.gain.value = 0; g.connect(ctx.destination); o[k] = { g, update: await make(k, ctx, g) }; } return o;
    })();
  }
  await ctx.resume(); return winds;
}
async function play(kind, name, button) {
  const w = await start(), t0 = ctx.currentTime, [speed, len] = PLAYS[name];
  document.querySelectorAll('.on').forEach((b) => b.classList.remove('on')); button.classList.add('on');
  playing = { kind, name, speed, len, t0, button };
  for (const k in w) w[k].g.gain.setTargetAtTime(k === kind ? LISTEN : 0, t0, 0.08);
}
async function stop() { playing?.button.classList.remove('on'); playing = null; $('#fill').style.width = 0; $('#now').textContent = 'Stopped.'; if (winds) { const w = await winds; for (const k in w) w[k].g.gain.setTargetAtTime(0, ctx.currentTime, 0.1); } }
setInterval(async () => {
  if (!playing || !winds) return;
  const w = await winds, p = playing; if (!p) return; const t = ctx.currentTime - p.t0;
  if (t > p.len) return stop();
  const v = p.speed(t); w[p.kind].update(v); $('#fill').style.width = Math.min(100, v / 25 * 100) + '%';
  $('#now').textContent = (p.kind === 'new' ? 'New wind' : "Today's wind") + ', speed ' + v.toFixed(0) + ' m/s';
}, 16);
for (const row of document.querySelectorAll('.row')) for (const name in PLAYS) { const b = document.createElement('button'); b.textContent = name; b.onclick = () => play(row.dataset.w, name, b); row.append(b); }
$('#stop').onclick = stop;
/** For checks: render one play offline, per 0.1 s: K-weighted-like loudness (high-pass 100 Hz + 4 dB shelf). */
window.measure = async (kind, speed, len, R = 48000) => {
  const c = new OfflineAudioContext(2, len * R, R), hp = c.createBiquadFilter(), sh = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 60; hp.Q.value = 0.5; sh.type = 'highshelf'; sh.frequency.value = 1500; sh.gain.value = 4; hp.connect(sh); sh.connect(c.destination);
  const u = await make(kind, c, hp); u(speed(0));
  for (let t = 128 * 8 / R; t < len; t += 128 * 8 / R) c.suspend(t).then(() => { u(speed(c.currentTime)); c.resume(); });
  const r = await c.startRendering(), l = r.getChannelData(0), q = r.getChannelData(1 % r.numberOfChannels), o = [];
  for (let i = 0; i + R / 10 <= l.length; i += R / 10) { let s = 0; for (let j = i; j < i + R / 10; j++) s += (l[j] ** 2 + q[j] ** 2) / 2; o.push(Math.sqrt(s * 10 / R)); } return o;
};
window.swing = swing;
</script></html>`);
