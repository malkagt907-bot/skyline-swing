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
