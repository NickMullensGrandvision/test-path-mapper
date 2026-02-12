import { useState } from 'react'
import type { Flow, FlowGroup } from '../types/domain'
import GroupSelector, { GROUP_COLORS } from './GroupSelector'
import './PathTracker.css'

// Lokale aliases
type TestPath = Flow
type TestPathGroup = FlowGroup

interface PathTrackerProps {
  paths: TestPath[]
  groups: TestPathGroup[]
  onDeletePath: (id: string) => void
  onEditPath: (path: TestPath, startInEditMode?: boolean) => void
  onDuplicatePath: (path: TestPath) => void
  onAssignGroup: (flowId: string, groupId: string | undefined) => void
  onAddGroup: (group: TestPathGroup) => void
  onRenameGroup: (id: string, newName: string) => void
  onDeleteGroup: (id: string) => void
  onUpdateGroupColor: (id: string, color: string) => void
}

function PathTracker({ paths, groups, onDeletePath, onEditPath, onDuplicatePath, onAssignGroup, onAddGroup, onRenameGroup, onDeleteGroup, onUpdateGroupColor }: PathTrackerProps) {
  const [filterGroupId, setFilterGroupId] = useState<string | undefined>(undefined)
  const [showUngroupedOnly, setShowUngroupedOnly] = useState(false)
  const [showGroupManager, setShowGroupManager] = useState(false)
  const [renamingGroupId, setRenamingGroupId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [colorPickerGroupId, setColorPickerGroupId] = useState<string | null>(null)
  const [newGroupName, setNewGroupName] = useState('')

  const filteredPaths = paths.filter(p => {
    if (showUngroupedOnly) return !p.groupId
    if (filterGroupId) return p.groupId === filterGroupId
    return true
  })

  const getGroupForPath = (path: TestPath) => groups.find(g => g.id === path.groupId)

  const handleDeleteGroup = (groupId: string) => {
    const flowCount = paths.filter(p => p.groupId === groupId).length
    const groupName = groups.find(g => g.id === groupId)?.name || ''
    if (confirm(`Delete group "${groupName}"? The ${flowCount} flow(s) in this group will not be deleted, but will become ungrouped.`)) {
      onDeleteGroup(groupId)
      // Reset filter als we de actieve filtergroep verwijderen
      if (filterGroupId === groupId) {
        setFilterGroupId(undefined)
      }
    }
  }

  const handleStartRename = (group: TestPathGroup) => {
    setRenamingGroupId(group.id)
    setRenameValue(group.name)
  }

  const handleFinishRename = () => {
    if (renamingGroupId && renameValue.trim()) {
      onRenameGroup(renamingGroupId, renameValue.trim())
    }
    setRenamingGroupId(null)
    setRenameValue('')
  }

  const handleCreateGroup = () => {
    if (!newGroupName.trim()) return
    onAddGroup({
      id: `group_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: newGroupName.trim(),
      createdAt: new Date()
    })
    setNewGroupName('')
  }

  return (
    <div className="path-tracker">
      <div className="tracker-header">
        <h2>Test Paths ({filteredPaths.length}{filteredPaths.length !== paths.length ? ` / ${paths.length}` : ''})</h2>
      </div>

      {/* Filter bar */}
      <div className="group-filter-bar">
        <GroupSelector
          groups={groups}
          selectedGroupId={filterGroupId}
          onSelectGroup={(gid) => { setFilterGroupId(gid); setShowUngroupedOnly(false) }}
          showAllOption={true}
          showUngroupedOption={false}
          compact
          label="Filter"
        />
        <button
          className={`filter-ungrouped-btn ${showUngroupedOnly ? 'active' : ''}`}
          onClick={() => { setShowUngroupedOnly(!showUngroupedOnly); setFilterGroupId(undefined) }}
        >
          No group
        </button>
        <button
          className={`btn-manage-groups ${showGroupManager ? 'active' : ''}`}
          onClick={() => setShowGroupManager(!showGroupManager)}
        >
          Manage groups
        </button>
      </div>

      {/* Group manager panel */}
      {showGroupManager && (
        <div className="group-manager">
          <h3>Groups</h3>
          {groups.length === 0 && (
            <p style={{ color: 'var(--text-secondary, #555)', fontSize: '0.85rem', margin: '0 0 12px 0' }}>
              No groups created yet.
            </p>
          )}
          <div className="group-manager-list">
            {groups.map(group => {
              const flowCount = paths.filter(p => p.groupId === group.id).length
              return (
                <div key={group.id} className="group-manager-item">
                  <div
                    className="group-color-dot"
                    style={{ backgroundColor: group.color || '#607d8b' }}
                    onClick={() => setColorPickerGroupId(colorPickerGroupId === group.id ? null : group.id)}
                    title="Change color"
                  />
                  {colorPickerGroupId === group.id && (
                    <div className="group-color-picker">
                      {GROUP_COLORS.map(c => (
                        <div
                          key={c.value}
                          className={`group-color-option ${group.color === c.value ? 'active' : ''}`}
                          style={{ backgroundColor: c.value }}
                          title={c.label}
                          onClick={() => { onUpdateGroupColor(group.id, c.value); setColorPickerGroupId(null) }}
                        />
                      ))}
                    </div>
                  )}
                  {renamingGroupId === group.id ? (
                    <input
                      className="group-rename-input"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleFinishRename()
                        if (e.key === 'Escape') { setRenamingGroupId(null); setRenameValue('') }
                      }}
                      onBlur={handleFinishRename}
                      autoFocus
                    />
                  ) : (
                    <span className="group-name">{group.name}</span>
                  )}
                  <span className="group-count">{flowCount} flow{flowCount !== 1 ? 's' : ''}</span>
                  <div className="group-actions">
                    <button onClick={() => handleStartRename(group)} title="Rename">Rename</button>
                    <button className="btn-delete-group" onClick={() => handleDeleteGroup(group.id)} title="Delete">Delete</button>
                  </div>
                </div>
              )
            })}
          </div>
          <div className="group-manager-new">
            <input
              type="text"
              placeholder="New group..."
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleCreateGroup() }}
            />
            <button onClick={handleCreateGroup}>+ Add</button>
          </div>
        </div>
      )}

      {filteredPaths.length === 0 ? (
        <div className="empty-state">
          <h2>No test paths found</h2>
          <p>{paths.length > 0 ? 'Adjust the filter to show flows.' : 'Create your first test path in the Flow Builder!'}</p>
        </div>
      ) : (
        <div className="paths-list">
          {filteredPaths.map((path) => {
            const group = getGroupForPath(path)
            return (
              <div key={path.id} className="path-card">
                <div className="path-card-content">
                  <div className="path-card-header">
                    <h3>{path.name}</h3>
                    <div className="path-badges">
                      {group && (
                        <span className="group-badge">
                          <span className="group-badge-dot" style={{ backgroundColor: group.color || '#607d8b' }} />
                          {group.name}
                        </span>
                      )}
                      <span className="path-date">
                        {new Date(path.createdAt).toLocaleDateString('en-US')}
                      </span>
                    </div>
                  </div>

                  <div className="path-steps">
                    <div className="steps-count">
                      {path.steps.length} steps
                    </div>
                    <div className="steps-flow">
                      {path.steps.map((step, index) => (
                        <div key={step.id} className="step-item">
                          <div className={`step-badge type-${step.type}`}>
                            {step.type === 'start' && '\u{1F7E2}'}
                            {step.type === 'page' && '\u{1F4C4}'}
                            {step.type === 'action' && '\u26A1'}
                            {step.type === 'decision' && '\u{1F500}'}
                            {step.type === 'subflow' && '\u{1F4E6}'}
                            {step.type === 'systemAction' && '\u{1F5A5}\uFE0F'}
                            {step.type === 'externalService' && '\u{1F310}'}
                            {step.type === 'eventAsync' && '\u23F3'}
                            {step.type === 'error' && '\u{1F6A8}'}
                            {step.type === 'endpoint' && (
                              step.endpointType === 'success' ? '\u2705' :
                              step.endpointType === 'failure' ? '\u274C' :
                              step.endpointType === 'exit' ? '\u{1F6AA}' : '\u{1F3C1}'
                            )}
                          </div>
                          <span className="step-label">{step.label}</span>
                          {index < path.steps.length - 1 && (
                            <span className="step-arrow">{'\u2192'}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Group assignment */}
                  <div style={{ marginTop: '6px' }}>
                    <GroupSelector
                      groups={groups}
                      selectedGroupId={path.groupId}
                      onSelectGroup={(gid) => onAssignGroup(path.id, gid)}
                      onCreateGroup={onAddGroup}
                      compact
                    />
                  </div>
                </div>

                <div className="path-actions">
                  <button className="btn-view" onClick={() => onEditPath(path, false)} title="View">{'\u{1F441}\uFE0F'}</button>
                  <button className="btn-edit" onClick={() => onEditPath(path, true)} title="Edit">{'\u270F\uFE0F'}</button>
                  <button className="btn-duplicate" onClick={() => onDuplicatePath(path)} title="Copy flow">{'\u{1F4CB}'}</button>
                  <button className="btn-delete" onClick={() => {
                    if (confirm(`Delete test path "${path.name}"?`)) {
                      onDeletePath(path.id)
                    }
                  }}>{'\u{1F5D1}\uFE0F'}</button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default PathTracker
