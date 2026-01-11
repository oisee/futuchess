import { useState, useCallback } from 'react'
import { useEngine } from '@/hooks/useEngine'
import { useArrowStore } from '@/store'
import { SKILL_LEVELS } from '@/store/engineStore'
import { ENGINE_OPTIONS, engineManager } from '@/engine/EngineManager'
import type { EngineType } from '@/types'

export function EngineControls() {
  const {
    isReady,
    isAnalyzing,
    currentDepth,
    multiPV,
    skillLevel,
    engineType,
    initEngine,
    startAnalysis,
    stopAnalysis,
    setMultiPV,
    setSkillLevel,
  } = useEngine()

  const {
    settings,
    toggleEnabled,
    setShowDepth,
    setFollowPieceSquare,
    setFollowPieceMaxMoves,
    toggleFocusedMode,
  } = useArrowStore()

  const [customWsUrl, setCustomWsUrl] = useState('ws://localhost:8080')
  const [serverStatus, setServerStatus] = useState<'unknown' | 'checking' | 'available' | 'unavailable'>('unknown')
  const [switchingEngine, setSwitchingEngine] = useState(false)

  const handleEngineChange = useCallback(async (type: EngineType) => {
    if (type === engineType) return

    const option = ENGINE_OPTIONS.find(o => o.type === type)

    if (option?.requiresServer) {
      setServerStatus('checking')
      const wsUrl = type === 'server-custom' ? customWsUrl : option.wsUrl
      const available = await engineManager.checkServerAvailable(wsUrl || '')

      if (!available) {
        setServerStatus('unavailable')
        return
      }
      setServerStatus('available')
    }

    setSwitchingEngine(true)
    try {
      await initEngine(type)
    } catch (error) {
      console.error('Failed to switch engine:', error)
    } finally {
      setSwitchingEngine(false)
    }
  }, [engineType, customWsUrl, initEngine])

  return (
    <div className="engine-controls">
      {/* Engine Selector */}
      <div className="control-group engine-selector-group">
        <label>
          Engine:
          <select
            value={engineType}
            onChange={(e) => handleEngineChange(e.target.value as EngineType)}
            disabled={switchingEngine || isAnalyzing}
          >
            {ENGINE_OPTIONS.map((opt) => (
              <option key={opt.type} value={opt.type}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        {switchingEngine && <span className="loading">Switching...</span>}
        {serverStatus === 'unavailable' && (
          <span className="error">Server not available</span>
        )}
      </div>

      {/* Custom URL input for server-custom */}
      {engineType === 'server-custom' && (
        <div className="control-group">
          <label>
            Server URL:
            <input
              type="text"
              value={customWsUrl}
              onChange={(e) => setCustomWsUrl(e.target.value)}
              placeholder="ws://localhost:8080"
              className="url-input"
            />
          </label>
        </div>
      )}

      <div className="control-group">
        <button
          className={`btn ${isAnalyzing ? 'btn-danger' : 'btn-primary'}`}
          onClick={() => (isAnalyzing ? stopAnalysis() : startAnalysis())}
          disabled={!isReady}
        >
          {isAnalyzing ? 'Stop' : 'Analyze'}
        </button>

        {isAnalyzing && (
          <span className="depth-indicator">Depth: {currentDepth}</span>
        )}
      </div>

      <div className="control-group">
        <label>
          AI Level:
          <select
            value={skillLevel}
            onChange={(e) => setSkillLevel(parseInt(e.target.value))}
          >
            {SKILL_LEVELS.map((s) => (
              <option key={s.level} value={s.level}>
                {s.name} (~{s.elo} ELO)
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="control-group">
        <label>
          Lines (MultiPV):
          <select
            value={multiPV}
            onChange={(e) => setMultiPV(parseInt(e.target.value))}
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="control-group">
        <label>
          Show Depth:
          <select
            value={settings.showDepth}
            onChange={(e) => setShowDepth(parseInt(e.target.value))}
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <option key={n} value={n}>
                {n} moves
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="control-group">
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={settings.enabled}
            onChange={toggleEnabled}
          />
          Show Arrows
        </label>
      </div>

      <div className="control-group follow-piece-group">
        <div className="follow-piece-header">
          <span className="follow-piece-title">Focused Mode</span>
          {settings.followPiece.square && (
            <span className="follow-piece-status">
              {settings.followPiece.square.toUpperCase()}
            </span>
          )}
        </div>
        <div className="follow-piece-hint">
          Click a piece to track its path through the best line
        </div>
        <div className="follow-piece-controls">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={settings.followPiece.focusedMode}
              onChange={toggleFocusedMode}
            />
            Hide other arrows
          </label>
          <label>
            Depth:
            <select
              value={settings.followPiece.maxMoves}
              onChange={(e) => setFollowPieceMaxMoves(parseInt(e.target.value))}
            >
              {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                <option key={n} value={n}>
                  {n} moves
                </option>
              ))}
            </select>
          </label>
          {settings.followPiece.square && (
            <button
              className="btn btn-small btn-secondary"
              onClick={() => setFollowPieceSquare(null)}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {settings.enabled && (
        <div className="legend">
          <div className="legend-title">Arrow Legend:</div>
          <div className="legend-item">
            <span className="legend-color" style={{ background: '#22c55e' }} />
            <span>Best line (#1)</span>
          </div>
          <div className="legend-item">
            <span className="legend-color" style={{ background: '#3b82f6' }} />
            <span>2nd best line</span>
          </div>
          <div className="legend-item">
            <span className="legend-color" style={{ background: '#f59e0b' }} />
            <span>3rd best line</span>
          </div>
          <div className="legend-item">
            <span className="legend-color" style={{ background: '#8b5cf6' }} />
            <span>Focused piece path</span>
          </div>
          <div className="legend-item">
            <span className="legend-line solid" />
            <span>Current move</span>
          </div>
          <div className="legend-item">
            <span className="legend-line dashed" />
            <span>Future moves</span>
          </div>
          <div className="legend-item">
            <span className="legend-number">2</span>
            <span>Move number in sequence</span>
          </div>
          <div className="legend-item">
            <span className="legend-hollow-arrow" />
            <span>Opponent move (hollow)</span>
          </div>
          <div className="legend-item">
            <span className="legend-skull">💀</span>
            <span>Piece gets captured</span>
          </div>
        </div>
      )}
    </div>
  )
}
