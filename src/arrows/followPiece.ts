import { Chess } from 'chess.js'
import type { Square } from 'chess.js'
import type { Arrow, ArrowSettings, PiecePath } from '@/types'

interface TrackedMove {
  from: Square
  to: Square
  moveIndex: number
  isOurPiece: boolean
  isCapture: boolean
}

/**
 * Tracks a piece through a sequence of moves until it makes maxMoves or gets captured
 * Also tracks opponent moves that happen in between
 */
export function trackPiece(
  startFen: string,
  trackedSquare: Square,
  pvMoves: string[],
  maxPieceMoves: number = 5
): PiecePath | null {
  const chess = new Chess(startFen)

  // Get piece on tracked square
  const piece = chess.get(trackedSquare)
  if (!piece) return null

  const path: Square[] = [trackedSquare]
  const captures: Square[] = []
  const moveIndices: number[] = []
  let deathSquare: Square | undefined
  let deathMoveIndex: number | undefined

  let currentSquare = trackedSquare
  let pieceMoveCount = 0
  let pieceAlive = true

  // Scan through all moves in PV
  for (let i = 0; i < pvMoves.length; i++) {
    if (!pieceAlive) break
    if (pieceMoveCount >= maxPieceMoves) break

    const uciMove = pvMoves[i]
    const from = uciMove.slice(0, 2) as Square
    const to = uciMove.slice(2, 4) as Square

    // Check if our piece gets captured BEFORE we potentially move
    if (to === currentSquare && from !== currentSquare) {
      // Our piece is being captured!
      deathSquare = currentSquare
      deathMoveIndex = i
      pieceAlive = false
      // Don't break yet - apply the move first
    }

    // Check if this move is our tracked piece moving
    if (pieceAlive && from === currentSquare) {
      // This is a move of our piece
      const targetPiece = chess.get(to)
      if (targetPiece && targetPiece.color !== piece.color) {
        captures.push(to)
      }

      path.push(to)
      moveIndices.push(i)
      currentSquare = to
      pieceMoveCount++
    }

    // Apply the move to keep board state correct
    try {
      chess.move({
        from,
        to,
        promotion: (uciMove[4] as 'q' | 'r' | 'b' | 'n') || undefined,
      })
    } catch {
      // Invalid move, stop processing
      break
    }
  }

  // If piece never moved but has a starting position, still return it (for death tracking)
  if (path.length <= 1 && !deathSquare) {
    return null // Piece doesn't move and doesn't die
  }

  return {
    piece: piece.type,
    color: piece.color,
    path,
    captures,
    moveIndices,
    deathSquare,
    deathMoveIndex,
  }
}

/**
 * Tracks all moves including opponent responses (for hollow arrow display)
 */
export function trackAllMoves(
  startFen: string,
  trackedSquare: Square,
  pvMoves: string[],
  maxPieceMoves: number = 5
): { trackedMoves: TrackedMove[]; piecePath: PiecePath | null } {
  const chess = new Chess(startFen)

  // Get piece on tracked square
  const piece = chess.get(trackedSquare)
  if (!piece) return { trackedMoves: [], piecePath: null }

  const trackedMoves: TrackedMove[] = []
  const path: Square[] = [trackedSquare]
  const captures: Square[] = []
  const moveIndices: number[] = []
  let deathSquare: Square | undefined
  let deathMoveIndex: number | undefined

  let currentSquare = trackedSquare
  let pieceMoveCount = 0
  let pieceAlive = true
  let lastOurMoveIndex = -1

  // Scan through all moves in PV
  for (let i = 0; i < pvMoves.length; i++) {
    if (!pieceAlive) break
    if (pieceMoveCount >= maxPieceMoves) break

    const uciMove = pvMoves[i]
    const from = uciMove.slice(0, 2) as Square
    const to = uciMove.slice(2, 4) as Square

    // Check if our piece gets captured
    if (to === currentSquare && from !== currentSquare) {
      deathSquare = currentSquare
      deathMoveIndex = i
      pieceAlive = false

      // Add the capture move as opponent move
      trackedMoves.push({
        from,
        to,
        moveIndex: i,
        isOurPiece: false,
        isCapture: true,
      })
      break
    }

    // Check if this move is our tracked piece moving
    if (from === currentSquare) {
      const targetPiece = chess.get(to)
      const isCapture = targetPiece && targetPiece.color !== piece.color

      if (isCapture) {
        captures.push(to)
      }

      path.push(to)
      moveIndices.push(i)
      currentSquare = to
      pieceMoveCount++
      lastOurMoveIndex = i

      trackedMoves.push({
        from,
        to,
        moveIndex: i,
        isOurPiece: true,
        isCapture: !!isCapture,
      })
    } else if (lastOurMoveIndex >= 0) {
      // This is an opponent move that happens after our piece moved
      // Only show opponent moves that happen between our moves
      trackedMoves.push({
        from,
        to,
        moveIndex: i,
        isOurPiece: false,
        isCapture: false,
      })
    }

    // Apply the move to keep board state correct
    try {
      chess.move({
        from,
        to,
        promotion: (uciMove[4] as 'q' | 'r' | 'b' | 'n') || undefined,
      })
    } catch {
      break
    }
  }

  if (path.length <= 1 && !deathSquare) {
    return { trackedMoves: [], piecePath: null }
  }

  const piecePath: PiecePath = {
    piece: piece.type,
    color: piece.color,
    path,
    captures,
    moveIndices,
    deathSquare,
    deathMoveIndex,
  }

  return { trackedMoves, piecePath }
}

/**
 * Generates arrows for tracked moves (both our piece and opponent)
 */
export function generateFollowPieceArrows(
  trackedMoves: TrackedMove[],
  _settings: ArrowSettings
): Arrow[] {
  const arrows: Arrow[] = []

  // Colors
  const ourColor = '#8b5cf6' // Purple for our piece
  const captureColor = '#22c55e' // Green when capturing
  const opponentColor = '#94a3b8' // Gray for opponent

  let ourMoveNumber = 0

  for (const move of trackedMoves) {
    if (move.isOurPiece) {
      ourMoveNumber++
    }

    const isCapture = move.isCapture && move.isOurPiece
    const color = move.isOurPiece
      ? (isCapture ? captureColor : ourColor)
      : opponentColor

    // Fade for later moves
    const fadeMultiplier = 1 - (move.moveIndex / 20) * 0.3

    arrows.push({
      id: `follow-${move.moveIndex}`,
      from: move.from,
      to: move.to,
      color: {
        stroke: color,
        fill: move.isOurPiece ? color : 'none', // Hollow for opponent
        opacity: Math.max(0.5, fadeMultiplier),
      },
      style: {
        width: move.isOurPiece ? 16 : 12,
        headSize: move.isOurPiece ? 10 : 8,
        curved: false,
        animated: true,
        dashArray: ourMoveNumber > 1 || !move.isOurPiece ? '8,4' : undefined,
        hollow: !move.isOurPiece, // Mark opponent moves as hollow
      },
      variationIndex: move.isOurPiece ? 0 : -2, // -2 for opponent (won't show number)
      moveIndex: move.isOurPiece ? ourMoveNumber - 1 : move.moveIndex, // Use actual index for animation timing
      piece: undefined,
    })
  }

  return arrows
}

/**
 * Combined function to track piece and generate arrows
 * Returns both arrows and death info
 */
export function trackPieceAndGenerateArrows(
  fen: string,
  square: Square,
  pvMoves: string[],
  settings: ArrowSettings
): { arrows: Arrow[]; piecePath: PiecePath | null } {
  const maxMoves = settings.followPiece.maxMoves || 5
  const { trackedMoves, piecePath } = trackAllMoves(fen, square, pvMoves, maxMoves)

  if (!piecePath) return { arrows: [], piecePath: null }

  return {
    arrows: generateFollowPieceArrows(trackedMoves, settings),
    piecePath,
  }
}
