// v88: how a monkey behaves with you (PURE, no three.js): who of a group speaks, what it says, when it keeps quiet. For EVERY monkey, also the big map's.
// Rules: one speaks, the others wave, look or do nothing; a name is said once per person, ever; the same person never repeats a line soon;
// a monkey that is hit stops talking and waving at once, says "ow", gets up, complains, and is not friendly for a while; the others notice.
// v91 (user: "get rid of the voices when they get hit"): hitQuiet = a hit, a stab, a shot or a fall never makes anybody speak, also not afterwards and not the friends; hello and a light bump still do.
// Numbers: CONFIG.featureValues.folkHuman. Lines: citySoundMap.js (VOICE_LINES). It sets only n.attend, n.wave, n.goal, n.hold, n.gaze: it never moves you.

/** list() → the monkeys (combat.js addNpc, or the same fields). speak(n, line, metres, urgent) → false = it could not; hush(n) = its voice stops now; ready(n) = load its lines. */
export function createMind(list, H, { speak = () => true, hush = () => {}, ready = () => {} } = {}, random = Math.random, N = null, V = null) {   // V = CONFIG.featureValues.folkVary (v100): pushed again and again it does not say the same again   // N = CONFIG.featureValues.folkNotice (v99): it backs away facing you, and is not cross for long when it was only pulled
  let time = 0, floor = 0, nextMeet = 0, nextName = 0, nextFriend = 0; const people = new Map();
  const rr = ([a, b]) => a + random() * (b - a), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const person = (n) => { const id = n.who ?? n.name; let p = people.get(id); if (!p) people.set(id, (p = { named: false, last: -1e9, lines: new Map() })); return p; };
  const of = (n) => (n.mind ||= { hi: 0, met: false, grudge: 0, todo: null, seen: 0, wait: rr(H.react), hp: n.hp, max: n.hp, scared: 0, state: n.state, ouch: 0, back: 0, sore: false, bumps: 0, bumpAt: -1e9, told: -1e9, glance: 0, next: rr(H.rest), watch: null, ready: false, d: 99, up: false });
  /** On its feet and in its right mind: only then it speaks, waves or walks up to you. */
  const calm = (n, web = false) => n.state === 'stand' && !n.held && (web || !n.web) && !(n.freeze > 0) && !(n.dizzy > 0) && !(n.squash > 0.01) && !(n.duck > 0) && !n.drag && !n.later && !n.spin;
  const speaking = () => time < floor || list().some((n) => n.mouth !== undefined);

  /** One of these lines, the one not heard for the longest time. Gives the line, or false. */
  function say(n, lines, urgent = false) {
    const p = person(n); if (!urgent && time < p.last + H.sameGap) return false;
    const ago = (k) => time - (p.lines.get(k) ?? -1e9), free = lines.filter((k) => urgent || ago(k) >= H.lineGap); if (!free.length) return false;
    const most = Math.max(...free.map(ago)), old = free.filter((k) => ago(k) === most), k = old[Math.floor(random() * old.length)];
    if (speak(n, k, of(n).d, urgent) === false) return false;
    p.lines.set(k, time); p.last = time; floor = time + H.floor; return k;
  }
  function quiet(n) { hush(n); of(n).todo = null; n.wave = false; n.attend = 0; }
  function leave(n, from, far) { if (N) { const d = flat(n.p, from) || 1; n.goal = { x: n.p.x + (n.p.x - from.x) / d * N.backOff, z: n.p.z + (n.p.z - from.z) / d * N.backOff, face: Math.atan2(from.x - n.p.x, from.z - n.p.z), back: N.backSpeed }; n.hold = rr([3, 6]); n.attend = 0; return; } const d = flat(n.p, from) || 1; n.goal = { x: n.p.x + (n.p.x - from.x) / d * far, z: n.p.z + (n.p.z - from.z) / d * far }; n.hold = 1.2; n.attend = 0; }

  /** Somebody was hit: the monkeys around look, and one of them may say something. */
  function noticed(v) {
    const m = of(v); if (time < m.told + H.toldGap) return; m.told = time;
    const seen = list().filter((o) => o !== v && calm(o) && flat(o.p, v.p) < H.see); let brave = null;
    for (const o of seen) { const q = of(o); quiet(o); q.grudge = Math.max(q.grudge, time + rr(H.wary)); q.watch = { n: v, t: rr(H.watch) }; }
    if (!H.hitQuiet && time > nextFriend && random() < H.friend) { const can = seen.filter((o) => o.name !== v.name); brave = can[Math.floor(random() * can.length)]; }
    if (brave) { nextFriend = time + H.friendGap; of(brave).todo = { t: rr(H.friendWait), what: 'friend' }; }
  }

  /** You walked into it or slapped it. falls = so hard that it goes down (then update() sees that). */
  function bump(n, d, falls = false) {
    const m = of(n); m.d = d; if (falls || !calm(n)) return;
    if (V) {   // the first push: a word; the next ones: it only shows it (notice.js poke), a word again only if it has not said that one for a long time; the fourth: it steps away
      m.bumps = time - m.bumpAt < V.varyFor ? m.bumps + 1 : 1; m.bumpAt = time; quiet(n); n.attend = H.attend; m.hi = Math.max(m.hi, time + H.afterBump);
      if (m.bumps >= V.varyMost) { m.grudge = Math.max(m.grudge, time + rr(N ? N.softGrudge : H.wary)); return; }
      const p = person(n), free = m.bumps % 2 ? ['bump', 'bump2'].filter((k) => time - (p.lines.get(k) ?? -1e9) >= H.lineGap) : []; if (free.length && !(m.grudge > time)) say(n, free, true); return;
    }
    m.bumps = time - m.bumpAt < H.bumpFor ? m.bumps + 1 : 1; m.bumpAt = time; const cross = m.bumps >= H.bumpMost || m.grudge > time;
    quiet(n); n.attend = H.attend; m.hi = Math.max(m.hi, time + H.afterBump);
    if (cross) { m.grudge = Math.max(m.grudge, time + rr(H.wary)); if (time > m.back && !(H.hitQuiet && m.grudge > time)) { m.back = time + rr(H.backGap); say(n, ['back'], true); } } else say(n, ['bump', 'bump2'], true);
  }

  /** You came near: one greets you, the others do something else or nothing. */
  function greet(n) {
    const m = of(n), p = person(n), others = list().filter((o) => o !== n && calm(o) && of(o).grudge < time && flat(o.p, n.p) < H.group);
    const name = !p.named && time >= nextName, lines = name ? ['hi'] : m.met ? ['again', 'hey1', 'hey2'] : ['hey1', 'hey2'];
    const said = (!m.met || random() < H.talk) && say(n, lines); if (said === 'hi') { p.named = true; nextName = time + H.nameGap; }
    n.attend = rr(H.stay); if (!said || random() < H.wave) n.wave = true;
    m.met = true; m.hi = time + rr(H.hiGap); nextMeet = time + rr(H.between);
    for (let i = others.length - 1; i > 0; i--) { const k = Math.floor(random() * (i + 1)); [others[i], others[k]] = [others[k], others[i]]; }
    let answer = random() < H.answer, wave = random() < H.waveToo;
    for (const o of others) {
      const q = of(o); q.hi = Math.max(q.hi, time + rr(H.hiGap));
      if (answer && o.name !== n.name) { answer = false; q.met = true; q.todo = { t: rr(H.answerWait), what: 'hey' }; }
      else if (wave) { wave = false; q.todo = { t: rr(H.waveWait), what: 'wave' }; }
      else if (random() < H.lookToo) q.todo = { t: rr(H.waveWait), what: 'look' };
    }
  }

  function doIt(n, what) {
    const m = of(n);
    if (what === 'up') { if (m.d < H.hear && !H.hitQuiet) { n.attend = rr(H.stay); say(n, ['up1', 'up2'], true); } }
    else if (what === 'friend') { if (m.d < H.hear) { m.watch = null; n.attend = rr(H.stay); say(n, ['friend'], true); } }
    else if (what === 'hey') { n.attend = rr(H.stay); if (speaking()) m.todo = { t: 0.4, what: 'hey', n: (m.tries = (m.tries || 0) + 1) }; else m.tries = 0; if (m.tries > 6) { m.todo = null; m.tries = 0; } if (!m.todo && !say(n, ['hey1', 'hey2'])) n.wave = true; }
    else if (what === 'wave') { n.attend = rr(H.stay); n.wave = true; }
    else m.glance = rr(H.glance);
  }

  /** Every picture, after the bumping (meet.js). eye = your eyes in the world, vel = your speed. */
  function update(dt, eye, vel) {
    time += dt; if (dt <= 0) return; const all = list(), fast = Math.hypot(vel.x, vel.y, vel.z) > H.slow;
    for (const n of all) { const m = of(n), foot = n.p.y - n.h / 2; m.d = flat(n.p, eye); m.up = eye.y + H.above > foot && eye.y - H.below < foot + n.h; if (!m.ready && m.d < H.load) m.ready = ready(n) !== false; }
    for (const n of all) {   // what happened to it since the last picture
      const m = of(n), hit = n.hp < m.hp - 0.01, over = n.state === 'air' && m.state !== 'air', scare = (n.scared || 0) > m.scared + 0.5;
      if (hit || over) {
        quiet(n); m.watch = null; m.sore = true; m.grudge = Math.max(m.grudge, time + rr(N && !hit ? N.softGrudge : H.grudge));
        if (!H.hitQuiet && !n.child && time >= m.ouch) { m.ouch = time + H.ouchGap; say(n, ['ouch1', 'ouch2'], true); }
        noticed(n);
      } else if (scare) { quiet(n); m.grudge = Math.max(m.grudge, time + rr(H.wary)); }
      if (n.state === 'gone' && m.state !== 'gone') { quiet(n); m.sore = false; }
      m.hp = n.hp; m.scared = n.scared || 0; m.state = n.state;
    }
    let first = null;
    for (const n of all) {
      const m = of(n); n.hold = Math.max(0, (n.hold || 0) - dt); n.gaze = null; if (n.state === 'gone') continue;
      if (!calm(n)) { m.seen = 0; n.wave = false; continue; }
      if (m.sore) { m.sore = false; m.todo = { t: rr(H.upWait), what: 'up' }; }
      if (m.todo && (m.todo.t -= dt) <= 0) { const w = m.todo.what; m.todo = null; doIt(n, w); }
      const angry = m.grudge > time, near = m.up && m.d < H.hello;
      if (angry && m.up && m.d < H.keep && !m.todo && n.mouth === undefined) {   // you hurt it: it keeps away from you
        if (time > m.back && !H.hitQuiet) { m.back = time + rr(H.backGap); say(n, ['back'], true); } if (!(n.hold > 0)) leave(n, eye, H.away);
      }
      n.watching = !!m.watch; if (m.watch) { m.watch.t -= dt; const v = m.watch.n; if (m.watch.t <= 0 || v.state === 'gone') m.watch = null; else { n.gaze = v.p; if (!(n.hold > 0) && !(n.attend > 0)) n.goal = { x: n.p.x, z: n.p.z, face: Math.atan2(v.p.x - n.p.x, v.p.z - n.p.z) }; } }
      // its eyes: on you while it has to do with you, else only a glance now and then
      if (m.glance > 0) m.glance -= dt; else if ((m.next -= dt) <= 0) { m.next = rr(H.rest); m.glance = rr(H.glance); }
      if (!n.gaze && (n.attend > 0 || m.glance > 0 || (angry && m.d < H.hello) || n.mouth !== undefined)) n.gaze = eye;
      if (near && !fast && !angry && !(n.scared > 0) && !m.todo) { m.seen += dt; if (m.seen > m.wait && time > m.hi && (!first || m.d < of(first).d)) first = n; } else m.seen = 0;
    }
    if (first && time > nextMeet && !speaking()) { greet(first); of(first).wait = rr(H.react); }
  }
  /** v99: a gentle hand: it is not cross any more, unless you really hurt it. */
  function soothe(n) { const m = of(n); if (m.grudge > time && n.hp >= m.max) m.grudge = time; }
  return { update, bump, calm, soothe };
}
