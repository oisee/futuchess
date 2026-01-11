import { useGameStore } from '@/store'

export function GameControls() {
  const {
    history,
    currentMoveIndex,
    goToStart,
    goBack,
    goForward,
    goToEnd,
    newGame,
  } = useGameStore()

  return (
    <div className="game-controls">
      <div className="nav-buttons">
        <button
          className="btn btn-nav"
          onClick={goToStart}
          disabled={currentMoveIndex < 0}
          title="Go to start"
        >
          ⏮
        </button>
        <button
          className="btn btn-nav"
          onClick={goBack}
          disabled={currentMoveIndex < 0}
          title="Previous move"
        >
          ◀
        </button>
        <button
          className="btn btn-nav"
          onClick={goForward}
          disabled={currentMoveIndex >= history.length - 1}
          title="Next move"
        >
          ▶
        </button>
        <button
          className="btn btn-nav"
          onClick={goToEnd}
          disabled={currentMoveIndex >= history.length - 1}
          title="Go to end"
        >
          ⏭
        </button>
        <button
          className="btn btn-nav btn-reset"
          onClick={() => newGame()}
          title="Reset board"
        >
          ↺
        </button>
      </div>

      <div className="move-counter">
        Move: {currentMoveIndex + 1} / {history.length}
      </div>
    </div>
  )
}
