import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Square, ArrowSettings, VariationArrows, Arrow, PiecePath } from '@/types'

interface ArrowStore {
  settings: ArrowSettings
  variationArrows: VariationArrows[]
  followPieceArrows: Arrow[]
  focusedPiecePath: PiecePath | null  // Track death info for skull rendering

  // Actions
  updateSettings: (partial: Partial<ArrowSettings>) => void
  updateStyleSettings: (partial: Partial<ArrowSettings['style']>) => void
  setVariationArrows: (arrows: VariationArrows[]) => void
  setFollowPieceArrows: (arrows: Arrow[], piecePath?: PiecePath | null) => void
  toggleFollowPiece: (square: Square | null) => void
  setFollowPieceSquare: (square: Square | null) => void
  setFollowPieceMaxMoves: (maxMoves: number) => void
  toggleFocusedMode: () => void
  toggleEnabled: () => void
  setShowDepth: (depth: number) => void
  setMultiPVCount: (count: number) => void
  clearArrows: () => void
}

const defaultSettings: ArrowSettings = {
  enabled: true,
  showDepth: 3,
  multiPVCount: 3,
  variationColors: ['#22c55e', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899'],
  followPiece: {
    enabled: true,
    square: null,
    maxMoves: 5,
    focusedMode: true,  // Default: hide other arrows when tracking a piece
  },
  style: {
    baseWidth: 18,
    fadeByDepth: true,
    showMoveNumbers: false,
  },
}

export const useArrowStore = create<ArrowStore>()(
  persist(
    (set) => ({
      settings: defaultSettings,
      variationArrows: [],
      followPieceArrows: [],
      focusedPiecePath: null,

      updateSettings: (partial) => {
        set((state) => ({
          settings: { ...state.settings, ...partial },
        }))
      },

      updateStyleSettings: (partial) => {
        set((state) => ({
          settings: {
            ...state.settings,
            style: { ...state.settings.style, ...partial },
          },
        }))
      },

      setVariationArrows: (arrows) => {
        set({ variationArrows: arrows })
      },

      setFollowPieceArrows: (arrows, piecePath = null) => {
        set({ followPieceArrows: arrows, focusedPiecePath: piecePath })
      },

      toggleFollowPiece: (square) => {
        set((state) => ({
          settings: {
            ...state.settings,
            followPiece: {
              ...state.settings.followPiece,
              enabled: square !== null || !state.settings.followPiece.enabled,
              square,
            },
          },
          followPieceArrows: square ? state.followPieceArrows : [],
        }))
      },

      setFollowPieceSquare: (square) => {
        set((state) => ({
          settings: {
            ...state.settings,
            followPiece: {
              ...state.settings.followPiece,
              square,
            },
          },
          followPieceArrows: square ? state.followPieceArrows : [],
        }))
      },

      setFollowPieceMaxMoves: (maxMoves) => {
        set((state) => ({
          settings: {
            ...state.settings,
            followPiece: {
              ...state.settings.followPiece,
              maxMoves: Math.max(1, Math.min(10, maxMoves)),
            },
          },
        }))
      },

      toggleFocusedMode: () => {
        set((state) => ({
          settings: {
            ...state.settings,
            followPiece: {
              ...state.settings.followPiece,
              focusedMode: !state.settings.followPiece.focusedMode,
            },
          },
        }))
      },

      toggleEnabled: () => {
        set((state) => ({
          settings: {
            ...state.settings,
            enabled: !state.settings.enabled,
          },
        }))
      },

      setShowDepth: (depth) => {
        set((state) => ({
          settings: {
            ...state.settings,
            showDepth: Math.max(1, Math.min(10, depth)),
          },
        }))
      },

      setMultiPVCount: (count) => {
        set((state) => ({
          settings: {
            ...state.settings,
            multiPVCount: Math.max(1, Math.min(5, count)),
          },
        }))
      },

      clearArrows: () => {
        set({
          variationArrows: [],
          followPieceArrows: [],
          focusedPiecePath: null,
        })
      },
    }),
    {
      name: 'futuchess-arrow-settings',
      partialize: (state) => ({ settings: state.settings }),
    }
  )
)
