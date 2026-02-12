# Implementation Plan — Test Path Mapper → Test Model Platform

Dit plan beschrijft de stapsgewijze ombouw van de huidige React-app naar een schaalbare test-modellering en testplan-tool. Elke fase is onafhankelijk deploybaar en testbaar.

---

## Huidige staat

- React 18 + TypeScript + ReactFlow + Zustand (ongebruikt) + xlsx
- Alle state in App.tsx, doorgegeven via props
- Data in localStorage (JSON)
- Kernconcepten bestaan al: TestPath (flow), NodeTemplate (page), PageElement (element)
- Geen Variant-concept, geen Testplan-object, geen selectie-mechanisme
- Types verspreid over component-bestanden
- Nederlandse + Engelse mix in UI en code

---

## Doelarchitectuur (4 lagen)

```
┌──────────────────────────────┐
│ UI Layer                     │
│ (Components, ReactFlow)      │
└──────────────┬───────────────┘
               │
┌──────────────▼───────────────┐
│ Domain Model Layer           │
│ (Flow, Page, Element,        │
│  Variant, TestPlan)          │
└──────────────┬───────────────┘
               │
┌──────────────▼───────────────┐
│ Testplan Engine              │
│ (Selectie + Resolutie +      │
│  Generatie)                  │
└──────────────┬───────────────┘
               │
┌──────────────▼───────────────┐
│ Export Layer                  │
│ (Markdown, JSON, Excel)      │
└──────────────────────────────┘
```

---

## Fase 1: Domain Model extraheren en opschonen

### Doel
Alle types op één plek, consistente naamgeving, klaar voor uitbreiding.

### Taken

#### 1.1 Maak `src/types/domain.ts` aan met alle kerntypen

Extraheer en hernoem de bestaande types. Gebruik deze definities als bron van waarheid:

```typescript
// === IDENTIFIERS ===

export type FlowId = string
export type PageId = string
export type ElementId = string
export type VariantId = string
export type TestPlanId = string
export type GroupId = string
export type SequenceId = string

// === FLOW (was: TestPath) ===

export interface Flow {
  id: FlowId
  name: string
  description?: string
  groupId?: GroupId
  isSubFlow?: boolean
  steps: FlowStep[]
  edges: FlowEdge[]
  createdAt: string   // ISO date string
  updatedAt: string
}

export interface FlowStep {
  id: string
  label: string
  type: FlowStepType
  pageId?: PageId           // referentie naar Page in library (als type === 'page')
  endpointType?: 'success' | 'failure' | 'exit'
  flowReference?: FlowId    // voor subflow-nodes
  expectedResult?: string
  status?: 'pending' | 'passed' | 'failed'
  position?: { x: number; y: number }
  tags?: string[]
}

export type FlowStepType =
  | 'start'
  | 'page'
  | 'action'
  | 'decision'
  | 'endpoint'
  | 'subflow'
  | 'entryPoint'
  | 'systemAction'
  | 'externalService'
  | 'eventAsync'
  | 'error'

export interface FlowEdge {
  source: string
  target: string
  sourceHandle?: string
  targetHandle?: string
  label?: string
}

// === PAGE (was: NodeTemplate) ===

export interface Page {
  id: PageId
  name: string
  type: PageType
  description?: string
  url?: string
  screenshot?: string
  pageNotes?: string
  elements: Element[]
  createdAt: string
  updatedAt: string
}

export type PageType = 'ui' | 'api' | 'system' | 'manual'

// === ELEMENT (was: PageElement) ===

export interface Element {
  id: ElementId
  name: string
  type: ElementType
  selector?: string
  xpath?: string
  action?: ElementAction
  testValue?: string
  testValues?: string[]
  placeholder?: string
  options?: string[]          // voor dropdown/radio
  validation?: ValidationConfig
  requirementType?: 'required' | 'conditional' | 'optional'
  conditionalScenarios?: ConditionalScenario[]
  errorScenarios?: ErrorScenario[]
  successScenarios?: SuccessScenario[]
  notes?: string
  // Conditionele zichtbaarheid
  requiredWhen?: ConditionExpr[]
  visibleWhen?: ConditionExpr[]
  enabledWhen?: ConditionExpr[]
  validationSetId?: string
}

export type ElementType =
  | 'input' | 'checkbox' | 'radio' | 'dropdown' | 'upload'
  | 'button' | 'link' | 'textarea' | 'datepicker' | 'search'
  | 'slider' | 'toggle' | 'label'

export type ElementAction =
  | 'click' | 'type' | 'select' | 'check' | 'uncheck'
  | 'hover' | 'upload' | 'read'

export interface ValidationConfig {
  required?: boolean
  pattern?: string
  minLength?: number
  maxLength?: number
  min?: number
  max?: number
}

export interface ConditionExpr {
  field: string
  operator: 'equals' | 'notEquals' | 'contains' | 'isEmpty' | 'isNotEmpty'
  value?: string
}

// === SCENARIOS ===

export interface ConditionalScenario {
  id: string
  condition: string
  reason: string
}

export interface ErrorScenario {
  id: string
  condition: string
  message: string
  errorCode?: string
  type?: 'process' | 'field'
}

export interface SuccessScenario {
  id: string
  condition: string
  result: string
  type?: 'outcome' | 'field'
}

// === VALIDATION SETS ===

export interface ValidationSet {
  id: string
  name: string
  rules: ValidationRule[]
}

export interface ValidationRule {
  id: string
  type: 'required' | 'minLength' | 'maxLength' | 'pattern' | 'min' | 'max' | 'custom'
  value?: string | number
  errorCode?: string
  message?: string
}

// === VARIANT (NIEUW) ===

export interface Variant {
  id: VariantId
  name: string              // bijv. "Producttype: Hypotheek"
  type: string              // bijv. "producttype", "rol", "kanaal", "omgeving"
  value: string             // bijv. "Hypotheek", "Admin", "Mobiel"
  description?: string
  color?: string
}

export interface VariantImpact {
  id: string
  variantId: VariantId
  flowId: FlowId
  pageId?: PageId           // null = flow-level impact
  elementId?: ElementId     // null = page-level impact
  effect: VariantEffect
  description: string       // menselijk leesbare uitleg
}

export type VariantEffect =
  | 'skip'                  // deze page/element wordt overgeslagen
  | 'add'                   // deze page/element wordt toegevoegd
  | 'modify'                // gedrag/waarde verandert (zie description)
  | 'replace'               // vervangen door alternatief

// === GROUPS ===

export interface FlowGroup {
  id: GroupId
  name: string
  color?: string
  createdAt: string
}

// === SEQUENCES ===

export interface FlowSequence {
  id: SequenceId
  name: string
  description?: string
  flowIds: FlowId[]
  createdAt: string
}

// === TESTPLAN (NIEUW) ===

export interface TestPlan {
  id: TestPlanId
  name: string
  description?: string
  createdAt: string
  updatedAt: string
  createdBy?: string

  // Selectie (input)
  scope: TestPlanScope

  // Gegenereerd resultaat
  sections: TestPlanSection[]

  // Metadata
  status: 'draft' | 'final' | 'archived'
  version: number
}

export interface TestPlanScope {
  flowIds: FlowId[]
  variantIds: VariantId[]
  includeElements: boolean     // of alleen flow/page niveau
  elementFilter?: {
    types?: ElementType[]      // alleen bepaalde element-types
    requirementTypes?: ('required' | 'conditional' | 'optional')[]
  }
  excludedPageIds?: PageId[]   // expliciet uitgesloten pages
}

export interface TestPlanSection {
  flowId: FlowId
  flowName: string
  activeVariants: Variant[]
  items: TestPlanItem[]
  notes?: string
}

export interface TestPlanItem {
  pageId: PageId
  pageName: string
  pageType: PageType
  skipped: boolean            // door variant overgeslagen
  skipReason?: string
  elements: TestPlanElementItem[]
  variantModifications: string[]  // beschrijvingen van variant-impact
}

export interface TestPlanElementItem {
  elementId: ElementId
  elementName: string
  elementType: ElementType
  action?: ElementAction
  testValue?: string
  requirementType?: 'required' | 'conditional' | 'optional'
  expectedResult?: string
  errorScenarios: ErrorScenario[]
  notes?: string
}
```

#### 1.2 Update alle imports in bestaande componenten

Vervang lokale interface-definities in deze bestanden door imports uit `src/types/domain.ts`:

- `src/App.tsx` — verwijder interfaces TestPath, TestStep, TestPathGroup; import Flow, FlowStep, FlowGroup
- `src/components/FlowBuilder.tsx` — gebruik Flow, FlowStep, FlowEdge, Page, Element
- `src/components/PageElementEditor.tsx` — gebruik Element, ElementType, etc.
- `src/components/NodeLibrary.tsx` — gebruik Page (was NodeTemplate)
- `src/components/PathTracker.tsx` — gebruik Flow, FlowGroup
- `src/components/TestStepNode.tsx` — gebruik FlowStep, FlowStepType
- `src/components/FlowSequencer.tsx` — gebruik FlowSequence
- `src/components/PCTAnalyzer.tsx` — gebruik Flow
- `src/components/MetricsDashboard.tsx` — gebruik Flow
- `src/components/ImportExportPanel.tsx` — gebruik Flow, Page
- `src/components/AddNodePanel.tsx` — gebruik FlowStepType
- `src/components/GroupSelector.tsx` — gebruik FlowGroup

**Belangrijk:** Bij het hernoemen, houd de interne data-structuur gelijk. Alleen type-namen veranderen, niet de runtime property-namen in localStorage. Dat voorkomt dat bestaande opgeslagen data breekt.

#### 1.3 Voeg `updatedAt` toe aan Flow en Page

Bij elke save: `updatedAt = new Date().toISOString()`. Dit is nodig voor toekomstige caching en conflictdetectie.

#### 1.4 Schema-migratie uitbreiden

Update `src/utils/schemaMigration.ts`:
- Voeg migratie toe die `updatedAt` toevoegt aan bestaande flows/pages
- Voeg migratie toe voor `pageId` referentie in FlowStep (als die ontbreekt)
- Verhoog schema versie

### Volgorde
1.1 → 1.2 → 1.3 → 1.4

### Verificatie
- App start zonder fouten
- Alle bestaande flows/pages/elements laden correct
- Geen TypeScript fouten
- Bestaande functionaliteit werkt identiek

---

## Fase 2: Zustand Store implementeren

### Doel
State management centraliseren, weg van props drilling in App.tsx.

### Taken

#### 2.1 Ontwerp de store structuur in `src/store/`

Maak aparte slices:

```
src/store/
├── flowStore.ts        ← Flows CRUD + huidige selectie
├── pageStore.ts        ← Pages library CRUD
├── variantStore.ts     ← Variants + impacts (fase 3)
├── testPlanStore.ts    ← Testplannen (fase 4)
├── uiStore.ts          ← UI state (active tab, editing mode, modals)
└── index.ts            ← Gecombineerde store export
```

#### 2.2 Implementeer `flowStore.ts`

```typescript
interface FlowStore {
  flows: Flow[]
  activeFlowId: FlowId | null

  // CRUD
  addFlow: (flow: Flow) => void
  updateFlow: (id: FlowId, updates: Partial<Flow>) => void
  deleteFlow: (id: FlowId) => void
  duplicateFlow: (id: FlowId) => Flow

  // Selectie
  setActiveFlow: (id: FlowId | null) => void
  getActiveFlow: () => Flow | undefined

  // Queries
  getFlowsByGroup: (groupId: GroupId) => Flow[]
  getFlowsUsingPage: (pageId: PageId) => Flow[]

  // Persistence
  loadFromStorage: () => void
  saveToStorage: () => void
}
```

Gebruik Zustand `persist` middleware voor automatische localStorage sync:
```typescript
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
```

#### 2.3 Implementeer `pageStore.ts`

```typescript
interface PageStore {
  pages: Page[]
  validationSets: ValidationSet[]

  addPage: (page: Page) => void
  updatePage: (id: PageId, updates: Partial<Page>) => void
  deletePage: (id: PageId) => void

  // Element management
  addElement: (pageId: PageId, element: Element) => void
  updateElement: (pageId: PageId, elementId: ElementId, updates: Partial<Element>) => void
  deleteElement: (pageId: PageId, elementId: ElementId) => void

  // Validation sets
  addValidationSet: (set: ValidationSet) => void
  updateValidationSet: (id: string, updates: Partial<ValidationSet>) => void
  deleteValidationSet: (id: string) => void
}
```

#### 2.4 Implementeer `uiStore.ts`

```typescript
interface UIStore {
  activeTab: 'builder' | 'tracker' | 'library' | 'sequencer' | 'pct' | 'metrics' | 'variants' | 'testplans'
  editingMode: boolean

  // Modals
  elementEditorOpen: boolean
  elementEditorPageId: PageId | null

  setActiveTab: (tab: string) => void
  setEditingMode: (mode: boolean) => void
  openElementEditor: (pageId: PageId) => void
  closeElementEditor: () => void
}
```

#### 2.5 Refactor App.tsx

- Verwijder alle useState calls voor flows, pages, groups, sequences, validationSets
- Verwijder alle handler-functies (addTestPath, deleteTestPath, etc.)
- Gebruik stores via hooks: `const { flows, addFlow } = useFlowStore()`
- Verwijder props drilling — componenten lezen direct uit stores
- App.tsx wordt alleen nog: tab-routing + initialisatie

#### 2.6 Refactor componenten

Per component:
- Vervang props door store hooks
- Verwijder callback props (onSavePath, onDeletePath, etc.)
- Houd component-lokale UI state (useState) voor dingen als: expanded states, form inputs, lokale edits

**Volgorde van refactoring:**
1. FlowBuilder.tsx (grootste, meeste props)
2. PathTracker.tsx
3. NodeLibrary.tsx + PageElementEditor.tsx
4. FlowSequencer.tsx
5. PCTAnalyzer.tsx
6. MetricsDashboard.tsx
7. AddNodePanel.tsx, GroupSelector.tsx

### Verificatie
- App.tsx is drastisch kleiner (alleen routing + layout)
- Geen props drilling meer voor data/handlers
- localStorage sync werkt via Zustand persist
- Alle bestaande functionaliteit werkt identiek
- Schema migratie laadt oude data correct in nieuwe stores

---

## Fase 3: Variant-model bouwen

### Doel
Variants als eerste-klas concept: definiëren, koppelen aan flows/pages, en zichtbaar maken.

### Taken

#### 3.1 Implementeer `variantStore.ts`

```typescript
interface VariantStore {
  variants: Variant[]
  impacts: VariantImpact[]

  // Variant CRUD
  addVariant: (variant: Variant) => void
  updateVariant: (id: VariantId, updates: Partial<Variant>) => void
  deleteVariant: (id: VariantId) => void

  // Impact CRUD
  addImpact: (impact: VariantImpact) => void
  updateImpact: (id: string, updates: Partial<VariantImpact>) => void
  deleteImpact: (id: string) => void

  // Queries
  getVariantsByType: (type: string) => Variant[]
  getImpactsForFlow: (flowId: FlowId) => VariantImpact[]
  getImpactsForPage: (pageId: PageId) => VariantImpact[]
  getVariantTypes: () => string[]  // unieke types
}
```

#### 3.2 Bouw `src/components/VariantManager.tsx`

Nieuwe tab in de app voor variant-beheer:

**UI elementen:**
- Lijst van variant-types (linkerkant): producttype, rol, kanaal, omgeving, etc.
- Per type: lijst van waarden (bijv. Producttype → Hypotheek, Verzekering, Lening)
- Toevoegen/bewerken/verwijderen van types en waarden
- Kleur per variant voor visuele herkenning

**Functioneel:**
- CRUD voor variants
- Groepering per type
- Zoeken/filteren

#### 3.3 Bouw `src/components/VariantImpactEditor.tsx`

UI voor het koppelen van variants aan flows/pages:

**Benaderd vanuit de flow:**
- Open een flow → toon welke variants impact hebben
- Klik "Add variant impact" → kies variant → kies effect (skip/add/modify/replace) → kies scope (hele flow, specifieke page)
- Beschrijving invullen: wat verandert er?

**Benaderd vanuit de variant:**
- Open een variant → toon alle flows/pages die geraakt worden
- Overzicht van alle impacts per variant

**Visueel in FlowBuilder:**
- Nodes die door een actieve variant geraakt worden tonen een badge/indicator
- Bij hover: toon welke variant en welk effect
- Mogelijkheid om variants aan/uit te zetten als "filter" in de builder

#### 3.4 Integreer variants in FlowBuilder

- Dropdown/chips boven de flow: "Actieve variants: [Producttype: Hypotheek] [Rol: Admin] [x]"
- Nodes die 'skip' effect hebben worden grayed out
- Nodes die 'add' effect hebben worden highlighted
- Nodes die 'modify' effect hebben krijgen een indicator
- Dit is puur visueel — de flow zelf verandert niet

#### 3.5 Integreer variants in PathTracker

- Filter flows op relevante variants
- Toon per flow welke variants impact hebben
- Badge met aantal actieve variant-impacts

### Verificatie
- Variants aanmaken, bewerken, verwijderen werkt
- Impacts koppelen aan flows/pages werkt
- FlowBuilder toont visueel de impact van actieve variants
- Variant-data persistent in localStorage via Zustand

---

## Fase 4: Testplan-generatie

### Doel
Testplan als domeinobject: selecteren, genereren, opslaan, bekijken.

### Taken

#### 4.1 Implementeer `testPlanStore.ts`

```typescript
interface TestPlanStore {
  testPlans: TestPlan[]

  addTestPlan: (plan: TestPlan) => void
  updateTestPlan: (id: TestPlanId, updates: Partial<TestPlan>) => void
  deleteTestPlan: (id: TestPlanId) => void

  getTestPlan: (id: TestPlanId) => TestPlan | undefined
}
```

#### 4.2 Bouw `src/engine/testPlanGenerator.ts`

Pure functie, geen UI, geen state:

```typescript
export function generateTestPlan(
  scope: TestPlanScope,
  flows: Flow[],
  pages: Page[],
  variants: Variant[],
  impacts: VariantImpact[]
): TestPlanSection[]
```

**Logica:**

1. **Filter flows** op basis van `scope.flowIds`
2. **Resolve variants:** voor elke flow, pas variant-impacts toe
   - Effect 'skip' → markeer page als skipped met reden
   - Effect 'add' → voeg extra page toe
   - Effect 'modify' → voeg modificatie-beschrijving toe
3. **Filter elements** op basis van `scope.elementFilter` (als aanwezig)
4. **Bouw sections:** per flow een `TestPlanSection` met `TestPlanItem` per page
5. **Vul element-details:** test values, verwachte resultaten, error scenarios
6. **Dedupliceer:** als dezelfde page in meerdere flows zit, markeer dit

#### 4.3 Bouw `src/components/TestPlanWizard.tsx`

Stapsgewijze UI voor testplan-creatie:

**Stap 1: Scope selectie**
- Checkboxes voor flows (gegroepeerd per group)
- "Selecteer alle flows in groep X"
- Zoekbalk

**Stap 2: Variant selectie**
- Checkboxes per variant-type
- Per type: welke waarden actief?
- Preview: "X flows geselecteerd, Y pages, Z variants actief"

**Stap 3: Detail-niveau**
- Radio: "Alleen flows en pages" / "Inclusief elementen" / "Volledige details"
- Optioneel: filter op element-types
- Optioneel: filter op requirement-type (alleen required, of ook conditional/optional)

**Stap 4: Preview & genereer**
- Toon samenvatting van scope
- Knop "Genereer testplan"
- Na generatie: toon preview
- Knop "Opslaan" → slaat TestPlan op in store

#### 4.4 Bouw `src/components/TestPlanViewer.tsx`

Weergave van een opgeslagen testplan:

- Titel, beschrijving, status, datum
- Scope samenvatting (welke flows, welke variants)
- Per section (flow):
  - Flow naam en beschrijving
  - Actieve variants
  - Per item (page):
    - Page naam en type
    - Skipped indicator + reden (als van toepassing)
    - Variant-modificaties
    - Elementen (als detail-niveau dit toelaat):
      - Element naam, type, actie
      - Test waarde
      - Verwacht resultaat
      - Error scenarios

- Inklapbare secties voor overzichtelijkheid
- Zoeken binnen testplan

#### 4.5 Bouw `src/components/TestPlanList.tsx`

Overzicht van alle opgeslagen testplannen:
- Lijst met naam, datum, status, scope-samenvatting
- Acties: bekijken, dupliceren, verwijderen, archiveren
- Filter op status (draft/final/archived)

#### 4.6 Voeg "Testplannen" tab toe aan App

- Nieuwe tab naast bestaande tabs
- Toont TestPlanList
- Vanuit lijst: open TestPlanViewer of TestPlanWizard

### Verificatie
- Testplan genereren vanuit selectie werkt correct
- Variant-impacts worden correct toegepast (skip/add/modify)
- Testplan opslaan en opnieuw bekijken werkt
- Element-filtering werkt op type en requirement-type
- Testplan is menselijk leesbaar

---

## Fase 5: Export uitbreiden

### Doel
Testplannen exporteren in bruikbare formaten.

### Taken

#### 5.1 Bouw `src/engine/exporters/markdownExporter.ts`

```typescript
export function exportTestPlanToMarkdown(plan: TestPlan): string
```

Output formaat:
```markdown
# Testplan: [naam]

**Status:** Draft | Final
**Aangemaakt:** [datum]
**Scope:** [X flows, Y pages, Z variants]

## Actieve variants
- Producttype: Hypotheek
- Rol: Admin

---

## Flow: [naam]

### Page: [naam] (UI)
| Element | Type | Actie | Testwaarde | Verwacht |
|---------|------|-------|------------|----------|
| ...     | ...  | ...   | ...        | ...      |

**Variant-impact:** [beschrijving]

**Error scenarios:**
- [conditie] → [bericht]

---
```

#### 5.2 Bouw `src/engine/exporters/jsonExporter.ts`

```typescript
export function exportTestPlanToJSON(plan: TestPlan): string
```

Clean JSON export van het volledige TestPlan object. Bruikbaar als AI-input of voor import in andere tools.

#### 5.3 Bouw `src/engine/exporters/excelExporter.ts`

```typescript
export function exportTestPlanToExcel(plan: TestPlan): Blob
```

Excel met sheets:
- Sheet 1: Overzicht (flows, variants, scope)
- Sheet 2: Detail per flow/page/element
- Sheet 3: Error scenarios

#### 5.4 Voeg export-knoppen toe aan TestPlanViewer

- "Export als Markdown" → download .md
- "Export als JSON" → download .json
- "Export als Excel" → download .xlsx
- "Kopieer naar klembord" (markdown)

### Verificatie
- Markdown export is leesbaar en correct geformateerd
- JSON export bevat alle data en is valid JSON
- Excel export opent correct in Excel
- Alle exports bevatten variant-informatie

---

## Fase 6: Opschonen en afronden

### Taken

#### 6.1 Verwijder ongebruikte code
- Oude interfaces uit component-bestanden (na fase 1)
- Ongebruikte event-driven communicatie (saveFlowBuilder etc.) na store-migratie
- Oude flowStore.ts als die vervangen is

#### 6.2 Consistente naamgeving
- Alle variabelen/functies die 'testPath' heten → 'flow'
- Alle variabelen/functies die 'nodeTemplate' heten → 'page'
- Alle variabelen/functies die 'pageElement' heten → 'element'

#### 6.3 Error handling verbeteren
- Vervang `alert()` calls door een toast/notification systeem
- Voeg error boundaries toe rond main sections

#### 6.4 Performance optimalisatie
- `React.memo()` op TestStepNode (wordt vaak opnieuw gerenderd)
- `useMemo()` voor gefilterde lijsten
- Lazy loading van zware tabs (PCTAnalyzer, MetricsDashboard)

---

## Volgorde en afhankelijkheden

```
Fase 1 (types)
  └──► Fase 2 (stores)
         ├──► Fase 3 (variants)
         │      └──► Fase 4 (testplan)
         │             └──► Fase 5 (export)
         └──► Fase 6 (opschonen, parallel mogelijk met 3-5)
```

## Nieuwe bestanden die aangemaakt moeten worden

```
src/
├── types/
│   └── domain.ts                    ← Fase 1
├── store/
│   ├── flowStore.ts                 ← Fase 2 (bestaand bestand herschrijven)
│   ├── pageStore.ts                 ← Fase 2
│   ├── variantStore.ts              ← Fase 3
│   ├── testPlanStore.ts             ← Fase 4
│   ├── uiStore.ts                   ← Fase 2
│   └── index.ts                     ← Fase 2
├── engine/
│   ├── testPlanGenerator.ts         ← Fase 4
│   └── exporters/
│       ├── markdownExporter.ts      ← Fase 5
│       ├── jsonExporter.ts          ← Fase 5
│       └── excelExporter.ts         ← Fase 5
├── components/
│   ├── VariantManager.tsx           ← Fase 3
│   ├── VariantManager.css           ← Fase 3
│   ├── VariantImpactEditor.tsx      ← Fase 3
│   ├── VariantImpactEditor.css      ← Fase 3
│   ├── TestPlanWizard.tsx           ← Fase 4
│   ├── TestPlanWizard.css           ← Fase 4
│   ├── TestPlanViewer.tsx           ← Fase 4
│   ├── TestPlanViewer.css           ← Fase 4
│   └── TestPlanList.tsx             ← Fase 4
```

## Bestaande bestanden die gewijzigd worden

```
src/App.tsx                          ← Fase 1 (types), Fase 2 (store refactor), Fase 3+4 (tabs)
src/components/FlowBuilder.tsx       ← Fase 1 (types), Fase 2 (store), Fase 3 (variant visuals)
src/components/PathTracker.tsx       ← Fase 1 (types), Fase 2 (store), Fase 3 (variant filter)
src/components/NodeLibrary.tsx       ← Fase 1 (types), Fase 2 (store)
src/components/PageElementEditor.tsx ← Fase 1 (types), Fase 2 (store)
src/components/TestStepNode.tsx      ← Fase 1 (types), Fase 3 (variant badge)
src/components/FlowSequencer.tsx     ← Fase 1 (types), Fase 2 (store)
src/components/PCTAnalyzer.tsx       ← Fase 1 (types), Fase 2 (store)
src/components/MetricsDashboard.tsx  ← Fase 1 (types), Fase 2 (store)
src/components/ImportExportPanel.tsx ← Fase 1 (types), Fase 2 (store)
src/components/AddNodePanel.tsx      ← Fase 1 (types)
src/components/GroupSelector.tsx     ← Fase 1 (types), Fase 2 (store)
src/utils/schemaMigration.ts        ← Fase 1 (migratie)
src/utils/excelImport.ts            ← Fase 1 (types)
src/utils/pctAnalyzer.ts            ← Fase 1 (types)
```

## Regels voor de code agent

1. **Werk per fase.** Voltooi en test elke fase voordat je aan de volgende begint.
2. **Breek niets.** Na elke fase moet de app starten en bestaande functionaliteit werken.
3. **Geen runtime property-hernoemen in fase 1.** Alleen TypeScript type-namen veranderen, niet de keys in objecten. Dat breekt localStorage data.
4. **Gebruik bestaande patronen.** De app gebruikt React 18, functionele componenten, hooks, CSS-bestanden per component. Volg dat.
5. **Geen nieuwe dependencies** tenzij expliciet genoemd. Zustand en xlsx zijn al aanwezig.
6. **Nederlandse UI-teksten.** De app is in het Nederlands. Nieuwe UI-teksten ook.
7. **Test na elke significante wijziging** door de app te starten (`npm run dev`) en te verifiëren dat het werkt.
8. **Maak geen abstracties voor één gebruik.** Geen utility-functies tenzij ze op meerdere plekken nodig zijn.
9. **Bij twijfel: vraag.** Als de instructie onduidelijk is, vraag de gebruiker in plaats van te gokken.
