import { useState } from 'react'
import { TestPath } from '../App'
import './FlowSequencer.css'

interface FlowSequencerProps {
  paths: TestPath[]
  onSaveSequence: (sequence: TestSequence) => void
  sequences: TestSequence[]
  onDeleteSequence: (id: string) => void
}

export interface TestSequence {
  id: string
  name: string
  description?: string
  flowIds: string[]
  createdAt: Date
}

function FlowSequencer({ paths, onSaveSequence, sequences, onDeleteSequence }: FlowSequencerProps) {
  const [sequenceName, setSequenceName] = useState('')
  const [sequenceDescription, setSequenceDescription] = useState('')
  const [selectedFlows, setSelectedFlows] = useState<string[]>([])
  const [availableFlows, setAvailableFlows] = useState<TestPath[]>(paths.filter(p => !p.isSubFlow))

  const handleAddFlow = (flowId: string) => {
    const flow = availableFlows.find(f => f.id === flowId)
    if (!flow) return

    setSelectedFlows([...selectedFlows, flowId])
    setAvailableFlows(availableFlows.filter(f => f.id !== flowId))
  }

  const handleRemoveFlow = (index: number) => {
    const flowId = selectedFlows[index]
    const flow = paths.find(p => p.id === flowId)
    
    if (flow) {
      setAvailableFlows([...availableFlows, flow])
    }
    
    setSelectedFlows(selectedFlows.filter((_, i) => i !== index))
  }

  const handleMoveUp = (index: number) => {
    if (index === 0) return
    const newFlows = [...selectedFlows]
    ;[newFlows[index - 1], newFlows[index]] = [newFlows[index], newFlows[index - 1]]
    setSelectedFlows(newFlows)
  }

  const handleMoveDown = (index: number) => {
    if (index === selectedFlows.length - 1) return
    const newFlows = [...selectedFlows]
    ;[newFlows[index], newFlows[index + 1]] = [newFlows[index + 1], newFlows[index]]
    setSelectedFlows(newFlows)
  }

  const handleSaveSequence = () => {
    if (!sequenceName.trim()) {
      alert('Geef een naam aan de sequence!')
      return
    }

    if (selectedFlows.length === 0) {
      alert('Selecteer minimaal één flow!')
      return
    }

    const sequence: TestSequence = {
      id: `seq_${Date.now()}`,
      name: sequenceName,
      description: sequenceDescription,
      flowIds: selectedFlows,
      createdAt: new Date()
    }

    onSaveSequence(sequence)
    
    // Reset form
    setSequenceName('')
    setSequenceDescription('')
    setSelectedFlows([])
    setAvailableFlows(paths.filter(p => !p.isSubFlow))
    
    alert(`Sequence "${sequenceName}" opgeslagen!`)
  }

  const handleClear = () => {
    setSequenceName('')
    setSequenceDescription('')
    setSelectedFlows([])
    setAvailableFlows(paths.filter(p => !p.isSubFlow))
  }

  const handleExecuteSequence = (sequence: TestSequence) => {
    alert(`Uitvoeren van sequence "${sequence.name}" met ${sequence.flowIds.length} flows...`)
  }

  const getTotalSteps = (flowIds: string[]) => {
    return flowIds.reduce((total, id) => {
      const flow = paths.find(p => p.id === id)
      return total + (flow?.steps.length || 0)
    }, 0)
  }

  return (
    <div className="flow-sequencer">
      <h2>🔗 Flow Sequencer</h2>
      
      <div className="sequencer-info">
        <p>Verbind meerdere test flows om ze achter elkaar uit te voeren. Ideaal voor end-to-end test scenarios.</p>
      </div>

      <div className="sequencer-builder">
        <h3>✨ Nieuwe Sequence Maken</h3>
        
        <div className="builder-inputs">
          <input
            type="text"
            placeholder="Sequence naam..."
            value={sequenceName}
            onChange={(e) => setSequenceName(e.target.value)}
            className="sequence-name-input"
          />
          <input
            type="text"
            placeholder="Beschrijving (optioneel)..."
            value={sequenceDescription}
            onChange={(e) => setSequenceDescription(e.target.value)}
            className="sequence-description-input"
          />
        </div>

        <div className="builder-content">
          <div className="available-flows">
            <h4>Beschikbare Flows ({availableFlows.length})</h4>
            <div className="flows-list">
              {availableFlows.length === 0 ? (
                <p className="empty-message">Alle flows zijn toegevoegd</p>
              ) : (
                availableFlows.map(flow => (
                  <div key={flow.id} className="flow-item">
                    <div className="flow-info">
                      <div className="flow-name">{flow.name}</div>
                      <div className="flow-meta">{flow.steps.length} stappen</div>
                    </div>
                    <button
                      onClick={() => handleAddFlow(flow.id)}
                      className="btn-add-flow"
                    >
                      ➕
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="sequence-preview">
            <h4>Sequence Volgorde ({selectedFlows.length} flows)</h4>
            {selectedFlows.length === 0 ? (
              <div className="empty-sequence">
                <p>➡️ Voeg flows toe om een sequence te maken</p>
              </div>
            ) : (
              <div className="selected-flows">
                {selectedFlows.map((flowId, index) => {
                  const flow = paths.find(p => p.id === flowId)
                  if (!flow) return null

                  return (
                    <div key={`${flowId}-${index}`} className="sequence-flow-item">
                      <div className="flow-order">{index + 1}</div>
                      <div className="flow-details">
                        <div className="flow-name">{flow.name}</div>
                        <div className="flow-meta">{flow.steps.length} stappen</div>
                      </div>
                      <div className="flow-controls">
                        <button
                          onClick={() => handleMoveUp(index)}
                          disabled={index === 0}
                          className="btn-move"
                          title="Omhoog"
                        >
                          ⬆️
                        </button>
                        <button
                          onClick={() => handleMoveDown(index)}
                          disabled={index === selectedFlows.length - 1}
                          className="btn-move"
                          title="Omlaag"
                        >
                          ⬇️
                        </button>
                        <button
                          onClick={() => handleRemoveFlow(index)}
                          className="btn-remove"
                          title="Verwijderen"
                        >
                          ✖️
                        </button>
                      </div>
                      {index < selectedFlows.length - 1 && (
                        <div className="flow-connector">⬇️</div>
                      )}
                    </div>
                  )
                })}
                <div className="sequence-summary">
                  Totaal: {getTotalSteps(selectedFlows)} stappen
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="builder-actions">
          <button onClick={handleSaveSequence} className="btn-save-sequence">
            💾 Opslaan
          </button>
          <button onClick={handleClear} className="btn-clear">
            🗑️ Wissen
          </button>
        </div>
      </div>

      <div className="saved-sequences">
        <h3>📋 Opgeslagen Sequences ({sequences.length})</h3>
        
        {sequences.length === 0 ? (
          <p className="empty-message">Nog geen sequences aangemaakt</p>
        ) : (
          <div className="sequences-grid">
            {sequences.map(sequence => {
              const flows = sequence.flowIds
                .map(id => paths.find(p => p.id === id))
                .filter(f => f !== undefined) as TestPath[]
              
              return (
                <div key={sequence.id} className="sequence-card">
                  <div className="sequence-header">
                    <h4>{sequence.name}</h4>
                    <div className="sequence-actions">
                      <button
                        onClick={() => handleExecuteSequence(sequence)}
                        className="btn-execute-seq"
                        title="Uitvoeren"
                      >
                        ▶️
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Sequence "${sequence.name}" verwijderen?`)) {
                            onDeleteSequence(sequence.id)
                          }
                        }}
                        className="btn-delete-seq"
                        title="Verwijderen"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                  
                  {sequence.description && (
                    <p className="sequence-description">{sequence.description}</p>
                  )}
                  
                  <div className="sequence-info">
                    <span className="info-badge">{flows.length} flows</span>
                    <span className="info-badge">{getTotalSteps(sequence.flowIds)} stappen</span>
                    <span className="info-date">
                      {new Date(sequence.createdAt).toLocaleDateString('nl-NL')}
                    </span>
                  </div>
                  
                  <div className="sequence-flows-preview">
                    {flows.map((flow, idx) => (
                      <div key={`${flow.id}-${idx}`} className="preview-flow">
                        <span className="preview-number">{idx + 1}</span>
                        <span className="preview-name">{flow.name}</span>
                        {idx < flows.length - 1 && <span className="preview-arrow">→</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default FlowSequencer
