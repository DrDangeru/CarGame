import { useRef, useState, useEffect, useCallback } from 'react';
import { PixiRenderer } from '../game/PixiRenderer';
import { SOFIA_CITY } from '../game/SofiaMapData';

export function PixiGame() {
  const containerRef = useRef(null);
  const rendererRef = useRef(null);
  const keysRef = useRef({});
  const carStateRef = useRef({ x: 0, z: 0, angle: 0, speed: 0 });
  
  const [gameState, setGameState] = useState('menu');
  const [displaySpeed, setDisplaySpeed] = useState(0);

  // Initialize car position
  const initializeCarPosition = useCallback(() => {
    const startPos = SOFIA_CITY.getStartPosition();
    carStateRef.current = {
      x: startPos.x,
      z: startPos.z,
      angle: 0,
      speed: 0,
    };
    setDisplaySpeed(0);
  }, []);

  // Game loop
  const gameLoop = useCallback((delta) => {
    const renderer = rendererRef.current;
    if (!renderer) return;

    const car = carStateRef.current;
    const keys = keysRef.current;
    const dt = delta / 60; // Normalize delta

    // Physics constants
    const acceleration = 80;
    const maxSpeed = 120;
    const turnSpeed = 2.5;
    const friction = 0.98;
    const brakeForce = 0.92;

    // Acceleration
    if (keys.up) {
      car.speed = Math.min(car.speed + acceleration * dt, maxSpeed);
    }
    if (keys.down) {
      car.speed = Math.max(car.speed - acceleration * dt, -maxSpeed / 2);
    }

    // Braking
    if (keys.space) {
      car.speed *= brakeForce;
    }

    // Turning (only when moving)
    if (Math.abs(car.speed) > 0.5) {
      const turnMultiplier = car.speed > 0 ? 1 : -1;
      if (keys.left) {
        car.angle += turnSpeed * dt * turnMultiplier;
      }
      if (keys.right) {
        car.angle -= turnSpeed * dt * turnMultiplier;
      }
    }

    // Apply friction
    car.speed *= friction;

    // Update position
    car.x -= Math.sin(car.angle) * car.speed * dt;
    car.z -= Math.cos(car.angle) * car.speed * dt;

    // Update renderer
    renderer.drawCar('player', car.x, car.z, car.angle, 0xe74c3c);
    renderer.updateCamera(car.x, car.z);

    // Update HUD (throttled)
    const speedKmh = Math.abs(Math.round((car.speed || 0) * 3.6));
    setDisplaySpeed(isNaN(speedKmh) ? 0 : speedKmh);
  }, []);

  // Initialize PixiJS
  useEffect(() => {
    if (gameState !== 'playing' || !containerRef.current) return;

    let renderer = null;

    const initRenderer = async () => {
      renderer = new PixiRenderer(containerRef.current);
      await renderer.init();
      rendererRef.current = renderer;

      // Draw ground
      renderer.drawGround(SOFIA_CITY.mapSize);

      // Draw roads
      const roads = SOFIA_CITY.getRoads();
      roads.forEach((road, i) => {
        renderer.drawRoad(
          `road-${i}`,
          road.start[0], road.start[2],
          road.end[0], road.end[2],
          road.width
        );
      });

      // Draw buildings
      const buildings = SOFIA_CITY.getBuildings();
      buildings.forEach((building, i) => {
        const color = typeof building.color === 'string' 
          ? parseInt(building.color.replace('#', ''), 16) 
          : building.color;
        renderer.drawBuilding(
          `building-${i}`,
          building.position[0], building.position[2],
          building.width, building.depth, building.height,
          color
        );
      });

      // Draw initial car
      const startPos = SOFIA_CITY.getStartPosition();
      renderer.drawCar('player', startPos.x, startPos.z, 0, 0xe74c3c);
      renderer.updateCamera(startPos.x, startPos.z);

      // Start game loop
      renderer.ticker.add(gameLoop);
    };

    initRenderer();

    return () => {
      if (renderer) {
        renderer.ticker?.remove(gameLoop);
        renderer.destroy();
        rendererRef.current = null;
      }
    };
  }, [gameState, gameLoop]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();
      if (key === 'arrowup' || key === 'w') keysRef.current.up = true;
      if (key === 'arrowdown' || key === 's') keysRef.current.down = true;
      if (key === 'arrowleft' || key === 'a') keysRef.current.left = true;
      if (key === 'arrowright' || key === 'd') keysRef.current.right = true;
      if (key === ' ') keysRef.current.space = true;
    };

    const handleKeyUp = (e) => {
      const key = e.key.toLowerCase();
      if (key === 'arrowup' || key === 'w') keysRef.current.up = false;
      if (key === 'arrowdown' || key === 's') keysRef.current.down = false;
      if (key === 'arrowleft' || key === 'a') keysRef.current.left = false;
      if (key === 'arrowright' || key === 'd') keysRef.current.right = false;
      if (key === ' ') keysRef.current.space = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const startGame = () => {
    initializeCarPosition();
    setGameState('playing');
  };

  const resetCar = () => {
    initializeCarPosition();
    if (rendererRef.current) {
      const startPos = SOFIA_CITY.getStartPosition();
      rendererRef.current.drawCar('player', startPos.x, startPos.z, 0, 0xe74c3c);
      rendererRef.current.updateCamera(startPos.x, startPos.z);
    }
  };

  return (
    <div className="game-container">
      {gameState === 'menu' && (
        <div className="menu-overlay">
          <h1>🏎️ Sofia City Racer</h1>
          <p>Drive through the streets of Sofia, Bulgaria!</p>
          <p className="engine-badge">Powered by PixiJS</p>
          <div className="city-buttons">
            <button onClick={startGame} className="city-button sofia-button">
              🇧🇬 {SOFIA_CITY.name}
            </button>
          </div>
          <p className="map-info">Area: NDK & Vitosha Boulevard</p>
          <div className="controls-info">
            <h3>Controls</h3>
            <p>⬆️ W / Arrow Up - Accelerate</p>
            <p>⬇️ S / Arrow Down - Reverse</p>
            <p>⬅️ A / Arrow Left - Turn Left</p>
            <p>➡️ D / Arrow Right - Turn Right</p>
            <p>Space - Brake</p>
          </div>
        </div>
      )}

      {gameState === 'playing' && (
        <>
          <div 
            ref={containerRef} 
            className="pixi-container"
            style={{ width: '100vw', height: '100vh' }}
          />
          
          <div className="game-hud">
            <div className="city-name">🇧🇬 {SOFIA_CITY.name}</div>
            <div className="speed-display">
              <span className="speed-value">{displaySpeed}</span>
              <span className="speed-unit">km/h</span>
            </div>
            <div className="hud-buttons">
              <button onClick={resetCar} className="hud-button">Reset</button>
              <button onClick={() => setGameState('menu')} className="hud-button">Menu</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
