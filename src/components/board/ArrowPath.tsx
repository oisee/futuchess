import { useMemo } from 'react'
import type { Arrow } from '@/types'

interface ArrowPathProps {
  arrow: Arrow
  fromCoords: { x: number; y: number }
  toCoords: { x: number; y: number }
  squareSize: number
}

export function ArrowPath({
  arrow,
  fromCoords,
  toCoords,
  squareSize,
}: ArrowPathProps) {
  const { color, style } = arrow

  // Calculate path
  const path = useMemo(() => {
    const { x: x1, y: y1 } = fromCoords
    const { x: x2, y: y2 } = toCoords

    if (style.curved) {
      // Curved arrow to avoid intersections
      const midX = (x1 + x2) / 2
      const midY = (y1 + y2) / 2
      const dx = x2 - x1
      const dy = y2 - y1
      const len = Math.sqrt(dx * dx + dy * dy)

      if (len === 0) return `M ${x1} ${y1} L ${x2} ${y2}`

      // Control point perpendicular to line
      const offset = squareSize * 0.3
      const controlX = midX - (dy * offset) / len
      const controlY = midY + (dx * offset) / len

      return `M ${x1} ${y1} Q ${controlX} ${controlY} ${x2} ${y2}`
    }

    // Straight arrow
    return `M ${x1} ${y1} L ${x2} ${y2}`
  }, [fromCoords, toCoords, style.curved, squareSize])

  // Determine marker - use hollow marker for opponent moves
  const markerId = useMemo(() => {
    if (style.hollow) {
      return 'arrowhead-hollow'
    }
    if (arrow.piece === undefined && arrow.variationIndex >= 0) {
      return `arrowhead-${arrow.variationIndex}`
    }
    // For follow piece mode, check if it's a capture (green color)
    if (color.stroke === '#22c55e') {
      return 'arrowhead-capture'
    }
    return 'arrowhead-follow'
  }, [arrow.variationIndex, arrow.piece, color.stroke, style.hollow])

  // Animation style - cap delay at 1s max
  // Don't animate hollow arrows (opponent moves) - show them immediately
  const animationDelay = Math.min(Math.max(0, arrow.moveIndex * 0.08), 1)
  const animationStyle = style.animated && !style.hollow
    ? {
        strokeDasharray: 1000,
        strokeDashoffset: 1000,
        animation: 'drawArrow 0.3s ease forwards',
        animationDelay: `${animationDelay}s`,
      }
    : {}

  return (
    <g className="arrow-group">
      {/* Shadow for better visibility (not for hollow arrows) */}
      {!style.hollow && (
        <path
          d={path}
          stroke="rgba(0,0,0,0.3)"
          strokeWidth={style.width + 2}
          strokeLinecap="round"
          fill="none"
          style={{ ...animationStyle }}
        />
      )}

      {/* Main arrow */}
      <path
        d={path}
        stroke={color.stroke}
        strokeWidth={style.hollow ? style.width : style.width}
        strokeOpacity={color.opacity}
        strokeLinecap="round"
        strokeDasharray={style.dashArray}
        fill="none"
        markerEnd={`url(#${markerId})`}
        style={animationStyle}
      />

      {/* Move number label (only for our moves, not hollow/opponent arrows) */}
      {arrow.moveIndex !== undefined && arrow.moveIndex >= 0 && !style.hollow && (() => {
        // Calculate center position
        const centerX = (fromCoords.x + toCoords.x) / 2
        const centerY = (fromCoords.y + toCoords.y) / 2

        // Calculate perpendicular offset based on variation index
        // Variation 0: center, 1: left, 2: right, 3: further left, etc.
        const dx = toCoords.x - fromCoords.x
        const dy = toCoords.y - fromCoords.y
        const len = Math.sqrt(dx * dx + dy * dy) || 1

        // Perpendicular unit vector
        const perpX = -dy / len
        const perpY = dx / len

        // Offset pattern: 0 -> 0, 1 -> -1, 2 -> +1, 3 -> -2, 4 -> +2, etc.
        const idx = arrow.variationIndex || 0
        const offsetMultiplier = idx === 0 ? 0 : (idx % 2 === 1 ? -Math.ceil(idx / 2) : Math.ceil(idx / 2))
        const offsetDistance = offsetMultiplier * 14 // pixels between labels

        const labelX = centerX + perpX * offsetDistance
        const labelY = centerY + perpY * offsetDistance

        return (
          <g>
            <circle
              cx={labelX}
              cy={labelY}
              r={8}
              fill="white"
              stroke={color.stroke}
              strokeWidth={1}
            />
            <text
              x={labelX}
              y={labelY}
              fontSize="10"
              fill={color.stroke}
              textAnchor="middle"
              dominantBaseline="central"
              fontWeight="bold"
            >
              {arrow.moveIndex + 1}
            </text>
          </g>
        )
      })()}
    </g>
  )
}
