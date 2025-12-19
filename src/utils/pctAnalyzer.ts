import { TestPath, TestStep } from '../App'

export interface TestPath_PCT {
  id: string
  steps: string[] // Array of step IDs
  description: string
  isTested: boolean
}

export interface DecisionCoverage {
  decisionId: string
  decisionLabel: string
  truePath: boolean // Is true branch tested?
  falsePath: boolean // Is false branch tested?
}

export interface PCTAnalysis {
  allPaths: TestPath_PCT[]
  decisionCoverage: DecisionCoverage[]
  pathCoverage: number // Percentage
  decisionCoveragePercentage: number
  loops: Array<{ nodeId: string; label: string }>
}

export function analyzePCT(testPath: TestPath): PCTAnalysis {
  const { steps, edges = [] } = testPath
  
  console.log('PCT Analysis - Steps:', steps.length, 'Edges:', edges.length)
  console.log('Edges:', edges)
  
  // Build adjacency list
  const graph = new Map<string, string[]>()
  steps.forEach(step => graph.set(step.id, []))
  
  edges.forEach(edge => {
    const targets = graph.get(edge.source) || []
    targets.push(edge.target)
    graph.set(edge.source, targets)
  })
  
  console.log('Graph built:', Array.from(graph.entries()))
  
  // Find all paths from start to endpoints
  const startNodes = steps.filter(s => s.type === 'start')
  const endpointNodes = steps.filter(s => s.type === 'endpoint')
  
  console.log('Start nodes:', startNodes.length, 'Endpoint nodes:', endpointNodes.length)
  console.log('Start node IDs:', startNodes.map(n => ({ id: n.id, label: n.label })))
  console.log('Endpoint node IDs:', endpointNodes.map(n => ({ id: n.id, label: n.label })))
  
  const allPaths: TestPath_PCT[] = []
  let pathCounter = 1
  
  startNodes.forEach(startNode => {
    endpointNodes.forEach(endNode => {
      console.log(`Finding paths from ${startNode.label} (${startNode.id}) to ${endNode.label} (${endNode.id})`)
      const paths = findAllPaths(startNode.id, endNode.id, graph, steps)
      console.log(`Found ${paths.length} paths`)
      paths.forEach(path => {
        // Check for duplicate paths
        const pathKey = path.join('->')
        const isDuplicate = allPaths.some(p => p.steps.join('->') === pathKey)
        
        if (!isDuplicate) {
          allPaths.push({
            id: `path_${pathCounter++}`,
            steps: path,
            description: generatePathDescription(path, steps),
            isTested: false
          })
        }
      })
    })
    
    // ALSO find incomplete paths (paths that end in dead-ends)
    console.log('Finding incomplete paths from', startNode.label)
    const incompletePaths = findIncompletePaths(startNode.id, graph, steps, endpointNodes)
    console.log(`Found ${incompletePaths.length} incomplete paths`)
    incompletePaths.forEach(path => {
      const pathKey = path.join('->')
      const isDuplicate = allPaths.some(p => p.steps.join('->') === pathKey)
      
      if (!isDuplicate) {
        allPaths.push({
          id: `path_${pathCounter++}`,
          steps: path,
          description: '⚠️ ONVOLLEDIG: ' + generatePathDescription(path, steps) + ' [DOOD PAD]',
          isTested: false
        })
      }
    })
  })
  
  // Analyze decision coverage
  const decisionNodes = steps.filter(s => s.type === 'decision')
  const decisionCoverage: DecisionCoverage[] = decisionNodes.map(decision => {
    const outgoingEdges = edges.filter(e => e.source === decision.id)
    return {
      decisionId: decision.id,
      decisionLabel: decision.label,
      truePath: outgoingEdges.length > 0,
      falsePath: outgoingEdges.length > 1
    }
  })
  
  // Detect loops
  const loops = detectLoops(graph, steps)
  
  // Calculate coverage
  const testedPaths = allPaths.filter(p => p.isTested).length
  const pathCoverage = allPaths.length > 0 ? (testedPaths / allPaths.length) * 100 : 0
  
  const fullyTestedDecisions = decisionCoverage.filter(d => d.truePath && d.falsePath).length
  const decisionCoveragePercentage = decisionCoverage.length > 0 
    ? (fullyTestedDecisions / decisionCoverage.length) * 100 
    : 100
  
  return {
    allPaths,
    decisionCoverage,
    pathCoverage,
    decisionCoveragePercentage,
    loops
  }
}

function findAllPaths(
  start: string,
  end: string,
  graph: Map<string, string[]>,
  steps: TestStep[],
  visited: Set<string> = new Set(),
  currentPath: string[] = []
): string[][] {
  // Prevent infinite loops - max depth
  if (currentPath.length > 50) return []
  
  visited.add(start)
  currentPath.push(start)
  
  if (start === end) {
    return [[...currentPath]]
  }
  
  const paths: string[][] = []
  const neighbors = graph.get(start) || []
  
  for (const neighbor of neighbors) {
    if (!visited.has(neighbor)) {
      const subPaths = findAllPaths(neighbor, end, graph, steps, new Set(visited), [...currentPath])
      paths.push(...subPaths)
    }
  }
  
  return paths
}

function findIncompletePaths(
  start: string,
  graph: Map<string, string[]>,
  steps: TestStep[],
  endpointNodes: TestStep[],
  visited: Set<string> = new Set(),
  currentPath: string[] = [],
  allPaths: string[][] = []
): string[][] {
  if (currentPath.length > 50) return allPaths
  
  visited.add(start)
  currentPath.push(start)
  
  const neighbors = graph.get(start) || []
  
  // If no neighbors and not an endpoint, this is a dead-end
  if (neighbors.length === 0 && !endpointNodes.find(ep => ep.id === start)) {
    allPaths.push([...currentPath])
  }
  
  for (const neighbor of neighbors) {
    if (!visited.has(neighbor)) {
      findIncompletePaths(neighbor, graph, steps, endpointNodes, new Set(visited), [...currentPath], allPaths)
    }
  }
  
  return allPaths
}

function generatePathDescription(path: string[], steps: TestStep[]): string {
  // Show complete path with all steps
  const allLabels = path.map(id => {
    const step = steps.find(s => s.id === id)
    return step ? step.label : id
  })
  
  // Always show full path for clarity
  return allLabels.join(' → ')
}

function detectLoops(graph: Map<string, string[]>, steps: TestStep[]): Array<{ nodeId: string; label: string }> {
  const loops: Array<{ nodeId: string; label: string }> = []
  const visited = new Set<string>()
  const recursionStack = new Set<string>()
  
  function dfs(nodeId: string): boolean {
    visited.add(nodeId)
    recursionStack.add(nodeId)
    
    const neighbors = graph.get(nodeId) || []
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        if (dfs(neighbor)) return true
      } else if (recursionStack.has(neighbor)) {
        // Found a loop
        const step = steps.find(s => s.id === neighbor)
        if (step && !loops.find(l => l.nodeId === neighbor)) {
          loops.push({ nodeId: neighbor, label: step.label })
        }
        return true
      }
    }
    
    recursionStack.delete(nodeId)
    return false
  }
  
  graph.forEach((_, nodeId) => {
    if (!visited.has(nodeId)) {
      dfs(nodeId)
    }
  })
  
  return loops
}

export function generateTestCases(analysis: PCTAnalysis, testPath: TestPath): string {
  let output = `# PCT Test Cases voor: ${testPath.name}\n\n`
  
  output += `## Samenvatting\n`
  output += `- Totaal aantal paden: ${analysis.allPaths.length}\n`
  output += `- Path Coverage: ${analysis.pathCoverage.toFixed(1)}%\n`
  output += `- Decision Coverage: ${analysis.decisionCoveragePercentage.toFixed(1)}%\n`
  output += `- Gedetecteerde loops: ${analysis.loops.length}\n\n`
  
  output += `## Te testen paden\n\n`
  analysis.allPaths.forEach((path, index) => {
    output += `### Test Case ${index + 1}: ${path.description}\n`
    output += `**Pad ID:** ${path.id}\n`
    output += `**Stappen:** ${path.steps.length}\n`
    output += `**Status:** ${path.isTested ? '✅ Getest' : '❌ Nog te testen'}\n\n`
    
    const stepDetails = path.steps.map(stepId => {
      const step = testPath.steps.find(s => s.id === stepId)
      return step ? `- ${step.label} (${step.type})` : `- Unknown step`
    }).join('\n')
    
    output += `${stepDetails}\n\n`
  })
  
  output += `## Decision Coverage\n\n`
  analysis.decisionCoverage.forEach(decision => {
    const status = decision.truePath && decision.falsePath ? '✅' : '⚠️'
    output += `${status} **${decision.decisionLabel}**\n`
    output += `  - True path: ${decision.truePath ? '✅' : '❌'}\n`
    output += `  - False path: ${decision.falsePath ? '✅' : '❌'}\n\n`
  })
  
  if (analysis.loops.length > 0) {
    output += `## Gedetecteerde Loops\n\n`
    analysis.loops.forEach(loop => {
      output += `- ${loop.label} (ID: ${loop.nodeId})\n`
    })
    output += `\n⚠️ **Let op:** Test loops met 0x, 1x en 2+ iteraties\n\n`
  }
  
  return output
}
