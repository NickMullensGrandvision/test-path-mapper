import { useState } from 'react'
import type { Flow, FlowGroup } from '../types/domain'
import GroupSelector from './GroupSelector'
import './FlowLibrary.css'

interface FlowLibraryProps {
  flows: Flow[]
  groups: FlowGroup[]
  onDelete: (id: string) => void
  onEdit: (flow: Flow, startInEditMode?: boolean) => void
}

function FlowLibrary({ flows, groups, onDelete, onEdit }: FlowLibraryProps) {
  const [filterGroupId, setFilterGroupId] = useState<string | undefined>(undefined)
  const [showUngroupedOnly, setShowUngroupedOnly] = useState(false)

  const filteredFlows = flows.filter(f => {
    if (showUngroupedOnly) return !f.groupId
    if (filterGroupId) return f.groupId === filterGroupId
    return true
  })

  const getGroupForFlow = (flow: Flow) => groups.find(g => g.id === flow.groupId)

  return (
    <div className="flow-library">
      <div className="library-header">
        <h2>Flow Library ({filteredFlows.length}{filteredFlows.length !== flows.length ? ` / ${flows.length}` : ''})</h2>
        <p>Reusable flow modules that you can use in your test paths</p>
      </div>

      {/* Group filter */}
      {groups.length > 0 && (
        <div className="group-filter-bar">
          <GroupSelector
            groups={groups}
            selectedGroupId={filterGroupId}
            onSelectGroup={(gid) => { setFilterGroupId(gid); setShowUngroupedOnly(false) }}
            showAllOption={true}
            showUngroupedOption={false}
            compact
          />
          <button
            className={`filter-ungrouped-btn ${showUngroupedOnly ? 'active' : ''}`}
            onClick={() => { setShowUngroupedOnly(!showUngroupedOnly); setFilterGroupId(undefined) }}
          >
            No group
          </button>
        </div>
      )}

      {filteredFlows.length === 0 ? (
        <div className="empty-state">
          <h2>No flow modules found</h2>
          <p>{flows.length > 0 ? 'Adjust the filter to show flows.' : 'Flow modules are reusable flows that you can use in your test paths.'}</p>
          {flows.length === 0 && <p>Use the Flow Builder above to create your first module.</p>}
        </div>
      ) : (
        <div className="flows-grid">
          {filteredFlows.map((flow) => {
            const group = getGroupForFlow(flow)
            return (
              <div key={flow.id} className="flow-card">
                <div className="flow-card-header">
                  <h3>{flow.name}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {group && (
                      <span className="group-badge">
                        <span className="group-badge-dot" style={{ backgroundColor: group.color || '#607d8b' }} />
                        {group.name}
                      </span>
                    )}
                    <span className="flow-date">
                      {new Date(flow.createdAt).toLocaleDateString('en-US')}
                    </span>
                  </div>
                </div>

                {flow.description && (
                  <p className="flow-description">{flow.description}</p>
                )}

                <div className="flow-stats">
                  <span>{flow.steps.length} steps</span>
                </div>

                <div className="flow-steps">
                  {flow.steps.map((step, index) => (
                    <div key={step.id} className="step-item">
                      <div className={`step-badge type-${step.type}`}>
                        {step.type === 'start' && '\u{1F7E2}'}
                        {step.type === 'page' && '\u{1F4C4}'}
                        {step.type === 'action' && '\u26A1'}
                        {step.type === 'decision' && '\u{1F500}'}
                        {step.type === 'endpoint' && (
                          step.endpointType === 'success' ? '\u2705' :
                          step.endpointType === 'failure' ? '\u274C' :
                          step.endpointType === 'exit' ? '\u{1F6AA}' : '\u{1F3C1}'
                        )}
                      </div>
                      <span className="step-label">{step.label}</span>
                      {index < flow.steps.length - 1 && (
                        <span className="step-arrow">{'\u2192'}</span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flow-actions">
                  <button
                    className="btn-edit"
                    onClick={() => onEdit(flow, true)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn-delete"
                    onClick={() => {
                      if (confirm(`Delete flow "${flow.name}"?`)) {
                        onDelete(flow.id)
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default FlowLibrary
