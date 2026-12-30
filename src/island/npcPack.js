// How the monkeys' big data is packed (PURE, no three.js): differences to the value one stride before, low bytes first, then high bytes, then deflate.
// Nothing is lost: unpack(pack(x)) is x, bit for bit. Made by tools/packNpcs.mjs, read by npcLoad.js.
export function shuffle(a, stride) {
  const w = a.BYTES_PER_ELEMENT, n = a.length, out = new Uint8Array(n * w), u = w === 2 ? new Uint16Array(a.buffer, a.byteOffset, n) : new Uint8Array(a.buffer, a.byteOffset, n);
  for (let i = 0; i < n; i++) { const d = u[i] - (i >= stride ? u[i - stride] : 0); out[i] = d & 255; if (w === 2) out[n + i] = (d >> 8) & 255; }
  return out;
}
export function unshuffle(b, stride, Type) {
  const w = Type.BYTES_PER_ELEMENT, n = b.length / w, u = w === 2 ? new Uint16Array(n) : new Uint8Array(n);
  if (w === 2) for (let i = 0; i < n; i++) u[i] = (b[i] | (b[n + i] << 8)) + (i >= stride ? u[i - stride] : 0); else for (let i = 0; i < n; i++) u[i] = b[i] + (i >= stride ? u[i - stride] : 0);
  return new Type(u.buffer);
}
/** What a level of detail holds: name, numbers per point, kind. */
export const FIELDS = [['pos', 3, Int16Array], ['nor', 3, Int8Array], ['uv', 2, Uint16Array], ['col', 4, Uint8Array], ['bone', 4, Uint8Array], ['wei', 4, Uint8Array], ['mask', 2, Uint8Array], ['idx', 3, Uint16Array]];
