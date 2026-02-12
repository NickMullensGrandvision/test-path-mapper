/**
 * Domain Model — centrale type-definities
 *
 * Alle kerntypen voor de applicatie staan hier.
 * Componenten importeren ALLEEN uit dit bestand.
 *
 * Naamgeving migratie:
 *   TestPath      → Flow
 *   TestStep      → FlowStep
 *   TestPathGroup → FlowGroup
 *   NodeTemplate  → Page
 *   PageElement   → Element
 *   TestSequence  → FlowSequence
 */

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
  edges?: FlowEdge[]
  createdAt: string | Date  // ISO date string (legacy: Date object)
  updatedAt?: string        // ISO date string, toegevoegd in fase 1.3
}

export interface FlowStep {
  id: string
  label: string
  type: FlowStepType
  pageId?: PageId           // referentie naar Page in library (als type === 'page')
  endpointType?: 'success' | 'failure' | 'exit'
  flowReference?: FlowId    // voor subflow-nodes
  expectedResult?: string
  actualResult?: string
  duration?: number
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
  label: string             // display naam (runtime key blijft 'label')
  type: 'page'
  description?: string
  url?: string
  screenshot?: string       // Base64 screenshot from extension recording
  pageNotes?: string
  elements?: Element[]
  recordedAt?: Date | string
  createdAt: Date | string
  updatedAt?: string        // ISO date string, toegevoegd in fase 1.3
}

// === ELEMENT (was: PageElement) ===

export interface Element {
  id: ElementId
  name: string
  type: ElementType
  selector: string
  xpath?: string                    // Fallback selector from extension
  action?: ElementAction
  testValue?: string                // Single value (backward compat)
  testValues?: string[]             // Multiple test values
  placeholder?: string             // Placeholder text of input fields
  options?: string[]               // voor dropdown/radio
  validation?: ValidationConfig
  requirementType?: 'required' | 'conditional' | 'optional'
  conditionalScenarios?: ConditionalScenario[]
  errorScenarios?: ErrorScenario[]
  successScenarios?: SuccessScenario[]
  successBehavior?: string
  notes?: string
  // Conditionele zichtbaarheid (Schema v2)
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

// Huidige structuur (Schema v2) — behouden voor backward compat
export interface ConditionExpr {
  id: string
  expression: string        // Condition expression, e.g. "customerType === 'business'"
  description?: string      // Human-readable description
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

// === GROUPS ===

export interface FlowGroup {
  id: GroupId
  name: string
  color?: string
  createdAt: Date | string
}

// === SEQUENCES ===

export interface FlowSequence {
  id: SequenceId
  name: string
  description?: string
  flowIds: FlowId[]
  createdAt: Date | string
}

// === VARIANT (NIEUW — wordt geactiveerd in fase 3) ===

export interface Variant {
  id: VariantId
  name: string
  type: string
  value: string
  description?: string
  color?: string
}

export interface VariantImpact {
  id: string
  variantId: VariantId
  flowId: FlowId
  pageId?: PageId
  elementId?: ElementId
  effect: VariantEffect
  description: string
}

export type VariantEffect =
  | 'skip'
  | 'add'
  | 'modify'
  | 'replace'

// === TESTPLAN (NIEUW — wordt geactiveerd in fase 4) ===

export interface TestPlan {
  id: TestPlanId
  name: string
  description?: string
  createdAt: string
  updatedAt: string
  createdBy?: string
  scope: TestPlanScope
  sections: TestPlanSection[]
  status: 'draft' | 'final' | 'archived'
  version: number
}

export interface TestPlanScope {
  flowIds: FlowId[]
  variantIds: VariantId[]
  includeElements: boolean
  elementFilter?: {
    types?: ElementType[]
    requirementTypes?: ('required' | 'conditional' | 'optional')[]
  }
  excludedPageIds?: PageId[]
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
  pageType: 'page'
  skipped: boolean
  skipReason?: string
  elements: TestPlanElementItem[]
  variantModifications: string[]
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

// === EXTENSION RECORDING (behouden, verplaatst) ===

export interface RecordedPage {
  url: string
  title: string
  screenshot?: string
  elements: Array<{
    name: string
    type: string
    selector: string
    xpath?: string
    placeholder?: string
    options?: string[]
    validation?: {
      required?: boolean
      pattern?: string
      minLength?: number
      maxLength?: number
    }
  }>
  recordedAt: string
}

// === LEGACY TYPE ALIASES ===
// Backward-compatible aliases zodat niet alles tegelijk hoeft te veranderen.
// Worden in fase 6 verwijderd.

export type TestPath = Flow
export type TestStep = FlowStep
export type TestPathGroup = FlowGroup
export type NodeTemplate = Page
export type PageElement = Element
export type TestSequence = FlowSequence
