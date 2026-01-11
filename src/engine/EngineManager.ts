import type { IChessEngine, EngineType, EngineConfig, EngineOption } from '@/types'
import { WasmEngine } from './WasmEngine'
import { WebSocketEngine } from './WebSocketEngine'

// Available engine options
export const ENGINE_OPTIONS: EngineOption[] = [
  {
    type: 'wasm',
    label: 'Browser (WASM)',
    description: 'Stockfish running in browser. Works offline, uses your CPU.',
  },
  {
    type: 'server-stockfish',
    label: 'Server Stockfish',
    description: 'Stockfish on server. More powerful, saves battery.',
    wsUrl: 'ws://localhost:8080',
    requiresServer: true,
  },
  {
    type: 'server-leela',
    label: 'Server Leela',
    description: 'Leela Chess Zero on server. Requires GPU.',
    wsUrl: 'ws://localhost:8081',
    requiresServer: true,
  },
  {
    type: 'server-custom',
    label: 'Custom Server',
    description: 'Connect to any UCI engine over WebSocket.',
    wsUrl: 'ws://localhost:8080',
    requiresServer: true,
  },
]

class EngineManagerClass {
  private engine: IChessEngine | null = null
  private currentType: EngineType | null = null
  private currentWsUrl: string | null = null

  async switchEngine(
    type: EngineType,
    config?: { wsUrl?: string }
  ): Promise<void> {
    // Dispose current engine
    if (this.engine) {
      this.engine.stopSearch()
      this.engine.dispose()
    }

    // Create new engine based on type
    if (type === 'wasm') {
      this.engine = new WasmEngine()
      this.currentWsUrl = null
    } else {
      // WebSocket-based engine
      const option = ENGINE_OPTIONS.find(o => o.type === type)
      const wsUrl = config?.wsUrl || option?.wsUrl || 'ws://localhost:8080'
      this.engine = new WebSocketEngine(wsUrl)
      this.currentWsUrl = wsUrl
    }

    await this.engine.init()
    this.currentType = type
  }

  getEngine(): IChessEngine {
    if (!this.engine) {
      throw new Error('Engine not initialized. Call switchEngine() first.')
    }
    return this.engine
  }

  hasEngine(): boolean {
    return this.engine !== null
  }

  getCurrentType(): EngineType | null {
    return this.currentType
  }

  getCurrentWsUrl(): string | null {
    return this.currentWsUrl
  }

  configure(config: EngineConfig): void {
    if (this.engine) {
      this.engine.configure(config)
    }
  }

  async checkServerAvailable(wsUrl: string): Promise<boolean> {
    return new Promise((resolve) => {
      try {
        const ws = new WebSocket(wsUrl)
        const timeout = setTimeout(() => {
          ws.close()
          resolve(false)
        }, 3000)

        ws.onopen = () => {
          clearTimeout(timeout)
          ws.close()
          resolve(true)
        }

        ws.onerror = () => {
          clearTimeout(timeout)
          resolve(false)
        }
      } catch {
        resolve(false)
      }
    })
  }
}

// Singleton instance
export const engineManager = new EngineManagerClass()
