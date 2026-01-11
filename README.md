# FutuChess

Visual Chess Analysis tool with real-time engine evaluation and interactive arrow visualization.

## Features

- **Real-time Engine Analysis** - Powered by Stockfish WASM running in your browser
- **Visual Move Arrows** - See best moves, variations, and piece trajectories as arrows on the board
- **Follow Piece Mode** - Track a specific piece's journey through the engine's best line
- **Focused Mode** - Hollow arrows show opponent responses when following a piece
- **Evaluation Bar** - Visual representation of position advantage
- **Multiple Variations** - View and compare multiple engine lines

## Tech Stack

- React 19
- TypeScript
- Vite
- Zustand (state management)
- react-chessboard
- chess.js
- Stockfish WASM

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/futuchess.git
cd futuchess

# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at `http://localhost:5173`

### Build for Production

```bash
npm run build
npm run preview
```

## Usage

1. **Start Analysis** - Click "Start" in the engine controls to begin analysis
2. **Make Moves** - Click and drag pieces on the board
3. **View Arrows** - Engine suggestions appear as colored arrows
4. **Follow Piece** - Enable "Follow Piece" and click a piece to track its moves through the best line
5. **Focused Mode** - Toggle to see hollow arrows for opponent responses

## Arrow Legend

- **Solid Purple** - Selected piece's moves in the best line
- **Hollow Gray (Dashed)** - Opponent responses in focused mode
- **Skull Marker** - Indicates the piece gets captured

## Project Structure

```
src/
├── arrows/          # Arrow generation and follow-piece logic
├── components/
│   ├── analysis/    # EvaluationBar, AnalysisPanel
│   ├── board/       # ChessBoard, ArrowOverlay, ArrowPath
│   └── controls/    # EngineControls, GameControls, ModeSelector
├── engine/          # Stockfish integration (WASM & WebSocket)
├── hooks/           # React hooks (useEngine)
├── store/           # Zustand stores (game, engine, arrow state)
└── types/           # TypeScript type definitions
```

## License

ISC
