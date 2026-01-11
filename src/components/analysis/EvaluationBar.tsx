import type { Evaluation } from '@/types'
import { formatEvaluation, evaluationToBarPercent } from '@/engine/uciParser'

interface EvaluationBarProps {
  evaluation: Evaluation | null
  orientation?: 'white' | 'black'
}

export function EvaluationBar({
  evaluation,
  orientation = 'white',
}: EvaluationBarProps) {
  const percent = evaluation ? evaluationToBarPercent(evaluation) : 50
  const displayPercent = orientation === 'black' ? 100 - percent : percent

  return (
    <div className="eval-bar">
      <div
        className="eval-bar-fill"
        style={{
          height: `${displayPercent}%`,
        }}
      />
      {evaluation && (
        <div className="eval-bar-label">{formatEvaluation(evaluation)}</div>
      )}
    </div>
  )
}
