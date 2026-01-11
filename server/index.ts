import { WebSocketServer, WebSocket } from 'ws'
import { spawn, ChildProcess } from 'child_process'
import { createServer } from 'http'

const PORT = parseInt(process.env.PORT || '8080')
const STOCKFISH_PATH = process.env.STOCKFISH_PATH || 'stockfish'

interface Client {
  ws: WebSocket
  engine: ChildProcess | null
}

const clients = new Map<WebSocket, Client>()

function createEngine(client: Client): ChildProcess {
  console.log(`Spawning Stockfish: ${STOCKFISH_PATH}`)

  const engine = spawn(STOCKFISH_PATH, [], {
    stdio: ['pipe', 'pipe', 'pipe']
  })

  engine.stdout?.on('data', (data: Buffer) => {
    const lines = data.toString().split('\n').filter(l => l.trim())
    for (const line of lines) {
      console.log(`[Engine -> Client] ${line}`)
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(JSON.stringify({ type: 'uci', data: line }))
      }
    }
  })

  engine.stderr?.on('data', (data: Buffer) => {
    console.error(`[Engine Error] ${data.toString()}`)
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(JSON.stringify({ type: 'error', data: data.toString() }))
    }
  })

  engine.on('close', (code) => {
    console.log(`Engine process exited with code ${code}`)
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(JSON.stringify({ type: 'closed', code }))
    }
  })

  engine.on('error', (err) => {
    console.error(`Engine spawn error:`, err)
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(JSON.stringify({ type: 'error', data: err.message }))
    }
  })

  return engine
}

function sendToEngine(client: Client, command: string) {
  if (client.engine && client.engine.stdin) {
    console.log(`[Client -> Engine] ${command}`)
    client.engine.stdin.write(command + '\n')
  }
}

const httpServer = createServer((req, res) => {
  // Simple health check endpoint
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ status: 'ok', clients: clients.size }))
    return
  }
  res.writeHead(404)
  res.end()
})

const wss = new WebSocketServer({ server: httpServer })

wss.on('connection', (ws: WebSocket) => {
  console.log('New client connected')

  const client: Client = { ws, engine: null }
  clients.set(ws, client)

  // Spawn engine for this client
  client.engine = createEngine(client)

  ws.on('message', (message: Buffer) => {
    try {
      const msg = JSON.parse(message.toString())

      if (msg.type === 'uci') {
        sendToEngine(client, msg.command)
      }
    } catch (err) {
      console.error('Failed to parse message:', err)
    }
  })

  ws.on('close', () => {
    console.log('Client disconnected')
    if (client.engine) {
      client.engine.stdin?.write('quit\n')
      client.engine.kill()
    }
    clients.delete(ws)
  })

  ws.on('error', (err) => {
    console.error('WebSocket error:', err)
  })
})

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`UCI WebSocket server running on ws://0.0.0.0:${PORT}`)
  console.log(`Stockfish path: ${STOCKFISH_PATH}`)
  console.log(`Health check: http://0.0.0.0:${PORT}/health`)
})
