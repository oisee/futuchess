import { useMemo } from 'react'
import type { Square } from 'chess.js'
import type { Arrow, VariationArrows, PiecePath } from '@/types'
import { ArrowPath } from './ArrowPath'
import { useArrowStore } from '@/store'

interface ArrowOverlayProps {
  boardSize: number
  orientation: 'white' | 'black'
  variationArrows: VariationArrows[]
  followPieceArrows: Arrow[]
}

export function ArrowOverlay({
  boardSize,
  orientation,
  variationArrows,
  followPieceArrows,
}: ArrowOverlayProps) {
  const squareSize = boardSize / 8
  const { settings, focusedPiecePath } = useArrowStore()

  // Check if we're in focused mode with a selected piece
  // Don't require followPieceArrows to exist - they may be loading
  const isFocusedMode = settings.followPiece.focusedMode &&
                        settings.followPiece.square !== null

  // Convert chess square to SVG coordinates
  const squareToCoords = useMemo(() => {
    return (square: Square): { x: number; y: number } => {
      const file = square.charCodeAt(0) - 97 // a=0, b=1, ...
      const rank = parseInt(square[1]) - 1 // 1=0, 2=1, ...

      let x = file
      let y = 7 - rank

      if (orientation === 'black') {
        x = 7 - x
        y = 7 - y
      }

      return {
        x: x * squareSize + squareSize / 2,
        y: y * squareSize + squareSize / 2,
      }
    }
  }, [squareSize, orientation])

  // Collect all arrows, with follow piece arrows on top
  const allArrows = useMemo(() => {
    const arrows: Arrow[] = []

    // In focused mode, hide variation arrows
    if (!isFocusedMode) {
      // Variation arrows first (rendered below)
      variationArrows.forEach((va) => {
        // Skip the first arrow of each variation (handled by react-chessboard)
        va.arrows.slice(1).forEach((arrow) => arrows.push(arrow))
      })
    }

    // Follow piece arrows on top
    arrows.push(...followPieceArrows)

    return arrows
  }, [variationArrows, followPieceArrows, isFocusedMode])

  // Render skull at death location
  const renderSkull = (piecePath: PiecePath | null) => {
    if (!piecePath?.deathSquare) return null

    const coords = squareToCoords(piecePath.deathSquare)
    const skullSize = squareSize * 0.6

    return (
      <g className="death-marker" transform={`translate(${coords.x}, ${coords.y})`}>
        {/* Background circle */}
        <circle
          r={skullSize / 2 + 4}
          fill="rgba(0, 0, 0, 0.7)"
          stroke="#ef4444"
          strokeWidth="2"
        />
        {/* Skull emoji as text */}
        <text
          x="0"
          y="0"
          fontSize={skullSize}
          textAnchor="middle"
          dominantBaseline="central"
          style={{ userSelect: 'none' }}
        >
          💀
        </text>
      </g>
    )
  }

  const hasContent = allArrows.length > 0 || focusedPiecePath?.deathSquare

  if (!hasContent) {
    return null
  }

  return (
    <svg
      className="arrow-overlay"
      width={boardSize}
      height={boardSize}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        pointerEvents: 'none',
        zIndex: 10,
      }}
    >
      <defs>
        {/* Arrowhead markers for each variation color - smaller, proportional */}
        {variationArrows.map((va, i) => (
          <marker
            key={`arrowhead-${i}`}
            id={`arrowhead-${i}`}
            markerWidth="4"
            markerHeight="4"
            refX="3"
            refY="2"
            orient="auto"
          >
            <polygon points="0 0, 4 2, 0 4" fill={va.color.stroke} />
          </marker>
        ))}

        {/* Arrowhead for focused/follow piece mode (purple) */}
        <marker
          id="arrowhead-follow"
          markerWidth="4"
          markerHeight="4"
          refX="3"
          refY="2"
          orient="auto"
        >
          <polygon points="0 0, 4 2, 0 4" fill="#8b5cf6" />
        </marker>

        {/* Capture arrowhead (green - piece taking opponent) */}
        <marker
          id="arrowhead-capture"
          markerWidth="4"
          markerHeight="4"
          refX="3"
          refY="2"
          orient="auto"
        >
          <polygon points="0 0, 4 2, 0 4" fill="#22c55e" />
        </marker>

        {/* Hollow arrowhead (for opponent moves) - gray outline */}
        <marker
          id="arrowhead-hollow"
          markerWidth="5"
          markerHeight="5"
          refX="4"
          refY="2.5"
          orient="auto"
        >
          <polygon
            points="0 0, 5 2.5, 0 5"
            fill="rgba(148, 163, 184, 0.3)"
            stroke="#94a3b8"
            strokeWidth="1"
          />
        </marker>
      </defs>

      {/* Arrow animation keyframes */}
      <style>
        {`
          @keyframes drawArrow {
            from {
              stroke-dashoffset: 1000;
            }
            to {
              stroke-dashoffset: 0;
            }
          }
          @keyframes pulseSkull {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.1); }
          }
          .death-marker {
            animation: pulseSkull 1.5s ease-in-out infinite;
          }
        `}
      </style>

      {/* Render arrows */}
      {allArrows.map((arrow) => (
        <ArrowPath
          key={arrow.id}
          arrow={arrow}
          fromCoords={squareToCoords(arrow.from)}
          toCoords={squareToCoords(arrow.to)}
          squareSize={squareSize}
        />
      ))}

      {/* Render skull at death location */}
      {isFocusedMode && renderSkull(focusedPiecePath)}
    </svg>
  )
}
