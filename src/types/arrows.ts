import type { Square, PieceSymbol, Color } from './chess'
import type { Evaluation } from './engine'

export interface ArrowColor {
  stroke: string
  fill: string
  opacity: number
}

export interface ArrowStyle {
  width: number
  headSize: number
  curved: boolean
  animated: boolean
  dashArray?: string
  hollow?: boolean  // If true, draw only outline (for opponent moves)
}

export interface Arrow {
  id: string
  from: Square
  to: Square
  color: ArrowColor
  style: ArrowStyle
  variationIndex: number
  moveIndex: number
  piece?: PieceSymbol
}

export interface ArrowSettings {
  enabled: boolean
  showDepth: number
  multiPVCount: number
  variationColors: string[]
  followPiece: {
    enabled: boolean
    square: Square | null
    maxMoves: number      // How many moves of this piece to show
    focusedMode: boolean  // When true, hide other arrows and only show this piece's path
  }
  style: {
    baseWidth: number
    fadeByDepth: boolean
    showMoveNumbers: boolean
  }
}

export interface VariationArrows {
  variationIndex: number
  evaluation: Evaluation
  arrows: Arrow[]
  color: ArrowColor
}

export interface PiecePath {
  piece: PieceSymbol
  color: Color
  path: Square[]
  captures: Square[]       // Squares where this piece captures opponents
  moveIndices: number[]
  deathSquare?: Square     // Where this piece gets captured (if it dies)
  deathMoveIndex?: number  // At which move index in PV it dies
}

export const DEFAULT_VARIATION_COLORS = [
  '#22c55e', // Green - best move
  '#3b82f6', // Blue - second
  '#f59e0b', // Orange - third
  '#8b5cf6', // Purple - fourth
  '#ec4899', // Pink - fifth
]

export const DEFAULT_ARROW_SETTINGS: ArrowSettings = {
  enabled: true,
  showDepth: 3,
  multiPVCount: 3,
  variationColors: DEFAULT_VARIATION_COLORS,
  followPiece: {
    enabled: true,
    square: null,
    maxMoves: 5,
    focusedMode: true,  // Default to focused mode
  },
  style: {
    baseWidth: 18,
    fadeByDepth: true,
    showMoveNumbers: false,
  },
}
