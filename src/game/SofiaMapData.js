// Sofia, Bulgaria - Grid-based city layout inspired by real street patterns
// All coordinates in meters, centered at origin (0,0)

// Block size constants (typical European city block)
const BLOCK_SIZE = 80;  // meters per city block
const STREET_WIDTH = 12; // regular street
const AVENUE_WIDTH = 20; // main avenue
const BOULEVARD_WIDTH = 28; // major boulevard

// Generate a grid of streets
function generateStreetGrid() {
  const roads = [];
  const gridSize = 5; // 5x5 blocks = ~400m area
  const halfGrid = gridSize * BLOCK_SIZE / 2;
  
  // Horizontal streets (East-West)
  for (let i = -gridSize; i <= gridSize; i++) {
    const z = i * BLOCK_SIZE;
    const isMainStreet = i === 0;
    roads.push({
      name: i === 0 ? 'Vitosha Blvd' : `Street ${i}`,
      start: [-halfGrid - 50, 0, z],
      end: [halfGrid + 50, 0, z],
      width: isMainStreet ? BOULEVARD_WIDTH : STREET_WIDTH
    });
  }
  
  // Vertical streets (North-South)
  for (let i = -gridSize; i <= gridSize; i++) {
    const x = i * BLOCK_SIZE;
    const isMainStreet = i === 0;
    roads.push({
      name: i === 0 ? 'Graf Ignatiev St' : `Avenue ${i}`,
      start: [x, 0, -halfGrid - 50],
      end: [x, 0, halfGrid + 50],
      width: isMainStreet ? AVENUE_WIDTH : STREET_WIDTH
    });
  }
  
  return roads;
}

// Generate buildings in city blocks (between streets)
function generateBuildings() {
  const buildings = [];
  const gridSize = 5;
  const colors = ['#7f8c8d', '#95a5a6', '#bdc3c7', '#a9a9a9', '#8e9eab', '#6c7a89'];
  
  // Place buildings in each block
  for (let bx = -gridSize; bx < gridSize; bx++) {
    for (let bz = -gridSize; bz < gridSize; bz++) {
      // Block center
      const blockCenterX = bx * BLOCK_SIZE + BLOCK_SIZE / 2;
      const blockCenterZ = bz * BLOCK_SIZE + BLOCK_SIZE / 2;
      
      // Skip the center block (make it a plaza/park)
      if (bx === 0 && bz === 0) {
        // NDK - large building in center
        buildings.push({
          name: 'NDK',
          position: [blockCenterX, 0, blockCenterZ],
          width: 60,
          depth: 40,
          height: 25,
          color: '#5d6d7e'
        });
        continue;
      }
      
      // Building margin from street
      const margin = STREET_WIDTH / 2 + 5;
      const buildingArea = BLOCK_SIZE - margin * 2;
      
      // Determine building layout based on block position
      const distFromCenter = Math.abs(bx) + Math.abs(bz);
      
      if (distFromCenter <= 2) {
        // Central area - larger commercial buildings
        const height = 15 + Math.random() * 25;
        buildings.push({
          name: `Building ${bx}_${bz}`,
          position: [blockCenterX, 0, blockCenterZ],
          width: buildingArea * 0.8,
          depth: buildingArea * 0.8,
          height: height,
          color: colors[Math.floor(Math.random() * colors.length)]
        });
      } else {
        // Outer area - multiple smaller buildings per block
        const numBuildings = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < numBuildings; i++) {
          const offsetX = (Math.random() - 0.5) * buildingArea * 0.6;
          const offsetZ = (Math.random() - 0.5) * buildingArea * 0.6;
          const width = 15 + Math.random() * 20;
          const depth = 15 + Math.random() * 20;
          const height = 10 + Math.random() * 30;
          
          buildings.push({
            name: `Building ${bx}_${bz}_${i}`,
            position: [blockCenterX + offsetX, 0, blockCenterZ + offsetZ],
            width: width,
            depth: depth,
            height: height,
            color: colors[Math.floor(Math.random() * colors.length)]
          });
        }
      }
    }
  }
  
  return buildings;
}

// Cache the generated data
let cachedRoads = null;
let cachedBuildings = null;

export function getSofiaRoads() {
  if (!cachedRoads) {
    cachedRoads = generateStreetGrid();
  }
  return cachedRoads;
}

export function getSofiaBuildings() {
  if (!cachedBuildings) {
    cachedBuildings = generateBuildings();
  }
  return cachedBuildings;
}

// Starting position (on Vitosha Blvd)
export function getSofiaStartPosition() {
  return { x: -150, z: 0 };
}

// Map bounds
export const SOFIA_MAP_SIZE = 1000; // meters

export const SOFIA_CITY = {
  name: 'Sofia, Bulgaria',
  center: { lat: 42.6977, lng: 23.3219 },
  getRoads: getSofiaRoads,
  getBuildings: getSofiaBuildings,
  getStartPosition: getSofiaStartPosition,
  mapSize: SOFIA_MAP_SIZE
};
