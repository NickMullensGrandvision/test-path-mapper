/**
 * Spine-based graph layout algorithm.
 * Positions nodes in a hierarchical tree structure from top to bottom.
 * The primary path (largest subtree) stays centered on a vertical spine.
 * Secondary branches spread evenly to the sides for balance.
 */

interface LayoutNode {
  id: string
  type?: string
}

interface LayoutEdge {
  source: string
  target: string
}

interface Position {
  x: number
  y: number
}

const HORIZONTAL_SPACING = 40
const VERTICAL_SPACING = 300
const NODE_WIDTH = 160

export function layoutGraph(
  nodes: LayoutNode[],
  edges: LayoutEdge[]
): Map<string, Position> {
  const positions = new Map<string, Position>()
  if (nodes.length === 0) return positions

  // Build adjacency lists
  const children = new Map<string, string[]>()
  const parents = new Map<string, string[]>()
  const nodeIds = new Set(nodes.map(n => n.id))

  nodes.forEach(n => {
    children.set(n.id, [])
    parents.set(n.id, [])
  })

  edges.forEach(e => {
    if (nodeIds.has(e.source) && nodeIds.has(e.target)) {
      children.get(e.source)!.push(e.target)
      parents.get(e.target)!.push(e.source)
    }
  })

  // Find root nodes: start-type nodes first, then nodes with no incoming edges
  let roots = nodes.filter(n => n.type === 'start').map(n => n.id)
  if (roots.length === 0) {
    roots = nodes.filter(n => parents.get(n.id)!.length === 0).map(n => n.id)
  }
  if (roots.length === 0) {
    roots = [nodes[0].id]
  }

  // BFS to assign levels
  const level = new Map<string, number>()
  const visited = new Set<string>()
  const queue: { id: string; lvl: number }[] = []

  roots.forEach(id => {
    level.set(id, 0)
    visited.add(id)
    queue.push({ id, lvl: 0 })
  })

  while (queue.length > 0) {
    const { id, lvl } = queue.shift()!
    const childIds = children.get(id) || []

    childIds.forEach(childId => {
      if (!visited.has(childId)) {
        visited.add(childId)
        level.set(childId, lvl + 1)
        queue.push({ id: childId, lvl: lvl + 1 })
      }
    })
  }

  // Add unvisited nodes at the end
  nodes.forEach(n => {
    if (!visited.has(n.id)) {
      const maxLevel = Math.max(...Array.from(level.values()), -1)
      level.set(n.id, maxLevel + 1)
      visited.add(n.id)
    }
  })

  // Group nodes by level
  const levels = new Map<number, string[]>()
  level.forEach((lvl, id) => {
    if (!levels.has(lvl)) levels.set(lvl, [])
    levels.get(lvl)!.push(id)
  })

  // Build tree structure: assign each node to exactly one parent
  const treeChildren = new Map<string, string[]>()
  nodes.forEach(n => treeChildren.set(n.id, []))

  const assigned = new Set<string>()
  const sortedLevels = Array.from(levels.keys()).sort((a, b) => a - b)

  sortedLevels.forEach(lvl => {
    const nodesAtLevel = levels.get(lvl)!
    nodesAtLevel.forEach(nodeId => {
      if (lvl === 0) {
        assigned.add(nodeId)
        return
      }
      const nodeParents = parents.get(nodeId) || []
      const treeParent = nodeParents.find(p => level.get(p)! < lvl && assigned.has(p))
      if (treeParent && !assigned.has(nodeId)) {
        treeChildren.get(treeParent)!.push(nodeId)
        assigned.add(nodeId)
      } else if (!assigned.has(nodeId)) {
        const anyParent = nodeParents.find(p => level.get(p)! < lvl)
        if (anyParent) {
          treeChildren.get(anyParent)!.push(nodeId)
        }
        assigned.add(nodeId)
      }
    })
  })

  // Add orphan nodes (no tree parent and not a root) as additional roots
  const nodesWithTreeParent = new Set<string>()
  treeChildren.forEach(kids => kids.forEach(kid => nodesWithTreeParent.add(kid)))
  const rootSet = new Set(roots)
  nodes.forEach(n => {
    if (!nodesWithTreeParent.has(n.id) && !rootSet.has(n.id)) {
      roots.push(n.id)
      rootSet.add(n.id)
    }
  })

  // Count descendants to determine primary child (most descendants = main path)
  const descendantCount = new Map<string, number>()

  function countDescendants(nodeId: string): number {
    const kids = treeChildren.get(nodeId) || []
    if (kids.length === 0) {
      descendantCount.set(nodeId, 0)
      return 0
    }
    const count = kids.reduce((sum, kid) => sum + 1 + countDescendants(kid), 0)
    descendantCount.set(nodeId, count)
    return count
  }

  roots.forEach(r => countDescendants(r))

  // Sort children: primary (most descendants) first
  treeChildren.forEach((kids) => {
    if (kids.length > 1) {
      kids.sort((a, b) => descendantCount.get(b)! - descendantCount.get(a)!)
    }
  })

  // Track which side each secondary child is placed on
  const childSide = new Map<string, 'left' | 'right'>()

  // Calculate left and right extents from each node's center
  const leftExt = new Map<string, number>()
  const rightExt = new Map<string, number>()

  function calcExtents(nodeId: string) {
    const kids = treeChildren.get(nodeId) || []
    if (kids.length === 0) {
      leftExt.set(nodeId, NODE_WIDTH / 2)
      rightExt.set(nodeId, NODE_WIDTH / 2)
      return
    }

    kids.forEach(kid => calcExtents(kid))

    if (kids.length === 1) {
      // Single child directly below - inherit its extents
      leftExt.set(nodeId, Math.max(NODE_WIDTH / 2, leftExt.get(kids[0])!))
      rightExt.set(nodeId, Math.max(NODE_WIDTH / 2, rightExt.get(kids[0])!))
      return
    }

    // Primary child (kids[0]) stays centered below parent
    let myLeft = Math.max(NODE_WIDTH / 2, leftExt.get(kids[0])!)
    let myRight = Math.max(NODE_WIDTH / 2, rightExt.get(kids[0])!)

    // Place secondary children on the side with less extent (for balance)
    for (let i = 1; i < kids.length; i++) {
      const kidL = leftExt.get(kids[i])!
      const kidR = rightExt.get(kids[i])!

      if (myRight <= myLeft) {
        childSide.set(kids[i], 'right')
        myRight = myRight + HORIZONTAL_SPACING + kidL + kidR
      } else {
        childSide.set(kids[i], 'left')
        myLeft = myLeft + HORIZONTAL_SPACING + kidL + kidR
      }
    }

    leftExt.set(nodeId, myLeft)
    rightExt.set(nodeId, myRight)
  }

  roots.forEach(r => calcExtents(r))

  // Position nodes top-down
  function positionSubtree(nodeId: string, centerX: number, y: number) {
    positions.set(nodeId, { x: centerX - NODE_WIDTH / 2, y })

    const kids = treeChildren.get(nodeId) || []
    if (kids.length === 0) return

    const childY = y + VERTICAL_SPACING

    if (kids.length === 1) {
      // Single child directly below on same center line
      positionSubtree(kids[0], centerX, childY)
      return
    }

    // Primary child at same centerX (stays on the spine)
    positionSubtree(kids[0], centerX, childY)

    // Position secondary children on their assigned sides
    let currentRight = Math.max(NODE_WIDTH / 2, rightExt.get(kids[0])!)
    let currentLeft = Math.max(NODE_WIDTH / 2, leftExt.get(kids[0])!)

    for (let i = 1; i < kids.length; i++) {
      const kidL = leftExt.get(kids[i])!
      const kidR = rightExt.get(kids[i])!
      const side = childSide.get(kids[i])

      if (side === 'right') {
        const kidCenterX = centerX + currentRight + HORIZONTAL_SPACING + kidL
        positionSubtree(kids[i], kidCenterX, childY)
        currentRight = (kidCenterX - centerX) + kidR
      } else {
        const kidCenterX = centerX - currentLeft - HORIZONTAL_SPACING - kidR
        positionSubtree(kids[i], kidCenterX, childY)
        currentLeft = (centerX - kidCenterX) + kidL
      }
    }
  }

  // Position root trees
  if (roots.length === 1) {
    positionSubtree(roots[0], leftExt.get(roots[0])! + 100, 100)
  } else {
    let currentX = 100
    roots.forEach(rootId => {
      const centerX = currentX + leftExt.get(rootId)!
      positionSubtree(rootId, centerX, 100)
      currentX = centerX + rightExt.get(rootId)! + HORIZONTAL_SPACING * 2
    })
  }

  // Shift all positions so minimum x is at least 100
  let minX = Infinity
  positions.forEach(pos => { if (pos.x < minX) minX = pos.x })
  if (minX < 100) {
    const offset = 100 - minX
    positions.forEach(pos => { pos.x += offset })
  }

  return positions
}
