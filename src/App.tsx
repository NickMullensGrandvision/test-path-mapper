import { useState, useEffect } from 'react'
import FlowBuilder from './components/FlowBuilder'
import PathTracker from './components/PathTracker'
import MetricsDashboard from './components/MetricsDashboard'
import FlowLibrary from './components/FlowLibrary'
import PCTAnalyzer from './components/PCTAnalyzer'
import FlowSequencer, { TestSequence } from './components/FlowSequencer'
import { NodeLibrary, NodeTemplate } from './components/NodeLibrary'
import './App.css'

export interface FlowConnection {
  id: string
  sourceFlowId: string
  sourceNodeId: string
  targetFlowId: string
  targetNodeId?: string // Welke node in de doelflow waar entry point naartoe verbindt
  createdAt: Date
}

export interface TestPath {
  id: string
  name: string
  steps: TestStep[]
  edges?: Array<{ source: string; target: string; sourceHandle?: string; targetHandle?: string }>
  createdAt: Date
  isSubFlow?: boolean
  description?: string
  connections?: FlowConnection[] // Koppelingen naar andere flows
}

export interface TestStep {
  id: string
  label: string
  type: 'page' | 'action' | 'decision' | 'endpoint' | 'subflow' | 'start' | 'flowTransition'
  endpointType?: 'success' | 'failure' | 'exit'
  flowReference?: string
  targetFlowId?: string
  expectedResult?: string
  actualResult?: string
  duration?: number
  status?: 'pending' | 'passed' | 'failed'
  position?: { x: number; y: number }
}

function App() {
  const [activeTab, setActiveTab] = useState<'builder' | 'tracker' | 'metrics' | 'library' | 'pct' | 'sequencer' | 'nodeLibrary'>('builder')
  const [testPaths, setTestPaths] = useState<TestPath[]>(() => {
    const saved = localStorage.getItem('testPaths')
    if (saved) {
      return JSON.parse(saved)
    }
    
    // Demo data als localStorage leeg is
    const demoData: TestPath[] = [
      {
        id: 'demo-flow-1',
        name: 'Test Flow',
        description: 'Demo flow om te testen',
        steps: [
          {
            id: 'start-1',
            type: 'start',
            label: 'Start',
            status: 'pending',
            position: { x: 250, y: 50 }
          },
          {
            id: 'page-1',
            type: 'page',
            label: 'Open Pagina',
            status: 'pending',
            position: { x: 250, y: 150 }
          },
          {
            id: 'action-1',
            type: 'action',
            label: 'Klik Button',
            status: 'pending',
            position: { x: 250, y: 250 }
          },
          {
            id: 'endpoint-1',
            type: 'endpoint',
            label: 'Succes',
            endpointType: 'success',
            status: 'pending',
            position: { x: 250, y: 350 }
          }
        ],
        edges: [
          { source: 'start-1', target: 'page-1' },
          { source: 'page-1', target: 'action-1' },
          { source: 'action-1', target: 'endpoint-1' }
        ],
        connections: [],
        createdAt: new Date()
      }
    ]
    localStorage.setItem('testPaths', JSON.stringify(demoData))
    return demoData
  })
  const [testSequences, setTestSequences] = useState<TestSequence[]>(() => {
    const saved = localStorage.getItem('testSequences')
    return saved ? JSON.parse(saved) : []
  })
  const [nodeTemplates, setNodeTemplates] = useState<NodeTemplate[]>(() => {
    const saved = localStorage.getItem('nodeTemplates')
    return saved ? JSON.parse(saved) : []
  })
  const [editingFlow, setEditingFlow] = useState<TestPath | null>(null)

  // Auto-import existing pages from flows into library
  useEffect(() => {
    const existingPages = new Map<string, NodeTemplate>()
    
    // Collect all unique page nodes from all flows
    testPaths.forEach(flow => {
      flow.steps.forEach(step => {
        if (step.type === 'page' && !existingPages.has(step.label)) {
          existingPages.set(step.label, {
            id: `imported_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            label: step.label,
            type: 'page',
            createdAt: new Date()
          })
        }
      })
    })
    
    // Add pages that aren't already in templates
    const newTemplates: NodeTemplate[] = []
    existingPages.forEach(page => {
      const alreadyExists = nodeTemplates.some(t => t.label === page.label)
      if (!alreadyExists) {
        newTemplates.push(page)
      }
    })
    
    if (newTemplates.length > 0) {
      const updatedTemplates = [...nodeTemplates, ...newTemplates]
      setNodeTemplates(updatedTemplates)
      localStorage.setItem('nodeTemplates', JSON.stringify(updatedTemplates))
      console.log(`✅ ${newTemplates.length} bestaande pagina's toegevoegd aan bibliotheek`)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testPaths.length]) // Run when number of testPaths changes

  const addTestPath = (path: TestPath) => {
    console.log('addTestPath called with:', path)
    console.log('Existing paths:', testPaths)
    console.log('Looking for ID:', path.id)
    
    let newPaths
    const existingIndex = testPaths.findIndex(p => p.id === path.id)
    console.log('Existing index:', existingIndex)
    
    if (existingIndex !== -1) {
      // Update existing
      console.log('UPDATING existing path')
      newPaths = testPaths.map(p => p.id === path.id ? path : p)
    } else {
      // Add new
      console.log('ADDING new path')
      newPaths = [...testPaths, path]
    }
    
    console.log('New paths array:', newPaths)
    setTestPaths(newPaths)
    localStorage.setItem('testPaths', JSON.stringify(newPaths))
    setEditingFlow(null)
    console.log('Path saved:', path)
    console.log('isSubFlow:', path.isSubFlow)
    console.log('Total paths:', newPaths.length)
    console.log('Library flows:', newPaths.filter(p => p.isSubFlow).length)
  }

  const deleteTestPath = (id: string) => {
    const newPaths = testPaths.filter(p => p.id !== id)
    setTestPaths(newPaths)
    localStorage.setItem('testPaths', JSON.stringify(newPaths))
  }

  const editTestPath = (path: TestPath) => {
    setEditingFlow(path)
    setActiveTab('builder')
  }

  const addSequence = (sequence: TestSequence) => {
    const newSequences = [...testSequences, sequence]
    setTestSequences(newSequences)
    localStorage.setItem('testSequences', JSON.stringify(newSequences))
  }

  const deleteSequence = (id: string) => {
    const newSequences = testSequences.filter(s => s.id !== id)
    setTestSequences(newSequences)
    localStorage.setItem('testSequences', JSON.stringify(newSequences))
  }

  const addNodeTemplate = (template: NodeTemplate) => {
    // Check if template with same label already exists
    const existingIndex = nodeTemplates.findIndex(t => t.label === template.label)
    
    let newTemplates
    if (existingIndex !== -1) {
      // Update existing template
      newTemplates = nodeTemplates.map((t, index) => 
        index === existingIndex ? template : t
      )
    } else {
      // Add new template
      newTemplates = [...nodeTemplates, template]
    }
    
    setNodeTemplates(newTemplates)
    localStorage.setItem('nodeTemplates', JSON.stringify(newTemplates))
  }

  const deleteNodeTemplate = (id: string) => {
    const newTemplates = nodeTemplates.filter(t => t.id !== id)
    setNodeTemplates(newTemplates)
    localStorage.setItem('nodeTemplates', JSON.stringify(newTemplates))
  }

  const navigateToFlow = (flowId: string, sourceFlowId?: string, sourceNodeId?: string) => {
    const targetFlow = testPaths.find(p => p.id === flowId)
    if (targetFlow) {
      // Als we een bron hebben, registreer de koppeling
      if (sourceFlowId && sourceNodeId) {
        console.log('🔗 Koppeling maken:', { sourceFlowId, sourceNodeId, targetFlowId: flowId })
        
        // Voeg koppeling toe aan de bron flow
        const updatedPaths = testPaths.map(path => {
          if (path.id === sourceFlowId) {
            // Check of deze koppeling al bestaat
            const existingConnection = (path.connections || []).find(
              conn => conn.sourceNodeId === sourceNodeId && conn.targetFlowId === flowId
            )
            
            if (existingConnection) {
              console.log('ℹ️ Koppeling bestaat al, niet opnieuw toevoegen')
              return path
            }
            
            const connection: FlowConnection = {
              id: `conn_${Date.now()}`,
              sourceFlowId,
              sourceNodeId,
              targetFlowId: flowId,
              createdAt: new Date()
            }
            
            const newConnections = [...(path.connections || []), connection]
            console.log('✅ Koppeling toegevoegd aan flow:', path.name, 'Totaal:', newConnections.length)
            return {
              ...path,
              connections: newConnections
            }
          }
          return path
        })
        
        setTestPaths(updatedPaths)
        localStorage.setItem('testPaths', JSON.stringify(updatedPaths))
      }
      
      editTestPath(targetFlow)
    }
  }

  const updateFlowConnection = (sourceFlowId: string, connectionId: string, targetNodeId: string) => {
    const updatedPaths = testPaths.map(path => {
      if (path.id === sourceFlowId && path.connections) {
        const updatedConnections = path.connections.map(conn => 
          conn.id === connectionId ? { ...conn, targetNodeId } : conn
        )
        return { ...path, connections: updatedConnections }
      }
      return path
    })
    
    setTestPaths(updatedPaths)
    localStorage.setItem('testPaths', JSON.stringify(updatedPaths))
    console.log('✅ Connection updated:', connectionId, '→ targetNodeId:', targetNodeId)
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>🧪 Test Path Mapper</h1>
        <nav className="app-nav">
          <button 
            className={activeTab === 'builder' ? 'active' : ''} 
            onClick={() => setActiveTab('builder')}
          >
            Flow Builder
          </button>
          <button 
            className={activeTab === 'tracker' ? 'active' : ''} 
            onClick={() => setActiveTab('tracker')}
          >
            Path Tracker ({testPaths.length})
          </button>
          <button 
            className={activeTab === 'metrics' ? 'active' : ''} 
            onClick={() => setActiveTab('metrics')}
          >
            Metrics
          </button>
          <button 
            className={activeTab === 'pct' ? 'active' : ''} 
            onClick={() => setActiveTab('pct')}
          >
            🔍 PCT Analyse
          </button>
          <button 
            className={activeTab === 'sequencer' ? 'active' : ''} 
            onClick={() => setActiveTab('sequencer')}
          >
            🔗 Flow Sequencer ({testSequences.length})
          </button>
          <button 
            className={activeTab === 'nodeLibrary' ? 'active' : ''} 
            onClick={() => setActiveTab('nodeLibrary')}
          >
            📄 Pagina Bibliotheek ({nodeTemplates.length})
          </button>
          <button 
            className="btn-danger"
            onClick={() => {
              if (confirm('Alle data verwijderen? Dit kan niet ongedaan worden!')) {
                localStorage.clear()
                setTestPaths([])
                setTestSequences([])
                setNodeTemplates([])
              }
            }}
            title="Verwijder alle data"
          >
            🗑️
          </button>
        </nav>
      </header>

      <main className="app-content">
        {activeTab === 'builder' && (
          <FlowBuilder 
            onSavePath={addTestPath}
            onUpdateConnection={updateFlowConnection}
            availableFlows={testPaths} 
            editingFlow={editingFlow}
            currentFlowId={editingFlow?.id}
            onCancelEdit={() => setEditingFlow(null)}
            onNavigateToFlow={navigateToFlow}
            pageTemplates={nodeTemplates}
            onAddPageTemplate={addNodeTemplate}
          />
        )}
        {activeTab === 'tracker' && <PathTracker paths={testPaths} onDeletePath={deleteTestPath} onEditPath={editTestPath} />}
        {activeTab === 'metrics' && <MetricsDashboard paths={testPaths} />}
        {activeTab === 'pct' && <PCTAnalyzer paths={testPaths} />}
        {activeTab === 'sequencer' && (
          <FlowSequencer 
            paths={testPaths} 
            sequences={testSequences}
            onSaveSequence={addSequence}
            onDeleteSequence={deleteSequence}
          />
        )}
        {activeTab === 'nodeLibrary' && (
          <NodeLibrary 
            templates={nodeTemplates}
            onAddTemplate={addNodeTemplate}
            onDeleteTemplate={deleteNodeTemplate}
            testPaths={testPaths}
          />
        )}
        {activeTab === 'library' && (
          <>
            <FlowBuilder 
              onSavePath={addTestPath} 
              isLibraryMode={true} 
              availableFlows={testPaths}
              editingFlow={editingFlow && editingFlow.isSubFlow ? editingFlow : null}
              onCancelEdit={() => setEditingFlow(null)}
              onNavigateToFlow={navigateToFlow}
              pageTemplates={nodeTemplates}
              onAddPageTemplate={addNodeTemplate}
            />
            <FlowLibrary flows={testPaths.filter(p => p.isSubFlow)} onDelete={deleteTestPath} onEdit={editTestPath} />
          </>
        )}
      </main>
    </div>
  )
}

export default App
