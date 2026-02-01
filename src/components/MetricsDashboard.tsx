import { TestPath } from '../App'
import './MetricsDashboard.css'

interface MetricsDashboardProps {
  paths: TestPath[]
}

function MetricsDashboard({ paths }: MetricsDashboardProps) {
  const totalPaths = paths.length
  const totalSteps = paths.reduce((sum, path) => sum + path.steps.length, 0)
  const avgStepsPerPath = totalPaths > 0 ? (totalSteps / totalPaths).toFixed(1) : 0

  const stepsByType = paths.reduce((acc, path) => {
    path.steps.forEach(step => {
      acc[step.type] = (acc[step.type] || 0) + 1
    })
    return acc
  }, {} as Record<string, number>)

  if (totalPaths === 0) {
    return (
      <div className="metrics-dashboard">
        <div className="empty-state">
          <h2>Geen data beschikbaar</h2>
          <p>Maak en voer testpaden uit om metrics te zien.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="metrics-dashboard">
      <div className="dashboard-header">
        <h2>📊 Metrics Dashboard</h2>
      </div>

      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-icon">🎯</div>
          <div className="metric-content">
            <div className="metric-value">{totalPaths}</div>
            <div className="metric-label">Totaal Testpaden</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">📋</div>
          <div className="metric-content">
            <div className="metric-value">{totalSteps}</div>
            <div className="metric-label">Totaal Stappen</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">📈</div>
          <div className="metric-content">
            <div className="metric-value">{avgStepsPerPath}</div>
            <div className="metric-label">Gem. Stappen per Pad</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">⏱️</div>
          <div className="metric-content">
            <div className="metric-value">-</div>
            <div className="metric-label">Gem. Uitvoertijd</div>
          </div>
        </div>
      </div>

      <div className="charts-section">
        <div className="chart-card">
          <h3>Stappen per Type</h3>
          <div className="chart-content">
            {Object.entries(stepsByType).map(([type, count]) => (
              <div key={type} className="chart-bar">
                <div className="chart-label">
                  {type === 'page' && '📄 Pagina'}
                  {type === 'action' && '⚡ Actie'}
                  {type === 'decision' && '🔀 Beslissing'}
                  {type === 'systemAction' && '🖥️ System Action'}
                  {type === 'externalService' && '🌐 External Service'}
                  {type === 'eventAsync' && '⏳ Event / Async'}
                  {type === 'error' && '🚨 Error'}
                  {type === 'start' && '🟢 Start'}
                  {type === 'endpoint' && '🏁 Eindpunt'}
                  {type === 'subflow' && '📦 Subflow'}
                  {type === 'flowTransition' && '🔗 Flow Transitie'}
                  {type === 'entryPoint' && '🎯 Entry Point'}
                </div>
                <div className="chart-bar-container">
                  <div 
                    className={`chart-bar-fill type-${type}`}
                    style={{ width: `${(count / totalSteps) * 100}%` }}
                  />
                </div>
                <div className="chart-value">{count}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="chart-card">
          <h3>Recente Testpaden</h3>
          <div className="recent-paths">
            {paths.slice(-5).reverse().map(path => (
              <div key={path.id} className="recent-path-item">
                <span className="path-name">{path.name}</span>
                <span className="path-info">
                  {path.steps.length} stappen
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default MetricsDashboard
