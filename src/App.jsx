import { useState } from 'react'
import { OpenStreetMapGame } from './components/OpenStreetMapGame'
import { PixiGame } from './components/PixiGame'
import { Game } from './components/Game'
import './App.css'

function App() {
  const [gameMode, setGameMode] = useState(null)

  if (gameMode === 'isometric') {
    return (
      <div>
        <button 
          onClick={() => setGameMode(null)} 
          className="back-button"
        >
          ← Back to Mode Select
        </button>
        <PixiGame />
      </div>
    )
  }

  if (gameMode === 'osm') {
    return (
      <div>
        <button 
          onClick={() => setGameMode(null)} 
          className="back-button"
        >
          ← Back to Mode Select
        </button>
        <OpenStreetMapGame />
      </div>
    )
  }

  if (gameMode === '2d') {
    return (
      <div>
        <button 
          onClick={() => setGameMode(null)} 
          className="back-button"
        >
          ← Back to Mode Select
        </button>
        <Game />
      </div>
    )
  }

  return (
    <div className="mode-select">
      <h1>🏎️ City Racer</h1>
      <p>Choose your game mode:</p>
      <div className="mode-buttons">
        <button onClick={() => setGameMode('isometric')} className="mode-button isometric">
          <span className="mode-icon">🏙️</span>
          <span className="mode-title">Isometric (PixiJS)</span>
          <span className="mode-desc">2D isometric view powered by PixiJS</span>
        </button>
        <button onClick={() => setGameMode('osm')} className="mode-button osm">
          <span className="mode-icon">🗺️</span>
          <span className="mode-title">OpenStreetMap</span>
          <span className="mode-desc">Real city maps with Leaflet</span>
        </button>
        <button onClick={() => setGameMode('2d')} className="mode-button canvas">
          <span className="mode-icon">🎮</span>
          <span className="mode-title">2D Canvas</span>
          <span className="mode-desc">Classic top-down 2D view</span>
        </button>
      </div>
    </div>
  )
}

export default App
