import { create } from 'zustand'
import type { AnalysisResult, PrincipalVariation, EngineType } from '@/types'

// Skill level to approximate ELO mapping
// Stockfish Skill Level 0 = ~800 ELO, 20 = ~3200 ELO
export const SKILL_LEVELS = [
  { level: 0, elo: 800, name: 'Beginner' },
  { level: 3, elo: 1000, name: 'Casual' },
  { level: 5, elo: 1200, name: 'Club' },
  { level: 8, elo: 1400, name: 'Intermediate' },
  { level: 10, elo: 1600, name: 'Advanced' },
  { level: 13, elo: 1800, name: 'Expert' },
  { level: 15, elo: 2000, name: 'Master' },
  { level: 18, elo: 2400, name: 'Grandmaster' },
  { level: 20, elo: 3200, name: 'Maximum' },
]

interface EngineStore {
  isReady: boolean
  isAnalyzing: boolean
  currentDepth: number
  targetDepth: number | null
  multiPV: number
  skillLevel: number
  analysis: AnalysisResult | null
  engineType: EngineType

  // Actions
  setReady: (ready: boolean) => void
  setAnalyzing: (analyzing: boolean) => void
  setMultiPV: (count: number) => void
  setSkillLevel: (level: number) => void
  setEngineType: (type: EngineType) => void
  startAnalysis: (fen: string, depth?: number) => void
  updateVariation: (pv: PrincipalVariation) => void
  setBestMove: (move: string, ponder?: string) => void
  stopAnalysis: () => void
  reset: () => void
}

export const useEngineStore = create<EngineStore>((set) => ({
  isReady: false,
  isAnalyzing: false,
  currentDepth: 0,
  targetDepth: null,
  multiPV: 3,
  skillLevel: 10, // Default: Advanced (~1600 ELO)
  analysis: null,
  engineType: 'wasm',

  setReady: (ready) => set({ isReady: ready }),
  setAnalyzing: (analyzing) => set({ isAnalyzing: analyzing }),

  setMultiPV: (count) => {
    set({ multiPV: Math.max(1, Math.min(5, count)) })
  },

  setSkillLevel: (level) => {
    set({ skillLevel: Math.max(0, Math.min(20, level)) })
  },

  setEngineType: (type) => set({ engineType: type }),

  startAnalysis: (fen, depth) => {
    set({
      isAnalyzing: true,
      targetDepth: depth ?? null,
      currentDepth: 0,
      analysis: {
        fen,
        variations: [],
        bestMove: '',
        isComplete: false,
      },
    })
  },

  updateVariation: (pv) => {
    set((state) => {
      if (!state.analysis) return state

      const variations = [...state.analysis.variations]
      const existingIndex = variations.findIndex((v) => v.id === pv.id)

      if (existingIndex >= 0) {
        variations[existingIndex] = pv
      } else {
        variations.push(pv)
      }

      variations.sort((a, b) => a.id - b.id)

      return {
        currentDepth: Math.max(state.currentDepth, pv.depth),
        analysis: {
          ...state.analysis,
          variations,
        },
      }
    })
  },

  setBestMove: (move, ponder) => {
    set((state) => ({
      isAnalyzing: false,
      analysis: state.analysis
        ? {
            ...state.analysis,
            bestMove: move,
            ponder,
            isComplete: true,
          }
        : null,
    }))
  },

  stopAnalysis: () => {
    set({ isAnalyzing: false })
  },

  reset: () => {
    set({
      currentDepth: 0,
      analysis: null,
      isAnalyzing: false,
    })
  },
}))
