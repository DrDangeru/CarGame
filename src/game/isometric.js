// Isometric projection utilities
// Standard isometric: 2:1 ratio (26.565° angle)

const ISO_ANGLE = Math.atan(0.5); // ~26.565 degrees
const COS_ISO = Math.cos(ISO_ANGLE);
const SIN_ISO = Math.sin(ISO_ANGLE);

/**
 * Convert world coordinates (x, y, z) to screen coordinates (screenX, screenY)
 * x = east/west, y = height, z = north/south
 */
export function worldToScreen(x, y, z) {
  // Standard isometric projection
  const screenX = (x - z);
  const screenY = (x + z) * 0.5 - y;
  return { x: screenX, y: screenY };
}

/**
 * Convert screen coordinates back to world coordinates (assuming y=0 ground plane)
 */
export function screenToWorld(screenX, screenY) {
  const x = (screenX + screenY * 2) / 2;
  const z = (screenY * 2 - screenX) / 2;
  return { x, y: 0, z };
}

/**
 * Calculate z-index for depth sorting
 * Objects further from camera (higher x + z) should be drawn first
 */
export function getDepthIndex(x, y, z) {
  // Higher values = drawn later (on top)
  return x + z + y * 0.01;
}

/**
 * Sort entities by depth for proper isometric rendering
 */
export function sortByDepth(entities) {
  return entities.sort((a, b) => {
    const depthA = getDepthIndex(a.worldX, a.worldY || 0, a.worldZ);
    const depthB = getDepthIndex(b.worldX, b.worldY || 0, b.worldZ);
    return depthA - depthB;
  });
}
