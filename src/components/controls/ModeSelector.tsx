import { useGameStore } from '@/store'
import type { AppMode, PlayerSide } from '@/types'

export function ModeSelector() {
  const { mode, playerSide, setMode, newGame } = useGameStore()

  const handleModeChange = (newMode: AppMode) => {
    if (newMode === 'analysis') {
      setMode('analysis')
      newGame() // Reset to analysis mode
    } else {
      // Will be set when choosing side
    }
  }

  const handlePlayAs = (side: PlayerSide) => {
    newGame(side)
  }

  return (
    <div className="mode-selector">
      <div className="mode-tabs">
        <button
          className={`mode-tab ${mode === 'analysis' ? 'active' : ''}`}
          onClick={() => handleModeChange('analysis')}
        >
          Analysis
        </button>
        <button
          className={`mode-tab ${mode === 'play' ? 'active' : ''}`}
          onClick={() => {}}
          data-dropdown
        >
          Play vs AI
          {mode === 'play' && playerSide && (
            <span className="mode-indicator">
              ({playerSide === 'white' ? 'White' : 'Black'})
            </span>
          )}
        </button>
      </div>

      {mode === 'analysis' && (
        <div className="mode-description">
          You control both sides. Engine analyzes the position.
        </div>
      )}

      {mode !== 'play' && (
        <div className="play-buttons">
          <button
            className="btn btn-play white"
            onClick={() => handlePlayAs('white')}
          >
            Play as White
          </button>
          <button
            className="btn btn-play black"
            onClick={() => handlePlayAs('black')}
          >
            Play as Black
          </button>
        </div>
      )}

      {mode === 'play' && (
        <div className="mode-description">
          You play as {playerSide}. AI responds automatically.
          <button
            className="btn btn-small btn-back"
            onClick={() => handleModeChange('analysis')}
          >
            Back to Analysis
          </button>
        </div>
      )}
    </div>
  )
}
