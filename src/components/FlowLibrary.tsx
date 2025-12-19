import { TestPath } from '../App'
import './FlowLibrary.css'

interface FlowLibraryProps {
  flows: TestPath[]
  onDelete: (id: string) => void
  onEdit: (flow: TestPath, startInEditMode?: boolean) => void
}

function FlowLibrary({ flows, onDelete, onEdit }: FlowLibraryProps) {
  if (flows.length === 0) {
    return (
      <div className="flow-library">
        <div className="empty-state">
          <h2>Geen flow modules gevonden</h2>
          <p>Flow modules zijn herbruikbare flows die je kunt gebruiken in je testpaden.</p>
          <p>💡 Gebruik de Flow Builder bovenaan om je eerste module te maken.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flow-library">
      <div className="library-header">
        <h2>📚 Flow Library ({flows.length})</h2>
        <p>Herbruikbare flow modules die je kunt gebruiken in je testpaden</p>
      </div>

      <div className="flows-grid">
        {flows.map((flow) => (
          <div key={flow.id} className="flow-card">
            <div className="flow-card-header">
              <h3>📦 {flow.name}</h3>
              <span className="flow-date">
                {new Date(flow.createdAt).toLocaleDateString('nl-NL')}
              </span>
            </div>

            {flow.description && (
              <p className="flow-description">{flow.description}</p>
            )}

            <div className="flow-stats">
              <span>{flow.steps.length} stappen</span>
            </div>

            <div className="flow-steps">
              {flow.steps.map((step, index) => (
                <div key={step.id} className="step-item">
                  <div className={`step-badge type-${step.type}`}>
                    {step.type === 'start' && '🟢'}
                    {step.type === 'page' && '📄'}
                    {step.type === 'action' && '⚡'}
                    {step.type === 'decision' && '🔀'}
                    {step.type === 'endpoint' && (
                      step.endpointType === 'success' ? '✅' :
                      step.endpointType === 'failure' ? '❌' :
                      step.endpointType === 'exit' ? '🚪' : '🏁'
                    )}
                  </div>
                  <span className="step-label">{step.label}</span>
                  {index < flow.steps.length - 1 && (
                    <span className="step-arrow">→</span>
                  )}
                </div>
              ))}
            </div>

            <div className="flow-actions">
              <button 
                className="btn-edit"
                onClick={() => onEdit(flow, true)}
              >
                ✏️ Bewerken
              </button>
              <button 
                className="btn-delete"
                onClick={() => {
                  if (confirm(`Flow "${flow.name}" verwijderen?`)) {
                    onDelete(flow.id)
                  }
                }}
              >
                🗑️ Verwijderen
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default FlowLibrary
