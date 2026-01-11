import { Chess } from 'chess.js'
import type { Square } from 'chess.js'
import type {
  PrincipalVariation,
  ArrowSettings,
  VariationArrows,
  Arrow,
  ArrowColor,
} from '@/types'

/**
 * Generates all arrows for analysis visualization
 */
export function generateArrowsFromAnalysis(
  fen: string,
  variations: PrincipalVariation[],
  settings: ArrowSettings
): VariationArrows[] {
  const result: VariationArrows[] = []
  const colors = settings.variationColors

  // Sort by MultiPV id and limit to requested count
  const sortedVariations = [...variations]
    .sort((a, b) => a.id - b.id)
    .slice(0, settings.multiPVCount)

  for (let varIndex = 0; varIndex < sortedVariations.length; varIndex++) {
    const pv = sortedVariations[varIndex]
    const baseColor = colors[varIndex % colors.length]
    const arrows: Arrow[] = []

    // Create position copy for move tracking
    const chess = new Chess(fen)

    // Limit moves to show
    const movesToShow = Math.min(pv.moves.length, settings.showDepth)

    for (let moveIndex = 0; moveIndex < movesToShow; moveIndex++) {
      const uciMove = pv.moves[moveIndex]
      const from = uciMove.slice(0, 2) as Square
      const to = uciMove.slice(2, 4) as Square

      // Calculate opacity (fade for distant moves)
      const opacity = settings.style.fadeByDepth
        ? 1 - (moveIndex / settings.showDepth) * 0.6
        : 0.85

      // Width decreases for secondary variations
      const widthMultiplier = 1 - varIndex * 0.15

      // Check for line intersections with previous arrows
      const shouldCurve = checkIntersections(arrows, from, to)

      arrows.push({
        id: `pv${varIndex}-move${moveIndex}`,
        from,
        to,
        color: {
          stroke: baseColor,
          fill: baseColor,
          opacity,
        },
        style: {
          width: settings.style.baseWidth * widthMultiplier,
          headSize: 8 * widthMultiplier,
          curved: shouldCurve,
          animated: moveIndex === 0, // Animate only first move
          dashArray: moveIndex > 0 ? '6,3' : undefined, // Dashed for future moves
        },
        variationIndex: varIndex,
        moveIndex,
      })

      // Apply move to track position
      try {
        chess.move({
          from,
          to,
          promotion: (uciMove[4] as 'q' | 'r' | 'b' | 'n') || undefined,
        })
      } catch {
        // Invalid move, stop processing this variation
        break
      }
    }

    const color: ArrowColor = {
      stroke: baseColor,
      fill: baseColor,
      opacity: 1,
    }

    result.push({
      variationIndex: varIndex,
      evaluation: pv.evaluation,
      arrows,
      color,
    })
  }

  return result
}

/**
 * Checks if a new arrow would intersect with existing arrows
 */
function checkIntersections(
  existingArrows: Arrow[],
  from: Square,
  to: Square
): boolean {
  for (const arrow of existingArrows) {
    if (linesIntersect(arrow.from, arrow.to, from, to)) {
      return true
    }
  }
  return false
}

/**
 * Checks if two line segments intersect
 */
function linesIntersect(
  a1: Square,
  a2: Square,
  b1: Square,
  b2: Square
): boolean {
  const p1 = squareToPoint(a1)
  const p2 = squareToPoint(a2)
  const p3 = squareToPoint(b1)
  const p4 = squareToPoint(b2)

  // Skip if they share an endpoint
  if (
    (a1 === b1 && a2 === b2) ||
    (a1 === b2 && a2 === b1) ||
    a1 === b1 ||
    a1 === b2 ||
    a2 === b1 ||
    a2 === b2
  ) {
    return false
  }

  const d1 = direction(p3, p4, p1)
  const d2 = direction(p3, p4, p2)
  const d3 = direction(p1, p2, p3)
  const d4 = direction(p1, p2, p4)

  if (
    ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
    ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
  ) {
    return true
  }

  return false
}

function squareToPoint(square: Square): { x: number; y: number } {
  return {
    x: square.charCodeAt(0) - 97,
    y: parseInt(square[1]) - 1,
  }
}

function direction(
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number }
): number {
  return (p3.x - p1.x) * (p2.y - p1.y) - (p2.x - p1.x) * (p3.y - p1.y)
}
