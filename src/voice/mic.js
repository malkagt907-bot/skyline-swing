// The microphone. The sound is only measured, right here in the headset: nothing is recorded, saved or sent.
// It asks for permission when the page opens (so the question comes BEFORE you enter VR). The button on the page
// turns it off / on (remembered) and shows what is going on.

import { createVoice, stepVoice } from './voice.js';

const KEY = 'skyline-mic';
const remember = (v) => { try { localStorage.setItem(KEY, v); } catch { /* private mode */ } };
const remembered = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

export function createMic(cfg) {
  const voice = createVoice();
  let ctx = null, stream = null, source = null, analyser = null, wave = null, spec = null, state = 'off', asked = 0, asleep = 0;

  const btn = document.createElement('button');
  btn.id = 'mic';
  btn.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:999;padding:10px 14px;border:1px solid #fff8;border-radius:8px;background:rgba(17,24,32,.78);color:#f3ece4;font:13px sans-serif;cursor:pointer';
  document.body.appendChild(btn);
  const TEXT = { off: '🎤 Microphone is off (press to turn on)', asking: '🎤 Please press "Allow" for the microphone', on: '🎤 Microphone is on: talk!',
    blocked: '🎤 Microphone is blocked. Allow it in the browser, then press here', none: '🎤 No microphone found (press to try again)' };
  const set = (s) => { state = s; btn.textContent = TEXT[s]; };

  async function start() {
    if (state === 'on' || state === 'asking') return;
    if (!navigator.mediaDevices?.getUserMedia) { set('none'); return; }
    const me = ++asked;
    set('asking');
    let got;
    try {
      got = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: cfg.echoCancel, noiseSuppression: true, autoGainControl: false } });
    } catch (e) {
      if (me === asked) set(e?.name === 'NotAllowedError' ? 'blocked' : 'none');
      return;
    }
    if (me !== asked) { got.getTracks().forEach((t) => t.stop()); return; }   // turned off while asking
    try {
      stream = got;
      if (!ctx) ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
      analyser = ctx.createAnalyser(); analyser.fftSize = 1024; analyser.smoothingTimeConstant = 0;
      wave = new Float32Array(analyser.fftSize); spec = new Float32Array(analyser.frequencyBinCount);
      source = ctx.createMediaStreamSource(stream); source.connect(analyser);   // not connected to the speakers: you don't hear yourself
      stream.getTracks().forEach((t) => { t.onended = () => { if (stream === got) { release(); set('none'); } }; });
      set('on'); wake();
    } catch { release(); set('none'); }
  }
  function release() {
    source?.disconnect(); stream?.getTracks().forEach((t) => { t.onended = null; t.stop(); });
    source = stream = analyser = null;
  }
  function stop() { asked++; release(); set('off'); }
  /** The browser lets sound run only after a press ('interrupted' = the headset was taken off). */
  function wake() { if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {}); }

  btn.onclick = () => { if (state === 'on' || state === 'asking') { remember('off'); stop(); } else { remember('on'); start(); } };
  set('off');
  if (remembered() !== 'off') start();

  const band = (f0, f1) => {
    const hz = ctx.sampleRate / analyser.fftSize, a = Math.round(f0 / hz), b = Math.min(spec.length - 1, Math.round(f1 / hz));
    let s = 0;
    for (let i = a; i <= b; i++) if (spec[i] > -120) s += 10 ** (spec[i] / 10);
    return s;
  };
  /** Per frame: measures the microphone and returns the voice state (voice.js). */
  function update(dt) {
    let rms = 0, low = 0, high = 0;
    // the browser puts the sound to sleep when the headset is taken off; nothing woke it again, so the mouth stayed shut: try once a second
    if (analyser && ctx.state !== 'running') { asleep += dt; if (asleep >= 1) { asleep = 0; wake(); } } else asleep = 0;
    if (analyser && ctx.state === 'running') {
      analyser.getFloatTimeDomainData(wave);
      let m = 0, s = 0;
      for (let i = 0; i < wave.length; i++) m += wave[i];
      m /= wave.length;
      for (let i = 0; i < wave.length; i++) s += (wave[i] - m) ** 2;
      rms = Math.sqrt(s / wave.length);
      if (voice.talking) { analyser.getFloatFrequencyData(spec); low = band(250, 1000); high = band(1600, 4000); }
    }
    return stepVoice(voice, rms, low, high, cfg, Math.min(dt, 0.1));
  }
  return { update, wake, start, stop, voice, get state() { return state; } };
}
