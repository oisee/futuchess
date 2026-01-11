import { create } from 'zustand'
import { Chess } from 'chess.js'
import type { Square, Move, AppMode, PlayerSide } from '@/types'

const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

interface GameStore {
  chess: Chess
  fen: string
  history: Move[]
  currentMoveIndex: number
  pgn: string
  mode: AppMode
  playerSide: PlayerSide | null
  selectedSquare: Square | null
  legalMoves: Square[]
  lastMove: { from: Square; to: Square } | null

  // Actions
  newGame: (playerSide?: PlayerSide) => void
  setMode: (mode: AppMode) => void
  loadFen: (fen: string) => void
  loadPgn: (pgn: string) => void
  makeMove: (from: Square, to: Square, promotion?: string) => boolean
  selectSquare: (square: Square | null) => void
  goToMove: (index: number) => void
  goBack: () => void
  goForward: () => void
  goToStart: () => void
  goToEnd: () => void
  reset: () => void
}

export const useGameStore = create<GameStore>((set, get) => ({
  chess: new Chess(),
  fen: INITIAL_FEN,
  history: [],
  currentMoveIndex: -1,
  pgn: '',
  mode: 'analysis',
  playerSide: null,
  selectedSquare: null,
  legalMoves: [],
  lastMove: null,

  newGame: (playerSide) => {
    const chess = new Chess()
    set({
      chess,
      fen: chess.fen(),
      history: [],
      currentMoveIndex: -1,
      pgn: '',
      mode: playerSide ? 'play' : 'analysis',
      playerSide: playerSide ?? null,
      selectedSquare: null,
      legalMoves: [],
      lastMove: null,
    })
  },

  setMode: (mode) => set({ mode }),

  loadFen: (fen) => {
    const chess = new Chess(fen)
    set({
      chess,
      fen,
      history: [],
      currentMoveIndex: -1,
      pgn: '',
      selectedSquare: null,
      legalMoves: [],
      lastMove: null,
    })
  },

  loadPgn: (pgn) => {
    const chess = new Chess()
    chess.loadPgn(pgn)
    const history = chess.history({ verbose: true })
    set({
      chess,
      fen: chess.fen(),
      history,
      currentMoveIndex: history.length - 1,
      pgn,
      selectedSquare: null,
      legalMoves: [],
      lastMove: history.length > 0
        ? { from: history[history.length - 1].from, to: history[history.length - 1].to }
        : null,
    })
  },

  makeMove: (from, to, promotion) => {
    const { chess, history, currentMoveIndex } = get()

    try {
      const move = chess.move({ from, to, promotion: promotion as 'q' | 'r' | 'b' | 'n' | undefined })
      if (!move) return false

      const newHistory = [...history.slice(0, currentMoveIndex + 1), move]

      set({
        fen: chess.fen(),
        history: newHistory,
        currentMoveIndex: newHistory.length - 1,
        pgn: chess.pgn(),
        selectedSquare: null,
        legalMoves: [],
        lastMove: { from: move.from, to: move.to },
      })

      return true
    } catch {
      return false
    }
  },

  selectSquare: (square) => {
    const { chess, selectedSquare } = get()

    if (!square) {
      set({ selectedSquare: null, legalMoves: [] })
      return
    }

    // If clicking on same square, deselect
    if (selectedSquare === square) {
      set({ selectedSquare: null, legalMoves: [] })
      return
    }

    // If a piece is already selected, try to move
    if (selectedSquare) {
      const moved = get().makeMove(selectedSquare, square)
      if (moved) return
    }

    // Select new square if it has a piece
    const piece = chess.get(square)
    if (piece && piece.color === chess.turn()) {
      const moves = chess.moves({ square, verbose: true })
      set({
        selectedSquare: square,
        legalMoves: moves.map((m) => m.to),
      })
    } else {
      set({ selectedSquare: null, legalMoves: [] })
    }
  },

  goToMove: (index) => {
    const { history } = get()
    if (index < -1 || index >= history.length) return

    const chess = new Chess()
    for (let i = 0; i <= index; i++) {
      chess.move(history[i])
    }

    set({
      chess,
      fen: chess.fen(),
      currentMoveIndex: index,
      selectedSquare: null,
      legalMoves: [],
      lastMove: index >= 0
        ? { from: history[index].from, to: history[index].to }
        : null,
    })
  },

  goBack: () => {
    const { currentMoveIndex, goToMove } = get()
    if (currentMoveIndex >= 0) {
      goToMove(currentMoveIndex - 1)
    }
  },

  goForward: () => {
    const { currentMoveIndex, history, goToMove } = get()
    if (currentMoveIndex < history.length - 1) {
      goToMove(currentMoveIndex + 1)
    }
  },

  goToStart: () => get().goToMove(-1),
  goToEnd: () => get().goToMove(get().history.length - 1),

  reset: () => {
    set({
      chess: new Chess(),
      fen: INITIAL_FEN,
      history: [],
      currentMoveIndex: -1,
      pgn: '',
      mode: 'analysis',
      playerSide: null,
      selectedSquare: null,
      legalMoves: [],
      lastMove: null,
    })
  },
}))
