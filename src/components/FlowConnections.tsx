import { TestPath } from '../App'
import './FlowConnections.css'

interface FlowConnectionsProps {
  currentFlow: TestPath
  allFlows: TestPath[]
}

function FlowConnections({ currentFlow, allFlows }: FlowConnectionsProps) {
  // Vind alle flows die naar deze flow linken (incoming connections)
  const incomingConnections = allFlows
    .filter(flow => flow.connections?.some(conn => conn.targetFlowId === currentFlow.id))
    .flatMap(flow => 
      (flow.connections || [])
        .filter(conn => conn.targetFlowId === currentFlow.id)
        .map(conn => ({
          ...conn,
          sourceFlowName: flow.name,
          sourceNodeLabel: flow.steps.find(s => s.id === conn.sourceNodeId)?.label || 'Unknown'
        }))
    )

  // Vind alle uitgaande connecties (outgoing connections)
  const outgoingConnections = (currentFlow.connections || []).map(conn => ({
    ...conn,
    targetFlowName: allFlows.find(f => f.id === conn.targetFlowId)?.name || 'Unknown',
    sourceNodeLabel: currentFlow.steps.find(s => s.id === conn.sourceNodeId)?.label || 'Unknown'
  }))

  if (incomingConnections.length === 0 && outgoingConnections.length === 0) {
    return null
  }

  return (
    <div className="flow-connections-panel">
      {incomingConnections.length > 0 && (
        <div className="connections-section incoming">
          <h4>⬇️ Inkomende Koppelingen ({incomingConnections.length})</h4>
          <div className="connections-list">
            {incomingConnections.map((conn) => (
              <div key={conn.id} className="connection-item">
                <div className="connection-flow">📋 {conn.sourceFlowName}</div>
                <div className="connection-node">🔗 {conn.sourceNodeLabel}</div>
                <div className="connection-arrow">→</div>
                <div className="connection-target">Deze flow</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {outgoingConnections.length > 0 && (
        <div className="connections-section outgoing">
          <h4>⬆️ Uitgaande Koppelingen ({outgoingConnections.length})</h4>
          <div className="connections-list">
            {outgoingConnections.map((conn) => (
              <div key={conn.id} className="connection-item">
                <div className="connection-flow">🔗 {conn.sourceNodeLabel}</div>
                <div className="connection-arrow">→</div>
                <div className="connection-target">📋 {conn.targetFlowName}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default FlowConnections
