// Makes the sounds of a monkey on the web (v98): node sounds/build-pull.cjs (from the project folder). Only made of sounds this game already has (sounds/fx, sounds/hits, sounds/city).
const { execFileSync } = require('child_process'), S = 44100;
/** out = file in sounds/hits, top = loudest point in dB, parts = [file, pitch, start s, length s, delay ms, loudness, filters]. */
function make(out, top, ...parts) {
  const args = ['-v', 'error', '-y'], f = parts.map(([file, rate, at, len, wait, k, more = ''], i) => { args.push('-i', `sounds/${file}.mp3`); return `[${i}:a]aresample=${S},aformat=channel_layouts=mono,atrim=${at}:${at + len * rate},asetpts=PTS-STARTPTS,asetrate=${Math.round(S * rate)},aresample=${S}${more ? ',' + more : ''},afade=t=in:d=0.003,afade=t=out:st=${Math.max(0, len - Math.min(0.12, len / 2))}:d=${Math.min(0.12, len / 2)},volume=${k},adelay=${wait}|${wait}[p${i}]`; });
  const mix = f.join(';') + ';' + parts.map((_, i) => `[p${i}]`).join('') + `amix=inputs=${parts.length}:normalize=0`, all = [...args, '-filter_complex', mix], raw = execFileSync('ffmpeg', [...all, '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }), x = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + (raw.length & ~3))), most = x.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-9);
  execFileSync('ffmpeg', [...args, '-filter_complex', mix + `,volume=${10 ** (top / 20) / most}`, '-b:a', '96k', `sounds/hits/${out}.mp3`]); console.log(out, (x.length / S).toFixed(2) + ' s');
}
for (const i of [1, 2, 3]) {
  const r = [1, 0.92, 1.08][i - 1];
  make(`web_body_${i}`, -5, ['fx/stick', 0.82 * r, 0, 0.2, 0, 0.8, 'lowpass=f=3800'], [`hits/grab_cloth_${i}`, 0.95 * r, 0, 0.2, 6, 1.6], [`hits/body_tick_${i}`, 0.9, 0, 0.12, 2, 0.5]);   // the web slaps onto clothes
  make(`yank_body_${i}`, -4, [`hits/grab_cloth_${i % 3 + 1}`, 0.75 * r, 0, 0.24, 0, 2.2], [`hits/body_limb_${i}`, 1.1 * r, 0, 0.2, 10, 0.7], ['fx/release', 0.7 * r, 0, 0.22, 0, 0.5, 'lowpass=f=3000'], ['city/land-air2', 1.5 * r, 0.1, 0.5, 40, 1.6, 'highpass=f=180']);   // cloth goes tight, the body is torn away
  make(`blade_deep_${i}`, -6, [`hits/blade_in_${i}`, 0.8 * r, 0, 0.26, 0, 1, 'lowpass=f=3200'], [`hits/blade_out_${i % 3 + 1}`, 0.85 * r, 0, 0.26, 45, 0.7]);   // the blade slides on inside, long and dull
}
for (const i of [1, 2]) {
  make(`fly_by_${i}`, -6, [`city/land-air${i}`, i === 1 ? 1.25 : 1.12, 0.1, 0.7, 0, 1, 'highpass=f=140,lowpass=f=2600'], [`hits/grab_cloth_${i}`, 0.7, 0, 0.26, 180, 0.5], [`hits/grab_cloth_${i + 1}`, 0.8, 0, 0.24, 330, 0.35]);   // a body goes past: air and flapping clothes
  make(`fly_to_${i}`, -7, [`city/land-air${3 - i}`, i === 1 ? 1 : 0.92, 0, 0.95, 0, 1, 'highpass=f=120,lowpass=f=3400']);   // you fly to it
}
