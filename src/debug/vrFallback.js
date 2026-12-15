// Backup "ENTER VR" button + reason line. The normal VRButton (three.js) only offers VR when the browser
// answers "VR supported"; some Quest Browser states answer "no" even though VR works. This button always
// tries, and shows on screen WHY the browser said no (so the user can tell us from inside the headset).

export function addVrFallback(renderer) {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:50%;bottom:70px;transform:translateX(-50%);z-index:999;text-align:center;font:13px sans-serif;color:#fff';
  const btn = document.createElement('button');
  btn.textContent = 'ENTER VR (backup)';
  btn.style.cssText = 'padding:12px 20px;border:1px solid #fff;border-radius:6px;background:rgba(0,0,0,.6);color:#fff;font:bold 14px sans-serif;cursor:pointer';
  const info = document.createElement('div');
  info.style.cssText = 'margin-top:6px;opacity:.85';
  box.append(btn, info);
  const say = (t) => { info.textContent = t; };

  if (!window.isSecureContext) say('Not a secure (https) page.');
  else if (!navigator.xr) say('This browser has no WebXR (navigator.xr missing). Open the link in the Quest Browser.');
  else navigator.xr.isSessionSupported('immersive-vr').then(
    (ok) => say(ok ? '' : 'The browser says VR is not supported here; try the backup button anyway.'),
    (e) => say('VR check failed: ' + (e?.message || e)));

  btn.onclick = async () => {
    if (!navigator.xr) { say('No WebXR in this browser.'); return; }
    try {
      const session = await navigator.xr.requestSession('immersive-vr',
        { optionalFeatures: ['local-floor', 'bounded-floor', 'layers'] });
      session.addEventListener('end', () => { box.style.display = ''; });
      box.style.display = 'none';
      await renderer.xr.setSession(session);
    } catch (e) {
      box.style.display = '';
      say('Could not start VR: ' + (e?.name || '') + ' ' + (e?.message || e));
    }
  };
  document.body.appendChild(box);
  renderer.xr.addEventListener('sessionstart', () => { box.style.display = 'none'; });
  renderer.xr.addEventListener('sessionend', () => { box.style.display = ''; });
}
