import { useEffect, useCallback, useRef } from 'react'
import { useEngineStore, useGameStore, useArrowStore } from '@/store'
import { engineManager } from '@/engine/EngineManager'
import { generateArrowsFromAnalysis } from '@/arrows/arrowGenerator'
import { trackPieceAndGenerateArrows } from '@/arrows/followPiece'
import type { PrincipalVariation, EngineType, Square } from '@/types'

export function useEngine() {
  const {
    isReady,
    isAnalyzing,
    currentDepth,
    multiPV,
    skillLevel,
    analysis,
    engineType,
    setReady,
    setAnalyzing,
    startAnalysis: storeStartAnalysis,
    updateVariation,
    setBestMove,
    stopAnalysis: storeStopAnalysis,
    setMultiPV: storeSetMultiPV,
    setSkillLevel: storeSetSkillLevel,
    setEngineType,
    reset: resetEngine,
  } = useEngineStore()

  const { fen, mode, playerSide, makeMove, chess } = useGameStore()
  const { settings, setVariationArrows, setFollowPieceArrows, clearArrows } = useArrowStore()

  const initializingRef = useRef(false)
  const previousFenRef = useRef(fen)
  const pendingAIMoveRef = useRef(false)

  // Initialize engine
  const initEngine = useCallback(
    async (type: EngineType = 'wasm', config?: { wsUrl?: string }) => {
      if (initializingRef.current) return
      initializingRef.current = true
      setReady(false)

      try {
        await engineManager.switchEngine(type, config)
        const engine = engineManager.getEngine()

        // Set up event handlers
        engine.on('onReady', () => {
          setReady(true)
        })

        engine.on('onInfo', (pv: PrincipalVariation) => {
          updateVariation(pv)
        })

        engine.on('onBestMove', (move: string, ponder?: string) => {
          setBestMove(move, ponder)
          setAnalyzing(false)

          // If AI should make a move (play mode)
          if (pendingAIMoveRef.current && move) {
            pendingAIMoveRef.current = false
            const from = move.slice(0, 2) as Square
            const to = move.slice(2, 4) as Square
            const promotion = move[4] as 'q' | 'r' | 'b' | 'n' | undefined
            makeMove(from, to, promotion)
          }
        })

        engine.on('onError', (error: Error) => {
          console.error('Engine error:', error)
          setAnalyzing(false)
        })

        // Configure engine
        engine.configure({ multiPV, skillLevel })

        setEngineType(type)
        setReady(true)
      } catch (error) {
        console.error('Failed to initialize engine:', error)
        // Fallback to WASM if server connection fails
        if (type !== 'wasm') {
          console.log('Falling back to WASM engine')
          initializingRef.current = false
          return initEngine('wasm')
        }
      } finally {
        initializingRef.current = false
      }
    },
    [multiPV, skillLevel, setReady, setEngineType, updateVariation, setBestMove, setAnalyzing, makeMove]
  )

  // Start analysis (always uses max strength for best analysis)
  const startAnalysis = useCallback(
    (depth?: number) => {
      if (!engineManager.hasEngine() || !isReady) {
        console.warn('Engine not ready')
        return
      }

      const engine = engineManager.getEngine()
      // For analysis, always use maximum skill level (20) for best quality
      engine.configure({ multiPV, skillLevel: 20 })
      storeStartAnalysis(fen, depth)
      engine.setPosition(fen)
      engine.startSearch(depth ? { depth } : { infinite: true })
    },
    [fen, isReady, multiPV, storeStartAnalysis]
  )

  // Make AI move (for play mode)
  const makeAIMove = useCallback(() => {
    if (!engineManager.hasEngine() || !isReady) {
      console.warn('Engine not ready')
      return
    }

    const engine = engineManager.getEngine()
    engine.configure({ multiPV: 1, skillLevel })
    pendingAIMoveRef.current = true
    storeStartAnalysis(fen)
    engine.setPosition(fen)
    // Use movetime based on skill level (lower skill = faster, more random)
    const movetime = 500 + skillLevel * 100 // 500ms to 2500ms
    engine.startSearch({ movetime })
  }, [fen, isReady, skillLevel, storeStartAnalysis])

  // Stop analysis
  const stopAnalysis = useCallback(() => {
    if (engineManager.hasEngine()) {
      engineManager.getEngine().stopSearch()
    }
    pendingAIMoveRef.current = false
    storeStopAnalysis()
  }, [storeStopAnalysis])

  // Set MultiPV count
  const setMultiPV = useCallback(
    (count: number) => {
      storeSetMultiPV(count)
      if (engineManager.hasEngine()) {
        engineManager.getEngine().setOption('MultiPV', count)
      }
    },
    [storeSetMultiPV]
  )

  // Set skill level
  const setSkillLevel = useCallback(
    (level: number) => {
      storeSetSkillLevel(level)
      if (engineManager.hasEngine()) {
        engineManager.getEngine().setOption('Skill Level', level)
      }
    },
    [storeSetSkillLevel]
  )

  // Clear arrows and reset when position changes
  useEffect(() => {
    if (previousFenRef.current !== fen) {
      previousFenRef.current = fen
      clearArrows()
      resetEngine()
    }
  }, [fen, clearArrows, resetEngine])

  // Auto-trigger AI move in play mode when it's AI's turn
  useEffect(() => {
    if (mode !== 'play' || !isReady || !playerSide) return

    const isWhiteTurn = fen.includes(' w ')
    const isAITurn =
      (playerSide === 'white' && !isWhiteTurn) ||
      (playerSide === 'black' && isWhiteTurn)

    // Check if game is over
    if (chess.isGameOver()) return

    if (isAITurn && !isAnalyzing && !pendingAIMoveRef.current) {
      // Small delay for better UX
      const timeout = setTimeout(() => makeAIMove(), 300)
      return () => clearTimeout(timeout)
    }
  }, [fen, mode, playerSide, isReady, isAnalyzing, chess, makeAIMove])

  // Update arrows when analysis changes
  useEffect(() => {
    if (!analysis || !settings.enabled) {
      setVariationArrows([])
      setFollowPieceArrows([])
      return
    }

    // Generate variation arrows
    const arrows = generateArrowsFromAnalysis(
      analysis.fen,
      analysis.variations,
      settings
    )
    setVariationArrows(arrows)

    // Generate follow piece arrows if enabled
    if (
      settings.followPiece.enabled &&
      settings.followPiece.square &&
      analysis.variations.length > 0
    ) {
      const { arrows: followArrows, piecePath } = trackPieceAndGenerateArrows(
        analysis.fen,
        settings.followPiece.square,
        analysis.variations[0].moves,
        settings
      )
      setFollowPieceArrows(followArrows, piecePath)
    } else {
      setFollowPieceArrows([], null)
    }
  }, [analysis, settings, setVariationArrows, setFollowPieceArrows])

  // Auto-initialize on mount
  useEffect(() => {
    if (!isReady && !initializingRef.current) {
      initEngine(engineType)
    }
  }, [])

  return {
    isReady,
    isAnalyzing,
    currentDepth,
    multiPV,
    skillLevel,
    analysis,
    engineType,
    initEngine,
    startAnalysis,
    stopAnalysis,
    makeAIMove,
    setMultiPV,
    setSkillLevel,
  }
}
