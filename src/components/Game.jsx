import { useRef, useEffect, useCallback, useState } from 'react';
import { useGameLoop } from '../hooks/useGameLoop';
import { useKeyboard } from '../hooks/useKeyboard';
import { Car } from '../game/Car';
import { CityMap, CITIES } from '../game/CityMap';

export function Game() {
  const canvasRef = useRef(null);
  const carRef = useRef(null);
  const mapRef = useRef(null);
  const [selectedCity, setSelectedCity] = useState('downtown');
  const [gameState, setGameState] = useState('menu'); // menu, playing, paused
  const [speed, setSpeed] = useState(0);
  const [offRoad, setOffRoad] = useState(false);

  const keys = useKeyboard();

  // Initialize game
  useEffect(() => {
    const city = CITIES[selectedCity];
    mapRef.current = new CityMap(selectedCity);
    carRef.current = new Car(city.startX, city.startY, 0);
  }, [selectedCity]);

  // Game loop
  const gameLoop = useCallback(
    (deltaTime) => {
      if (gameState !== 'playing') return;

      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      const car = carRef.current;
      const map = mapRef.current;

      if (!car || !map) return;

      // Update car
      car.update(deltaTime, keys);

      // Check if on road
      const onRoad = map.isOnRoad(car.x, car.y);
      setOffRoad(!onRoad);

      // Slow down off-road
      if (!onRoad) {
        car.speed *= 0.98;
      }

      // Keep car in bounds
      car.x = Math.max(20, Math.min(map.width - 20, car.x));
      car.y = Math.max(20, Math.min(map.height - 20, car.y));

      // Camera follows car
      const cameraX = car.x - canvas.width / 2;
      const cameraY = car.y - canvas.height / 2;

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Render map
      map.render(ctx, cameraX, cameraY, canvas.width, canvas.height);

      // Render car
      car.render(ctx, cameraX, cameraY);

      // Update speed display
      setSpeed(Math.abs(Math.round(car.speed)));
    },
    [gameState, keys]
  );

  useGameLoop(gameLoop);

  // Handle canvas resize
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const startGame = (city) => {
    setSelectedCity(city);
    setGameState('playing');
  };

  const resetGame = () => {
    const city = CITIES[selectedCity];
    carRef.current = new Car(city.startX, city.startY, 0);
  };

  return (
    <div className="game-container">
      <canvas ref={canvasRef} className="game-canvas" />

      {gameState === 'menu' && (
        <div className="menu-overlay">
          <h1>🏎️ City Racer</h1>
          <p>Choose a city to race in:</p>
          <div className="city-buttons">
            {Object.entries(CITIES).map(([key, city]) => (
              <button key={key} onClick={() => startGame(key)} className="city-button">
                {city.name}
              </button>
            ))}
          </div>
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
        <div className="game-hud">
          <div className="speed-display">
            <span className="speed-value">{speed}</span>
            <span className="speed-unit">km/h</span>
          </div>
          {offRoad && <div className="off-road-warning">⚠️ OFF ROAD</div>}
          <div className="hud-buttons">
            <button onClick={resetGame} className="hud-button">
              Reset
            </button>
            <button onClick={() => setGameState('menu')} className="hud-button">
              Menu
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
