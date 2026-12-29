// v90: monkeys behave in your hands like the people in the user's video (docs/VIDEO_ANALYSIS_v90_copy_npc.md). PURE.
// Its switches add numbers to those of v89 (doll.js, bodies.js, combat.js ask for them); without them everything is v89 again.
/** F = CONFIG.featureValues, on = { stab, heavy, stay, blood, soak, through, firm, smooth, deep }: which switches are on. */
export function copyOf(F, { stab, heavy, stay, blood, soak, through, firm, smooth, deep, flow }) {
  const doll = { ...F.folkDoll, ...(heavy ? F.folkHeavy : null), ...(stay ? F.folkStay : null), ...(stab ? F.folkStab : null), ...(stab && through ? F.folkThrough : null), ...(stab && smooth ? F.bladeSmooth : null), ...(stab && smooth && flow ? F.bladeFlow : null), ...(heavy && firm ? { ...F.folkFirm, heldCalm: F.folkFirm.firmCalm, heldJoint: F.folkFirm.firmJoint, jointCalm: F.folkFirm.firmLimp } : null) };
  return { doll, blade: { ...F.folkBlade, ...(stab ? F.folkStab : null), ...(stab && through ? F.folkThrough : null), ...(stab && smooth ? F.bladeSmooth : null), ...(stab && smooth && flow ? F.bladeFlow : null), ...(stab && deep ? F.throwDeep : null), ...(blood ? F.folkBlood : null), ...(blood && soak ? F.folkSoak : null) } };
}

/** Which point of the skin is nearest to a spot in the world? g = { pos (model units), bone, wei (0..255) } of a drawn model, m = its bones (doll.js draw, seen from 0, 0, 0), p = the spot in model units.
 * Gives that point as it is before any bone moves it: there folk.js paints the stain. Only asked for a new stain. */
export function skinSpot(g, m, p, out = {}) {
  let least = 1e9, best = 0; const { pos, bone, wei } = g; for (let v = 0, n = pos.length / 3; v < n; v++) {
    const a = pos[v * 3], b = pos[v * 3 + 1], c = pos[v * 3 + 2]; let x = 0, y = 0, z = 0, w = 0; for (let i = v * 4; i < v * 4 + 4; i++) { const W = wei[i]; if (W < 2) continue; const o = bone[i] * 12; w += W; x += W * (m[o] * a + m[o + 1] * b + m[o + 2] * c + m[o + 3]); y += W * (m[o + 4] * a + m[o + 5] * b + m[o + 6] * c + m[o + 7]); z += W * (m[o + 8] * a + m[o + 9] * b + m[o + 10] * c + m[o + 11]); }
    x = x / w - p.x; y = y / w - p.y; z = z / w - p.z; const d = x * x + y * y + z * z; if (d < least) { least = d; best = v; }
  }
  out.x = pos[best * 3]; out.y = pos[best * 3 + 1]; out.z = pos[best * 3 + 2]; out.d = Math.sqrt(least); return out;
}
