import { useEffect } from 'react'
import { ChessBoard } from '@/components/board'
import { AnalysisPanel, EvaluationBar } from '@/components/analysis'
import { EngineControls, GameControls, ModeSelector } from '@/components/controls'
import { useEngine } from '@/hooks/useEngine'
import { useGameStore, useEngineStore } from '@/store'
import './styles/globals.css'

export default function App() {
  const { initEngine, isReady } = useEngine()
  const { playerSide } = useGameStore()
  const { analysis } = useEngineStore()

  // Initialize engine on mount
  useEffect(() => {
    if (!isReady) {
      initEngine('wasm')
    }
  }, [isReady, initEngine])

  const bestEval =
    analysis?.variations.length ? analysis.variations[0].evaluation : null

  return (
    <div className="app">
      <header className="app-header">
        <h1>FutuChess</h1>
        <span className="subtitle">Visual Chess Analysis</span>
        <div className="header-status">
          {!isReady && <span className="loading">Loading engine...</span>}
          {isReady && <span className="ready">Engine ready</span>}
        </div>
      </header>

      <main className="app-main">
        <div className="board-section">
          <ModeSelector />
          <div className="board-with-eval">
            <EvaluationBar
              evaluation={bestEval}
              orientation={playerSide === 'black' ? 'black' : 'white'}
            />
            <ChessBoard />
          </div>
          <GameControls />
        </div>

        <aside className="sidebar">
          <EngineControls />
          <AnalysisPanel />
        </aside>
      </main>
    </div>
  )
}
