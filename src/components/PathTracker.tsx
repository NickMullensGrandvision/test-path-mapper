import { TestPath } from '../App'
import './PathTracker.css'

interface PathTrackerProps {
  paths: TestPath[]
  onDeletePath: (id: string) => void
  onEditPath: (path: TestPath, startInEditMode?: boolean) => void
}

function PathTracker({ paths, onDeletePath, onEditPath }: PathTrackerProps) {
  if (paths.length === 0) {
    return (
      <div className="path-tracker">
        <div className="empty-state">
          <h2>Geen testpaden gevonden</h2>
          <p>Maak je eerste testpad in de Flow Builder!</p>
        </div>
      </div>
    )
  }

  return (
    <div className="path-tracker">
      <div className="tracker-header">
        <h2>Test Paden ({paths.length})</h2>
      </div>

      <div className="paths-list">
        {paths.map((path) => (
          <div key={path.id} className="path-card">
            <div className="path-card-header">
              <h3>{path.name}</h3>
              <div className="path-badges">
                {path.connections && path.connections.length > 0 && (
                  <span className="connection-badge" title={`${path.connections.length} koppeling(en) naar andere flows`}>
                    🔗 {path.connections.length}
                  </span>
                )}
                <span className="path-date">
                  {new Date(path.createdAt).toLocaleDateString('nl-NL')}
                </span>
              </div>
            </div>

            <div className="path-steps">
              <div className="steps-count">
                {path.steps.length} stappen
              </div>
              <div className="steps-flow">
                {path.steps.map((step, index) => (
                  <div key={step.id} className="step-item">
                    <div className={`step-badge type-${step.type}`}>
                      {step.type === 'start' && '🟢'}
                      {step.type === 'page' && '📄'}
                      {step.type === 'action' && '⚡'}
                      {step.type === 'decision' && '🔀'}
                      {step.type === 'subflow' && '📦'}
                      {step.type === 'flowTransition' && '🔗'}
                      {step.type === 'endpoint' && (
                        step.endpointType === 'success' ? '✅' :
                        step.endpointType === 'failure' ? '❌' :
                        step.endpointType === 'exit' ? '🚪' : '🏁'
                      )}
                    </div>
                    <span className="step-label">{step.label}</span>
                    {index < path.steps.length - 1 && (
                      <span className="step-arrow">→</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="path-actions">
              <button className="btn-execute" onClick={() => alert('Uitvoeren komt binnenkort!')}>▶️ Uitvoeren</button>
              <button className="btn-view" onClick={() => onEditPath(path, false)}>👁️ Bekijken</button>
              <button className="btn-edit" onClick={() => onEditPath(path, true)}>✏️ Bewerken</button>
              <button className="btn-delete" onClick={() => {
                if (confirm(`Testpad "${path.name}" verwijderen?`)) {
                  onDeletePath(path.id)
                }
              }}>🗑️ Verwijderen</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default PathTracker
