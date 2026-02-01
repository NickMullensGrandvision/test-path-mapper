import { useState, useEffect } from 'react'
import { Handle, Position } from 'reactflow'
import './TestStepNode.css'

interface TestStepNodeProps {
  data: {
    label: string
    type: 'page' | 'action' | 'decision' | 'endpoint' | 'subflow' | 'start' | 'flowTransition' | 'entryPoint' | 'systemAction' | 'externalService' | 'eventAsync' | 'error'
    endpointType?: 'success' | 'failure' | 'exit'
    flowReference?: string
    targetFlowId?: string
    isEntryPoint?: boolean
    isDeadEnd?: boolean
    hasElements?: boolean
    elementCount?: number
    availableFlows?: Array<{ id: string; name: string; description?: string }>
    onDelete: (id: string) => void
    onLabelChange?: (id: string, newLabel: string) => void
    onEndpointChange?: (id: string, endpointType: 'success' | 'failure' | 'exit' | null) => void
    onFlowReferenceChange?: (id: string, flowId: string) => void
    onTargetFlowChange?: (id: string, flowId: string) => void
    onNavigateToFlow?: (flowId: string, nodeId: string) => void
    onEditElements?: (id: string, label: string) => void
  }
  id: string
}

function TestStepNode({ data, id }: TestStepNodeProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [label, setLabel] = useState(data.label)
  const [showContextMenu, setShowContextMenu] = useState(false)

  // Sync local label state with data.label (e.g. after revert or external rename)
  useEffect(() => {
    setLabel(data.label)
  }, [data.label])

  const getIcon = () => {
    if (data.type === 'endpoint') {
      switch (data.endpointType) {
        case 'success': return '✅'
        case 'failure': return '❌'
        case 'exit': return '🚪'
        default: return '🏁'
      }
    }
    switch (data.type) {
      case 'start': return '🟢'
      case 'entryPoint': return '🎯'
      case 'page': return '📄'
      case 'action': return '⚡'
      case 'decision': return '🔀'
      case 'subflow': return '📦'
      case 'flowTransition': return '🔗'
      case 'systemAction': return '🖥️'
      case 'externalService': return '🌐'
      case 'eventAsync': return '⏳'
      case 'error': return '🚨'
    }
  }

  const handleBlur = () => {
    setIsEditing(false)
    if (data.onLabelChange && label.trim()) {
      data.onLabelChange(id, label.trim())
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleBlur()
    }
  }

  const handleContextMenu = (e: React.MouseEvent) => {
    if (data.type === 'page') {
      e.preventDefault()
      setShowContextMenu(true)
    }
  }

  const handleEditElements = () => {
    if (data.onEditElements) {
      data.onEditElements(id, label)
    }
    setShowContextMenu(false)
  }

  return (
    <div className={`test-step-node type-${data.type}`} onContextMenu={handleContextMenu}>
      {/* Target handles (input) - all sides - all nodes except start */}
      {data.type !== 'start' && (
        <>
          <Handle type="target" position={Position.Top} id="target-top" />
          <Handle type="target" position={Position.Bottom} id="target-bottom" />
          <Handle type="target" position={Position.Left} id="target-left" style={{ top: '50%' }} />
          <Handle type="target" position={Position.Right} id="target-right" style={{ top: '50%' }} />
        </>
      )}

      {/* Source handles (output) - all sides - all nodes except endpoints */}
      {data.type !== 'endpoint' && (
        <>
          <Handle type="source" position={Position.Top} id="source-top" />
          <Handle type="source" position={Position.Bottom} id="source-bottom" />
          <Handle type="source" position={Position.Left} id="source-left" style={{ top: '50%' }} />
          <Handle type="source" position={Position.Right} id="source-right" style={{ top: '50%' }} />
        </>
      )}
      
      <div className="node-header">
        <span className="node-icon">{getIcon()}</span>
        <span className="node-type">{data.type}</span>
        {data.isDeadEnd && <span className="dead-end-warning" title="Waarschuwing: Dit pad loopt dood! Voeg een verbinding of eindpunt toe.">⚠️</span>}
        {data.type === 'page' && (
          <span 
            className="element-badge" 
            title={data.hasElements ? `${data.elementCount} element(en) - klik om te bewerken` : 'Klik om elementen toe te voegen'}
            onClick={(e) => {
              e.stopPropagation()
              if (data.onEditElements) {
                data.onEditElements(id, data.label)
              }
            }}
            style={{ cursor: 'pointer' }}
          >
            🔧 {data.elementCount || 0}
          </span>
        )}
      </div>
      
      <div className="node-label" onDoubleClick={() => setIsEditing(true)}>
        {isEditing ? (
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            autoFocus
            className="node-label-input"
          />
        ) : (
          <span title={data.type === 'page' && data.hasElements ? `Dubbelklik om ${data.elementCount} element(en) te bekijken/bewerken` : "Dubbelklik om te bewerken"}>{label}</span>
        )}
      </div>
      
      {/* Endpoint type selector */}
      {data.type === 'endpoint' && data.onEndpointChange && (
        <div className="endpoint-selector">
          <button
            className={data.endpointType === 'success' ? 'active' : ''}
            onClick={() => data.onEndpointChange!(id, 'success')}
            title="Success endpoint"
          >
            ✅
          </button>
          <button
            className={data.endpointType === 'failure' ? 'active' : ''}
            onClick={() => data.onEndpointChange!(id, 'failure')}
            title="Failure endpoint"
          >
            ❌
          </button>
          <button
            className={data.endpointType === 'exit' ? 'active' : ''}
            onClick={() => data.onEndpointChange!(id, 'exit')}
            title="Exit endpoint"
          >
            🚪
          </button>
        </div>
      )}

      {/* Subflow selector */}
      {data.type === 'subflow' && data.availableFlows && data.onFlowReferenceChange && (
        <div className="subflow-selector">
          <select
            value={data.flowReference || ''}
            onChange={(e) => data.onFlowReferenceChange!(id, e.target.value)}
            className="flow-select"
          >
            {data.availableFlows.map((flow) => (
              <option key={flow.id} value={flow.id}>
                {flow.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Flow Transition selector */}
      {data.type === 'flowTransition' && data.availableFlows && data.onTargetFlowChange && (
        <div className="flow-transition-selector">
          <label className="flow-transition-label">Ga naar:</label>
          <select
            value={data.targetFlowId || ''}
            onChange={(e) => data.onTargetFlowChange!(id, e.target.value)}
            className="flow-select"
          >
            {data.availableFlows.map((flow) => (
              <option key={flow.id} value={flow.id}>
                {flow.name}
              </option>
            ))}
          </select>
          {data.targetFlowId && data.onNavigateToFlow && (
            <button
              className="btn-navigate-to-flow"
              onClick={() => data.onNavigateToFlow!(data.targetFlowId!, id)}
              title="Open deze flow"
              style={{ pointerEvents: 'auto' }}
            >
              ➜ Open Flow
            </button>
          )}
        </div>
      )}

      {/* Context menu for page nodes */}
      {showContextMenu && data.type === 'page' && (
        <div className="context-menu" onClick={(e) => e.stopPropagation()}>
          <button onClick={() => { setIsEditing(true); setShowContextMenu(false); }} className="context-menu-item">
            ✏️ Bewerk Naam
          </button>
          <button onClick={handleEditElements} className="context-menu-item">
            🔧 Bewerk Elementen
          </button>
        </div>
      )}
    </div>
  )
}

export default TestStepNode
