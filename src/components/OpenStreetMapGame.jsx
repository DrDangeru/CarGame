import { useRef, useEffect, useState } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useKeyboard } from '../hooks/useKeyboard';
import { REAL_CITIES } from '../game/cities';

// Car marker component that moves on the map
function CarMarker({ position, angle }) {
  const map = useMap();
  const markerRef = useRef(null);

  useEffect(() => {
    if (!markerRef.current) {
      // Create custom car icon
      const carIcon = L.divIcon({
        className: 'car-marker',
        html: `<div class="car-icon" style="transform: rotate(${angle}rad)">
          <svg width="30" height="40" viewBox="0 0 30 40">
            <rect x="2" y="0" width="26" height="40" rx="5" fill="#e74c3c"/>
            <rect x="5" y="5" width="20" height="12" rx="2" fill="#3498db"/>
            <rect x="5" y="30" width="8" height="5" fill="#f1c40f"/>
            <rect x="17" y="30" width="8" height="5" fill="#f1c40f"/>
          </svg>
        </div>`,
        iconSize: [30, 40],
        iconAnchor: [15, 20],
      });

      markerRef.current = L.marker(position, { icon: carIcon }).addTo(map);
    } else {
      markerRef.current.setLatLng(position);
      // Update rotation
      const iconElement = markerRef.current.getElement();
      if (iconElement) {
        const carDiv = iconElement.querySelector('.car-icon');
        if (carDiv) {
          carDiv.style.transform = `rotate(${angle}rad)`;
        }
      }
    }

    // Pan map to follow car smoothly
    map.panTo(position, { animate: true, duration: 0.1 });
  }, [map, position, angle]);

  return null;
}

// Main game component with OSM
export function OpenStreetMapGame() {
  const [selectedCity, setSelectedCity] = useState(null);
  const [gameState, setGameState] = useState('menu');
  const [carState, setCarState] = useState({
    lat: 0,
    lng: 0,
    angle: 0, // radians, 0 = north
    speed: 0,
    velocityLat: 0,
    velocityLng: 0,
  });

  const keys = useKeyboard();
  const gameLoopRef = useRef(null);
  const lastTimeRef = useRef(null);

  // Physics constants (adjusted for lat/lng scale)
  const ACCELERATION = 0.00002;
  const MAX_SPEED = 0.0008;
  const FRICTION = 0.98;
  const TURN_SPEED = 2.5;
  const DRIFT_FACTOR = 0.92;

  // Start game with selected city
  const startGame = (cityKey) => {
    const city = REAL_CITIES[cityKey];
    setSelectedCity(cityKey);
    setCarState({
      lat: city.center[0],
      lng: city.center[1],
      angle: 0,
      speed: 0,
      velocityLat: 0,
      velocityLng: 0,
    });
    setGameState('playing');
  };

  // Game loop
  useEffect(() => {
    if (gameState !== 'playing') return;

    const gameLoop = (timestamp) => {
      if (!lastTimeRef.current) {
        lastTimeRef.current = timestamp;
      }
      const deltaTime = (timestamp - lastTimeRef.current) / 1000;
      lastTimeRef.current = timestamp;

      setCarState((prev) => {
        let { lat, lng, angle, speed, velocityLat, velocityLng } = prev;

        // Acceleration
        if (keys.up) {
          speed = Math.min(MAX_SPEED, speed + ACCELERATION);
        } else if (keys.down) {
          speed = Math.max(-MAX_SPEED / 2, speed - ACCELERATION);
        } else {
          speed *= FRICTION;
          if (Math.abs(speed) < 0.000001) speed = 0;
        }

        // Braking
        if (keys.brake) {
          speed *= 0.95;
        }

        // Steering (only when moving)
        if (Math.abs(speed) > 0.000005) {
          const turnDirection = speed > 0 ? 1 : -1;
          const speedFactor = Math.min(1, Math.abs(speed) / (MAX_SPEED * 0.3));

          if (keys.left) {
            angle -= TURN_SPEED * deltaTime * turnDirection * speedFactor;
          }
          if (keys.right) {
            angle += TURN_SPEED * deltaTime * turnDirection * speedFactor;
          }
        }

        // Calculate target velocity based on car direction
        // In lat/lng: north is +lat, east is +lng
        // angle 0 = north, angle PI/2 = east
        const targetVelocityLat = Math.cos(angle) * speed;
        const targetVelocityLng = Math.sin(angle) * speed;

        // Apply drift
        velocityLat = velocityLat * DRIFT_FACTOR + targetVelocityLat * (1 - DRIFT_FACTOR);
        velocityLng = velocityLng * DRIFT_FACTOR + targetVelocityLng * (1 - DRIFT_FACTOR);

        // Update position
        lat += velocityLat;
        lng += velocityLng;

        return { lat, lng, angle, speed, velocityLat, velocityLng };
      });

      gameLoopRef.current = requestAnimationFrame(gameLoop);
    };

    gameLoopRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
    };
  }, [gameState, keys]);

  // Convert speed to km/h for display
  const displaySpeed = Math.abs(Math.round(carState.speed * 500000));

  return (
    <div className="game-container">
      {gameState === 'menu' && (
        <div className="menu-overlay">
          <h1>🏎️ City Racer</h1>
          <p>Choose a real city to race in:</p>
          <div className="city-grid">
            {Object.entries(REAL_CITIES).map(([key, city]) => (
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

      {gameState === 'playing' && selectedCity && (
        <>
          <MapContainer
            center={REAL_CITIES[selectedCity].center}
            zoom={REAL_CITIES[selectedCity].zoom}
            className="game-map"
            zoomControl={false}
            dragging={false}
            scrollWheelZoom={false}
            doubleClickZoom={false}
            keyboard={false}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <CarMarker
              position={[carState.lat, carState.lng]}
              angle={carState.angle}
              speed={carState.speed}
            />
          </MapContainer>

          <div className="game-hud">
            <div className="city-name">{REAL_CITIES[selectedCity].name}</div>
            <div className="speed-display">
              <span className="speed-value">{displaySpeed}</span>
              <span className="speed-unit">km/h</span>
            </div>
            <div className="coordinates">
              {carState.lat.toFixed(5)}, {carState.lng.toFixed(5)}
            </div>
            <div className="hud-buttons">
              <button
                onClick={() => {
                  const city = REAL_CITIES[selectedCity];
                  setCarState({
                    lat: city.center[0],
                    lng: city.center[1],
                    angle: 0,
                    speed: 0,
                    velocityLat: 0,
                    velocityLng: 0,
                  });
                }}
                className="hud-button"
              >
                Reset
              </button>
              <button onClick={() => setGameState('menu')} className="hud-button">
                Menu
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
