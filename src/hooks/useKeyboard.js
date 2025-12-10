import { useState, useEffect } from 'react';

export function useKeyboard() {
  const [keys, setKeys] = useState({
    up: false,
    down: false,
    left: false,
    right: false,
    brake: false,
  });

  useEffect(() => {
    const handleKeyDown = (e) => {
      setKeys((prev) => {
        const newKeys = { ...prev };
        switch (e.code) {
          case 'ArrowUp':
          case 'KeyW':
            newKeys.up = true;
            break;
          case 'ArrowDown':
          case 'KeyS':
            newKeys.down = true;
            break;
          case 'ArrowLeft':
          case 'KeyA':
            newKeys.left = true;
            break;
          case 'ArrowRight':
          case 'KeyD':
            newKeys.right = true;
            break;
          case 'Space':
            newKeys.brake = true;
            break;
        }
        return newKeys;
      });
    };

    const handleKeyUp = (e) => {
      setKeys((prev) => {
        const newKeys = { ...prev };
        switch (e.code) {
          case 'ArrowUp':
          case 'KeyW':
            newKeys.up = false;
            break;
          case 'ArrowDown':
          case 'KeyS':
            newKeys.down = false;
            break;
          case 'ArrowLeft':
          case 'KeyA':
            newKeys.left = false;
            break;
          case 'ArrowRight':
          case 'KeyD':
            newKeys.right = false;
            break;
          case 'Space':
            newKeys.brake = false;
            break;
        }
        return newKeys;
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  return keys;
}
