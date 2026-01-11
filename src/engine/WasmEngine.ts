import type {
  IChessEngine,
  EngineConfig,
  EngineEvents,
  SearchParams,
  UciMove,
} from '@/types'
import { parseInfoLine, parseBestMove } from './uciParser'

type EventHandler = (...args: unknown[]) => void

export class WasmEngine implements IChessEngine {
  private worker: Worker | null = null
  private eventHandlers: Map<keyof EngineEvents, Set<EventHandler>> = new Map()
  private ready = false
  private searching = false
  private initPromise: Promise<void> | null = null

  async init(): Promise<void> {
    if (this.initPromise) {
      return this.initPromise
    }

    this.initPromise = new Promise((resolve, reject) => {
      try {
        // Use stockfish.js from CDN via Web Worker
        const workerCode = `
          importScripts('https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js');
        `
        const blob = new Blob([workerCode], { type: 'application/javascript' })
        this.worker = new Worker(URL.createObjectURL(blob))

        this.worker.onmessage = (e: MessageEvent) => {
          this.handleMessage(e.data)
        }

        this.worker.onerror = (e: ErrorEvent) => {
          console.error('Stockfish worker error:', e)
          this.emit('onError', new Error(e.message))
          reject(e)
        }

        // Wait for readyok
        const readyHandler = () => {
          this.off('onReady', readyHandler as EngineEvents['onReady'])
          resolve()
        }
        this.on('onReady', readyHandler as EngineEvents['onReady'])

        // Initialize UCI
        this.send('uci')
      } catch (error) {
        reject(error)
      }
    })

    return this.initPromise
  }

  dispose(): void {
    if (this.worker) {
      this.send('quit')
      this.worker.terminate()
      this.worker = null
    }
    this.ready = false
    this.searching = false
    this.eventHandlers.clear()
  }

  private send(command: string): void {
    if (this.worker) {
      this.worker.postMessage(command)
    }
  }

  private handleMessage(line: string): void {
    if (typeof line !== 'string') return

    if (line === 'uciok') {
      this.send('isready')
    } else if (line === 'readyok') {
      this.ready = true
      this.emit('onReady')
    } else if (line.startsWith('info')) {
      const pv = parseInfoLine(line)
      if (pv) {
        this.emit('onInfo', pv)
      }
    } else if (line.startsWith('bestmove')) {
      const result = parseBestMove(line)
      if (result) {
        this.searching = false
        this.emit('onBestMove', result.bestMove, result.ponder)
      }
    }
  }

  setOption(name: string, value: string | number): void {
    this.send(`setoption name ${name} value ${value}`)
  }

  configure(config: EngineConfig): void {
    this.setOption('MultiPV', config.multiPV)
    if (config.threads) {
      this.setOption('Threads', config.threads)
    }
    if (config.hash) {
      this.setOption('Hash', config.hash)
    }
    if (config.skillLevel !== undefined) {
      this.setOption('Skill Level', config.skillLevel)
    }
  }

  setPosition(fen: string, moves: UciMove[] = []): void {
    const movesStr = moves.length > 0 ? ` moves ${moves.join(' ')}` : ''
    this.send(`position fen ${fen}${movesStr}`)
  }

  startSearch(params: SearchParams): void {
    let cmd = 'go'
    if (params.depth) cmd += ` depth ${params.depth}`
    if (params.movetime) cmd += ` movetime ${params.movetime}`
    if (params.infinite) cmd += ' infinite'
    if (params.nodes) cmd += ` nodes ${params.nodes}`

    this.searching = true
    this.send(cmd)
  }

  stopSearch(): void {
    if (this.searching) {
      this.send('stop')
      this.searching = false
    }
  }

  on<K extends keyof EngineEvents>(event: K, handler: EngineEvents[K]): void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, new Set())
    }
    this.eventHandlers.get(event)!.add(handler as EventHandler)
  }

  off<K extends keyof EngineEvents>(event: K, handler: EngineEvents[K]): void {
    const handlers = this.eventHandlers.get(event)
    if (handlers) {
      handlers.delete(handler as EventHandler)
    }
  }

  private emit<K extends keyof EngineEvents>(
    event: K,
    ...args: Parameters<EngineEvents[K]>
  ): void {
    const handlers = this.eventHandlers.get(event)
    if (handlers) {
      handlers.forEach((handler) => handler(...args))
    }
  }

  isReady(): boolean {
    return this.ready
  }

  isSearching(): boolean {
    return this.searching
  }
}
