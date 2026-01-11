import type { PrincipalVariation, Evaluation } from '@/types'

/**
 * Parses UCI "info" line from engine
 */
export function parseInfoLine(line: string): PrincipalVariation | null {
  if (!line.startsWith('info') || !line.includes(' pv ')) {
    return null
  }

  const tokens = line.split(' ')
  const result: Partial<PrincipalVariation> = {
    id: 1,
    seldepth: 0,
    nodes: 0,
    nps: 0,
    time: 0,
  }

  let i = 1 // Skip "info"
  while (i < tokens.length) {
    const token = tokens[i]

    switch (token) {
      case 'depth':
        result.depth = parseInt(tokens[++i])
        break
      case 'seldepth':
        result.seldepth = parseInt(tokens[++i])
        break
      case 'multipv':
        result.id = parseInt(tokens[++i])
        break
      case 'score': {
        const scoreType = tokens[++i] as 'cp' | 'mate'
        const scoreValue = parseInt(tokens[++i])
        result.evaluation = {
          type: scoreType,
          value: scoreValue,
        }
        break
      }
      case 'wdl':
        result.wdl = {
          win: parseInt(tokens[++i]),
          draw: parseInt(tokens[++i]),
          loss: parseInt(tokens[++i]),
        }
        break
      case 'nodes':
        result.nodes = parseInt(tokens[++i])
        break
      case 'nps':
        result.nps = parseInt(tokens[++i])
        break
      case 'time':
        result.time = parseInt(tokens[++i])
        break
      case 'pv':
        // All remaining tokens are PV moves
        result.moves = tokens.slice(i + 1)
        i = tokens.length // Exit loop
        break
      default:
        break
    }
    i++
  }

  // Validate required fields
  if (result.depth && result.evaluation && result.moves?.length) {
    return result as PrincipalVariation
  }

  return null
}

/**
 * Parses UCI "bestmove" line
 */
export function parseBestMove(
  line: string
): { bestMove: string; ponder?: string } | null {
  if (!line.startsWith('bestmove')) {
    return null
  }

  const tokens = line.split(' ')
  const bestMove = tokens[1]

  if (!bestMove || bestMove === '(none)') {
    return null
  }

  const ponderIndex = tokens.indexOf('ponder')
  const ponder = ponderIndex !== -1 ? tokens[ponderIndex + 1] : undefined

  return { bestMove, ponder }
}

/**
 * Formats evaluation for display
 */
export function formatEvaluation(eval_: Evaluation): string {
  if (eval_.type === 'mate') {
    const sign = eval_.value > 0 ? '+' : ''
    return `M${sign}${eval_.value}`
  }

  const pawns = eval_.value / 100
  const sign = pawns > 0 ? '+' : ''
  return `${sign}${pawns.toFixed(2)}`
}

/**
 * Converts evaluation to a bar percentage (0-100, 50 = equal)
 */
export function evaluationToBarPercent(eval_: Evaluation): number {
  if (eval_.type === 'mate') {
    return eval_.value > 0 ? 100 : 0
  }

  // Use sigmoid-like function for smoother display
  const pawns = eval_.value / 100
  const percent = 50 + 50 * Math.tanh(pawns / 4)
  return Math.max(0, Math.min(100, percent))
}
