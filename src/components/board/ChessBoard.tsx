import { useCallback, useMemo, useRef, useState, useEffect } from 'react'
import {
  Chessboard,
  type ChessboardOptions,
  type PieceDropHandlerArgs,
  type SquareHandlerArgs,
  type PieceHandlerArgs,
} from 'react-chessboard'
import type { Square } from 'chess.js'
import { useGameStore, useArrowStore } from '@/store'
import { ArrowOverlay } from './ArrowOverlay'

interface ChessBoardProps {
  interactive?: boolean
}

export function ChessBoard({ interactive = true }: ChessBoardProps) {
  const {
    fen,
    playerSide,
    selectedSquare,
    legalMoves,
    lastMove,
    makeMove,
    selectSquare,
    chess,
  } = useGameStore()

  const { settings, variationArrows, followPieceArrows, setFollowPieceSquare } =
    useArrowStore()

  const [boardSize, setBoardSize] = useState(480)
  const containerRef = useRef<HTMLDivElement>(null)

  // Resize observer
  useEffect(() => {
    if (!containerRef.current) return

    const observer = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect
      const size = Math.min(width, height, 560)
      setBoardSize(size)
    })

    observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [])

  const orientation = playerSide === 'black' ? 'black' : 'white'

  // Game status
  const gameStatus = useMemo(() => {
    if (chess.isCheckmate()) {
      const winner = chess.turn() === 'w' ? 'Black' : 'White'
      return { ended: true, message: `Checkmate! ${winner} wins`, icon: '👑' }
    }
    if (chess.isStalemate()) {
      return { ended: true, message: 'Stalemate - Draw', icon: '🤝' }
    }
    if (chess.isDraw()) {
      return { ended: true, message: 'Draw', icon: '🤝' }
    }
    if (chess.isThreefoldRepetition()) {
      return { ended: true, message: 'Threefold Repetition - Draw', icon: '🔄' }
    }
    if (chess.isInsufficientMaterial()) {
      return { ended: true, message: 'Insufficient Material - Draw', icon: '🤝' }
    }
    if (chess.isCheck()) {
      return { ended: false, message: 'Check!', icon: '⚠️' }
    }
    return null
  }, [chess, fen]) // fen dependency to trigger re-evaluation

  // Custom square styles
  const squareStyles = useMemo(() => {
    const styles: Record<string, React.CSSProperties> = {}

    // Highlight selected square
    if (selectedSquare) {
      styles[selectedSquare] = {
        backgroundColor: 'rgba(255, 255, 0, 0.4)',
      }
    }

    // Highlight legal moves
    legalMoves.forEach((square) => {
      styles[square] = {
        background:
          'radial-gradient(circle, rgba(0,0,0,.12) 25%, transparent 25%)',
      }
    })

    // Highlight last move
    if (lastMove) {
      styles[lastMove.from] = {
        ...styles[lastMove.from],
        backgroundColor: 'rgba(155, 199, 0, 0.41)',
      }
      styles[lastMove.to] = {
        ...styles[lastMove.to],
        backgroundColor: 'rgba(155, 199, 0, 0.41)',
      }
    }

    // Highlight follow piece square
    if (settings.followPiece.enabled && settings.followPiece.square) {
      styles[settings.followPiece.square] = {
        backgroundColor: 'rgba(34, 197, 94, 0.4)',
        boxShadow: 'inset 0 0 10px rgba(34, 197, 94, 0.6)',
      }
    }

    return styles
  }, [selectedSquare, legalMoves, lastMove, settings.followPiece])

  // Check if we're in focused mode with a selected piece
  // Don't require followPieceArrows to exist - they may be loading
  const isFocusedMode = settings.followPiece.focusedMode &&
                        settings.followPiece.square !== null

  // Custom arrows for react-chessboard
  const arrows = useMemo(() => {
    if (!settings.enabled) return []

    // In focused mode, hide all variation arrows
    if (isFocusedMode) return []

    const arrowList: { startSquare: string; endSquare: string; color: string }[] = []

    // Only show first move of each variation as native arrows
    variationArrows.forEach((va) => {
      if (va.arrows.length > 0) {
        const first = va.arrows[0]
        arrowList.push({
          startSquare: first.from,
          endSquare: first.to,
          color: first.color.stroke,
        })
      }
    })

    return arrowList
  }, [variationArrows, settings.enabled, isFocusedMode])

  const handleSquareClick = useCallback(
    ({ square, piece }: SquareHandlerArgs) => {
      const sq = square as Square

      // If follow piece mode is enabled and clicking on a piece, track it
      if (settings.followPiece.enabled && piece) {
        setFollowPieceSquare(
          settings.followPiece.square === sq ? null : sq
        )
      }

      // Also handle normal game interaction
      selectSquare(sq)
    },
    [settings.followPiece, setFollowPieceSquare, selectSquare]
  )

  const handlePieceDrop = useCallback(
    ({ sourceSquare, targetSquare }: PieceDropHandlerArgs): boolean => {
      if (!interactive || !targetSquare) return false
      return makeMove(sourceSquare as Square, targetSquare as Square)
    },
    [interactive, makeMove]
  )

  const handlePieceDrag = useCallback(
    ({ square }: PieceHandlerArgs) => {
      if (square) {
        selectSquare(square as Square)
      }
    },
    [selectSquare]
  )

  const options: ChessboardOptions = {
    position: fen,
    boardOrientation: orientation,
    onPieceDrop: handlePieceDrop,
    onSquareClick: handleSquareClick,
    onPieceDrag: handlePieceDrag,
    arrows,
    squareStyles,
    animationDurationInMs: 200,
    allowDragging: interactive,
  }

  return (
    <div
      ref={containerRef}
      className="chess-board-container"
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: 560,
        aspectRatio: '1',
      }}
    >
      <div style={{ width: boardSize, height: boardSize }}>
        <Chessboard options={options} />
      </div>

      {/* Custom SVG overlay for advanced arrow visualization */}
      {settings.enabled && (
        <ArrowOverlay
          boardSize={boardSize}
          orientation={orientation}
          variationArrows={variationArrows}
          followPieceArrows={followPieceArrows}
        />
      )}

      {/* Game status overlay */}
      {gameStatus && (
        <div
          className={`game-status-overlay ${gameStatus.ended ? 'game-ended' : 'game-check'}`}
        >
          <span className="game-status-icon">{gameStatus.icon}</span>
          <span className="game-status-message">{gameStatus.message}</span>
        </div>
      )}
    </div>
  )
}
