export type UciMove = string

export interface Evaluation {
  type: 'cp' | 'mate'
  value: number
}

export interface WDL {
  win: number
  draw: number
  loss: number
}

export interface PrincipalVariation {
  id: number
  depth: number
  seldepth: number
  evaluation: Evaluation
  wdl?: WDL
  nodes: number
  nps: number
  time: number
  moves: UciMove[]
  sanMoves?: string[]
}

export interface AnalysisResult {
  fen: string
  variations: PrincipalVariation[]
  bestMove: UciMove
  ponder?: UciMove
  isComplete: boolean
}

export interface EngineState {
  isReady: boolean
  isAnalyzing: boolean
  currentDepth: number
  targetDepth: number | null
  multiPV: number
  analysis: AnalysisResult | null
}

export interface EngineConfig {
  multiPV: number
  threads?: number
  hash?: number
  skillLevel?: number
}

export interface SearchParams {
  depth?: number
  movetime?: number
  infinite?: boolean
  nodes?: number
}

export interface EngineEvents {
  onReady: () => void
  onInfo: (pv: PrincipalVariation) => void
  onBestMove: (move: UciMove, ponder?: UciMove) => void
  onError: (error: Error) => void
}

export interface IChessEngine {
  init(): Promise<void>
  dispose(): void
  setOption(name: string, value: string | number): void
  configure(config: EngineConfig): void
  setPosition(fen: string, moves?: UciMove[]): void
  startSearch(params: SearchParams): void
  stopSearch(): void
  on<K extends keyof EngineEvents>(event: K, handler: EngineEvents[K]): void
  off<K extends keyof EngineEvents>(event: K, handler: EngineEvents[K]): void
  isReady(): boolean
  isSearching(): boolean
}

export type EngineType = 'wasm' | 'server-stockfish' | 'server-leela' | 'server-custom'

export interface EngineOption {
  type: EngineType
  label: string
  description: string
  wsUrl?: string
  requiresServer?: boolean
}
