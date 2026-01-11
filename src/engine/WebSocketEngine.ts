import type {
  IChessEngine,
  EngineConfig,
  SearchParams,
  EngineEvents,
  UciMove,
} from '@/types'
import { parseInfoLine, parseBestMove } from './uciParser'

export class WebSocketEngine implements IChessEngine {
  private ws: WebSocket | null = null
  private wsUrl: string
  private ready = false
  private searching = false
  private handlers: Map<keyof EngineEvents, Set<(...args: unknown[]) => void>> = new Map()
  private reconnectAttempts = 0
  private maxReconnectAttempts = 3
  private pendingCommands: string[] = []

  constructor(wsUrl: string = 'ws://localhost:8080') {
    this.wsUrl = wsUrl
  }

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(this.wsUrl)

        this.ws.onopen = () => {
          console.log('WebSocket connected to engine server')
          this.sendCommand('uci')
        }

        this.ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data)
            this.handleMessage(msg)
          } catch {
            console.error('Failed to parse server message:', event.data)
          }
        }

        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error)
          this.emit('onError', new Error('WebSocket connection error'))
          reject(error)
        }

        this.ws.onclose = () => {
          console.log('WebSocket disconnected')
          this.ready = false
          this.searching = false

          if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++
            console.log(`Reconnecting... attempt ${this.reconnectAttempts}`)
            setTimeout(() => this.init(), 1000 * this.reconnectAttempts)
          }
        }

        // Wait for ready signal
        const checkReady = () => {
          if (this.ready) {
            resolve()
          } else {
            setTimeout(checkReady, 100)
          }
        }

        // Timeout after 10 seconds
        const timeout = setTimeout(() => {
          if (!this.ready) {
            reject(new Error('Engine initialization timeout'))
          }
        }, 10000)

        const originalCheckReady = checkReady
        const wrappedCheckReady = () => {
          if (this.ready) {
            clearTimeout(timeout)
            resolve()
          } else {
            setTimeout(originalCheckReady, 100)
          }
        }
        wrappedCheckReady()
      } catch (error) {
        reject(error)
      }
    })
  }

  private handleMessage(msg: { type: string; data?: string; code?: number }) {
    if (msg.type === 'uci') {
      const line = msg.data || ''
      this.handleUciLine(line)
    } else if (msg.type === 'error') {
      this.emit('onError', new Error(msg.data || 'Unknown engine error'))
    } else if (msg.type === 'closed') {
      console.log('Engine process closed with code:', msg.code)
    }
  }

  private handleUciLine(line: string) {
    if (line === 'uciok') {
      this.sendCommand('isready')
    } else if (line === 'readyok') {
      this.ready = true
      this.reconnectAttempts = 0
      // Send pending commands
      for (const cmd of this.pendingCommands) {
        this.sendCommand(cmd)
      }
      this.pendingCommands = []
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

  private sendCommand(command: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'uci', command }))
    } else {
      this.pendingCommands.push(command)
    }
  }

  dispose(): void {
    if (this.ws) {
      this.sendCommand('quit')
      this.ws.close()
      this.ws = null
    }
    this.handlers.clear()
    this.ready = false
    this.searching = false
  }

  setOption(name: string, value: string | number): void {
    this.sendCommand(`setoption name ${name} value ${value}`)
  }

  configure(config: EngineConfig): void {
    if (config.multiPV) {
      this.setOption('MultiPV', config.multiPV)
    }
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

  setPosition(fen: string, moves?: UciMove[]): void {
    let command = `position fen ${fen}`
    if (moves && moves.length > 0) {
      command += ` moves ${moves.join(' ')}`
    }
    this.sendCommand(command)
  }

  startSearch(params: SearchParams): void {
    let command = 'go'
    if (params.depth) {
      command += ` depth ${params.depth}`
    }
    if (params.movetime) {
      command += ` movetime ${params.movetime}`
    }
    if (params.nodes) {
      command += ` nodes ${params.nodes}`
    }
    if (params.infinite) {
      command += ' infinite'
    }
    this.searching = true
    this.sendCommand(command)
  }

  stopSearch(): void {
    if (this.searching) {
      this.sendCommand('stop')
      this.searching = false
    }
  }

  on<K extends keyof EngineEvents>(event: K, handler: EngineEvents[K]): void {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, new Set())
    }
    this.handlers.get(event)!.add(handler as (...args: unknown[]) => void)
  }

  off<K extends keyof EngineEvents>(event: K, handler: EngineEvents[K]): void {
    this.handlers.get(event)?.delete(handler as (...args: unknown[]) => void)
  }

  private emit<K extends keyof EngineEvents>(
    event: K,
    ...args: Parameters<EngineEvents[K]>
  ): void {
    const handlers = this.handlers.get(event)
    if (handlers) {
      for (const handler of handlers) {
        try {
          ;(handler as (...a: unknown[]) => void)(...args)
        } catch (error) {
          console.error(`Error in ${event} handler:`, error)
        }
      }
    }
  }

  isReady(): boolean {
    return this.ready
  }

  isSearching(): boolean {
    return this.searching
  }
}
