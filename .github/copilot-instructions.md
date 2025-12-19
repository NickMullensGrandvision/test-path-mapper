# Test Path Mapper - AI Coding Instructions

## Project Overview
React + TypeScript visual flow builder for QA test path mapping with PCT (Process Cycle Test) analysis. Dutch UI language; comments typically Dutch.

## Core Architecture

### State Management Pattern
- **Central state in App.tsx**: All flows stored in `testPaths` array (localStorage-backed)
- **TestPath interface**: Core data model with `steps`, `edges`, `connections[]` for flow linking
- **Two flow types**: Regular flows (`isSubFlow: false`) and reusable library flows (`isSubFlow: true`)
- State flows: App.tsx → components via props → back via callbacks (`onSavePath`, `onUpdateConnection`)

### Key Components & Responsibilities

**FlowBuilder** (`src/components/FlowBuilder.tsx`)
- ReactFlow-based visual editor with custom `TestStepNode` components
- Node types: `start`, `page`, `action`, `decision`, `endpoint` (success/failure/exit), `subflow`, `flowTransition`
- Supports Excel import/export via `utils/excelImport.ts` (specific CSV format)
- Edit mode toggled via keyboard shortcuts (Ctrl+E) - check line ~250
- Cross-flow connections managed through `FlowConnections` component

**PCTAnalyzer** (`src/components/PCTAnalyzer.tsx`)
- Analyzes test paths using `utils/pctAnalyzer.ts` graph algorithms
- Identifies all paths start→endpoint, dead-ends (incomplete paths), decision coverage
- Path coverage calculation: `(testedPaths / totalPaths) * 100`
- Generates markdown test case reports

**FlowSequencer** (`src/components/FlowSequencer.tsx`)
- Chains multiple flows for end-to-end test scenarios
- Stores sequences separately from flows (different localStorage key)
- Drag-to-reorder sequence steps

### Critical Data Structures

```typescript
TestPath {
  id, name, description, steps[], edges[], 
  isSubFlow, connections[], createdAt
}

TestStep {
  id, label, type, endpointType?, 
  flowReference?, targetFlowId?,
  position: {x, y}
}

FlowConnection {
  sourceFlowId, sourceNodeId, 
  targetFlowId, targetNodeId
}
```

## Excel Import/Export Format
Columns: `Omschrijving`, `Type`, `Eindpunt Type`, `Beschrijving`, `Volgende Stap`
- **Type** values: "Start", "Pagina" (→page), "Actie" (→action), "Beslissing" (→decision), "Eindpunt" (→endpoint)
- **Volgende Stap**: Comma-separated labels for next steps
- See `shopping_flow.csv` for example structure

## Development Commands
```bash
npm run dev      # Vite dev server (default: localhost:5173)
npm run build    # TypeScript compile + Vite build
npm run lint     # ESLint check
```

## UI/UX Patterns

### Dutch Labels Convention
- Components display Dutch: "Pagina" not "Page", "Actie" not "Action"
- Keep `type` values English in code, translate for display
- Alert messages use Dutch: `alert('Geef een naam aan de flow!')`

### ReactFlow Node Handles
All nodes (except start) have 3 input handles: top, left, right
All non-endpoint nodes have 3 output handles: bottom, left, right
- Handle IDs: `target-top`, `source-bottom`, etc.
- Enables flexible connection angles

### Edit Mode Behavior
Double-click node labels to edit inline (see `TestStepNode.tsx` line ~90)
Flow-level edit mode controlled by `isEditMode` state in FlowBuilder

## Common Tasks

### Adding New Node Type
1. Update `TestStep['type']` union in `App.tsx`
2. Add icon mapping in `TestStepNode.tsx` `getIcon()`
3. Update CSS with `.type-{newType}` class
4. Handle in PCT analysis graph traversal if needed

### Modifying PCT Analysis
Logic in `utils/pctAnalyzer.ts`:
- `findAllPaths()`: DFS algorithm, line ~200+
- `findIncompletePaths()`: Detects dead-ends
- Decision coverage checks both true/false branches tested

### Storage Keys
- `testPaths` - Main flows array
- `testSequences` - Flow sequence chains
- Clear with: `localStorage.clear()` + refresh

## Integration Points
- **ReactFlow**: Custom node types via `nodeTypes` object
- **xlsx library**: Import/export in `excelImport.ts`
- **LocalStorage**: All persistence, no backend

## Project-Specific Quirks
- Node IDs use timestamp + random: `node_${Date.now()}_${Math.random()...}`
- Flow connections stored IN flows, not separately
- PCT analysis prefixes incomplete paths with "⚠️ ONVOLLEDIG:"
- Demo flow auto-created if localStorage empty (App.tsx line ~50)
