import { useState } from 'react'
import type { Flow, FlowGroup } from '../types/domain'
import GroupSelector from './GroupSelector'
import './MetricsDashboard.css'

// Lokale aliases
type TestPath = Flow
type TestPathGroup = FlowGroup

interface MetricsDashboardProps {
  paths: TestPath[]
  groups: TestPathGroup[]
}

function MetricsDashboard({ paths, groups }: MetricsDashboardProps) {
  const [filterGroupId, setFilterGroupId] = useState<string | undefined>(undefined)

  const filteredPaths = filterGroupId
    ? paths.filter(p => p.groupId === filterGroupId)
    : paths

  const totalPaths = filteredPaths.length
  const totalSteps = filteredPaths.reduce((sum, path) => sum + path.steps.length, 0)
  const avgStepsPerPath = totalPaths > 0 ? (totalSteps / totalPaths).toFixed(1) : 0

  const stepsByType = filteredPaths.reduce((acc, path) => {
    path.steps.forEach(step => {
      acc[step.type] = (acc[step.type] || 0) + 1
    })
    return acc
  }, {} as Record<string, number>)

  if (paths.length === 0) {
    return (
      <div className="metrics-dashboard">
        <div className="empty-state">
          <h2>No data available</h2>
          <p>Create and run test paths to see metrics.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="metrics-dashboard">
      <div className="dashboard-header">
        <h2>Metrics Dashboard</h2>
        {groups.length > 0 && (
          <div className="group-filter-bar" style={{ marginTop: '10px' }}>
            <GroupSelector
              groups={groups}
              selectedGroupId={filterGroupId}
              onSelectGroup={setFilterGroupId}
              showAllOption={true}
              showUngroupedOption={false}
              compact
              label="Filter"
            />
          </div>
        )}
      </div>

      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-content">
            <div className="metric-value">{totalPaths}</div>
            <div className="metric-label">Total Test Paths{filterGroupId ? ' (filtered)' : ''}</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-content">
            <div className="metric-value">{totalSteps}</div>
            <div className="metric-label">Total Steps</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-content">
            <div className="metric-value">{avgStepsPerPath}</div>
            <div className="metric-label">Avg. Steps per Path</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-content">
            <div className="metric-value">-</div>
            <div className="metric-label">Avg. Execution Time</div>
          </div>
        </div>
      </div>

      <div className="charts-section">
        <div className="chart-card">
          <h3>Steps by Type</h3>
          <div className="chart-content">
            {Object.entries(stepsByType).map(([type, count]) => (
              <div key={type} className="chart-bar">
                <div className="chart-label">
                  {type === 'page' && 'Page'}
                  {type === 'action' && 'Action'}
                  {type === 'decision' && 'Decision'}
                  {type === 'systemAction' && 'System Action'}
                  {type === 'externalService' && 'External Service'}
                  {type === 'eventAsync' && 'Event / Async'}
                  {type === 'error' && 'Error'}
                  {type === 'start' && 'Start'}
                  {type === 'endpoint' && 'Endpoint'}
                  {type === 'subflow' && 'Subflow'}
                  {type === 'entryPoint' && 'Entry Point'}
                </div>
                <div className="chart-bar-container">
                  <div
                    className={`chart-bar-fill type-${type}`}
                    style={{ width: `${totalSteps > 0 ? (count / totalSteps) * 100 : 0}%` }}
                  />
                </div>
                <div className="chart-value">{count}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Flows per groep chart */}
        {groups.length > 0 && !filterGroupId && (
          <div className="chart-card">
            <h3>Flows by Group</h3>
            <div className="chart-content">
              {groups.map(group => {
                const count = paths.filter(p => p.groupId === group.id).length
                const maxCount = Math.max(
                  ...groups.map(g => paths.filter(p => p.groupId === g.id).length),
                  paths.filter(p => !p.groupId).length
                )
                return (
                  <div key={group.id} className="chart-bar">
                    <div className="chart-label">
                      <span style={{
                        display: 'inline-block',
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: group.color || '#607d8b',
                        marginRight: '6px'
                      }} />
                      {group.name}
                    </div>
                    <div className="chart-bar-container">
                      <div
                        className="chart-bar-fill"
                        style={{
                          width: `${maxCount > 0 ? (count / maxCount) * 100 : 0}%`,
                          backgroundColor: group.color || '#607d8b'
                        }}
                      />
                    </div>
                    <div className="chart-value">{count}</div>
                  </div>
                )
              })}
              <div className="chart-bar">
                <div className="chart-label">No group</div>
                <div className="chart-bar-container">
                  <div
                    className="chart-bar-fill"
                    style={{
                      width: `${(() => {
                        const ungrouped = paths.filter(p => !p.groupId).length
                        const maxCount = Math.max(
                          ...groups.map(g => paths.filter(p => p.groupId === g.id).length),
                          ungrouped
                        )
                        return maxCount > 0 ? (ungrouped / maxCount) * 100 : 0
                      })()}%`,
                      backgroundColor: '#9e9e9e'
                    }}
                  />
                </div>
                <div className="chart-value">{paths.filter(p => !p.groupId).length}</div>
              </div>
            </div>
          </div>
        )}

        <div className="chart-card">
          <h3>Recent Test Paths</h3>
          <div className="recent-paths">
            {filteredPaths.slice(-5).reverse().map(path => {
              const group = groups.find(g => g.id === path.groupId)
              return (
                <div key={path.id} className="recent-path-item">
                  <span className="path-name">{path.name}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {group && (
                      <span className="group-badge">
                        <span className="group-badge-dot" style={{ backgroundColor: group.color || '#607d8b' }} />
                        {group.name}
                      </span>
                    )}
                    <span className="path-info">
                      {path.steps.length} steps
                    </span>
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

export default MetricsDashboard
