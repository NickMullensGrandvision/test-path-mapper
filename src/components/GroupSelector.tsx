import { useState } from 'react'
import type { FlowGroup } from '../types/domain'
import './GroupSelector.css'

type TestPathGroup = FlowGroup

export const GROUP_COLORS = [
  { value: '#4caf50', label: 'Green' },
  { value: '#2196f3', label: 'Blue' },
  { value: '#ff9800', label: 'Orange' },
  { value: '#9c27b0', label: 'Purple' },
  { value: '#f44336', label: 'Red' },
  { value: '#00bcd4', label: 'Cyan' },
  { value: '#795548', label: 'Brown' },
  { value: '#607d8b', label: 'Gray' },
]

interface GroupSelectorProps {
  groups: TestPathGroup[]
  selectedGroupId?: string
  onSelectGroup: (groupId: string | undefined) => void
  onCreateGroup?: (group: TestPathGroup) => void
  showAllOption?: boolean
  showUngroupedOption?: boolean
  compact?: boolean
  label?: string
}

export default function GroupSelector({
  groups,
  selectedGroupId,
  onSelectGroup,
  onCreateGroup,
  showAllOption = false,
  showUngroupedOption = true,
  compact = false,
  label = 'Group'
}: GroupSelectorProps) {
  const [isCreating, setIsCreating] = useState(false)
  const [newGroupName, setNewGroupName] = useState('')

  const handleCreate = () => {
    if (!newGroupName.trim() || !onCreateGroup) return
    const group: TestPathGroup = {
      id: `group_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: newGroupName.trim(),
      createdAt: new Date()
    }
    onCreateGroup(group)
    onSelectGroup(group.id)
    setNewGroupName('')
    setIsCreating(false)
  }

  return (
    <div className={`group-selector ${compact ? 'compact' : ''}`}>
      {!compact && <label className="group-selector-label">{label}:</label>}
      <select
        className="group-selector-select"
        value={selectedGroupId || ''}
        onChange={(e) => {
          const val = e.target.value
          if (val === '__new__') {
            setIsCreating(true)
          } else {
            onSelectGroup(val || undefined)
          }
        }}
      >
        {showAllOption && <option value="">All groups</option>}
        {!showAllOption && showUngroupedOption && <option value="">No group</option>}
        {groups.map(g => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
        {onCreateGroup && <option value="__new__">+ New group...</option>}
      </select>
      {isCreating && (
        <div className="group-create-inline">
          <input
            type="text"
            placeholder="Group name..."
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreate()
              if (e.key === 'Escape') setIsCreating(false)
            }}
            autoFocus
          />
          <button onClick={handleCreate} className="btn-confirm" title="Create">OK</button>
          <button onClick={() => setIsCreating(false)} className="btn-cancel-small" title="Cancel">X</button>
        </div>
      )}
    </div>
  )
}
