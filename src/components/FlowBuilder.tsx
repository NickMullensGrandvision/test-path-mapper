
  // Place this after savePath and clearFlow are defined
import { useCallback, useState, useEffect, useRef } from 'react'
import { ImportExportPanel } from './ImportExportPanel'
import { AddNodePanel } from './AddNodePanel'

function PageTemplatePanel({
  pageTemplates, selectedPageTemplate, setSelectedPageTemplate, addNode, isEditMode, editingId
}: {
  pageTemplates: any[],
  selectedPageTemplate: string,
  setSelectedPageTemplate: (id: string) => void,
  addNode: (type: string, templateId?: string) => void,
  isEditMode: boolean,
  editingId: string | null
}) {
  return (
    <div className="sidebar-section">
      <button onClick={() => addNode('page')} className="btn-add" disabled={!isEditMode && editingId !== null}>📄 Nieuwe Pagina</button>
      {pageTemplates.length > 0 && (
        <>
          <button
            onClick={() => {
              if (selectedPageTemplate) {
                addNode('page', selectedPageTemplate)
                setSelectedPageTemplate('')
              }
            }}
            className="btn-add"
            disabled={!selectedPageTemplate || (!isEditMode && editingId !== null)}
          >
            ➕ Toevoegen uit bibliotheek
          </button>
          <select
            value={selectedPageTemplate}
            onChange={(e) => setSelectedPageTemplate(e.target.value)}
            disabled={!isEditMode && editingId !== null}
            className="template-dropdown"
          >
            <option value="">-- Kies pagina --</option>
            {pageTemplates.map(template => (
              <option key={template.id} value={template.id}>{template.label}</option>
            ))}
          </select>
        </>
      )}
    </div>
  )
}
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
  SelectionMode,
  ConnectionMode,
} from 'reactflow'
import 'reactflow/dist/style.css'
import './FlowBuilder.css'
import { TestPath } from '../App'
import TestStepNode from './TestStepNode'
import FlowConnections from './FlowConnections'
import { parseExcelToSteps, generateExcelTemplate } from '../utils/excelImport'
import { layoutGraph } from '../utils/layoutGraph'
import { NodeTemplate } from './NodeLibrary'
import { PageElementEditor, type ValidationSet } from './PageElementEditor'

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
  onRenamePageTemplate?: (oldLabel: string, newLabel: string) => void
  validationSets?: ValidationSet[]
}

const getNodeId = () => `node_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

function FlowBuilder({ onSavePath, onUpdateConnection, isLibraryMode = false, availableFlows = [], editingFlow = null, currentFlowId, onCancelEdit, onNavigateToFlow, pageTemplates = [], onAddPageTemplate, onRenamePageTemplate, validationSets = [] }: FlowBuilderProps) {

  // Use React Flow's own state management
  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])
  const [pathName, setPathName] = useState('')
  const [pathDescription, setPathDescription] = useState('')
  const [copiedNodes, setCopiedNodes] = useState<Node[]>([])
  const [selectedNodes, setSelectedNodes] = useState<string[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)
  const [isEditMode, setIsEditMode] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const reactFlowWrapper = useRef<HTMLDivElement>(null)
  const [reactFlowInstance, setReactFlowInstance] = useState<any>(null)
  const [selectedPageTemplate, setSelectedPageTemplate] = useState<string>('')
  const [editingPageElements, setEditingPageElements] = useState<{ nodeId: string; pageName: string } | null>(null)
  const prevEditingFlowIdRef = useRef<string | null>(null)

  // Load flow when editing
  useEffect(() => {
    if (editingFlow) {
      const isNewFlow = editingFlow.id !== prevEditingFlowIdRef.current
      prevEditingFlowIdRef.current = editingFlow.id

      if (isNewFlow) {
        // Nieuwe flow geladen: volledige reset
        setPathName(editingFlow.name)
        setPathDescription(editingFlow.description || '')
        setEditingId(editingFlow.id)
        setIsEditMode(false) // Altijd starten in view-modus, bewerken via knop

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
              handleLabelChange(id, newLabel)
            },
            onEndpointChange: (id: string, endpointType: 'success' | 'failure' | 'exit' | null) => {
              setNodes((nds) => nds.map((node) =>
                node.id === id
                  ? { ...node, data: { ...node.data, endpointType } }
                  : node
              ))
            },
            onTargetFlowChange: (id: string, flowId: string) => {
              setNodes((nds) => nds.map((node) =>
                node.id === id
                  ? { ...node, data: { ...node.data, targetFlowId: flowId } }
                  : node
              ))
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
      } else {
        // Zelfde flow, alleen availableFlows gewijzigd: update alleen subflow/flowTransition nodes
        setNodes(nds => nds.map(node => {
          if (node.data.type === 'subflow' || node.data.type === 'flowTransition') {
            return { ...node, data: { ...node.data, availableFlows } }
          }
          return node
        }))
      }
    }
  }, [editingFlow, availableFlows])




  // Track selected nodes
  useEffect(() => {
    const selected = nodes.filter(n => n.selected).map(n => n.id)
    setSelectedNodes(selected)
  }, [nodes])

  // Copy selected nodes (Ctrl+C)
  useEffect(() => {
    const handleCopy = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
        const selected = nodes.filter(n => selectedNodes.includes(n.id))
        if (selected.length > 0) {
          setCopiedNodes(selected)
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
          const addedTemplateNames: string[] = []

          const newNodes = copiedNodes.map(node => {
            const newId = getNodeId()
            let newData = { ...node.data }

            // For page nodes: deep copy the template and create a new one in the library
            if (node.data.type === 'page' && onAddPageTemplate) {
              const sourceTemplate = pageTemplates.find(t => t.label === node.data.label)

              const allNames = [...pageTemplates.map(t => t.label), ...addedTemplateNames]
              let copyName = `${node.data.label} (kopie)`
              let counter = 2
              while (allNames.includes(copyName)) {
                copyName = `${node.data.label} (kopie ${counter})`
                counter++
              }
              addedTemplateNames.push(copyName)

              const copiedElements = sourceTemplate?.elements
                ? JSON.parse(JSON.stringify(sourceTemplate.elements)).map((el: any) => ({
                    ...el,
                    id: `el_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
                  }))
                : []

              const newTemplate: NodeTemplate = {
                id: `template_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                label: copyName,
                type: 'page',
                description: sourceTemplate?.description,
                url: sourceTemplate?.url,
                screenshot: sourceTemplate?.screenshot,
                pageNotes: sourceTemplate?.pageNotes,
                elements: copiedElements,
                createdAt: new Date()
              }

              onAddPageTemplate(newTemplate)

              newData = {
                ...newData,
                label: copyName,
                hasElements: copiedElements.length > 0,
                elementCount: copiedElements.length,
              }
            }

            return {
              ...node,
              id: newId,
              position: {
                x: node.position.x + 50,
                y: node.position.y + 50,
              },
              selected: false,
              data: newData,
            }
          })
          setNodes((nds: Node[]) => [...nds, ...newNodes])
        }
      }
    }
    window.addEventListener('keydown', handlePaste)
    return () => window.removeEventListener('keydown', handlePaste)
  }, [copiedNodes, setNodes, pageTemplates, onAddPageTemplate])

  const onConnect = useCallback(
    (params: Edge | Connection) => {
      const edge = {
        ...params,
        type: 'smoothstep',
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
            setEdges((currentEdges) => currentEdges.map(e => {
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
    [setEdges, setNodes]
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

  const addNode = (type: 'page' | 'action' | 'decision' | 'endpoint' | 'subflow' | 'start' | 'flowTransition' | 'entryPoint' | 'systemAction' | 'externalService' | 'eventAsync' | 'error', templateId?: string) => {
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
        onDelete: (id: string) => setNodes((nds: Node[]) => nds.filter((n: Node) => n.id !== id)),
        onLabelChange: (id: string, newLabel: string) => {
          handleLabelChange(id, newLabel)
        },
        onEndpointChange: (id: string, endpointType: 'success' | 'failure' | 'exit' | null) => {
          setNodes((nds: Node[]) =>
            nds.map((node: Node) =>
              node.id === id
                ? { ...node, data: { ...node.data, endpointType } }
                : node
            )
          )
        },
        onFlowReferenceChange: (id: string, flowId: string) => {
          setNodes((nds: Node[]) =>
            nds.map((node: Node) =>
              node.id === id
                ? { ...node, data: { ...node.data, flowReference: flowId } }
                : node
            )
          )
        },
        onTargetFlowChange: (id: string, flowId: string) => {
          setNodes((nds: Node[]) =>
            nds.map((node: Node) =>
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


  // savePath is nu alleen via event handler, zie event handler patch hieronder

  const clearFlow = () => {
    setNodes([])
    setEdges([])
    setPathName('')
    setPathDescription('')
    setEditingId(null)
    setIsEditMode(true) // Zorg dat inputs altijd bewerkbaar zijn na Nieuwe Flow
    prevEditingFlowIdRef.current = null
    if (onCancelEdit) onCancelEdit()
  }

  // Listen for global save/new events from App header (must be after savePath/clearFlow are defined)
  const pathNameRef = useRef(pathName);
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  const editingIdRef = useRef(editingId);
  const isEditModeRef = useRef(isEditMode);
  useEffect(() => { pathNameRef.current = pathName }, [pathName]);
  useEffect(() => { nodesRef.current = nodes }, [nodes]);
  useEffect(() => { edgesRef.current = edges }, [edges]);
  useEffect(() => { editingIdRef.current = editingId }, [editingId]);
  useEffect(() => { isEditModeRef.current = isEditMode }, [isEditMode]);

  // Refs for page template operations (avoid stale closures in onLabelChange callbacks)
  const pageTemplatesRef = useRef(pageTemplates);
  const onAddPageTemplateRef = useRef(onAddPageTemplate);
  const onRenamePageTemplateRef = useRef(onRenamePageTemplate);
  const availableFlowsRef = useRef(availableFlows);
  useEffect(() => { pageTemplatesRef.current = pageTemplates }, [pageTemplates]);
  useEffect(() => { onAddPageTemplateRef.current = onAddPageTemplate }, [onAddPageTemplate]);
  useEffect(() => { onRenamePageTemplateRef.current = onRenamePageTemplate }, [onRenamePageTemplate]);
  useEffect(() => { availableFlowsRef.current = availableFlows }, [availableFlows]);

  // Centralized label change handler for page nodes
  // Renames the template instead of creating a new empty one
  const handleLabelChange = (nodeId: string, newLabel: string) => {
    const currentNodes = nodesRef.current
    const currentTemplates = pageTemplatesRef.current
    const addTemplate = onAddPageTemplateRef.current
    const renameTemplate = onRenamePageTemplateRef.current

    const node = currentNodes.find(n => n.id === nodeId)
    if (!node) return

    const oldLabel = node.data.label

    // If label didn't change, do nothing
    if (oldLabel === newLabel) return

    // For non-page nodes, just update the label
    if (node.data.type !== 'page') {
      setNodes(nds => nds.map(n =>
        n.id === nodeId ? { ...n, data: { ...n.data, label: newLabel } } : n
      ))
      return
    }

    // For page nodes: check usage before renaming
    const oldTemplate = currentTemplates.find(t => t.label === oldLabel)
    const existingNewTemplate = currentTemplates.find(t => t.label === newLabel)

    // Check if old label is used by other nodes in current flow
    const otherNodesInFlow = currentNodes.filter(n =>
      n.id !== nodeId && n.data.type === 'page' && n.data.label === oldLabel
    )

    // Check if old label is used in other flows
    const currentEditingId = editingIdRef.current
    const usedInOtherFlows = availableFlowsRef.current.filter(flow =>
      flow.id !== currentEditingId &&
      flow.steps.some(step => step.type === 'page' && step.label === oldLabel)
    )

    const isUsedElsewhere = otherNodesInFlow.length > 0 || usedInOtherFlows.length > 0

    if (isUsedElsewhere) {
      // Build usage message
      const usageDetails: string[] = []
      if (otherNodesInFlow.length > 0) {
        usageDetails.push(`${otherNodesInFlow.length} andere node(s) in deze flow`)
      }
      if (usedInOtherFlows.length > 0) {
        usageDetails.push(`flow(s): ${usedInOtherFlows.map(f => f.name).join(', ')}`)
      }

      const confirmed = confirm(
        `"${oldLabel}" wordt ook gebruikt in:\n${usageDetails.join('\n')}\n\n` +
        `Wil je doorgaan? De naam wordt alleen voor deze node aangepast.`
      )

      if (!confirmed) {
        // Revert: reset node label back (TestStepNode syncs via useEffect)
        setNodes(nds => nds.map(n =>
          n.id === nodeId ? { ...n, data: { ...n.data, label: oldLabel } } : n
        ))
        return
      }

      // Used elsewhere + confirmed: create NEW template with new name (copy elements from old)
      if (!existingNewTemplate && addTemplate) {
        const newTemplate: NodeTemplate = {
          id: `template_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          label: newLabel,
          type: 'page',
          description: oldTemplate?.description,
          url: oldTemplate?.url,
          screenshot: oldTemplate?.screenshot,
          pageNotes: oldTemplate?.pageNotes,
          elements: oldTemplate?.elements
            ? JSON.parse(JSON.stringify(oldTemplate.elements))
            : [],
          createdAt: new Date()
        }
        addTemplate(newTemplate)
      }
    } else {
      // Not used elsewhere
      if (existingNewTemplate) {
        // New label matches existing template: node will reference that template
      } else if (renameTemplate && oldTemplate) {
        // Rename the template directly (keeps all elements)
        renameTemplate(oldLabel, newLabel)
      } else if (addTemplate) {
        // No old template, create new
        addTemplate({
          id: `template_${Date.now()}`,
          label: newLabel,
          type: 'page',
          createdAt: new Date()
        })
      }
    }

    // Update node label and element count
    let elementCount = 0
    if (existingNewTemplate) {
      elementCount = existingNewTemplate.elements?.length || 0
    } else if (oldTemplate) {
      elementCount = oldTemplate.elements?.length || 0
    }

    setNodes(nds => nds.map(n =>
      n.id === nodeId
        ? { ...n, data: { ...n.data, label: newLabel, hasElements: elementCount > 0, elementCount } }
        : n
    ))
  }

  useEffect(() => {
    const handleSave = () => {
      // Use refs to get latest state
      const currentName = pathNameRef.current;
      const currentNodes = nodesRef.current;
      const currentEdges = edgesRef.current;
      const currentEditingId = editingIdRef.current;
      const currentIsEditMode = isEditModeRef.current;
      if (!currentName.trim()) {
        alert('Geef een naam aan het testpad!');
        return;
      }
      const testPath = {
        id: currentEditingId || `path_${Date.now()}`,
        name: currentName,
        description: pathDescription,
        steps: currentNodes.map((node) => ({
          id: node.id,
          label: node.data.label,
          type: node.data.type,
          endpointType: node.data.endpointType,
          flowReference: node.data.flowReference,
          targetFlowId: node.data.targetFlowId,
          status: 'pending' as 'pending',
          position: node.position,
        })),
        edges: currentEdges.map((edge) => ({
          source: edge.source,
          target: edge.target,
          sourceHandle: edge.sourceHandle || undefined,
          targetHandle: edge.targetHandle || undefined,
          label: edge.label as string || undefined,
        })),
        createdAt: editingFlow?.createdAt ? new Date(editingFlow.createdAt) : new Date(),
        isSubFlow: isLibraryMode,
      };
      onSavePath(testPath);
      alert(`${isLibraryMode ? 'Flow module' : 'Testpad'} "${currentName}" ${currentEditingId ? 'bijgewerkt' : 'opgeslagen'}!`);
      if (!currentEditingId) {
        setEditingId(testPath.id);
        prevEditingFlowIdRef.current = testPath.id;
      }
      // setIsEditMode(false) alleen aanroepen bij expliciete flow-opslaan, niet bij interne wijzigingen
      // Deze save wordt ook getriggerd door interne wijzigingen (zoals element toevoegen), dus modus ongemoeid laten
    };
    const handleNew = () => {
      clearFlow();
    };
    window.addEventListener('saveFlowBuilder', handleSave);
    window.addEventListener('newFlowBuilder', handleNew);
    // Voeg event handler toe voor bewerkmodus
    const handleEdit = () => {
      setIsEditMode(true);
    };
    window.addEventListener('editFlowBuilder', handleEdit);
    return () => {
      window.removeEventListener('saveFlowBuilder', handleSave);
      window.removeEventListener('newFlowBuilder', handleNew);
      window.removeEventListener('editFlowBuilder', handleEdit);
    };
  }, [onSavePath, clearFlow, pathDescription, editingFlow, isLibraryMode]);

  const duplicatePageTemplate = (sourceLabel: string, addedNames: string[]): { label: string; hasElements: boolean; elementCount: number } | null => {
    if (!onAddPageTemplate) return null

    const sourceTemplate = pageTemplates.find(t => t.label === sourceLabel)

    // Generate unique copy name
    const allNames = [...pageTemplates.map(t => t.label), ...addedNames]
    let copyName = `${sourceLabel} (kopie)`
    let counter = 2
    while (allNames.includes(copyName)) {
      copyName = `${sourceLabel} (kopie ${counter})`
      counter++
    }

    // Deep copy elements with new IDs
    const copiedElements = sourceTemplate?.elements
      ? JSON.parse(JSON.stringify(sourceTemplate.elements)).map((el: any) => ({
          ...el,
          id: `el_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        }))
      : []

    const newTemplate: NodeTemplate = {
      id: `template_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      label: copyName,
      type: 'page',
      description: sourceTemplate?.description,
      url: sourceTemplate?.url,
      screenshot: sourceTemplate?.screenshot,
      pageNotes: sourceTemplate?.pageNotes,
      elements: copiedElements,
      createdAt: new Date()
    }

    onAddPageTemplate(newTemplate)

    return {
      label: copyName,
      hasElements: copiedElements.length > 0,
      elementCount: copiedElements.length,
    }
  }

  const duplicateSelectedNodes = () => {
    const selected = nodes.filter(n => selectedNodes.includes(n.id))
    if (selected.length === 0) {
      alert('Selecteer eerst nodes om te dupliceren')
      return
    }

    const addedTemplateNames: string[] = []

    const newNodes = selected.map(node => {
      const newId = getNodeId()
      let newData = { ...node.data }

      // For page nodes: deep copy the template and create a new one in the library
      if (node.data.type === 'page') {
        const result = duplicatePageTemplate(node.data.label, addedTemplateNames)
        if (result) {
          addedTemplateNames.push(result.label)
          newData = {
            ...newData,
            label: result.label,
            hasElements: result.hasElements,
            elementCount: result.elementCount,
          }
        }
      }

      return {
        ...node,
        id: newId,
        position: {
          x: node.position.x + 50,
          y: node.position.y + 50,
        },
        selected: false,
        data: newData,
      }
    })
    setNodes((nds) => [...nds, ...newNodes])
  }

  const deleteSelected = () => {
    if (selectedNodes.length === 0) {
      alert('Selecteer eerst nodes om te verwijderen')
      return
    }
    // Delete selected nodes
    setNodes((nds) => nds.filter((n: Node) => !selectedNodes.includes(n.id)))
    // Delete edges connected to deleted nodes
    setEdges((eds) => eds.filter((e: Edge) =>
      !selectedNodes.includes(e.source) && !selectedNodes.includes(e.target)
    ))
    setSelectedNodes([])
  }

  const alignNodes = (direction: 'horizontal' | 'vertical' | 'grid') => {
    if (selectedNodes.length < 2) {
      alert('Selecteer minimaal 2 nodes om uit te lijnen')
      return
    }

    setNodes((nds) => {
      const nodesToAlign = nds.filter(n => selectedNodes.includes(n.id))
      const spacing = 150

      if (direction === 'horizontal') {
        const baseY = nodesToAlign[0].position.y
        return nds.map(node => {
          const index = selectedNodes.indexOf(node.id)
          if (index !== -1) {
            return { ...node, position: { x: index * spacing, y: baseY } }
          }
          return node
        })
      } else if (direction === 'vertical') {
        const baseX = nodesToAlign[0].position.x
        return nds.map(node => {
          const index = selectedNodes.indexOf(node.id)
          if (index !== -1) {
            return { ...node, position: { x: baseX, y: index * spacing } }
          }
          return node
        })
      } else if (direction === 'grid') {
        const cols = Math.ceil(Math.sqrt(selectedNodes.length))
        return nds.map(node => {
          const index = selectedNodes.indexOf(node.id)
          if (index !== -1) {
            const row = Math.floor(index / cols)
            const col = index % cols
            return { ...node, position: { x: col * spacing, y: row * spacing } }
          }
          return node
        })
      }
      return nds
    })
  }

  const autoArrangeNodes = () => {
    setNodes((nds) => {
      if (nds.length === 0) return nds

      const layoutNodes = nds.map(n => ({ id: n.id, type: n.data.type }))
      const layoutEdges = edges.map(e => ({ source: e.source, target: e.target }))
      const positions = layoutGraph(layoutNodes, layoutEdges)

      return nds.map(node => {
        const pos = positions.get(node.id)
        if (pos) {
          return { ...node, position: pos }
        }
        return node
      })
    })
  }

  const handleExcelImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const result = await parseExcelToSteps(file)
      
      if (result.steps.length === 0) {
        alert('Geen geldige gegevens gevonden in Excel bestand')
        return
      }

      // Calculate tree layout positions
      const layoutNodes = result.steps.map(s => ({ id: s.id, type: s.type }))
      const layoutEdges = result.edges.map(e => ({ source: e.source, target: e.target }))
      const layoutPositions = layoutGraph(layoutNodes, layoutEdges)

      // Convert steps to nodes with tree layout
      const newNodes: Node[] = result.steps.map((step, index) => ({
        id: step.id,
        type: 'testStep',
        position: layoutPositions.get(step.id) || {
          x: 100 + (index % 5) * 200,
          y: 100 + Math.floor(index / 5) * 200
        },
        data: {
          label: step.label,
          type: step.type,
          endpointType: step.endpointType,
          flowReference: step.flowReference,
          availableFlows: step.type === 'subflow' ? availableFlows : undefined,
          onDelete: (id: string) => setNodes((nds: Node[]) => nds.filter((n: Node) => n.id !== id)),
          onLabelChange: (id: string, newLabel: string) => {
            handleLabelChange(id, newLabel)
          },
          onEndpointChange: (id: string, endpointType: 'success' | 'failure' | 'exit' | null) => {
            setNodes((nds: Node[]) =>
              nds.map((node: Node) =>
                node.id === id
                  ? { ...node, data: { ...node.data, endpointType } }
                  : node
              )
            )
          },
          onFlowReferenceChange: (id: string, flowId: string) => {
            setNodes((nds: Node[]) =>
              nds.map((node: Node) =>
                node.id === id
                  ? { ...node, data: { ...node.data, flowReference: flowId } }
                  : node
              )
            )
          }
        }
      }))

      // Create page templates for imported page nodes
      if (onAddPageTemplate) {
        const existingLabels = new Set(pageTemplates.map(t => t.label))
        result.steps.forEach(step => {
          if (step.type === 'page' && step.label && !existingLabels.has(step.label)) {
            existingLabels.add(step.label) // prevent duplicates within same import
            onAddPageTemplate({
              id: `imported_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              label: step.label,
              type: 'page',
              createdAt: new Date()
            })
          }
        })
      }

      setNodes((nds) => [...nds, ...newNodes])
      setEdges((eds) => [...eds, ...result.edges])
      setIsEditMode(true) // Zet direct in bewerkmodus na import
      alert(`${result.steps.length} objecten en ${result.edges.length} verbindingen geïmporteerd uit Excel!`)
    } catch (error) {
      alert(`Fout bij importeren: ${error}`)
    } finally {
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
        <ImportExportPanel 
          onImportExcel={handleExcelImport}
          onDownloadTemplate={handleDownloadTemplate}
          fileInputRef={fileInputRef}
        />
        <AddNodePanel
          onAddNode={(type: string, templateId?: string) => addNode(type as any, templateId)}
          isEditMode={isEditMode}
          editingId={editingId}
          availableFlows={availableFlows}
        />
        <PageTemplatePanel
          pageTemplates={pageTemplates}
          selectedPageTemplate={selectedPageTemplate}
          setSelectedPageTemplate={setSelectedPageTemplate}
          addNode={(type: string, templateId?: string) => addNode(type as any, templateId)}
          isEditMode={isEditMode}
          editingId={editingId}
        />
        <div className="sidebar-section">
          <h3>Uitlijnen:</h3>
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
          <div className="flowbuilder-header-actions">
            {/* Hoofdactieknoppen zijn nu verplaatst naar de hoofd-header in App.tsx */}
          </div>
          {editingFlow && (
            <FlowConnections currentFlow={editingFlow} allFlows={availableFlows} />
          )}
          {editingId && !isEditMode && (
            <div className="view-mode-banner">
              👁️ Bekijk modus - Klik op "Bewerken" om wijzigingen te maken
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
          </div>
        </div>
        <div className="flow-canvas" style={{ position: 'relative', flex: 1, background: 'var(--bg-canvas, #fafafa)' }}>
          <ReactFlow
            ref={reactFlowWrapper}
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onInit={setReactFlowInstance}
            onEdgesDelete={onEdgesDelete}
            onEdgeDoubleClick={onEdgeDoubleClick}
            nodeTypes={nodeTypes}
            nodesDraggable={isEditMode}
            nodesConnectable={isEditMode}
            elementsSelectable={isEditMode}
            selectionOnDrag={isEditMode}
            selectionMode={SelectionMode.Partial}
            connectionMode={ConnectionMode.Loose}
            panOnScroll={true}
            zoomOnScroll={false}
            panOnDrag={isEditMode ? false : true}
            panActivationKeyCode="Space"
            fitView
            deleteKeyCode="Delete"
            multiSelectionKeyCode="Control"
          >
            <Background />
            <Controls />
          </ReactFlow>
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
            validationSets={validationSets}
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
              setNodes((nds) => nds.map((node) =>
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
              ));
            }}
            onClose={() => {
              // Alleen modal sluiten, niet de edit/view-modus aanpassen
              setEditingPageElements(null)
            }}
          />
        )}
      </div>
    </div>
  )
}

export default FlowBuilder
