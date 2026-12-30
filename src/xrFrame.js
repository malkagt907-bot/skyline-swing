// v71: fresh head and steady time in VR (no Three.js in here, so Node can test it).
// Three.js gives our loop the hands of THIS frame but moves the camera only when it draws, so camera.position / quaternion were still those of
// the frame before: an old head against new hands (jitter while you turn, everything that follows your eyes a frame late). And the time
// between two hand positions is the headset's own time, not when our code happened to run.

/** Put the head's pose of this very frame into the camera (its parent = the tracking space). False if the headset has none right now. */
export function freshHead(frame, space, camera) {
  const pose = frame && space && frame.getViewerPose ? frame.getViewerPose(space) : null; if (!pose) return false;
  const p = pose.transform.position, q = pose.transform.orientation;
  camera.position.set(p.x, p.y, p.z); camera.quaternion.set(q.x, q.y, q.z, q.w); return true;
}
/** Seconds from the last frame to this one as the headset shows them; `measured` when it does not say (or after a pause). */
export function frameSeconds(state, frame, time, measured) {
  const now = frame ? (frame.predictedDisplayTime || time) : 0, last = state.last; state.last = now;
  if (!now || !last) return measured;
  const dt = (now - last) / 1000; return dt > 0.002 && dt < 0.25 ? Math.min(dt, 0.1) : measured;
}
/** Turns the tracking space, so that straight ahead of the player is `yaw` in the game (0 = -z, as three.js turns): you start looking at the mall. False if the headset cannot do it. */
export function startFacing(xr, yaw, Turn = globalThis.XRRigidTransform) {
  const s = xr.getReferenceSpace(); if (!yaw || !s || !s.getOffsetReferenceSpace || !Turn) return false;
  xr.setReferenceSpace(s.getOffsetReferenceSpace(new Turn({ x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: Math.sin(-yaw / 2), z: 0, w: Math.cos(yaw / 2) }))); return true;
}
/** Draws only a part of the picture's points from the next frame on (1 = all). Headsets that cannot do this just draw all. */
export function lessSharp(frame, space, scale) {
  const pose = frame && space && frame.getViewerPose ? frame.getViewerPose(space) : null; if (!pose || !pose.views) return false;
  let done = false; for (const v of pose.views) if (v.requestViewportScale) { v.requestViewportScale(scale); done = true; } return done;
}
