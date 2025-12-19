import { useCallback, useState, useEffect, useRef } from 'react'
import ReactFlow, {
  Node,
  Edge,
  addEdge,
  Background,
  Controls,
  Connection,
  useNodesState,
  useEdgesState,
  NodeTypes,
  MarkerType,
} from 'reactflow'
import 'reactflow/dist/style.css'
import './FlowBuilder.css'
import { TestPath } from '../App'
import TestStepNode from './TestStepNode'
import FlowConnections from './FlowConnections'
import { parseExcelToSteps, generateExcelTemplate } from '../utils/excelImport'
import { NodeTemplate } from './NodeLibrary'
import { PageElementEditor } from './PageElementEditor'

const nodeTypes: NodeTypes = {
  testStep: TestStepNode,
}

interface FlowBuilderProps {
  onSavePath: (path: TestPath) => void
  onUpdateConnection?: (sourceFlowId: string, connectionId: string, targetNodeId: string) => void
  isLibraryMode?: boolean
  availableFlows?: TestPath[]
  editingFlow?: TestPath | null
  currentFlowId?: string
  onCancelEdit?: () => void
  onNavigateToFlow?: (flowId: string, sourceFlowId?: string, sourceNodeId?: string) => void
  pageTemplates?: NodeTemplate[]
  onAddPageTemplate?: (template: NodeTemplate) => void
}

const getNodeId = () => `node_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

function FlowBuilder({ onSavePath, onUpdateConnection, isLibraryMode = false, availableFlows = [], editingFlow = null, currentFlowId, onCancelEdit, onNavigateToFlow, pageTemplates = [], onAddPageTemplate }: FlowBuilderProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])
  const [pathName, setPathName] = useState('')
  const [pathDescription, setPathDescription] = useState('')
  const [copiedNodes, setCopiedNodes] = useState<Node[]>([])
  const [selectedNodes, setSelectedNodes] = useState<string[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)
  const [isEditMode, setIsEditMode] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [incompleteConnections, setIncompleteConnections] = useState<any[]>([])
  const [selectingEntryPointFor, setSelectingEntryPointFor] = useState<string | null>(null)
  const [edgeType, setEdgeType] = useState<'default' | 'step' | 'smoothstep' | 'straight'>('smoothstep')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const reactFlowWrapper = useRef<HTMLDivElement>(null)
  const [reactFlowInstance, setReactFlowInstance] = useState<any>(null)
  const [selectedPageTemplate, setSelectedPageTemplate] = useState<string>('')
  const [editingPageElements, setEditingPageElements] = useState<{ nodeId: string; pageName: string } | null>(null)

  console.log('FlowBuilder render - isLibraryMode:', isLibraryMode, 'availableFlows:', availableFlows.length)

  // Detect dead-end nodes (nodes without outgoing edges and not endpoints)
  const _deadEndNodes = nodes.filter(node => {
    if (node.data.type === 'endpoint') return false
    const hasOutgoingEdge = edges.some(edge => edge.source === node.id)
    return !hasOutgoingEdge
  }).map(n => n.id)

  // Load flow when editing
  useEffect(() => {
    if (editingFlow) {
      setPathName(editingFlow.name)
      setPathDescription(editingFlow.description || '')
      setEditingId(editingFlow.id)
      setIsEditMode((editingFlow as any)._startInEditMode ?? false)
      
      // Convert steps back to nodes
      const loadedNodes: Node[] = editingFlow.steps.map((step, index) => {
        // Check if this page has elements in the template library
        const template = step.type === 'page' ? pageTemplates.find(t => t.label === step.label) : null
        const elementCount = template?.elements?.length || 0
        
        return {
          id: step.id,
          type: 'testStep',
          position: step.position || { x: 100 + (index * 200), y: 100 + (index % 3) * 100 },
          data: {
            label: step.label,
            type: step.type,
            endpointType: step.endpointType,
            flowReference: step.flowReference,
            targetFlowId: step.targetFlowId,
            availableFlows: (step.type === 'subflow' || step.type === 'flowTransition') ? availableFlows : undefined,
            isDeadEnd: false,
            hasElements: elementCount > 0,
            elementCount: elementCount,
          onDelete: (id: string) => {
            console.log('Deleting node:', id)
            setNodes((nds) => nds.filter((n) => n.id !== id))
          },
          onLabelChange: (id: string, newLabel: string) => {
            setNodes((nds) =>
              nds.map((node) =>
                node.id === id
                  ? { ...node, data: { ...node.data, label: newLabel } }
                  : node
              )
            )
          },
          onEndpointChange: (id: string, endpointType: 'success' | 'failure' | 'exit' | null) => {
            setNodes((nds) =>
              nds.map((node) =>
                node.id === id
                  ? { ...node, data: { ...node.data, endpointType } }
                  : node
              )
            )
          },
          onFlowReferenceChange: (id: string, flowId: string) => {
            setNodes((nds) =>
              nds.map((node) =>
                node.id === id
                  ? { ...node, data: { ...node.data, flowReference: flowId } }
                  : node
              )
            )
          },
          onTargetFlowChange: (id: string, flowId: string) => {
            setNodes((nds) =>
              nds.map((node) =>
                node.id === id
                  ? { ...node, data: { ...node.data, targetFlowId: flowId } }
                  : node
              )
            )
          },
          onNavigateToFlow: onNavigateToFlow && currentFlowId
            ? (flowId: string, nodeId: string) => onNavigateToFlow(flowId, currentFlowId, nodeId)
            : undefined,
          onEditElements: (id: string, label: string) => {
            setEditingPageElements({ nodeId: id, pageName: label })
          }
        }
      }})
      
      setNodes(loadedNodes)
      
      // Detecteer incomplete incoming connections (zonder targetNodeId)
      const incomingConnections = availableFlows
        .filter(flow => flow.connections?.some(conn => conn.targetFlowId === editingFlow.id))
        .flatMap(flow => 
          (flow.connections || [])
            .filter(conn => conn.targetFlowId === editingFlow.id && !conn.targetNodeId)
            .map(conn => ({
              ...conn,
              sourceFlowName: flow.name,
              sourceFlowId: flow.id
            }))
        )
      setIncompleteConnections(incomingConnections)
      
      // Load edges if they exist
      const loadedEdges: Edge[] = []
      
      if (editingFlow.edges) {
        editingFlow.edges.forEach((edge, index) => {
          loadedEdges.push({
            id: `edge-${index}`,
            source: edge.source,
            target: edge.target,
            sourceHandle: edge.sourceHandle,
            targetHandle: edge.targetHandle,
            type: (edge as any).type || 'smoothstep',
            animated: true,
            markerEnd: {
              type: MarkerType.ArrowClosed,
              width: 20,
              height: 20,
            },
          })
        })
      }
      
      setEdges(loadedEdges)
    }
  }, [editingFlow, availableFlows])

  // Handler for setting entry point when a node is clicked in selection mode
  const handleNodeClick = useCallback((_event: React.MouseEvent, node: Node) => {
    if (selectingEntryPointFor && onUpdateConnection) {
      const incompleteConn = incompleteConnections.find(c => c.id === selectingEntryPointFor)
      if (incompleteConn) {
        // Update the connection in the source flow
        onUpdateConnection(incompleteConn.sourceFlowId, selectingEntryPointFor, node.id)
        
        // Remove from incomplete list and exit selection mode
        setIncompleteConnections(prev => prev.filter(c => c.id !== selectingEntryPointFor))
        setSelectingEntryPointFor(null)
        
        alert(`✅ Entry point ingesteld: ${node.data.label}`)
      }
    }
  }, [selectingEntryPointFor, incompleteConnections, onUpdateConnection])



  // Track selected nodes
  const handleSelectionChange = useCallback((params: { nodes: Node[] }) => {
    setSelectedNodes(params.nodes.map(n => n.id))
  }, [])

  // Copy selected nodes (Ctrl+C)
  useEffect(() => {
    const handleCopy = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
        const selected = nodes.filter(n => selectedNodes.includes(n.id))
        if (selected.length > 0) {
          setCopiedNodes(selected)
          console.log(`Copied ${selected.length} node(s)`)
        }
      }
    }
    window.addEventListener('keydown', handleCopy)
    return () => window.removeEventListener('keydown', handleCopy)
  }, [nodes, selectedNodes])

  // Paste nodes (Ctrl+V)
  useEffect(() => {
    const handlePaste = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
        if (copiedNodes.length > 0) {
          const newNodes = copiedNodes.map(node => ({
            ...node,
            id: getNodeId(),
            position: {
              x: node.position.x + 50,
              y: node.position.y + 50,
            },
            selected: false,
          }))
          setNodes(nds => [...nds, ...newNodes])
          console.log(`Pasted ${newNodes.length} node(s)`)
        }
      }
    }
    window.addEventListener('keydown', handlePaste)
    return () => window.removeEventListener('keydown', handlePaste)
  }, [copiedNodes, setNodes])

  const onConnect = useCallback(
    (params: Edge | Connection) => {
      const edge = {
        ...params,
        type: edgeType,
        animated: true,
        label: '',
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 20,
          height: 20,
        },
      }
      setEdges((eds) => {
        const newEdges = addEdge(edge, eds)
        // Update dead-end status
        setTimeout(() => {
          setNodes((nds) => {
            const updatedNodes = nds.map(node => {
              if (node.data.type === 'endpoint') return node
              const hasOutgoingEdge = newEdges.some(e => e.source === node.id)
              return {
                ...node,
                data: { ...node.data, isDeadEnd: !hasOutgoingEdge }
              }
            })
            
            // Mark edges going to dead-ends as red
            const deadEndIds = updatedNodes.filter(n => n.data.isDeadEnd).map(n => n.id)
            setEdges(eds => eds.map(e => {
              const isDeadEndEdge = deadEndIds.includes(e.target)
              return {
                ...e,
                style: isDeadEndEdge ? { stroke: '#ff0000', strokeWidth: 3 } : undefined,
                animated: true,
                className: isDeadEndEdge ? 'dead-end-edge' : ''
              }
            }))
            
            return updatedNodes
          })
        }, 0)
        return newEdges
      })
    },
    [setEdges, edgeType, setNodes]
  )

  const onEdgesDelete = useCallback(
    (edgesToDelete: Edge[]) => {
      setEdges((eds) => eds.filter((edge) => !edgesToDelete.some((e) => e.id === edge.id)))
    },
    [setEdges]
  )

  const onEdgeDoubleClick = useCallback(
    (event: React.MouseEvent, edge: Edge) => {
      event.stopPropagation()
      const label = prompt('Voer label in voor deze verbinding (bijv. "Yes", "No", "Error"):', edge.label as string || '')
      if (label !== null) {
        setEdges((eds) => eds.map((e) => e.id === edge.id ? { ...e, label } : e))
      }
    },
    [setEdges]
  )

  const addNode = (type: 'page' | 'action' | 'decision' | 'endpoint' | 'subflow' | 'start' | 'flowTransition' | 'entryPoint', templateId?: string) => {
    // Calculate position in center of viewport
    let x = 100 + Math.random() * 200
    let y = 100 + Math.random() * 200
    
    if (reactFlowInstance && reactFlowWrapper.current) {
      const bounds = reactFlowWrapper.current.getBoundingClientRect()
      const centerX = bounds.width / 2
      const centerY = bounds.height / 2
      
      // Convert screen position to flow position
      const flowPosition = reactFlowInstance.project({
        x: centerX,
        y: centerY
      })
      
      x = flowPosition.x
      y = flowPosition.y
    }

    // Check if using template
    let label = `${type.charAt(0).toUpperCase() + type.slice(1)} ${nodes.length + 1}`
    let elementCount = 0
    if (templateId && type === 'page') {
      const template = pageTemplates.find(t => t.id === templateId)
      if (template) {
        label = template.label
        elementCount = template.elements?.length || 0
      }
    }
    
    const newNode: Node = {
      id: getNodeId(),
      type: 'testStep',
      position: { x, y },
      data: { 
        label,
        type,
        endpointType: type === 'endpoint' ? 'success' : undefined,
        flowReference: type === 'subflow' && availableFlows.length > 0 ? availableFlows[0].id : undefined,
        targetFlowId: type === 'flowTransition' && availableFlows.length > 0 ? availableFlows[0].id : undefined,
        availableFlows: (type === 'subflow' || type === 'flowTransition') ? availableFlows : undefined,
        hasElements: type === 'page' && elementCount > 0,
        elementCount: type === 'page' ? elementCount : undefined,
        onDelete: (id: string) => setNodes((nds) => nds.filter((n) => n.id !== id)),
        onLabelChange: (id: string, newLabel: string) => {
          // Check element count for the new label
          const template = pageTemplates.find(t => t.label === newLabel)
          const newElementCount = template?.elements?.length || 0
          
          setNodes((nds) =>
            nds.map((node) =>
              node.id === id
                ? { 
                    ...node, 
                    data: { 
                      ...node.data, 
                      label: newLabel,
                      hasElements: newElementCount > 0,
                      elementCount: newElementCount
                    } 
                  }
                : node
            )
          )
          
          // Auto-save page nodes to library when label changes
          const node = nodes.find(n => n.id === id)
          if (node && node.data.type === 'page' && onAddPageTemplate) {
            const existingTemplate = pageTemplates.find(t => t.label === newLabel)
            if (!existingTemplate) {
              const template: NodeTemplate = {
                id: `template_${Date.now()}`,
                label: newLabel,
                type: 'page',
                createdAt: new Date()
              }
              onAddPageTemplate(template)
            }
          }
        },
        onEndpointChange: (id: string, endpointType: 'success' | 'failure' | 'exit' | null) => {
          setNodes((nds) =>
            nds.map((node) =>
              node.id === id
                ? { ...node, data: { ...node.data, endpointType } }
                : node
            )
          )
        },
        onFlowReferenceChange: (id: string, flowId: string) => {
          setNodes((nds) =>
            nds.map((node) =>
              node.id === id
                ? { ...node, data: { ...node.data, flowReference: flowId } }
                : node
            )
          )
        },
        onTargetFlowChange: (id: string, flowId: string) => {
          setNodes((nds) =>
            nds.map((node) =>
              node.id === id
                ? { ...node, data: { ...node.data, targetFlowId: flowId } }
                : node
            )
          )
        },
        onNavigateToFlow: onNavigateToFlow && currentFlowId
          ? (flowId: string, nodeId: string) => onNavigateToFlow(flowId, currentFlowId, nodeId)
          : undefined,
        onEditElements: (id: string, label: string) => {
          setEditingPageElements({ nodeId: id, pageName: label })
        }
      },
    }
    setNodes((nds) => nds.concat(newNode))
  }

  const savePath = () => {
    console.log('savePath called! pathName:', pathName, 'isLibraryMode:', isLibraryMode)
    
    if (!pathName.trim()) {
      alert('Geef een naam aan het testpad!')
      return
    }

    const testPath: TestPath = {
      id: editingId || `path_${Date.now()}`,
      name: pathName,
      description: pathDescription,
      steps: nodes.map((node) => ({
          id: node.id,
          label: node.data.label,
          type: node.data.type,
          endpointType: node.data.endpointType,
          flowReference: node.data.flowReference,
          targetFlowId: node.data.targetFlowId,
          status: 'pending',
          position: node.position,
        })),
      edges: edges.map((edge) => ({
        source: edge.source,
        target: edge.target,
        sourceHandle: edge.sourceHandle || undefined,
        targetHandle: edge.targetHandle || undefined,
        label: edge.label as string || undefined,
      })),
      createdAt: editingFlow?.createdAt ? new Date(editingFlow.createdAt) : new Date(),
      isSubFlow: isLibraryMode,
    }

    console.log('Saving path:', testPath)
    console.log('Editing ID:', editingId)
    
    onSavePath(testPath)
    alert(`${isLibraryMode ? 'Flow module' : 'Testpad'} "${pathName}" ${editingId ? 'bijgewerkt' : 'opgeslagen'}!`)
    
    // After saving, switch to view mode but keep the flow visible
    if (!editingId) {
      setEditingId(testPath.id)
    }
    setIsEditMode(false)
  }

  const clearFlow = () => {
    setNodes([])
    setEdges([])
    setPathName('')
    setPathDescription('')
    setEditingId(null)
    if (onCancelEdit) onCancelEdit()
  }

  const duplicateSelectedNodes = () => {
    const selected = nodes.filter(n => selectedNodes.includes(n.id))
    if (selected.length === 0) {
      alert('Selecteer eerst nodes om te dupliceren')
      return
    }
    
    const newNodes = selected.map(node => ({
      ...node,
      id: getNodeId(),
      position: {
        x: node.position.x + 50,
        y: node.position.y + 50,
      },
      selected: false,
    }))
    setNodes(nds => [...nds, ...newNodes])
  }

  const deleteSelected = () => {
    if (selectedNodes.length === 0) {
      alert('Selecteer eerst nodes om te verwijderen')
      return
    }
    // Delete selected nodes
    setNodes(nds => nds.filter(n => !selectedNodes.includes(n.id)))
    // Delete edges connected to deleted nodes
    setEdges(eds => eds.filter(e => 
      !selectedNodes.includes(e.source) && !selectedNodes.includes(e.target)
    ))
    setSelectedNodes([])
  }

  const alignNodes = (direction: 'horizontal' | 'vertical' | 'grid') => {
    if (selectedNodes.length < 2) {
      alert('Selecteer minimaal 2 nodes om uit te lijnen')
      return
    }

    const nodesToAlign = nodes.filter(n => selectedNodes.includes(n.id))
    const spacing = 150

    if (direction === 'horizontal') {
      const baseY = nodesToAlign[0].position.y
      setNodes(nds => nds.map(node => {
        const index = selectedNodes.indexOf(node.id)
        if (index !== -1) {
          return { ...node, position: { x: index * spacing, y: baseY } }
        }
        return node
      }))
    } else if (direction === 'vertical') {
      const baseX = nodesToAlign[0].position.x
      setNodes(nds => nds.map(node => {
        const index = selectedNodes.indexOf(node.id)
        if (index !== -1) {
          return { ...node, position: { x: baseX, y: index * spacing } }
        }
        return node
      }))
    } else if (direction === 'grid') {
      const cols = Math.ceil(Math.sqrt(selectedNodes.length))
      setNodes(nds => nds.map(node => {
        const index = selectedNodes.indexOf(node.id)
        if (index !== -1) {
          const row = Math.floor(index / cols)
          const col = index % cols
          return { ...node, position: { x: col * spacing, y: row * spacing } }
        }
        return node
      }))
    }
  }

  const autoArrangeNodes = () => {
    console.log('Auto arrange started, edges:', edges.length, 'nodes:', nodes.length)
    setNodes((nds) => {
      const arranged = [...nds]
      const positioned = new Set<string>()
      const horizontalSpacing = 300
      const verticalSpacing = 200
      
      // Find start nodes
      const startNodes = arranged.filter(n => n.data.type === 'start')
      console.log('Found start nodes:', startNodes.length)
      if (startNodes.length === 0) return arranged
      
      // Position nodes level by level using BFS (top to bottom)
      const levels: { [key: number]: Node[] } = {}
      const queue: { node: Node; level: number }[] = []
      
      startNodes.forEach((startNode, idx) => {
        startNode.position = { x: 100 + (idx * horizontalSpacing), y: 100 }
        positioned.add(startNode.id)
        queue.push({ node: startNode, level: 0 })
        levels[0] = levels[0] || []
        levels[0].push(startNode)
      })
      
      while (queue.length > 0) {
        const { node: currentNode, level } = queue.shift()!
        
        // Find outgoing edges
        const outgoingEdges = edges.filter(e => e.source === currentNode.id)
        const children = outgoingEdges
          .map(e => arranged.find(n => n.id === e.target))
          .filter(n => n && !positioned.has(n.id)) as Node[]
        
        if (children.length > 0) {
          const nextLevel = level + 1
          levels[nextLevel] = levels[nextLevel] || []
          
          children.forEach((child) => {
            positioned.add(child.id)
            levels[nextLevel].push(child)
            queue.push({ node: child, level: nextLevel })
          })
        }
      }
      
      console.log('Levels created:', Object.keys(levels).length)
      
      // Position each level (top to bottom)
      Object.keys(levels).forEach((levelKey) => {
        const level = parseInt(levelKey)
        const nodesInLevel = levels[level]
        const y = 100 + (level * verticalSpacing)
        
        // Center horizontally if multiple nodes on same level
        const totalWidth = (nodesInLevel.length - 1) * horizontalSpacing
        const startX = 100 + (totalWidth / 2) - (totalWidth / 2)
        
        nodesInLevel.forEach((node, idx) => {
          node.position = {
            x: startX + (idx * horizontalSpacing),
            y
          }
        })
      })
      
      return arranged
    })
  }

  const handleExcelImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setIsImporting(true)
    try {
      const result = await parseExcelToSteps(file)
      
      if (result.steps.length === 0) {
        alert('Geen geldige gegevens gevonden in Excel bestand')
        return
      }

      // Convert steps to nodes with auto-layout
      const spacing = 200
      const newNodes: Node[] = result.steps.map((step, index) => ({
        id: step.id,
        type: 'testStep',
        position: { 
          x: 100 + (index % 5) * spacing,
          y: 100 + Math.floor(index / 5) * spacing
        },
        data: {
          label: step.label,
          type: step.type,
          endpointType: step.endpointType,
          flowReference: step.flowReference,
          availableFlows: step.type === 'subflow' ? availableFlows : undefined,
          onDelete: (id: string) => setNodes((nds) => nds.filter((n) => n.id !== id)),
          onLabelChange: (id: string, newLabel: string) => {
            setNodes((nds) =>
              nds.map((node) =>
                node.id === id
                  ? { ...node, data: { ...node.data, label: newLabel } }
                  : node
              )
            )
          },
          onEndpointChange: (id: string, endpointType: 'success' | 'failure' | 'exit' | null) => {
            setNodes((nds) =>
              nds.map((node) =>
                node.id === id
                  ? { ...node, data: { ...node.data, endpointType } }
                  : node
              )
            )
          },
          onFlowReferenceChange: (id: string, flowId: string) => {
            setNodes((nds) =>
              nds.map((node) =>
                node.id === id
                  ? { ...node, data: { ...node.data, flowReference: flowId } }
                  : node
              )
            )
          }
        }
      }))

      setNodes((nds) => [...nds, ...newNodes])
      setEdges((eds) => [...eds, ...result.edges])
      alert(`${result.steps.length} objecten en ${result.edges.length} verbindingen geïmporteerd uit Excel!`)
    } catch (error) {
      alert(`Fout bij importeren: ${error}`)
    } finally {
      setIsImporting(false)
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleDownloadTemplate = () => {
    generateExcelTemplate()
    alert('Template gedownload! Bekijk test_path_template.xlsx')
  }

  // Keyboard shortcuts for deleting selected nodes
  useEffect(() => {
    const handleDelete = (e: KeyboardEvent) => {
      // Check if user is typing in an input field
      const target = e.target as HTMLElement
      const isTyping = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable
      
      // Only delete nodes if NOT typing and nodes are selected
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedNodes.length > 0 && !isTyping) {
        e.preventDefault()
        deleteSelected()
      }
    }
    window.addEventListener('keydown', handleDelete)
    return () => window.removeEventListener('keydown', handleDelete)
  }, [selectedNodes, nodes, edges])

  return (
    <div className="flow-builder">
      <div className="flow-sidebar">
        <div className="sidebar-section">
          <h3>Voeg toe:</h3>
          <button onClick={() => addNode('start')} className="btn-add btn-start" disabled={!isEditMode && editingId !== null}>🟢 Start</button>
          <button onClick={() => addNode('entryPoint')} className="btn-add btn-entry-point" disabled={!isEditMode && editingId !== null}>🎯 Entry Point</button>
          <div className="page-controls">
            <button onClick={() => addNode('page')} className="btn-add" disabled={!isEditMode && editingId !== null}>📄 Nieuwe Pagina</button>
            {pageTemplates.length > 0 && (
              <div className="template-select">
                <select 
                  value={selectedPageTemplate} 
                  onChange={(e) => setSelectedPageTemplate(e.target.value)}
                  disabled={!isEditMode && editingId !== null}
                >
                  <option value="">-- Kies uit bibliotheek --</option>
                  {pageTemplates.map(template => (
                    <option key={template.id} value={template.id}>{template.label}</option>
                  ))}
                </select>
                <button 
                  onClick={() => {
                    if (selectedPageTemplate) {
                      addNode('page', selectedPageTemplate)
                      setSelectedPageTemplate('')
                    }
                  }} 
                  className="btn-add btn-small"
                  disabled={!selectedPageTemplate || (!isEditMode && editingId !== null)}
                >
                  ➕ Toevoegen
                </button>
              </div>
            )}
          </div>
          <button onClick={() => addNode('action')} className="btn-add" disabled={!isEditMode && editingId !== null}>⚡ Actie</button>
          <button onClick={() => addNode('decision')} className="btn-add" disabled={!isEditMode && editingId !== null}>🔀 Beslissing</button>
          <button onClick={() => addNode('endpoint')} className="btn-add" disabled={!isEditMode && editingId !== null}>🏁 Eindpunt</button>
          {availableFlows.length > 0 && (
            <button onClick={() => addNode('flowTransition')} className="btn-add btn-flow-transition" disabled={!isEditMode && editingId !== null}>🔗 Ga naar Flow ({availableFlows.length})</button>
          )}
        </div>

        <div className="sidebar-section">
          <h3>Lijn Type:</h3>
          <select 
            value={edgeType} 
            onChange={(e) => setEdgeType(e.target.value as any)}
            className="edge-type-select"
          >
            <option value="smoothstep">Vloeiend</option>
            <option value="step">Stappen</option>
            <option value="straight">Recht</option>
            <option value="default">Gebogen</option>
          </select>
        </div>

        <div className="sidebar-section">
          <h3>Excel Import:</h3>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleExcelImport}
            style={{ display: 'none' }}
          />
          <button onClick={() => fileInputRef.current?.click()} className="btn-import">📥 Importeer Excel</button>
          <button onClick={handleDownloadTemplate} className="btn-template">📄 Download Template</button>
        </div>

        <div className="sidebar-section">
          <h3>Uitlijnen:</h3>
          <button onClick={() => alignNodes('horizontal')} className="btn-utility">➖ Horizontaal</button>
          <button onClick={() => alignNodes('vertical')} className="btn-utility">| Verticaal</button>
          <button onClick={() => alignNodes('grid')} className="btn-utility">⊞ Grid</button>
          <button onClick={autoArrangeNodes} className="btn-utility">🔄 Auto Indelen</button>
        </div>

        <div className="sidebar-section">
          <h3>Selectie:</h3>
          <button onClick={duplicateSelectedNodes} className="btn-utility">📋 Dupliceren</button>
          <button onClick={deleteSelected} className="btn-delete-selected">🗑️ Verwijder Selectie</button>
          <span className="selection-count">{selectedNodes.length > 0 ? `${selectedNodes.length} geselecteerd` : 'Geen selectie'}</span>
        </div>
      </div>

      <div className="flow-main">
        <div className="flow-controls">
          {editingFlow && (
            <FlowConnections currentFlow={editingFlow} allFlows={availableFlows} />
          )}
          {incompleteConnections.length > 0 && isEditMode && (
            <div className="incomplete-connections-banner">
              ⚠️ {incompleteConnections.length} koppeling(en) van andere flows heeft nog geen entry point ingesteld
              <div className="incomplete-list">
                {incompleteConnections.map((conn) => (
                  <div key={conn.id} className="incomplete-item">
                    Van: <strong>{conn.sourceFlowName}</strong>
                    <button 
                      onClick={() => setSelectingEntryPointFor(conn.id)}
                      className="btn-select-entry"
                    >
                      {selectingEntryPointFor === conn.id ? '👆 Klik een node...' : '➜ Selecteer Entry Point'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {editingId && !isEditMode && (
            <div className="view-mode-banner">
              👁️ Bekijk modus - Klik op "Bewerken" om wijzigingen te maken
              <button onClick={() => setIsEditMode(true)} className="btn-edit">✏️ Bewerken</button>
            </div>
          )}
          {editingId && isEditMode && (
            <div className="edit-mode-banner">
              ✏️ Bewerk modus - Flow wordt bijgewerkt
              <button onClick={clearFlow} className="btn-cancel-edit">❌ Annuleren</button>
            </div>
          )}
          <div className="control-group">
            <div className="input-group">
              <input
                type="text"
                placeholder={isLibraryMode ? "Naam van flow module..." : "Naam van testpad..."}
                value={pathName}
                onChange={(e) => setPathName(e.target.value)}
                disabled={!isEditMode && editingId !== null}
              />
              <input
                type="text"
                placeholder="Beschrijving (optioneel)..."
                value={pathDescription}
                onChange={(e) => setPathDescription(e.target.value)}
                disabled={!isEditMode && editingId !== null}
              />
            </div>
            <button onClick={savePath} className="btn-save">💾 Opslaan</button>
            <button onClick={clearFlow} className="btn-new">➕ Nieuwe Flow</button>
          </div>
        </div>

        <div className="flow-canvas">
          <ReactFlow
            ref={reactFlowWrapper}
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onInit={setReactFlowInstance}
            onNodeClick={handleNodeClick}
            onSelectionChange={handleSelectionChange}
            onEdgesDelete={onEdgesDelete}
            onEdgeDoubleClick={onEdgeDoubleClick}
            nodeTypes={nodeTypes}
            nodesDraggable={isEditMode || !editingId}
            nodesConnectable={isEditMode || !editingId}
            elementsSelectable={isEditMode || !editingId}
            fitView
            deleteKeyCode="Delete"
            multiSelectionKeyCode="Control"
          >
            <Background />
            <Controls />
          </ReactFlow>
        </div>
      </div>

      {/* Page Element Editor Modal */}
      {editingPageElements && (
        <PageElementEditor
          pageName={editingPageElements.pageName}
          elements={
            pageTemplates.find(t => t.label === editingPageElements.pageName)?.elements || []
          }
          pageUrl={
            pageTemplates.find(t => t.label === editingPageElements.pageName)?.url || ''
          }
          pageNotes={
            pageTemplates.find(t => t.label === editingPageElements.pageName)?.pageNotes || ''
          }
          onSave={(elements, pageUrl, pageNotes) => {
            // Update the page template with new elements
            if (onAddPageTemplate) {
              const existingTemplate = pageTemplates.find(t => t.label === editingPageElements.pageName)
              if (existingTemplate) {
                const updatedTemplate: NodeTemplate = {
                  ...existingTemplate,
                  elements,
                  url: pageUrl,
                  pageNotes: pageNotes
                }
                onAddPageTemplate(updatedTemplate)
              } else {
                // Create new template if it doesn't exist
                const newTemplate: NodeTemplate = {
                  id: `template_${Date.now()}`,
                  label: editingPageElements.pageName,
                  type: 'page',
                  elements,
                  url: pageUrl,
                  pageNotes: pageNotes,
                  createdAt: new Date()
                }
                onAddPageTemplate(newTemplate)
              }
            }
            
            // Update node data to reflect new element count
            setNodes((nds) =>
              nds.map((node) =>
                node.data.type === 'page' && node.data.label === editingPageElements.pageName
                  ? { 
                      ...node, 
                      data: { 
                        ...node.data, 
                        hasElements: elements.length > 0,
                        elementCount: elements.length
                      } 
                    }
                  : node
              )
            )
            
            setEditingPageElements(null)
          }}
          onClose={() => setEditingPageElements(null)}
        />
      )}
    </div>
  )
}

export default FlowBuilder
