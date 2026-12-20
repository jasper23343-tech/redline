/**
 * Shared ground palette (sRGB hex) so the verge ribbon (world/track) and the terrain (world/env)
 * meet without a visible seam. Convert with new THREE.Color(hex) (three handles sRGB -> linear).
 */
export const PALETTE = {
  grass: 0x5d7436,        // mown verge / meadow grass, late summer
  grassDry: 0x7f8546,     // drier patches
  dirt: 0x6b5a43,         // worn verge edge, tracks
  forestFloor: 0x3b3a26,  // needles and leaf litter
  farmland: 0x8a8150,     // crop fields
  asphalt: 0x3a3b3d,      // public roads / car parks
  canopy: 0x2c3b1f,       // far forest canopy
  rock: 0x7a7468,
};

/** linear tints on the impostor trees per species, set per circuit (world/circuits.ts) before the forest is built */
export const FOREST: { fir: [number, number, number]; broad: [number, number, number] } = {
  fir: [1, 1, 1],
  broad: [1, 1, 1],
};
