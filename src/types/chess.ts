import type { Chess, Move, Square, PieceSymbol, Color } from 'chess.js'

export type { Square, PieceSymbol, Color, Move }

export type AppMode = 'analysis' | 'play'
export type PlayerSide = 'white' | 'black'

export interface GameState {
  chess: Chess
  fen: string
  history: Move[]
  currentMoveIndex: number
  pgn: string
  mode: AppMode
  playerSide: PlayerSide | null
  isPlayerTurn: boolean
  selectedSquare: Square | null
  legalMoves: Square[]
  lastMove: { from: Square; to: Square } | null
}

export interface PieceInfo {
  type: PieceSymbol
  color: Color
  square: Square
}
