import { useRef, useState, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SOFIA_CITY } from '../game/SofiaMapData';

// Generic 3D Building Component
function Building({ position, width, depth, height, color }) {
  
  // Create window texture procedurally
  const windowTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    
    // Building face
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 64, 64);
    
    // Windows
    ctx.fillStyle = '#87CEEB';
    for (let x = 8; x < 56; x += 16) {
      for (let y = 8; y < 56; y += 16) {
        ctx.fillRect(x, y, 10, 12);
      }
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
  }, [color]);

  return (
    <group position={position}>
      {/* Main building body */}
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial map={windowTexture} />
      </mesh>
      {/* Roof */}
      <mesh position={[0, height + 0.5, 0]}>
        <boxGeometry args={[width + 1, 1, depth + 1]} />
        <meshStandardMaterial color="#4a4a4a" />
      </mesh>
    </group>
  );
}

// Generic Street/Road Component
function Road({ start, end, width }) {
  const length = Math.sqrt(
    Math.pow(end[0] - start[0], 2) + Math.pow(end[2] - start[2], 2)
  );
  const angle = Math.atan2(end[2] - start[2], end[0] - start[0]);
  const midX = (start[0] + end[0]) / 2;
  const midZ = (start[2] + end[2]) / 2;

  // Road texture with lane markings
  const roadTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    
    // Asphalt
    ctx.fillStyle = '#3d3d3d';
    ctx.fillRect(0, 0, 128, 32);
    
    // Center line (dashed yellow)
    ctx.strokeStyle = '#f4d03f';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.lineTo(128, 16);
    ctx.stroke();
    
    // Edge lines (white)
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(128, 2);
    ctx.moveTo(0, 30);
    ctx.lineTo(128, 30);
    ctx.stroke();
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(length / 20, 1);
    return texture;
  }, [length]);

  return (
    <mesh 
      position={[midX, 0.01, midZ]} 
      rotation={[-Math.PI / 2, 0, angle]}
      receiveShadow
    >
      <planeGeometry args={[length, width]} />
      <meshStandardMaterial map={roadTexture} />
    </mesh>
  );
}

// Intersection Component
function Intersection({ position, size }) {
  return (
    <mesh position={[position[0], 0.02, position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial color="#3d3d3d" />
    </mesh>
  );
}

// Generic 3D Car Component
function Car3D({ position, rotation, color = '#e74c3c' }) {
  const carRef = useRef();
  
  return (
    <group ref={carRef} position={position} rotation={[0, rotation, 0]}>
      {/* Car body */}
      <mesh position={[0, 1, 0]} castShadow>
        <boxGeometry args={[4, 1.5, 8]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {/* Car roof/cabin */}
      <mesh position={[0, 2, 0.5]} castShadow>
        <boxGeometry args={[3.5, 1.2, 4]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {/* Windshield */}
      <mesh position={[0, 2, -1.5]} rotation={[0.3, 0, 0]}>
        <planeGeometry args={[3, 1.2]} />
        <meshStandardMaterial color="#87CEEB" transparent opacity={0.7} />
      </mesh>
      {/* Wheels */}
      {[[-1.5, 0.5, 2.5], [1.5, 0.5, 2.5], [-1.5, 0.5, -2.5], [1.5, 0.5, -2.5]].map((pos, i) => (
        <mesh key={i} position={pos} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.6, 0.6, 0.4, 16]} />
          <meshStandardMaterial color="#1a1a1a" />
        </mesh>
      ))}
      {/* Headlights */}
      <mesh position={[-1.2, 1, -4]}>
        <boxGeometry args={[0.6, 0.4, 0.1]} />
        <meshStandardMaterial color="#f4d03f" emissive="#f4d03f" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[1.2, 1, -4]}>
        <boxGeometry args={[0.6, 0.4, 0.1]} />
        <meshStandardMaterial color="#f4d03f" emissive="#f4d03f" emissiveIntensity={0.5} />
      </mesh>
      {/* Taillights */}
      <mesh position={[-1.2, 1, 4]}>
        <boxGeometry args={[0.6, 0.4, 0.1]} />
        <meshStandardMaterial color="#ff0000" emissive="#ff0000" emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[1.2, 1, 4]}>
        <boxGeometry args={[0.6, 0.4, 0.1]} />
        <meshStandardMaterial color="#ff0000" emissive="#ff0000" emissiveIntensity={0.3} />
      </mesh>
    </group>
  );
}

// NPC Car that moves along roads
function NPCCar({ roadPath, speed = 20, color = '#3498db' }) {
  const carRef = useRef();
  const progressRef = useRef(0);
  
  useFrame((state, delta) => {
    if (!carRef.current || roadPath.length < 2) return;
    
    progressRef.current += delta * speed;
    const totalLength = roadPath.length - 1;
    const normalizedProgress = (progressRef.current % (totalLength * 100)) / 100;
    const segmentIndex = Math.floor(normalizedProgress);
    const segmentProgress = normalizedProgress - segmentIndex;
    
    if (segmentIndex < roadPath.length - 1) {
      const start = roadPath[segmentIndex];
      const end = roadPath[segmentIndex + 1];
      
      carRef.current.position.x = start[0] + (end[0] - start[0]) * segmentProgress;
      carRef.current.position.z = start[2] + (end[2] - start[2]) * segmentProgress;
      
      const angle = Math.atan2(end[0] - start[0], end[2] - start[2]);
      carRef.current.rotation.y = angle;
    }
  });
  
  return (
    <group ref={carRef} position={[roadPath[0]?.[0] || 0, 0, roadPath[0]?.[2] || 0]}>
      <Car3D position={[0, 0, 0]} rotation={0} color={color} />
    </group>
  );
}

// Ground plane
function Ground({ size }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial color="#4a7c59" />
    </mesh>
  );
}

// Isometric Camera Controller - reads from ref, no React re-renders
function CameraController({ carStateRef }) {
  const { camera } = useThree();
  
  useFrame(() => {
    const car = carStateRef.current;
    // Isometric angle: 45 degrees horizontal, ~35.264 degrees vertical
    const distance = 400;
    const isoAngle = Math.PI / 4;
    const elevation = Math.atan(1 / Math.sqrt(2));
    
    camera.position.set(
      car.x + distance * Math.cos(elevation) * Math.sin(isoAngle),
      distance * Math.sin(elevation),
      car.z + distance * Math.cos(elevation) * Math.cos(isoAngle)
    );
    
    camera.lookAt(car.x, 0, car.z);
  });
  
  return null;
}

// Player controlled car - optimized to avoid React state updates in render loop
function PlayerCar({ carStateRef, onSpeedChange, keys }) {
  const carRef = useRef();
  const frameCount = useRef(0);
  
  useFrame((state, delta) => {
    if (!carRef.current) return;
    
    const acceleration = 50;
    const maxSpeed = 80;
    const turnSpeed = 2;
    const friction = 0.98;
    const brakeForce = 0.9;
    
    const car = carStateRef.current;
    
    // Acceleration
    if (keys.current?.up) {
      car.speed = Math.min(car.speed + acceleration * delta, maxSpeed);
    }
    if (keys.current?.down) {
      car.speed = Math.max(car.speed - acceleration * delta, -maxSpeed / 2);
    }
    
    // Braking
    if (keys.current?.space) {
      car.speed *= brakeForce;
    }
    
    // Turning (only when moving)
    if (Math.abs(car.speed) > 0.5) {
      const turnMultiplier = car.speed > 0 ? 1 : -1;
      if (keys.current?.left) {
        car.angle += turnSpeed * delta * turnMultiplier;
      }
      if (keys.current?.right) {
        car.angle -= turnSpeed * delta * turnMultiplier;
      }
    }
    
    // Apply friction
    car.speed *= friction;
    
    // Update position
    car.x -= Math.sin(car.angle) * car.speed * delta;
    car.z -= Math.cos(car.angle) * car.speed * delta;
    
    // Update mesh directly (no React state!)
    carRef.current.position.x = car.x;
    carRef.current.position.z = car.z;
    carRef.current.rotation.y = car.angle;
    
    // Only update React state for HUD every 10 frames
    frameCount.current++;
    if (frameCount.current % 10 === 0) {
      onSpeedChange(car.speed);
    }
  });
  
  return (
    <group ref={carRef}>
      <Car3D position={[0, 0, 0]} rotation={0} color="#e74c3c" />
    </group>
  );
}

// Convert 2D map data to 3D scene - Sofia, Bulgaria
function SofiaCityScene({ carStateRef, onSpeedChange, keys }) {
  // Get Sofia map data - computed once
  const buildings = useMemo(() => SOFIA_CITY.getBuildings(), []);
  const roads = useMemo(() => SOFIA_CITY.getRoads(), []);
  
  // Generate NPC car paths from roads
  const npcPaths = useMemo(() => {
    const sofiaRoads = SOFIA_CITY.getRoads();
    const paths = [];
    // Use Vitosha Blvd and other main roads for NPC cars
    for (let i = 0; i < Math.min(5, sofiaRoads.length); i++) {
      const road = sofiaRoads[i];
      paths.push([road.start, road.end]);
    }
    return paths;
  }, []);
  
  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[200, 300, 200]}
        intensity={1.2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-far={1000}
        shadow-camera-left={-500}
        shadow-camera-right={500}
        shadow-camera-top={500}
        shadow-camera-bottom={-500}
      />
      
      {/* Ground - Sofia city area */}
      <Ground size={SOFIA_CITY.mapSize * 2} />
      
      {/* Roads */}
      {roads.map((road, i) => (
        <Road key={`road-${i}`} start={road.start} end={road.end} width={road.width} />
      ))}
      
      {/* Buildings */}
      {buildings.map((building, i) => (
        <Building
          key={`building-${i}`}
          position={building.position}
          width={building.width}
          depth={building.depth}
          height={building.height}
          color={building.color}
        />
      ))}
      
      {/* Player Car */}
      <PlayerCar carStateRef={carStateRef} onSpeedChange={onSpeedChange} keys={keys} />
      
      {/* NPC Cars */}
      {npcPaths.map((path, i) => (
        <NPCCar 
          key={`npc-${i}`} 
          roadPath={path} 
          speed={10 + i * 3} 
          color={['#3498db', '#9b59b6', '#1abc9c', '#f39c12', '#e74c3c'][i % 5]} 
        />
      ))}
      
      {/* Camera */}
      <CameraController carStateRef={carStateRef} />
    </>
  );
}

// Main Isometric Game Component - Sofia, Bulgaria
export function IsometricGame() {
  const [gameState, setGameState] = useState('menu');
  const [displaySpeed, setDisplaySpeed] = useState(0);
  const keys = useRef({});
  
  // Use ref for car state to avoid re-renders during game loop
  const carStateRef = useRef({ x: 0, z: 0, angle: 0, speed: 0 });
  
  // Initialize car position for Sofia
  const initializeCarPosition = () => {
    const startPos = SOFIA_CITY.getStartPosition();
    carStateRef.current = {
      x: startPos.x,
      z: startPos.z,
      angle: 0,
      speed: 0,
    };
    setDisplaySpeed(0);
  };
  
  // Callback for speed updates (throttled in PlayerCar)
  const handleSpeedChange = (speed) => {
    setDisplaySpeed(Math.abs(Math.round(speed * 3.6)));
  };
  
  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();
      if (key === 'arrowup' || key === 'w') keys.current.up = true;
      if (key === 'arrowdown' || key === 's') keys.current.down = true;
      if (key === 'arrowleft' || key === 'a') keys.current.left = true;
      if (key === 'arrowright' || key === 'd') keys.current.right = true;
      if (key === ' ') keys.current.space = true;
    };
    
    const handleKeyUp = (e) => {
      const key = e.key.toLowerCase();
      if (key === 'arrowup' || key === 'w') keys.current.up = false;
      if (key === 'arrowdown' || key === 's') keys.current.down = false;
      if (key === 'arrowleft' || key === 'a') keys.current.left = false;
      if (key === 'arrowright' || key === 'd') keys.current.right = false;
      if (key === ' ') keys.current.space = false;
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
  };
  
  return (
    <div className="game-container">
      {gameState === 'menu' && (
        <div className="menu-overlay">
          <h1>🏎️ Sofia City Racer</h1>
          <p>Drive through the streets of Sofia, Bulgaria!</p>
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
          <Canvas 
            shadows 
            className="game-canvas"
            style={{ width: '100vw', height: '100vh' }}
            camera={{ position: [300, 300, 300], zoom: 1.5 }}
            orthographic
          >
            <SofiaCityScene
              carStateRef={carStateRef}
              onSpeedChange={handleSpeedChange}
              keys={keys}
            />
          </Canvas>
          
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
