import { useState, useEffect } from 'react'
import FlowBuilder from './components/FlowBuilder'
import PathTracker from './components/PathTracker'
import MetricsDashboard from './components/MetricsDashboard'
import FlowLibrary from './components/FlowLibrary'
import PCTAnalyzer from './components/PCTAnalyzer'
import FlowSequencer from './components/FlowSequencer'
import { NodeLibrary } from './components/NodeLibrary'
import { loadAndMigrateFromStorage, CURRENT_SCHEMA_VERSION } from './utils/schemaMigration'
import type { Flow, FlowStep, FlowGroup, Page, Element, FlowSequence, ValidationSet } from './types/domain'
import './App.css'

// Re-export legacy type aliases zodat componenten die vanuit '../App' importeren blijven werken
export type { Flow as TestPath, FlowStep as TestStep, FlowGroup as TestPathGroup } from './types/domain'

// Synchroniseer template-wijzigingen naar alle flows
function syncPageTemplateToFlows({
  oldLabel,
  newLabel,
  newElements
}: { oldLabel: string; newLabel: string; newElements?: Element[] }, testPaths: Flow[]) {
  let changed = false;
  const updatedPaths = testPaths.map((flow: Flow) => {
    let flowChanged = false;
    const updatedSteps = flow.steps.map((step: FlowStep) => {
      if (step.type === 'page' && step.label === oldLabel) {
        flowChanged = true;
        changed = true;
        return {
          ...step,
          label: newLabel,
          elements: newElements ? [...newElements] : undefined
        };
      }
      return step;
    });
    return flowChanged ? { ...flow, steps: updatedSteps } : flow;
  });
  return changed ? updatedPaths : testPaths;
}

function App() {
  const [activeTab, setActiveTab] = useState<'builder' | 'tracker' | 'metrics' | 'library' | 'pct' | 'sequencer' | 'nodeLibrary'>('builder')
  const [testPaths, setTestPaths] = useState<Flow[]>(() => {
    const saved = localStorage.getItem('testPaths')
    if (saved) {
      return JSON.parse(saved)
    }

    // Demo data als localStorage leeg is
    const demoData: Flow[] = [
      {
        id: 'demo-flow-1',
        name: 'Test Flow',
        description: 'Demo flow for testing',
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
            label: 'Open Page',
            status: 'pending',
            position: { x: 250, y: 150 }
          },
          {
            id: 'action-1',
            type: 'action',
            label: 'Click Button',
            status: 'pending',
            position: { x: 250, y: 250 }
          },
          {
            id: 'endpoint-1',
            type: 'endpoint',
            label: 'Success',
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
        createdAt: new Date(),
        updatedAt: new Date().toISOString()
      }
    ]
    localStorage.setItem('testPaths', JSON.stringify(demoData))
    return demoData
  })
  const [testSequences, setTestSequences] = useState<FlowSequence[]>(() => {
    const saved = localStorage.getItem('testSequences')
    return saved ? JSON.parse(saved) : []
  })
  const [nodeTemplates, setNodeTemplates] = useState<Page[]>(() => {
    const saved = localStorage.getItem('nodeTemplates')
    return saved ? JSON.parse(saved) : []
  })
  const [validationSets, setValidationSets] = useState<ValidationSet[]>(() => {
    const saved = localStorage.getItem('validationSets')
    return saved ? JSON.parse(saved) : []
  })
  const [testPathGroups, setTestPathGroups] = useState<FlowGroup[]>(() => {
    const saved = localStorage.getItem('testPathGroups')
    return saved ? JSON.parse(saved) : []
  })
  const [editingFlow, setEditingFlow] = useState<Flow | null>(null)

  // Run schema migration on first load
  useEffect(() => {
    const currentVersion = parseInt(localStorage.getItem('schemaVersion') || '1', 10)
    if (currentVersion < CURRENT_SCHEMA_VERSION) {
      const migrated = loadAndMigrateFromStorage()
      setNodeTemplates(migrated.nodeTemplates)
      setValidationSets(migrated.validationSets)
      setTestPathGroups(migrated.testPathGroups)
      localStorage.setItem('schemaVersion', String(CURRENT_SCHEMA_VERSION))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Auto-import existing pages from flows into library
  useEffect(() => {
    const existingPages = new Map<string, Page>()
    
    // Collect all unique page nodes from all flows
    testPaths.forEach(flow => {
      flow.steps.forEach(step => {
        if (step.type === 'page' && !existingPages.has(step.label)) {
          existingPages.set(step.label, {
            id: `imported_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            label: step.label,
            type: 'page',
            createdAt: new Date(),
            updatedAt: new Date().toISOString()
          })
        }
      })
    })
    
    // Add pages that aren't already in templates
    const newTemplates: Page[] = []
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
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testPaths.length]) // Run when number of testPaths changes

  const addTestPath = (path: Flow) => {
    let newPaths
    const existingIndex = testPaths.findIndex(p => p.id === path.id)
    if (existingIndex !== -1) {
      newPaths = testPaths.map(p => p.id === path.id ? path : p)
    } else {
      newPaths = [...testPaths, path]
    }
    setTestPaths(newPaths)
    localStorage.setItem('testPaths', JSON.stringify(newPaths))
    setEditingFlow(path) // Na opslaan direct geselecteerd

    // --- Automatisch nieuwe pagina-nodes toevoegen aan bibliotheek ---
    // Verzamel alle unieke pagina-namen uit deze flow
    const pageLabels = new Set<string>();
    path.steps.forEach(step => {
      if (step.type === 'page' && step.label) {
        pageLabels.add(step.label);
      }
    });
    // Voeg alleen toe als ze nog niet bestaan in nodeTemplates
    let added = false;
    const updatedTemplates = [...nodeTemplates];
    pageLabels.forEach(label => {
      if (!nodeTemplates.some(t => t.label === label)) {
        updatedTemplates.push({
          id: `imported_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          label,
          type: 'page',
          createdAt: new Date(),
          updatedAt: new Date().toISOString()
        });
        added = true;
      }
    });
    if (added) {
      setNodeTemplates(updatedTemplates);
      localStorage.setItem('nodeTemplates', JSON.stringify(updatedTemplates));
    }

    // Activeer direct bewerkmodus
    setTimeout(() => {
      const evt = new CustomEvent('editFlowBuilder')
      window.dispatchEvent(evt)
    }, 0)
  }

  const deleteTestPath = (id: string) => {
    const newPaths = testPaths.filter(p => p.id !== id)
    setTestPaths(newPaths)
    localStorage.setItem('testPaths', JSON.stringify(newPaths))
  }

  const duplicateTestPath = (path: Flow) => {
    const newId = `path_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    // Maak een mapping van oude step IDs naar nieuwe
    const idMap = new Map<string, string>()
    path.steps.forEach(step => {
      idMap.set(step.id, `${step.id}_copy_${Math.random().toString(36).substr(2, 6)}`)
    })
    const duplicated: Flow = {
      ...path,
      id: newId,
      name: `${path.name} (copy)`,
      steps: path.steps.map(step => ({
        ...step,
        id: idMap.get(step.id)!
      })),
      edges: path.edges?.map(edge => ({
        ...edge,
        source: idMap.get(edge.source) || edge.source,
        target: idMap.get(edge.target) || edge.target
      })),
      createdAt: new Date(),
      updatedAt: new Date().toISOString()
    }
    const newPaths = [...testPaths, duplicated]
    setTestPaths(newPaths)
    localStorage.setItem('testPaths', JSON.stringify(newPaths))
  }

  const editTestPath = (path: Flow) => {
    setEditingFlow(path)
    setActiveTab('builder')
    // Activeer direct bewerkmodus
    setTimeout(() => {
      const evt = new CustomEvent('editFlowBuilder')
      window.dispatchEvent(evt)
    }, 0)
  }

  const addSequence = (sequence: FlowSequence) => {
    const newSequences = [...testSequences, sequence]
    setTestSequences(newSequences)
    localStorage.setItem('testSequences', JSON.stringify(newSequences))
  }

  const deleteSequence = (id: string) => {
    const newSequences = testSequences.filter(s => s.id !== id)
    setTestSequences(newSequences)
    localStorage.setItem('testSequences', JSON.stringify(newSequences))
  }

  // Template toevoegen of bijwerken, met sync naar flows
  const addNodeTemplate = (template: Page, oldLabel?: string) => {
    // Bepaal of het een rename is
    const existingIndex = nodeTemplates.findIndex(t => t.label === (oldLabel || template.label))
    let newTemplates
    if (existingIndex !== -1) {
      // Update bestaande template
      newTemplates = nodeTemplates.map((t, index) =>
        index === existingIndex ? template : t
      )
    } else {
      // Nieuwe template
      newTemplates = [...nodeTemplates, template]
    }
    setNodeTemplates(newTemplates)
    localStorage.setItem('nodeTemplates', JSON.stringify(newTemplates))

    // Synchroniseer flows als label of elementen zijn gewijzigd
    if (oldLabel && oldLabel !== template.label) {
      const updatedPaths = syncPageTemplateToFlows({
        oldLabel,
        newLabel: template.label,
        newElements: template.elements
      }, testPaths)
      setTestPaths(updatedPaths)
      localStorage.setItem('testPaths', JSON.stringify(updatedPaths))
    } else if (template.elements) {
      // Alleen elementen syncen
      const updatedPaths = syncPageTemplateToFlows({
        oldLabel: template.label,
        newLabel: template.label,
        newElements: template.elements
      }, testPaths)
      setTestPaths(updatedPaths)
      localStorage.setItem('testPaths', JSON.stringify(updatedPaths))
    }
  }

  const deleteNodeTemplate = (id: string) => {
    const newTemplates = nodeTemplates.filter(t => t.id !== id)
    setNodeTemplates(newTemplates)
    localStorage.setItem('nodeTemplates', JSON.stringify(newTemplates))
  }

  const renameNodeTemplate = (oldLabel: string, newLabel: string) => {
    const updatedTemplates = nodeTemplates.map(t =>
      t.label === oldLabel ? { ...t, label: newLabel } : t
    )
    setNodeTemplates(updatedTemplates)
    localStorage.setItem('nodeTemplates', JSON.stringify(updatedTemplates))
  }

  const addValidationSet = (vs: ValidationSet) => {
    const existingIndex = validationSets.findIndex(v => v.id === vs.id)
    let newSets: ValidationSet[]
    if (existingIndex !== -1) {
      newSets = validationSets.map((v, i) => i === existingIndex ? vs : v)
    } else {
      newSets = [...validationSets, vs]
    }
    setValidationSets(newSets)
    localStorage.setItem('validationSets', JSON.stringify(newSets))
  }

  const deleteValidationSet = (id: string) => {
    const newSets = validationSets.filter(v => v.id !== id)
    setValidationSets(newSets)
    localStorage.setItem('validationSets', JSON.stringify(newSets))
  }

  // --- Groepbeheer ---
  const addGroup = (group: FlowGroup) => {
    const newGroups = [...testPathGroups, group]
    setTestPathGroups(newGroups)
    localStorage.setItem('testPathGroups', JSON.stringify(newGroups))
  }

  const renameGroup = (id: string, newName: string) => {
    const newGroups = testPathGroups.map(g =>
      g.id === id ? { ...g, name: newName } : g
    )
    setTestPathGroups(newGroups)
    localStorage.setItem('testPathGroups', JSON.stringify(newGroups))
  }

  const updateGroupColor = (id: string, color: string) => {
    const newGroups = testPathGroups.map(g =>
      g.id === id ? { ...g, color } : g
    )
    setTestPathGroups(newGroups)
    localStorage.setItem('testPathGroups', JSON.stringify(newGroups))
  }

  const deleteGroup = (id: string) => {
    // Verwijder groep-referentie van alle flows in deze groep
    const updatedPaths = testPaths.map(p =>
      p.groupId === id ? { ...p, groupId: undefined } : p
    )
    setTestPaths(updatedPaths)
    localStorage.setItem('testPaths', JSON.stringify(updatedPaths))

    // Verwijder de groep zelf
    const newGroups = testPathGroups.filter(g => g.id !== id)
    setTestPathGroups(newGroups)
    localStorage.setItem('testPathGroups', JSON.stringify(newGroups))
  }

  const assignFlowToGroup = (flowId: string, groupId: string | undefined) => {
    const updatedPaths = testPaths.map(p =>
      p.id === flowId ? { ...p, groupId } : p
    )
    setTestPaths(updatedPaths)
    localStorage.setItem('testPaths', JSON.stringify(updatedPaths))
    // Update editingFlow als die actief is
    if (editingFlow && editingFlow.id === flowId) {
      setEditingFlow({ ...editingFlow, groupId })
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>🧪 Test Path Mapper</h1>
        <nav className="app-nav">
          {activeTab === 'builder' && (
            <div className="main-actions-bar">
              <button onClick={() => {
                const evt = new CustomEvent('saveFlowBuilder')
                window.dispatchEvent(evt)
              }} className="btn-save">💾 Save</button>
              <button onClick={() => {
                const evt = new CustomEvent('newFlowBuilder')
                window.dispatchEvent(evt)
              }} className="btn-new">➕ New Flow</button>
              {/* Bewerken knop tonen als een flow geselecteerd is en niet in edit mode */}
              {editingFlow && (
                <button onClick={() => {
                  // Zet FlowBuilder in edit mode via event
                  const evt = new CustomEvent('editFlowBuilder')
                  window.dispatchEvent(evt)
                }} className="btn-edit">✏️ Edit</button>
              )}
            </div>
          )}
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
            PCT Analysis
          </button>
          <button 
            className={activeTab === 'sequencer' ? 'active' : ''} 
            onClick={() => setActiveTab('sequencer')}
          >
            Flow Sequencer ({testSequences.length})
          </button>
          <button 
            className={activeTab === 'nodeLibrary' ? 'active' : ''} 
            onClick={() => setActiveTab('nodeLibrary')}
          >
            📄 Page Library ({nodeTemplates.length})
          </button>
          <button 
            className="btn-danger"
            onClick={() => {
              if (confirm('Delete all data? This cannot be undone!')) {
                localStorage.clear()
                setTestPaths([])
                setTestSequences([])
                setNodeTemplates([])
                setTestPathGroups([])
              }
            }}
            title="Delete all data"
          >
            🗑️
          </button>
        </nav>
      </header>

      <main className="app-content">
        {activeTab === 'builder' && (
          <FlowBuilder
            onSavePath={addTestPath}
            availableFlows={testPaths}
            editingFlow={editingFlow}
            onCancelEdit={() => setEditingFlow(null)}
            pageTemplates={nodeTemplates}
            onAddPageTemplate={addNodeTemplate}
            onRenamePageTemplate={renameNodeTemplate}
            validationSets={validationSets}
            groups={testPathGroups}
            onAssignGroup={assignFlowToGroup}
            onCreateGroup={addGroup}
          />
        )}
        {activeTab === 'tracker' && (
          <PathTracker
            paths={testPaths}
            groups={testPathGroups}
            onDeletePath={deleteTestPath}
            onEditPath={editTestPath}
            onDuplicatePath={duplicateTestPath}
            onAssignGroup={assignFlowToGroup}
            onAddGroup={addGroup}
            onRenameGroup={renameGroup}
            onDeleteGroup={deleteGroup}
            onUpdateGroupColor={updateGroupColor}
          />
        )}
        {activeTab === 'metrics' && <MetricsDashboard paths={testPaths} groups={testPathGroups} />}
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
            validationSets={validationSets}
            onAddValidationSet={addValidationSet}
            onDeleteValidationSet={deleteValidationSet}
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
              pageTemplates={nodeTemplates}
              onAddPageTemplate={addNodeTemplate}
              onRenamePageTemplate={renameNodeTemplate}
              validationSets={validationSets}
              groups={testPathGroups}
              onAssignGroup={assignFlowToGroup}
              onCreateGroup={addGroup}
            />
            <FlowLibrary flows={testPaths.filter(p => p.isSubFlow)} groups={testPathGroups} onDelete={deleteTestPath} onEdit={editTestPath} />
          </>
        )}
      </main>
    </div>
  )
}

export default App
