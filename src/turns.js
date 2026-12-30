// What may be downloaded when (v108). PURE. The start asks only for what it needs; everything else waits here until the game runs and then comes one after the other, the most important first.
// On a slow line everything at once meant: nothing for minutes.   const done = await turns.take('people'); ... download ...; done();
export const ORDER = ['trims', 'mall', 'details', 'people'];
export function makeTurns(order = ORDER) {
  let open = false, busy = null; const wait = [], T = { log: [], get busy() { return busy; }, get waiting() { return wait.map((w) => w.name); },
    take: (name) => new Promise((go) => { wait.push({ name, go }); next(); }), open() { open = true; next(); } };
  const rank = (n) => { const i = order.indexOf(n); return i < 0 ? order.length : i; };
  function next() {
    if (!open || busy || !wait.length) return; wait.sort((a, b) => rank(a.name) - rank(b.name)); const { name, go } = wait.shift(); busy = name; T.log.push(name); let over = false;
    const done = () => { if (over) return; over = true; clearTimeout(t); busy = null; next(); }, t = setTimeout(done, 180000); t.unref?.(); go(done);      // (a download that never ends does not hold up the others for ever)
  }
  return T;
}
export const turns = makeTurns();
/** f() when it is its turn; the next one starts when f's promise is over, good or bad. */
export async function inTurn(name, f) { const done = await turns.take(name); try { return await f(); } finally { done(); } }
