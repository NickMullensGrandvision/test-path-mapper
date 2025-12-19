import { useState } from 'react'
import { TestPath } from '../App'
import { analyzePCT, generateTestCases, PCTAnalysis } from '../utils/pctAnalyzer'
import './PCTAnalyzer.css'

interface PCTAnalyzerProps {
  paths: TestPath[]
}

function PCTAnalyzer({ paths }: PCTAnalyzerProps) {
  const [selectedPath, setSelectedPath] = useState<string>('')
  const [analysis, setAnalysis] = useState<PCTAnalysis | null>(null)
  const [showTestCases, setShowTestCases] = useState(false)

  const handleAnalyze = () => {
    const path = paths.find(p => p.id === selectedPath)
    if (!path) {
      alert('Selecteer eerst een testpad')
      return
    }

    const result = analyzePCT(path)
    setAnalysis(result)
    setShowTestCases(false)
  }

  const togglePathTested = (pathId: string) => {
    if (!analysis) return
    
    const updatedAnalysis = {
      ...analysis,
      allPaths: analysis.allPaths.map(p => 
        p.id === pathId ? { ...p, isTested: !p.isTested } : p
      )
    }
    
    // Recalculate coverage
    const testedPaths = updatedAnalysis.allPaths.filter(p => p.isTested).length
    updatedAnalysis.pathCoverage = updatedAnalysis.allPaths.length > 0 
      ? (testedPaths / updatedAnalysis.allPaths.length) * 100 
      : 0
    
    setAnalysis(updatedAnalysis)
  }

  const handleDownloadTestCases = () => {
    if (!analysis || !selectedPath) return

    const path = paths.find(p => p.id === selectedPath)
    if (!path) return

    const testCases = generateTestCases(analysis, path)
    const blob = new Blob([testCases], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `PCT_TestCases_${path.name.replace(/\s+/g, '_')}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const getCoverageColor = (percentage: number) => {
    if (percentage >= 80) return '#00cc66'
    if (percentage >= 50) return '#cc9900'
    return '#cc3300'
  }

  const regularPaths = paths.filter(p => !p.isSubFlow)

  return (
    <div className="pct-analyzer">
      <h2>🔍 Process Cycle Test (PCT) Analyse</h2>
      
      <div className="pct-info-box">
        <h3>Wat is PCT?</h3>
        <p>
          Process Cycle Test is een black-box test techniek voor het analyseren en testen 
          van processen. PCT helpt bij het identificeren van:
        </p>
        <ul>
          <li><strong>Alle mogelijke paden</strong> door het proces</li>
          <li><strong>Decision coverage</strong> - Zijn beide uitkomsten van beslissingen getest?</li>
          <li><strong>Loops</strong> - Herhalingen in het proces</li>
          <li><strong>Test completeness</strong> - Welk percentage van paden is getest?</li>
        </ul>
      </div>

      <div className="pct-controls">
        <div className="control-group">
          <label htmlFor="path-select">Selecteer Testpad:</label>
          <select 
            id="path-select"
            value={selectedPath}
            onChange={(e) => setSelectedPath(e.target.value)}
            className="path-selector"
          >
            <option value="">-- Kies een testpad --</option>
            {regularPaths.map(path => (
              <option key={path.id} value={path.id}>
                {path.name} ({path.steps.length} stappen)
              </option>
            ))}
          </select>
          <button 
            onClick={handleAnalyze}
            disabled={!selectedPath}
            className="btn-analyze"
          >
            🔍 Analyseer
          </button>
        </div>
      </div>

      {analysis && (
        <div className="pct-results">
          <h3>📊 Analyse Resultaten</h3>
          
          <div className="coverage-grid">
            <div className="coverage-card">
              <div className="coverage-icon">🛣️</div>
              <div className="coverage-content">
                <div className="coverage-label">Path Coverage</div>
                <div 
                  className="coverage-value"
                  style={{ color: getCoverageColor(analysis.pathCoverage) }}
                >
                  {analysis.pathCoverage.toFixed(1)}%
                </div>
                <div className="coverage-detail">
                  {analysis.allPaths.filter(p => p.isTested).length} / {analysis.allPaths.length} paden getest
                </div>
              </div>
            </div>

            <div className="coverage-card">
              <div className="coverage-icon">🔀</div>
              <div className="coverage-content">
                <div className="coverage-label">Decision Coverage</div>
                <div 
                  className="coverage-value"
                  style={{ color: getCoverageColor(analysis.decisionCoveragePercentage) }}
                >
                  {analysis.decisionCoveragePercentage.toFixed(1)}%
                </div>
                <div className="coverage-detail">
                  {analysis.decisionCoverage.filter(d => d.truePath && d.falsePath).length} / {analysis.decisionCoverage.length} volledig getest
                </div>
              </div>
            </div>

            <div className="coverage-card">
              <div className="coverage-icon">🔄</div>
              <div className="coverage-content">
                <div className="coverage-label">Gedetecteerde Loops</div>
                <div className="coverage-value">
                  {analysis.loops.length}
                </div>
                <div className="coverage-detail">
                  {analysis.loops.length > 0 ? 'Test met 0x, 1x, 2+ iteraties' : 'Geen loops gevonden'}
                </div>
              </div>
            </div>

            <div className="coverage-card">
              <div className="coverage-icon">📋</div>
              <div className="coverage-content">
                <div className="coverage-label">Totaal Paden</div>
                <div className="coverage-value">
                  {analysis.allPaths.length}
                </div>
                <div className="coverage-detail">
                  Te testen varianten
                </div>
              </div>
            </div>
          </div>

          <div className="pct-section">
            <div className="section-header">
              <h4>🛣️ Alle Paden ({analysis.allPaths.length})</h4>
              <button 
                onClick={() => setShowTestCases(!showTestCases)}
                className="btn-toggle"
              >
                {showTestCases ? '▼ Verberg' : '▶ Toon Details'}
              </button>
            </div>
            
            {showTestCases && (
              <div className="paths-list">
                {analysis.allPaths.map((path, index) => {
                  const testPath = paths.find(p => p.id === selectedPath)
                  const stepDetails = path.steps.map(stepId => {
                    const step = testPath?.steps.find(s => s.id === stepId)
                    return step ? step.label : 'Unknown'
                  }).join(' → ')
                  
                  return (
                    <div key={path.id} className="path-item">
                      <div className="path-item-header">
                        <span className="path-number">Pad {index + 1}</span>
                        <button 
                          className={`path-status-btn ${path.isTested ? 'tested' : 'untested'}`}
                          onClick={() => togglePathTested(path.id)}
                          title="Klik om status te wijzigen"
                        >
                          {path.isTested ? '✅ Getest' : '❌ Te testen'}
                        </button>
                      </div>
                      <div className="path-description">{path.description}</div>
                      <div className="path-full-route">{stepDetails}</div>
                      <div className="path-steps-count">{path.steps.length} stappen</div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {analysis.decisionCoverage.length > 0 && (
            <div className="pct-section">
              <h4>🔀 Decision Coverage</h4>
              <div className="decisions-list">
                {analysis.decisionCoverage.map(decision => {
                  const isFullyCovered = decision.truePath && decision.falsePath
                  return (
                    <div key={decision.decisionId} className={`decision-item ${isFullyCovered ? 'covered' : 'partial'}`}>
                      <div className="decision-header">
                        <span className="decision-status">
                          {isFullyCovered ? '✅' : '⚠️'}
                        </span>
                        <span className="decision-label">{decision.decisionLabel}</span>
                      </div>
                      <div className="decision-branches">
                        <span className={decision.truePath ? 'branch-covered' : 'branch-missing'}>
                          {decision.truePath ? '✓' : '✗'} True branch
                        </span>
                        <span className={decision.falsePath ? 'branch-covered' : 'branch-missing'}>
                          {decision.falsePath ? '✓' : '✗'} False branch
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {analysis.loops.length > 0 && (
            <div className="pct-section warning">
              <h4>🔄 Gedetecteerde Loops</h4>
              <p className="loop-warning">
                ⚠️ <strong>Let op:</strong> Test loops met minimaal 0x, 1x en 2+ iteraties
              </p>
              <div className="loops-list">
                {analysis.loops.map(loop => (
                  <div key={loop.nodeId} className="loop-item">
                    🔄 {loop.label}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pct-actions">
            <button 
              onClick={handleDownloadTestCases}
              className="btn-download"
            >
              📥 Download Test Cases (Markdown)
            </button>
          </div>
        </div>
      )}

      {!analysis && regularPaths.length === 0 && (
        <div className="empty-state">
          <p>Geen testpaden beschikbaar om te analyseren.</p>
          <p>Maak eerst een testpad in de Flow Builder!</p>
        </div>
      )}
    </div>
  )
}

export default PCTAnalyzer
