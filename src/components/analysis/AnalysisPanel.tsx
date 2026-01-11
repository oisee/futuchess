import { useEngineStore } from '@/store'
import { formatEvaluation } from '@/engine/uciParser'

export function AnalysisPanel() {
  const { isAnalyzing, currentDepth, analysis } = useEngineStore()

  if (!analysis) {
    return (
      <div className="analysis-panel">
        <div className="analysis-empty">
          Click "Analyze" to start engine analysis
        </div>
      </div>
    )
  }

  const bestEval =
    analysis.variations.length > 0 ? analysis.variations[0].evaluation : null

  return (
    <div className="analysis-panel">
      <div className="analysis-header">
        <div className="analysis-status">
          {isAnalyzing ? (
            <span className="analyzing">Analyzing... Depth {currentDepth}</span>
          ) : (
            <span className="complete">
              Analysis complete (Depth {currentDepth})
            </span>
          )}
        </div>
        {bestEval && (
          <div className="analysis-eval">{formatEvaluation(bestEval)}</div>
        )}
      </div>

      <div className="variations-list">
        {analysis.variations.map((pv) => (
          <div key={pv.id} className="variation-item">
            <div className="variation-header">
              <span className="variation-number">#{pv.id}</span>
              <span className="variation-eval">
                {formatEvaluation(pv.evaluation)}
              </span>
              <span className="variation-depth">d{pv.depth}</span>
            </div>
            <div className="variation-moves">
              {pv.moves.slice(0, 10).join(' ')}
              {pv.moves.length > 10 && '...'}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
