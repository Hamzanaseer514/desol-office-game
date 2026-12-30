// The old fixtures left their shadows in the baked light. This lifts the dark patches on the washroom floors.

// brightness of a texel in the shared-exponent format RGB9E5
const brightness = v => ((v & 511) * 0.21 + ((v >>> 9) & 511) * 0.72 + ((v >>> 18) & 511) * 0.07) * 2 ** ((v >>> 27) - 24);

export function liftShadows(world, mats) {
  const texture = mats.U.tLight.value, data = texture.image?.data, width = texture.image?.width;
  if (!(data instanceof Uint32Array)) return; // no baked light was loaded
  for (const quad of world.quads) {
    if (quad.no < 0 || quad.n[1] !== 1 || !/-wc2?$/.test(world.rooms[quad.no].id)) continue; // floors only
    // every row gets its own middle value: the soft light across the floor stays, shadow shapes go
    for (let y = 0; y < quad.nv; y += 1) {
      const start = (quad.py + y) * width + quad.px;
      const row = Array.from(data.subarray(start, start + quad.nu)).sort((a, b) => brightness(a) - brightness(b));
      data.fill(row[Math.floor(row.length * 0.6)], start, start + quad.nu);
    }
  }
  texture.needsUpdate = true;
}
