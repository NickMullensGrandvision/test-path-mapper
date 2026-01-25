# Test Path Mapper - AI Coding Instructions

## Project Overview
React + TypeScript visual flow builder for QA test path mapping with PCT (Process Cycle Test) analysis. Dutch UI language.

## Architecture

### State Flow
Central state in [App.tsx](src/App.tsx): `testPaths[]` (flows), `testSequences[]`, `nodeTemplates[]` — all localStorage-backed.
- Props flow down to components, callbacks (`onSavePath`, `onUpdateConnection`) flow up
- Two flow types: Regular flows and reusable library flows (`isSubFlow: true`)

### Core Data Types (App.tsx lines 11-39)
```typescript
TestStep.type: 'start' | 'page' | 'action' | 'decision' | 'endpoint' | 'subflow' | 'flowTransition'
TestStep.endpointType?: 'success' | 'failure' | 'exit'  // Only for endpoint nodes
```

### Key Components
| Component | Purpose |
|-----------|---------|
| [FlowBuilder](src/components/FlowBuilder.tsx) | ReactFlow visual editor, Excel import/export |
| [TestStepNode](src/components/TestStepNode.tsx) | Custom node rendering, icons, inline editing |
| [PCTAnalyzer](src/components/PCTAnalyzer.tsx) | Path coverage analysis using DFS algorithms |
| [FlowSequencer](src/components/FlowSequencer.tsx) | Chain flows for E2E scenarios |
| [NodeLibrary](src/components/NodeLibrary.tsx) | Reusable page templates with elements |

## Development
```bash
npm run dev      # Vite dev server :5173
npm run build    # tsc && vite build
npm run lint     # ESLint
```

## Critical Conventions

### Dutch UI, English Code
- Display Dutch labels: "Pagina", "Actie", "Beslissing", "Eindpunt"
- Keep `type` values English internally
- User messages in Dutch: `alert('Geef een naam aan de flow!')`

### Node Handle System (TestStepNode.tsx lines 77-95)
- Input handles: `target-top`, `target-left`, `target-right` (all except start)
- Output handles: `source-bottom`, `source-left`, `source-right` (all except endpoint)

### ID Generation Pattern
```typescript
const getNodeId = () => `node_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
```

## Excel Import Format
Columns: `Omschrijving`, `Type`, `Eindpunt Type`, `Beschrijving`, `Volgende Stap`
- Type mapping in [excelImport.ts](src/utils/excelImport.ts) `normalizeType()`: "Pagina"→page, "Actie"→action
- `Volgende Stap`: Comma-separated target step labels for edges

## Adding New Node Type
1. Add to `TestStep['type']` union in [App.tsx](src/App.tsx#L31)
2. Add icon in `getIcon()` in [TestStepNode.tsx](src/components/TestStepNode.tsx#L34-L50)
3. Add CSS `.type-{newType}` in [TestStepNode.css](src/components/TestStepNode.css)
4. Update `normalizeType()` in [excelImport.ts](src/utils/excelImport.ts) for Excel support

## Cross-Flow Connections
Flows can link to each other via `FlowConnection` objects stored in `TestPath.connections[]`:
```typescript
FlowConnection { sourceFlowId, sourceNodeId, targetFlowId, targetNodeId? }
```
- Created when navigating from `subflow`/`flowTransition` node to target flow
- `targetNodeId` is optional — set when user selects entry point in target flow
- Managed via `navigateToFlow()` and `updateFlowConnection()` in [App.tsx](src/App.tsx#L215-L260)

## Page Element Management
[PageElementEditor](src/components/PageElementEditor.tsx) adds testable elements to page templates:
```typescript
PageElement { name, type, selector, action, testValue, requirementType, errorScenarios[] }
```
- Element types: `input`, `checkbox`, `dropdown`, `button`, `link`, `datepicker`, `upload`, etc.
- Actions: `click`, `type`, `select`, `check`, `hover`, `upload`
- Access via right-click on page node → "Elementen beheren"
- Templates stored in `nodeTemplates[]`, auto-imported from existing page nodes

## PCT Analysis ([pctAnalyzer.ts](src/utils/pctAnalyzer.ts))
- `findAllPaths()`: DFS from start→endpoints, max depth 50
- `findIncompletePaths()`: Detects dead-ends (no outgoing edges, not endpoint)
- Dead-end paths prefixed with "⚠️ ONVOLLEDIG:" in descriptions

## LocalStorage Keys
- `testPaths` — Flow definitions
- `testSequences` — Flow chains
- `nodeTemplates` — Reusable page templates

## Onboarding / Demo Data
When `localStorage.getItem('testPaths')` returns null, [App.tsx](src/App.tsx#L44-L90) creates a demo flow with start→page→action→endpoint chain. Clear all data via the 🗑️ button in header or `localStorage.clear()`.
