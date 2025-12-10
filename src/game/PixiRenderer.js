import { Application, Graphics, Container } from 'pixi.js';
import { worldToScreen, getDepthIndex } from './isometric';

/**
 * PixiJS v8 Isometric Renderer for the car game
 */
export class PixiRenderer {
  constructor(container) {
    this.app = null;
    this.container = container;
    this.worldContainer = null;
    this.camera = { x: 0, y: 0 };
    this.entities = new Map();
  }

  async init() {
    this.app = new Application();
    await this.app.init({
      background: '#1a472a',
      resizeTo: this.container,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    });

    this.container.appendChild(this.app.canvas);

    // World container that moves with camera
    this.worldContainer = new Container();
    this.worldContainer.sortableChildren = true;
    this.app.stage.addChild(this.worldContainer);

    // Center the world
    this.updateCamera(0, 0);

    return this;
  }

  updateCamera(worldX, worldZ) {
    const screen = worldToScreen(worldX, 0, worldZ);
    this.camera.x = screen.x;
    this.camera.y = screen.y;

    const centerX = this.app.screen.width / 2;
    const centerY = this.app.screen.height / 2;
    this.worldContainer.x = centerX - this.camera.x;
    this.worldContainer.y = centerY - this.camera.y;
  }

  /**
   * Draw an isometric road segment
   */
  drawRoad(id, startX, startZ, endX, endZ, width, color = 0x3d3d3d) {
    let road = this.entities.get(id);
    if (!road) {
      road = new Graphics();
      this.worldContainer.addChild(road);
      this.entities.set(id, road);
    }

    road.clear();

    const start = worldToScreen(startX, 0, startZ);
    const end = worldToScreen(endX, 0, endZ);

    // Calculate perpendicular offset for road width
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len === 0) return road;
    
    const nx = (-dy / len) * (width * 0.5);
    const ny = (dx / len) * (width * 0.5);

    // Draw road as polygon - PixiJS v8 syntax
    road.poly([
      { x: start.x - nx, y: start.y - ny },
      { x: start.x + nx, y: start.y + ny },
      { x: end.x + nx, y: end.y + ny },
      { x: end.x - nx, y: end.y - ny },
    ], true);
    road.fill({ color });

    // Center line
    road.moveTo(start.x, start.y);
    road.lineTo(end.x, end.y);
    road.stroke({ width: 1, color: 0xf4d03f });

    road.zIndex = getDepthIndex((startX + endX) / 2, -1, (startZ + endZ) / 2);

    return road;
  }

  /**
   * Draw an isometric building (3D box)
   */
  drawBuilding(id, x, z, width, depth, height, color = 0x7f8c8d) {
    let building = this.entities.get(id);
    if (!building) {
      building = new Graphics();
      this.worldContainer.addChild(building);
      this.entities.set(id, building);
    }

    building.clear();

    const halfW = width / 2;
    const halfD = depth / 2;

    // Calculate corners
    const corners = {
      frontLeft: worldToScreen(x - halfW, 0, z + halfD),
      frontRight: worldToScreen(x + halfW, 0, z + halfD),
      backLeft: worldToScreen(x - halfW, 0, z - halfD),
      backRight: worldToScreen(x + halfW, 0, z - halfD),
      topFrontLeft: worldToScreen(x - halfW, height, z + halfD),
      topFrontRight: worldToScreen(x + halfW, height, z + halfD),
      topBackLeft: worldToScreen(x - halfW, height, z - halfD),
      topBackRight: worldToScreen(x + halfW, height, z - halfD),
    };

    // Parse color for shading
    const baseColor = typeof color === 'string' ? parseInt(color.replace('#', ''), 16) : color;
    const leftColor = this.darkenColor(baseColor, 0.7);
    const rightColor = this.darkenColor(baseColor, 0.85);

    // Left face (darker)
    building.poly([
      corners.frontLeft,
      corners.topFrontLeft,
      corners.topBackLeft,
      corners.backLeft,
    ], true);
    building.fill({ color: leftColor });
    building.stroke({ width: 1, color: 0x2c3e50 });

    // Right face (medium)
    building.poly([
      corners.frontRight,
      corners.topFrontRight,
      corners.topBackRight,
      corners.backRight,
    ], true);
    building.fill({ color: rightColor });
    building.stroke({ width: 1, color: 0x2c3e50 });

    // Top face (lightest)
    building.poly([
      corners.topFrontLeft,
      corners.topFrontRight,
      corners.topBackRight,
      corners.topBackLeft,
    ], true);
    building.fill({ color: baseColor });
    building.stroke({ width: 1, color: 0x2c3e50 });

    // Windows
    this.drawWindows(building, corners, height, width, depth);

    building.zIndex = getDepthIndex(x, height, z);

    return building;
  }

  drawWindows(graphics, corners, height, width, depth) {
    const windowColor = 0x87ceeb;
    const windowRows = Math.max(1, Math.floor(height / 10));
    const windowColsLeft = Math.max(1, Math.floor(depth / 15));
    const windowColsRight = Math.max(1, Math.floor(width / 15));

    // Left face windows
    for (let row = 0; row < windowRows; row++) {
      for (let col = 0; col < windowColsLeft; col++) {
        const t = (row + 0.5) / windowRows;
        const s = (col + 0.5) / windowColsLeft;
        
        const bottomY = corners.frontLeft.y + (corners.backLeft.y - corners.frontLeft.y) * s;
        const topY = corners.topFrontLeft.y + (corners.topBackLeft.y - corners.topFrontLeft.y) * s;
        const wx = corners.frontLeft.x + (corners.backLeft.x - corners.frontLeft.x) * s;
        const wy = bottomY + (topY - bottomY) * (1 - t);
        
        graphics.rect(wx - 2, wy - 3, 4, 5);
        graphics.fill({ color: windowColor });
      }
    }

    // Right face windows
    for (let row = 0; row < windowRows; row++) {
      for (let col = 0; col < windowColsRight; col++) {
        const t = (row + 0.5) / windowRows;
        const s = (col + 0.5) / windowColsRight;
        
        const bottomY = corners.frontRight.y + (corners.backRight.y - corners.frontRight.y) * s;
        const topY = corners.topFrontRight.y + (corners.topBackRight.y - corners.topFrontRight.y) * s;
        const wx = corners.frontRight.x + (corners.backRight.x - corners.frontRight.x) * s;
        const wy = bottomY + (topY - bottomY) * (1 - t);
        
        graphics.rect(wx - 2, wy - 3, 4, 5);
        graphics.fill({ color: windowColor });
      }
    }
  }

  /**
   * Draw the player's car
   */
  drawCar(id, x, z, angle, color = 0xe74c3c) {
    let car = this.entities.get(id);
    if (!car) {
      car = new Container();
      car.sortableChildren = true;
      this.worldContainer.addChild(car);
      this.entities.set(id, car);

      car.body = new Graphics();
      car.addChild(car.body);
    }

    const pos = worldToScreen(x, 0, z);
    car.x = pos.x;
    car.y = pos.y;

    car.body.clear();

    // Car dimensions
    const carLength = 8;
    const carWidth = 4;
    const carHeight = 2;

    // Calculate rotated corners
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    const corners = [
      { dx: -carWidth / 2, dz: -carLength / 2 },
      { dx: carWidth / 2, dz: -carLength / 2 },
      { dx: carWidth / 2, dz: carLength / 2 },
      { dx: -carWidth / 2, dz: carLength / 2 },
    ].map(c => ({
      x: c.dx * cos - c.dz * sin,
      z: c.dx * sin + c.dz * cos,
    }));

    // Shadow
    const shadowPoints = corners.map(c => worldToScreen(c.x, 0, c.z));
    car.body.poly(shadowPoints, true);
    car.body.fill({ color: 0x000000, alpha: 0.3 });

    // Top of car body
    const topPoints = corners.map(c => worldToScreen(c.x, carHeight, c.z));
    
    // Car sides
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4;
      const bottom1 = shadowPoints[i];
      const bottom2 = shadowPoints[next];
      const top1 = topPoints[i];
      const top2 = topPoints[next];

      let faceColor = color;
      if (i === 0) faceColor = this.darkenColor(color, 0.7);
      else if (i === 1) faceColor = this.darkenColor(color, 0.85);
      else if (i === 2) faceColor = color;
      else faceColor = this.darkenColor(color, 0.75);

      car.body.poly([bottom1, top1, top2, bottom2], true);
      car.body.fill({ color: faceColor });
      car.body.stroke({ width: 1, color: 0x2c3e50 });
    }

    // Top of car
    car.body.poly(topPoints, true);
    car.body.fill({ color: this.darkenColor(color, 1.1) });
    car.body.stroke({ width: 1, color: 0x2c3e50 });

    // Headlights
    const frontCenter = worldToScreen(
      -carLength / 2 * sin,
      carHeight * 0.5,
      -carLength / 2 * cos
    );
    car.body.circle(frontCenter.x - 1, frontCenter.y, 1);
    car.body.fill({ color: 0xf4d03f });
    car.body.circle(frontCenter.x + 1, frontCenter.y, 1);
    car.body.fill({ color: 0xf4d03f });

    car.zIndex = getDepthIndex(x, carHeight, z);

    return car;
  }

  darkenColor(color, factor) {
    const r = Math.min(255, Math.floor(((color >> 16) & 0xff) * factor));
    const g = Math.min(255, Math.floor(((color >> 8) & 0xff) * factor));
    const b = Math.min(255, Math.floor((color & 0xff) * factor));
    return (r << 16) | (g << 8) | b;
  }

  /**
   * Draw ground grid
   */
  drawGround(size, tileSize = 40) {
    const ground = new Graphics();
    this.worldContainer.addChild(ground);
    ground.zIndex = -1000;

    const halfSize = size / 2;

    for (let gx = -halfSize; gx <= halfSize; gx += tileSize) {
      const start = worldToScreen(gx, 0, -halfSize);
      const end = worldToScreen(gx, 0, halfSize);
      ground.moveTo(start.x, start.y);
      ground.lineTo(end.x, end.y);
      ground.stroke({ width: 1, color: 0x2d5016, alpha: 0.3 });
    }

    for (let gz = -halfSize; gz <= halfSize; gz += tileSize) {
      const start = worldToScreen(-halfSize, 0, gz);
      const end = worldToScreen(halfSize, 0, gz);
      ground.moveTo(start.x, start.y);
      ground.lineTo(end.x, end.y);
      ground.stroke({ width: 1, color: 0x2d5016, alpha: 0.3 });
    }

    return ground;
  }

  destroy() {
    if (this.app) {
      this.app.destroy(true, { children: true });
      this.app = null;
    }
  }

  get ticker() {
    return this.app?.ticker;
  }
}
