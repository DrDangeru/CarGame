// City map data and rendering
// Uses simplified road network for now - can be extended with OpenStreetMap data

export const CITIES = {
  downtown: {
    name: 'Downtown',
    width: 3000,
    height: 3000,
    startX: 500,
    startY: 500,
    roads: generateGridCity(3000, 3000, 200),
    buildings: generateBuildings(3000, 3000, 200),
  },
  suburbs: {
    name: 'Suburbs',
    width: 4000,
    height: 4000,
    startX: 600,
    startY: 600,
    roads: generateSuburbRoads(4000, 4000),
    buildings: generateSuburbBuildings(4000, 4000),
  },
  highway: {
    name: 'Highway Circuit',
    width: 5000,
    height: 3000,
    startX: 500,
    startY: 1500,
    roads: generateHighway(5000, 3000),
    buildings: [],
  },
};

// Generate a grid-based city road network
function generateGridCity(width, height, blockSize) {
  const roads = [];
  const roadWidth = 40;

  // Horizontal roads
  for (let y = blockSize; y < height; y += blockSize) {
    roads.push({
      x1: 0,
      y1: y,
      x2: width,
      y2: y,
      width: roadWidth,
      type: 'horizontal',
    });
  }

  // Vertical roads
  for (let x = blockSize; x < width; x += blockSize) {
    roads.push({
      x1: x,
      y1: 0,
      x2: x,
      y2: height,
      width: roadWidth,
      type: 'vertical',
    });
  }

  // Main avenue (wider)
  roads.push({
    x1: width / 2,
    y1: 0,
    x2: width / 2,
    y2: height,
    width: 60,
    type: 'avenue',
  });

  roads.push({
    x1: 0,
    y1: height / 2,
    x2: width,
    y2: height / 2,
    width: 60,
    type: 'avenue',
  });

  return roads;
}

// Generate buildings for grid city
function generateBuildings(width, height, blockSize) {
  const buildings = [];
  const padding = 50;

  for (let x = padding; x < width - blockSize; x += blockSize) {
    for (let y = padding; y < height - blockSize; y += blockSize) {
      // Skip intersections
      if (x % blockSize < 60 || y % blockSize < 60) continue;

      const buildingWidth = 60 + Math.random() * 60;
      const buildingHeight = 60 + Math.random() * 60;
      const offsetX = 30 + Math.random() * 30;
      const offsetY = 30 + Math.random() * 30;

      buildings.push({
        x: x + offsetX,
        y: y + offsetY,
        width: buildingWidth,
        height: buildingHeight,
        color: getRandomBuildingColor(),
      });
    }
  }

  return buildings;
}

// Generate suburb-style winding roads
function generateSuburbRoads(width, height) {
  const roads = [];
  const roadWidth = 35;

  // Main roads
  roads.push({ x1: 0, y1: height / 2, x2: width, y2: height / 2, width: 50, type: 'main' });
  roads.push({ x1: width / 2, y1: 0, x2: width / 2, y2: height, width: 50, type: 'main' });

  // Curved neighborhood roads
  for (let i = 0; i < 8; i++) {
    const startX = 200 + Math.random() * (width - 400);
    const startY = 200 + Math.random() * (height - 400);
    const endX = startX + (Math.random() - 0.5) * 800;
    const endY = startY + (Math.random() - 0.5) * 800;

    roads.push({
      x1: startX,
      y1: startY,
      x2: Math.max(0, Math.min(width, endX)),
      y2: Math.max(0, Math.min(height, endY)),
      width: roadWidth,
      type: 'residential',
    });
  }

  // Cul-de-sacs
  for (let i = 0; i < 5; i++) {
    const centerX = 300 + Math.random() * (width - 600);
    const centerY = 300 + Math.random() * (height - 600);
    roads.push({
      x1: centerX - 100,
      y1: centerY,
      x2: centerX + 100,
      y2: centerY,
      width: roadWidth,
      type: 'culdesac',
    });
  }

  return roads;
}

// Generate suburb buildings (houses)
function generateSuburbBuildings(width, height) {
  const buildings = [];

  for (let i = 0; i < 100; i++) {
    const x = 100 + Math.random() * (width - 200);
    const y = 100 + Math.random() * (height - 200);

    buildings.push({
      x,
      y,
      width: 30 + Math.random() * 20,
      height: 30 + Math.random() * 20,
      color: getRandomHouseColor(),
      type: 'house',
    });
  }

  return buildings;
}

// Generate highway/race track
function generateHighway(width, height) {
  const roads = [];
  const roadWidth = 80;
  const margin = 200;

  // Oval track
  roads.push({ x1: margin, y1: margin, x2: width - margin, y2: margin, width: roadWidth, type: 'highway' });
  roads.push({ x1: margin, y1: height - margin, x2: width - margin, y2: height - margin, width: roadWidth, type: 'highway' });
  roads.push({ x1: margin, y1: margin, x2: margin, y2: height - margin, width: roadWidth, type: 'highway' });
  roads.push({ x1: width - margin, y1: margin, x2: width - margin, y2: height - margin, width: roadWidth, type: 'highway' });

  // Cross roads
  roads.push({ x1: width / 2, y1: margin, x2: width / 2, y2: height - margin, width: 60, type: 'highway' });
  roads.push({ x1: margin, y1: height / 2, x2: width - margin, y2: height / 2, width: 60, type: 'highway' });

  return roads;
}

function getRandomBuildingColor() {
  const colors = ['#7f8c8d', '#95a5a6', '#bdc3c7', '#6c7a89', '#8e9eab'];
  return colors[Math.floor(Math.random() * colors.length)];
}

function getRandomHouseColor() {
  const colors = ['#e8d5b7', '#f5e6d3', '#d4a574', '#c9b896', '#e6dcc8'];
  return colors[Math.floor(Math.random() * colors.length)];
}

export class CityMap {
  constructor(cityKey = 'downtown') {
    this.city = CITIES[cityKey];
    this.width = this.city.width;
    this.height = this.city.height;
  }

  render(ctx, cameraX, cameraY, canvasWidth, canvasHeight) {
    // Background (grass/ground)
    ctx.fillStyle = '#2d5016';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Only render visible elements
    const viewLeft = cameraX - 100;
    const viewRight = cameraX + canvasWidth + 100;
    const viewTop = cameraY - 100;
    const viewBottom = cameraY + canvasHeight + 100;

    // Render roads
    this.city.roads.forEach((road) => {
      // Check if road is visible
      const minX = Math.min(road.x1, road.x2) - road.width;
      const maxX = Math.max(road.x1, road.x2) + road.width;
      const minY = Math.min(road.y1, road.y2) - road.width;
      const maxY = Math.max(road.y1, road.y2) + road.width;

      if (maxX < viewLeft || minX > viewRight || maxY < viewTop || minY > viewBottom) {
        return;
      }

      this.renderRoad(ctx, road, cameraX, cameraY);
    });

    // Render buildings
    this.city.buildings.forEach((building) => {
      if (
        building.x + building.width < viewLeft ||
        building.x > viewRight ||
        building.y + building.height < viewTop ||
        building.y > viewBottom
      ) {
        return;
      }

      this.renderBuilding(ctx, building, cameraX, cameraY);
    });
  }

  renderRoad(ctx, road, cameraX, cameraY) {
    const x1 = road.x1 - cameraX;
    const y1 = road.y1 - cameraY;
    const x2 = road.x2 - cameraX;
    const y2 = road.y2 - cameraY;

    // Road surface
    ctx.strokeStyle = '#34495e';
    ctx.lineWidth = road.width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Road markings (center line)
    if (road.type === 'avenue' || road.type === 'highway' || road.type === 'main') {
      ctx.strokeStyle = '#f1c40f';
      ctx.lineWidth = 2;
      ctx.setLineDash([20, 20]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      // White dashed line for regular roads
      ctx.strokeStyle = '#ecf0f1';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 15]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  renderBuilding(ctx, building, cameraX, cameraY) {
    const x = building.x - cameraX;
    const y = building.y - cameraY;

    // Building shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(x + 5, y + 5, building.width, building.height);

    // Building body
    ctx.fillStyle = building.color;
    ctx.fillRect(x, y, building.width, building.height);

    // Building outline
    ctx.strokeStyle = '#2c3e50';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, building.width, building.height);

    // Windows (for larger buildings)
    if (building.width > 40 && building.height > 40) {
      ctx.fillStyle = '#3498db';
      const windowSize = 6;
      const windowGap = 12;

      for (let wx = x + 8; wx < x + building.width - 8; wx += windowGap) {
        for (let wy = y + 8; wy < y + building.height - 8; wy += windowGap) {
          ctx.fillRect(wx, wy, windowSize, windowSize);
        }
      }
    }
  }

  isOnRoad(x, y) {
    for (const road of this.city.roads) {
      if (this.pointNearLine(x, y, road.x1, road.y1, road.x2, road.y2, road.width / 2)) {
        return true;
      }
    }
    return false;
  }

  pointNearLine(px, py, x1, y1, x2, y2, threshold) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lengthSquared = dx * dx + dy * dy;

    if (lengthSquared === 0) {
      const dist = Math.sqrt((px - x1) ** 2 + (py - y1) ** 2);
      return dist <= threshold;
    }

    let t = ((px - x1) * dx + (py - y1) * dy) / lengthSquared;
    t = Math.max(0, Math.min(1, t));

    const nearestX = x1 + t * dx;
    const nearestY = y1 + t * dy;
    const dist = Math.sqrt((px - nearestX) ** 2 + (py - nearestY) ** 2);

    return dist <= threshold;
  }
}
