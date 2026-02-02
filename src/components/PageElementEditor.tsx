import { useState } from 'react'
import './PageElementEditor.css'

export interface ErrorScenario {
  id: string
  condition: string // When does this error occur?
  message: string   // What is the error message?
  errorCode?: string // Machine-readable error code (e.g. 'ERR_REQUIRED')
  type?: 'process' | 'field' // Default: 'process'. 'field' = generated from validation rules
}

export interface SuccessScenario {
  id: string
  condition: string // When is this successful?
  result: string    // What happens then?
  type?: 'outcome' | 'field' // Default: 'outcome'. 'field' = field-level success
}

export interface ConditionalScenario {
  id: string
  condition: string // When does this field become required?
  reason: string    // Why is it required then?
}

// Schema v2: Page conditions & validation sets
export interface ConditionExpr {
  id: string
  expression: string    // Condition expression, e.g. "customerType === 'business'"
  description?: string  // Human-readable description
}

export interface ValidationRule {
  id: string
  type: 'required' | 'minLength' | 'maxLength' | 'pattern' | 'min' | 'max' | 'custom'
  value?: string | number
  errorCode?: string
  message?: string
}

export interface ValidationSet {
  id: string
  name: string
  rules: ValidationRule[]
}

export interface PageElement {
  id: string
  name: string
  type: 'input' | 'checkbox' | 'radio' | 'dropdown' | 'upload' | 'button' | 'link' | 'textarea' | 'datepicker' | 'search' | 'slider' | 'toggle' | 'label'
  selector: string
  xpath?: string                    // Fallback selector from extension
  action?: 'click' | 'type' | 'select' | 'check' | 'uncheck' | 'hover' | 'upload' | 'read'
  testValue?: string                 // Single value (backward compat)
  testValues?: string[]              // Multiple test values
  placeholder?: string              // Placeholder text of input fields
  options?: string[]                // Dropdown/radio options
  validation?: {                    // HTML5 validation attributes
    required?: boolean
    pattern?: string
    minLength?: number
    maxLength?: number
    min?: number
    max?: number
  }
  requirementType?: 'required' | 'conditional' | 'optional'
  conditionalScenarios?: ConditionalScenario[]
  errorScenarios?: ErrorScenario[]
  successScenarios?: SuccessScenario[]
  successBehavior?: string
  notes?: string
  // Schema v2: conditions & validation sets
  requiredWhen?: ConditionExpr[]
  visibleWhen?: ConditionExpr[]
  enabledWhen?: ConditionExpr[]
  validationSetId?: string
}

interface PageElementEditorProps {
  pageName: string
  elements: PageElement[]
  pageUrl?: string
  pageNotes?: string
  validationSets?: ValidationSet[]
  onSave: (elements: PageElement[], pageUrl?: string, pageNotes?: string, newLabel?: string) => void
  onClose: () => void
}

export function PageElementEditor({ pageName, elements, pageUrl = '', pageNotes = '', validationSets = [], onSave, onClose }: PageElementEditorProps) {
  const [localElements, setLocalElements] = useState<PageElement[]>(elements)
  const [editingElement, setEditingElement] = useState<PageElement | null>(null)
  const [isAdding, setIsAdding] = useState(false)
  const [editingError, setEditingError] = useState<{ condition: string; message: string; errorCode: string } | null>(null)
  const [isAddingError, setIsAddingError] = useState(false)
  const [editingSuccess, setEditingSuccess] = useState<{ condition: string; result: string } | null>(null)
  const [isAddingSuccess, setIsAddingSuccess] = useState(false)
  const [editingConditional, setEditingConditional] = useState<{ condition: string; reason: string } | null>(null)
  const [isAddingConditional, setIsAddingConditional] = useState(false)
  const [localPageUrl, setLocalPageUrl] = useState(pageUrl)
  const [localPageNotes, setLocalPageNotes] = useState(pageNotes)
  const [localLabel, setLocalLabel] = useState(pageName)
  // State for new condition editors
  const [editingCondition, setEditingCondition] = useState<{ expression: string; description: string } | null>(null)
  const [isAddingConditionFor, setIsAddingConditionFor] = useState<'visibleWhen' | 'enabledWhen' | 'requiredWhen' | null>(null)

  const elementTypes = [
    { value: 'input', label: '📝 Input Field', icon: '📝' },
    { value: 'checkbox', label: '☑️ Checkbox', icon: '☑️' },
    { value: 'radio', label: '🔘 Radio Button', icon: '🔘' },
    { value: 'dropdown', label: '📋 Dropdown', icon: '📋' },
    { value: 'upload', label: '📤 Upload Field', icon: '📤' },
    { value: 'button', label: '🔘 Button', icon: '🔘' },
    { value: 'link', label: '🔗 Link', icon: '🔗' },
    { value: 'label', label: '🏷️ Label', icon: '🏷️' },
    { value: 'textarea', label: '📄 Text Area', icon: '📄' },
    { value: 'datepicker', label: '📅 Date Picker', icon: '📅' },
    { value: 'search', label: '🔍 Search Field', icon: '🔍' },
    { value: 'slider', label: '🎚️ Slider', icon: '🎚️' },
    { value: 'toggle', label: '🔄 Toggle Switch', icon: '🔄' },
  ]

  const actionTypes = [
    { value: 'click', label: 'Click' },
    { value: 'type', label: 'Type' },
    { value: 'select', label: 'Select' },
    { value: 'check', label: 'Check' },
    { value: 'uncheck', label: 'Uncheck' },
    { value: 'hover', label: 'Hover' },
    { value: 'upload', label: 'Upload' },
    { value: 'read', label: 'Read' },
  ]

  const getDefaultAction = (type: string) => {
    switch (type) {
      case 'button':
      case 'link':
        return 'click'
      case 'input':
      case 'textarea':
      case 'search':
        return 'type'
      case 'checkbox':
        return 'check'
      case 'dropdown':
      case 'datepicker':
        return 'select'
      case 'upload':
        return 'upload'
      case 'label':
        return 'read'
      default:
        return 'click'
    }
  }

  const handleAddElement = () => {
    const newElement: PageElement = {
      id: `element_${Date.now()}`,
      name: '',
      type: 'input',
      selector: '',
      action: 'type',
      testValue: '',
      testValues: [],
      requirementType: 'optional',
      errorScenarios: [],
      notes: ''
    }
    setEditingElement(newElement)
    setIsAdding(true)
  }

  const normalizeScenarioTypes = (element: PageElement): PageElement => {
    const normalized = { ...element }
    if (normalized.errorScenarios) {
      normalized.errorScenarios = normalized.errorScenarios.map(es => ({
        ...es,
        type: es.type || 'process' as const,
      }))
    }
    if (normalized.successScenarios) {
      normalized.successScenarios = normalized.successScenarios.map(ss => ({
        ...ss,
        type: ss.type || 'outcome' as const,
      }))
    }
    return normalized
  }

  const handleSaveElement = () => {
    if (!editingElement) return

    if (!editingElement.name.trim()) {
      alert('Name is required!')
      return
    }

    const normalizedElement = normalizeScenarioTypes(editingElement)
    let updatedElements: PageElement[]
    if (isAdding) {
      updatedElements = [...localElements, normalizedElement]
    } else {
      updatedElements = localElements.map(el =>
        el.id === normalizedElement.id ? normalizedElement : el
      )
    }

    setLocalElements(updatedElements)
    // Save directly to parent so changes are not lost
    onSave(updatedElements, localPageUrl, localPageNotes)

    setEditingElement(null)
    setIsAdding(false)
  }

  const handleSaveAndNext = () => {
    if (!editingElement) return

    if (!editingElement.name.trim()) {
      alert('Name is required!')
      return
    }

    const normalizedElement = normalizeScenarioTypes(editingElement)
    let updatedElements: PageElement[]
    if (isAdding) {
      updatedElements = [...localElements, normalizedElement]
    } else {
      updatedElements = localElements.map(el =>
        el.id === normalizedElement.id ? normalizedElement : el
      )
    }

    setLocalElements(updatedElements)
    // Save directly to parent so changes are not lost
    onSave(updatedElements, localPageUrl, localPageNotes)

    // Create a new element for next entry
    const newElement: PageElement = {
      id: `element_${Date.now()}`,
      name: '',
      type: editingElement.type, // Keep same type for convenience
      selector: '',
      action: editingElement.action, // Keep same action
      testValue: '',
      testValues: [],
      requirementType: 'optional',
      errorScenarios: [],
      notes: ''
    }
    setEditingElement(newElement)
    setIsAdding(true)
  }

  const handleDeleteElement = (id: string) => {
    if (confirm('Delete element?')) {
      const updatedElements = localElements.filter(el => el.id !== id)
      setLocalElements(updatedElements)
      // Save directly to parent so changes are not lost
      onSave(updatedElements, localPageUrl, localPageNotes)
    }
  }

  const handleAddErrorScenario = () => {
    setEditingError({ condition: '', message: '', errorCode: '' })
    setIsAddingError(true)
  }

  const handleSaveError = () => {
    if (!editingError || !editingElement) return

    if (!editingError.condition.trim() || !editingError.message.trim()) {
      alert('Condition and message are required!')
      return
    }

    const newError: ErrorScenario = {
      id: `error_${Date.now()}`,
      condition: editingError.condition,
      message: editingError.message,
      errorCode: editingError.errorCode?.trim() || undefined,
      type: 'process',
    }

    const currentErrors = editingElement.errorScenarios || []
    setEditingElement({
      ...editingElement,
      errorScenarios: [...currentErrors, newError]
    })

    setEditingError(null)
    setIsAddingError(false)
  }

  const handleDeleteError = (errorId: string) => {
    if (!editingElement) return
    setEditingElement({
      ...editingElement,
      errorScenarios: (editingElement.errorScenarios || []).filter(e => e.id !== errorId)
    })
  }

  const handleAddSuccessScenario = () => {
    setEditingSuccess({ condition: '', result: '' })
    setIsAddingSuccess(true)
  }

  const handleSaveSuccess = () => {
    if (!editingSuccess || !editingElement) return

    if (!editingSuccess.condition.trim() || !editingSuccess.result.trim()) {
      alert('Condition and result are required!')
      return
    }

    const newSuccess: SuccessScenario = {
      id: `success_${Date.now()}`,
      condition: editingSuccess.condition,
      result: editingSuccess.result,
      type: 'outcome',
    }

    const currentSuccesses = editingElement.successScenarios || []
    setEditingElement({
      ...editingElement,
      successScenarios: [...currentSuccesses, newSuccess]
    })

    setEditingSuccess(null)
    setIsAddingSuccess(false)
  }

  const handleDeleteSuccess = (successId: string) => {
    if (!editingElement) return
    setEditingElement({
      ...editingElement,
      successScenarios: (editingElement.successScenarios || []).filter(s => s.id !== successId)
    })
  }

  const handleAddConditionalScenario = () => {
    setEditingConditional({ condition: '', reason: '' })
    setIsAddingConditional(true)
  }

  const handleSaveConditional = () => {
    if (!editingConditional || !editingElement) return

    if (!editingConditional.condition.trim() || !editingConditional.reason.trim()) {
      alert('Condition and reason are required!')
      return
    }

    const newConditional: ConditionalScenario = {
      id: `conditional_${Date.now()}`,
      condition: editingConditional.condition,
      reason: editingConditional.reason
    }

    const currentConditionals = editingElement.conditionalScenarios || []
    setEditingElement({
      ...editingElement,
      conditionalScenarios: [...currentConditionals, newConditional]
    })

    setEditingConditional(null)
    setIsAddingConditional(false)
  }

  const handleDeleteConditional = (conditionalId: string) => {
    if (!editingElement) return
    setEditingElement({
      ...editingElement,
      conditionalScenarios: (editingElement.conditionalScenarios || []).filter(c => c.id !== conditionalId)
    })
  }

  // --- Condition expression handlers (visibleWhen, enabledWhen, requiredWhen) ---
  const handleAddCondition = (field: 'visibleWhen' | 'enabledWhen' | 'requiredWhen') => {
    setEditingCondition({ expression: '', description: '' })
    setIsAddingConditionFor(field)
  }

  const handleSaveCondition = () => {
    if (!editingCondition || !editingElement || !isAddingConditionFor) return
    if (!editingCondition.expression.trim()) {
      alert('Expression is required!')
      return
    }
    const newCond: ConditionExpr = {
      id: `cond_${Date.now()}`,
      expression: editingCondition.expression,
      description: editingCondition.description || undefined,
    }
    const current = editingElement[isAddingConditionFor] || []
    setEditingElement({
      ...editingElement,
      [isAddingConditionFor]: [...current, newCond],
    })
    setEditingCondition(null)
    setIsAddingConditionFor(null)
  }

  const handleDeleteCondition = (field: 'visibleWhen' | 'enabledWhen' | 'requiredWhen', condId: string) => {
    if (!editingElement) return
    setEditingElement({
      ...editingElement,
      [field]: (editingElement[field] || []).filter((c: ConditionExpr) => c.id !== condId),
    })
  }

  const handleSaveAll = () => {
    let elementsToSave = localElements
    // If an element is being edited, save it as well
    if (editingElement && editingElement.name.trim()) {
      if (isAdding) {
        elementsToSave = [...localElements, editingElement]
      } else {
        elementsToSave = localElements.map(el =>
          el.id === editingElement.id ? editingElement : el
        )
      }
    }
    onSave(elementsToSave, localPageUrl, localPageNotes, localLabel)
    onClose()
  }

  const getTypeIcon = (type: string) => {
    return elementTypes.find(t => t.value === type)?.icon || '📝'
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content page-element-editor" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>📝 Pagina bewerken</h2>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {!editingElement ? (
            <>
              <div className="page-details-section">
                <h3>📄 Pagina details</h3>
                <div className="page-details-form">
                  <div className="form-group-inline">
                    <label>📄 Pagina naam *</label>
                    <input
                      type="text"
                      value={localLabel}
                      onChange={(e) => setLocalLabel(e.target.value)}
                      placeholder="Naam van de pagina"
                      className="page-detail-input"
                    />
                  </div>
                  <div className="form-group-inline">
                    <label>🌐 URL / Route</label>
                    <input
                      type="text"
                      value={localPageUrl}
                      onChange={(e) => setLocalPageUrl(e.target.value)}
                      onBlur={() => onSave(localElements, localPageUrl, localPageNotes, localLabel)}
                      placeholder="E.g.: /login, https://app.example.com/dashboard"
                      className="page-detail-input"
                    />
                  </div>
                  <div className="form-group-inline">
                    <label>📝 Notities</label>
                    <textarea
                      value={localPageNotes}
                      onChange={(e) => setLocalPageNotes(e.target.value)}
                      onBlur={() => onSave(localElements, localPageUrl, localPageNotes, localLabel)}
                      placeholder="Extra informatie over deze pagina..."
                      rows={2}
                      className="page-detail-textarea"
                    />
                  </div>
                </div>
              </div>

              <div className="elements-list">
                <h3>🔧 Elements ({localElements.length})</h3>
                {localElements.length === 0 ? (
                  <div className="empty-state">
                    <p>No elements added yet</p>
                    <p>💡 Click "➕ New Element" to get started</p>
                  </div>
                ) : (
                  <div className="elements-grid">
                    {localElements.map(element => (
                      <div key={element.id} className="element-card">
                        <div className="element-header">
                          <span className="element-icon">{getTypeIcon(element.type)}</span>
                          <strong>{element.name}</strong>
                          {element.requirementType === 'required' && <span className="required-badge">Required</span>}
                          {element.requirementType === 'conditional' && <span className="conditional-badge">Conditional</span>}
                        </div>
                        <div className="element-details">
                          <div className="element-row">
                            <span className="label">Type:</span>
                            <span>{getTypeIcon(element.type)} {elementTypes.find(t => t.value === element.type)?.label}</span>
                          </div>
                          {element.selector && (
                            <div className="element-row">
                              <span className="label">Selector:</span>
                              <code className="selector-code">{element.selector}</code>
                            </div>
                          )}
                          {element.action && (
                            <div className="element-row">
                              <span className="label">Action:</span>
                              <span>{element.action}</span>
                            </div>
                          )}
                          {((element.testValues && element.testValues.length > 0) || element.testValue) && (
                            <div className="element-row element-row-values">
                              <span className="label">Values:</span>
                              <span className="test-values-tags">
                                {(element.testValues || (element.testValue ? [element.testValue] : [])).map((val, i) => (
                                  <span key={i} className="test-value">{val}</span>
                                ))}
                              </span>
                            </div>
                          )}
                          {element.conditionalScenarios && element.conditionalScenarios.length > 0 && (
                            <div className="conditional-scenarios-summary">
                              <strong>🟡 Conditions ({element.conditionalScenarios.length}):</strong>
                              <ul>
                                {element.conditionalScenarios.slice(0, 2).map(cond => (
                                  <li key={cond.id}>
                                    <em>{cond.condition}:</em> {cond.reason}
                                  </li>
                                ))}
                                {element.conditionalScenarios.length > 2 && (
                                  <li className="more-conditionals">... and {element.conditionalScenarios.length - 2} more</li>
                                )}
                              </ul>
                            </div>
                          )}
                          {(() => {
                            const processErrors = (element.errorScenarios || []).filter(e => (e.type || 'process') !== 'field')
                            return processErrors.length > 0 ? (
                              <div className="error-scenarios-summary">
                                <strong>⚠️ Process Errors ({processErrors.length}):</strong>
                                <ul>
                                  {processErrors.slice(0, 2).map(err => (
                                    <li key={err.id}>
                                      <em>{err.condition}:</em> {err.message}
                                    </li>
                                  ))}
                                  {processErrors.length > 2 && (
                                    <li className="more-errors">... and {processErrors.length - 2} more</li>
                                  )}
                                </ul>
                              </div>
                            ) : null
                          })()}
                          {(() => {
                            const outcomes = (element.successScenarios || []).filter(s => (s.type || 'outcome') !== 'field')
                            return outcomes.length > 0 ? (
                              <div className="success-scenarios-summary">
                                <strong>✅ Outcomes ({outcomes.length}):</strong>
                                <ul>
                                  {outcomes.slice(0, 2).map(suc => (
                                    <li key={suc.id}>
                                      <em>{suc.condition}:</em> {suc.result}
                                    </li>
                                  ))}
                                  {outcomes.length > 2 && (
                                    <li className="more-successes">... and {outcomes.length - 2} more</li>
                                  )}
                                </ul>
                              </div>
                            ) : null
                          })()}
                          {/* Legacy detection: old error scenarios that look like field validations */}
                          {(() => {
                            const fieldKeywords = /required|empty|verplicht|format|pattern|patroon|length|lengte|minimum|maximum|invalid|ongeldig/i
                            const legacyFieldErrors = (element.errorScenarios || []).filter(
                              e => !e.type && fieldKeywords.test(e.condition + ' ' + e.message)
                            )
                            return legacyFieldErrors.length > 0 ? (
                              <div className="legacy-field-errors">
                                <span className="legacy-badge">Legacy</span>
                                <span className="legacy-text">{legacyFieldErrors.length} error(s) may be field validations - review in editor</span>
                              </div>
                            ) : null
                          })()}
                          {/* Schema v2 condition badges */}
                          <div className="condition-badges">
                            {element.requiredWhen && element.requiredWhen.length > 0 && (
                              <span className="condition-badge condition-badge-required" title={element.requiredWhen.map(c => c.expression).join(', ')}>🔶 Required when ({element.requiredWhen.length})</span>
                            )}
                            {element.visibleWhen && element.visibleWhen.length > 0 && (
                              <span className="condition-badge condition-badge-visible" title={element.visibleWhen.map(c => c.expression).join(', ')}>👁️ Visible when ({element.visibleWhen.length})</span>
                            )}
                            {element.enabledWhen && element.enabledWhen.length > 0 && (
                              <span className="condition-badge condition-badge-enabled" title={element.enabledWhen.map(c => c.expression).join(', ')}>🔓 Enabled when ({element.enabledWhen.length})</span>
                            )}
                            {element.validationSetId && (
                              <span className="condition-badge condition-badge-validation" title={`Validation set: ${element.validationSetId}`}>🛡️ Validation set</span>
                            )}
                          </div>
                        </div>
                        <div className="element-actions">
                          <button onClick={() => { setEditingElement(element); setIsAdding(false); }} className="btn-edit-small">
                            ✏️ Edit
                          </button>
                          <button onClick={() => handleDeleteElement(element.id)} className="btn-delete-small">
                            🗑️ Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button onClick={handleAddElement} className="btn-add-element">
                ➕ Add New Element
              </button>
            </>
          ) : (
            <div className="element-form">
              <h3>{isAdding ? '➕ New Element' : '✏️ Edit Element'}</h3>

              <div className="form-group">
                <label>Element Name *</label>
                <input
                  type="text"
                  value={editingElement.name}
                  onChange={(e) => setEditingElement({ ...editingElement, name: e.target.value })}
                  placeholder="E.g.: Email Input, Submit Button"
                />
              </div>

              <div className="form-group">
                <label>Type *</label>
                <div className="type-selector-grid">
                  {elementTypes.map(type => (
                    <button
                      key={type.value}
                      type="button"
                      className={`type-selector-btn ${editingElement.type === type.value ? 'active' : ''}`}
                      onClick={() => {
                        const newType = type.value as PageElement['type']
                        setEditingElement({
                          ...editingElement,
                          type: newType,
                          action: getDefaultAction(newType) as PageElement['action']
                        })
                      }}
                    >
                      <span className="type-icon">{type.icon}</span>
                      <span className="type-label">{type.value}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Selector (CSS/data-testid)</label>
                <input
                  type="text"
                  value={editingElement.selector}
                  onChange={(e) => setEditingElement({ ...editingElement, selector: e.target.value })}
                  placeholder="#email, [data-testid='login-btn'] (optional)"
                />
              </div>

              <div className="form-group">
                <label>Action</label>
                <select
                  value={editingElement.action}
                  onChange={(e) => setEditingElement({ ...editingElement, action: e.target.value as PageElement['action'] })}
                >
                  {actionTypes
                    .filter(action => {
                      // Filter actions based on element type
                      switch (editingElement.type) {
                        case 'button':
                        case 'link':
                          return ['click', 'hover'].includes(action.value)
                        case 'input':
                        case 'textarea':
                        case 'search':
                          return ['type', 'click'].includes(action.value)
                        case 'checkbox':
                        case 'toggle':
                          return ['check', 'uncheck', 'click'].includes(action.value)
                        case 'radio':
                        case 'dropdown':
                        case 'datepicker':
                          return ['select', 'click'].includes(action.value)
                        case 'upload':
                          return ['upload', 'click'].includes(action.value)
                        case 'slider':
                          return ['select', 'click'].includes(action.value)
                        case 'label':
                          return ['read', 'hover', 'click'].includes(action.value)
                        default:
                          return true
                      }
                    })
                    .map(action => (
                      <option key={action.value} value={action.value}>{action.label}</option>
                    ))}
                </select>
              </div>

              <div className="form-group">
                <label>Test Values ({(editingElement.testValues || (editingElement.testValue ? [editingElement.testValue] : [])).length})</label>
                <div className="test-values-list">
                  {(editingElement.testValues || (editingElement.testValue ? [editingElement.testValue] : [])).map((val, idx) => (
                    <div key={idx} className="test-value-item">
                      <input
                        type="text"
                        value={val}
                        onChange={(e) => {
                          const values = [...(editingElement.testValues || (editingElement.testValue ? [editingElement.testValue] : []))]
                          values[idx] = e.target.value
                          setEditingElement({ ...editingElement, testValues: values, testValue: values[0] || '' })
                        }}
                        placeholder="Example input or selection"
                      />
                      <button
                        type="button"
                        className="btn-remove-value"
                        onClick={() => {
                          const values = [...(editingElement.testValues || (editingElement.testValue ? [editingElement.testValue] : []))]
                          values.splice(idx, 1)
                          setEditingElement({ ...editingElement, testValues: values, testValue: values[0] || '' })
                        }}
                        title="Remove value"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="btn-add-value"
                    onClick={() => {
                      const values = [...(editingElement.testValues || (editingElement.testValue ? [editingElement.testValue] : [])), '']
                      setEditingElement({ ...editingElement, testValues: values, testValue: values[0] || '' })
                    }}
                  >
                    ➕ Add Value
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label>Field Requirement Status</label>
                <select
                  value={editingElement.requirementType || 'optional'}
                  onChange={(e) => setEditingElement({ ...editingElement, requirementType: e.target.value as PageElement['requirementType'] })}
                >
                  <option value="optional">⚪ Not Required (Optional)</option>
                  <option value="conditional">🟡 Conditionally Required</option>
                  <option value="required">🔴 Required</option>
                </select>
                <small style={{ color: '#666', fontSize: '0.85rem', marginTop: '4px', display: 'block' }}>
                  Conditional = required under certain conditions
                </small>
              </div>

              {editingElement.requirementType === 'conditional' && (
                <div className="form-group">
                  <label>🟡 Conditional Requirements ({editingElement.conditionalScenarios?.length || 0})</label>
                  <div className="conditional-scenarios-list">
                    {editingElement.conditionalScenarios && editingElement.conditionalScenarios.length > 0 ? (
                      <div className="conditionals-grid">
                        {editingElement.conditionalScenarios.map(cond => (
                          <div key={cond.id} className="conditional-item">
                            <div className="conditional-content">
                              <strong>{cond.condition}</strong>
                              <p>{cond.reason}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteConditional(cond.id)}
                              className="btn-delete-conditional"
                              title="Delete condition"
                            >
                              🗑️
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ color: '#999', fontSize: '0.9rem', margin: '8px 0' }}>No conditions added yet. When does this field become required?</p>
                    )}

                    {!isAddingConditional ? (
                      <button type="button" onClick={handleAddConditionalScenario} className="btn-add-conditional">
                        ➕ Add Condition
                      </button>
                    ) : (
                      <div className="conditional-form">
                        <input
                          type="text"
                          value={editingConditional?.condition || ''}
                          onChange={(e) => setEditingConditional({ ...editingConditional!, condition: e.target.value })}
                          placeholder="When does this become required? E.g.: 'Business customer selected'"
                          className="conditional-input"
                        />
                        <input
                          type="text"
                          value={editingConditional?.reason || ''}
                          onChange={(e) => setEditingConditional({ ...editingConditional!, reason: e.target.value })}
                          placeholder="Why? E.g.: 'Company number needed for invoicing'"
                          className="conditional-input"
                        />
                        <div className="conditional-buttons">
                          <button type="button" onClick={handleSaveConditional} className="btn-save-conditional">
                            ✅ Add
                          </button>
                          <button type="button" onClick={() => { setEditingConditional(null); setIsAddingConditional(false); }} className="btn-cancel-conditional">
                            ❌ Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Required When (expression-based conditions) */}
              <div className="form-group">
                <label>🔶 Required When ({editingElement.requiredWhen?.length || 0})</label>
                <div className="condition-list-section">
                  {editingElement.requiredWhen && editingElement.requiredWhen.length > 0 ? (
                    <div className="conditions-grid">
                      {editingElement.requiredWhen.map(cond => (
                        <div key={cond.id} className="condition-expr-item condition-required">
                          <div className="condition-expr-content">
                            <code>{cond.expression}</code>
                            {cond.description && <p>{cond.description}</p>}
                          </div>
                          <button type="button" onClick={() => handleDeleteCondition('requiredWhen', cond.id)} className="btn-delete-condition" title="Delete">🗑️</button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="condition-empty">No required-when conditions</p>
                  )}
                  {isAddingConditionFor === 'requiredWhen' ? (
                    <div className="condition-form">
                      <input type="text" value={editingCondition?.expression || ''} onChange={(e) => setEditingCondition({ ...editingCondition!, expression: e.target.value })} placeholder="Expression, e.g.: customerType === 'business'" className="condition-input" />
                      <input type="text" value={editingCondition?.description || ''} onChange={(e) => setEditingCondition({ ...editingCondition!, description: e.target.value })} placeholder="Description (optional)" className="condition-input" />
                      <div className="condition-buttons">
                        <button type="button" onClick={handleSaveCondition} className="btn-save-condition">✅ Add</button>
                        <button type="button" onClick={() => { setEditingCondition(null); setIsAddingConditionFor(null); }} className="btn-cancel-condition">❌ Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <button type="button" onClick={() => handleAddCondition('requiredWhen')} className="btn-add-condition btn-add-condition-required">➕ Add Required When</button>
                  )}
                </div>
              </div>

              {/* Visibility Section */}
              <div className="form-group">
                <label>👁️ Visible When ({editingElement.visibleWhen?.length || 0})</label>
                <div className="condition-list-section">
                  {editingElement.visibleWhen && editingElement.visibleWhen.length > 0 ? (
                    <div className="conditions-grid">
                      {editingElement.visibleWhen.map(cond => (
                        <div key={cond.id} className="condition-expr-item condition-visible">
                          <div className="condition-expr-content">
                            <code>{cond.expression}</code>
                            {cond.description && <p>{cond.description}</p>}
                          </div>
                          <button type="button" onClick={() => handleDeleteCondition('visibleWhen', cond.id)} className="btn-delete-condition" title="Delete">🗑️</button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="condition-empty">Always visible (no conditions)</p>
                  )}
                  {isAddingConditionFor === 'visibleWhen' ? (
                    <div className="condition-form">
                      <input type="text" value={editingCondition?.expression || ''} onChange={(e) => setEditingCondition({ ...editingCondition!, expression: e.target.value })} placeholder="Expression, e.g.: accountType !== 'guest'" className="condition-input" />
                      <input type="text" value={editingCondition?.description || ''} onChange={(e) => setEditingCondition({ ...editingCondition!, description: e.target.value })} placeholder="Description (optional)" className="condition-input" />
                      <div className="condition-buttons">
                        <button type="button" onClick={handleSaveCondition} className="btn-save-condition">✅ Add</button>
                        <button type="button" onClick={() => { setEditingCondition(null); setIsAddingConditionFor(null); }} className="btn-cancel-condition">❌ Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <button type="button" onClick={() => handleAddCondition('visibleWhen')} className="btn-add-condition btn-add-condition-visible">➕ Add Visible When</button>
                  )}
                </div>
              </div>

              {/* Enabled When Section */}
              <div className="form-group">
                <label>🔓 Enabled When ({editingElement.enabledWhen?.length || 0})</label>
                <div className="condition-list-section">
                  {editingElement.enabledWhen && editingElement.enabledWhen.length > 0 ? (
                    <div className="conditions-grid">
                      {editingElement.enabledWhen.map(cond => (
                        <div key={cond.id} className="condition-expr-item condition-enabled">
                          <div className="condition-expr-content">
                            <code>{cond.expression}</code>
                            {cond.description && <p>{cond.description}</p>}
                          </div>
                          <button type="button" onClick={() => handleDeleteCondition('enabledWhen', cond.id)} className="btn-delete-condition" title="Delete">🗑️</button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="condition-empty">Always enabled (no conditions)</p>
                  )}
                  {isAddingConditionFor === 'enabledWhen' ? (
                    <div className="condition-form">
                      <input type="text" value={editingCondition?.expression || ''} onChange={(e) => setEditingCondition({ ...editingCondition!, expression: e.target.value })} placeholder="Expression, e.g.: formStep >= 2" className="condition-input" />
                      <input type="text" value={editingCondition?.description || ''} onChange={(e) => setEditingCondition({ ...editingCondition!, description: e.target.value })} placeholder="Description (optional)" className="condition-input" />
                      <div className="condition-buttons">
                        <button type="button" onClick={handleSaveCondition} className="btn-save-condition">✅ Add</button>
                        <button type="button" onClick={() => { setEditingCondition(null); setIsAddingConditionFor(null); }} className="btn-cancel-condition">❌ Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <button type="button" onClick={() => handleAddCondition('enabledWhen')} className="btn-add-condition btn-add-condition-enabled">➕ Add Enabled When</button>
                  )}
                </div>
              </div>

              {/* Validation Set Section */}
              <div className="form-group">
                <label>🛡️ Validation Set</label>
                <select
                  value={editingElement.validationSetId || ''}
                  onChange={(e) => setEditingElement({ ...editingElement, validationSetId: e.target.value || undefined })}
                >
                  <option value="">-- No validation set (use inline) --</option>
                  {validationSets.map(vs => (
                    <option key={vs.id} value={vs.id}>{vs.name} ({vs.rules.length} rules)</option>
                  ))}
                </select>
                {editingElement.validationSetId && (() => {
                  const vs = validationSets.find(v => v.id === editingElement.validationSetId)
                  if (!vs) return <p className="condition-empty">Validation set not found</p>
                  return (
                    <div className="validation-set-preview">
                      <strong>{vs.name}</strong>
                      <div className="validation-rules-list">
                        {vs.rules.map(rule => (
                          <div key={rule.id} className="validation-rule-item">
                            <span className="rule-type">{rule.type}</span>
                            {rule.value !== undefined && <span className="rule-value">: {String(rule.value)}</span>}
                            {rule.errorCode && <code className="rule-error-code">{rule.errorCode}</code>}
                            {rule.message && <span className="rule-message">{rule.message}</span>}
                          </div>
                        ))}
                      </div>
                      {/* Field error expectations generated from validation rules */}
                      <div className="field-error-expectations">
                        <strong>Field Error Expectations</strong>
                        <div className="field-errors-list">
                          {vs.rules.map(rule => {
                            const expectation = (() => {
                              switch (rule.type) {
                                case 'required': return `Field is empty or not filled in`
                                case 'minLength': return `Input shorter than ${rule.value} characters`
                                case 'maxLength': return `Input longer than ${rule.value} characters`
                                case 'pattern': return `Input does not match pattern: ${rule.value}`
                                case 'min': return `Value less than ${rule.value}`
                                case 'max': return `Value greater than ${rule.value}`
                                case 'custom': return rule.message || `Custom validation fails`
                                default: return `Validation rule "${rule.type}" fails`
                              }
                            })()
                            return (
                              <div key={rule.id} className="field-error-item">
                                <span className="field-error-condition">{expectation}</span>
                                {rule.errorCode && <code className="error-code-badge">{rule.errorCode}</code>}
                                <span className="field-error-message">{rule.message || '(no message defined)'}</span>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  )
                })()}
              </div>

              <div className="form-group">
                <label>⚠️ Process Errors ({(editingElement.errorScenarios || []).filter(e => (e.type || 'process') !== 'field').length})</label>
                <small style={{ color: '#888', fontSize: '0.8rem', display: 'block', marginBottom: '6px' }}>Business/process-level errors only. Field validation errors are generated from Validation Sets.</small>
                <div className="error-scenarios-list">
                  {(() => {
                    const processErrors = (editingElement.errorScenarios || []).filter(e => (e.type || 'process') !== 'field')
                    return processErrors.length > 0 ? (
                      <div className="errors-grid">
                        {processErrors.map(error => {
                          const fieldKeywords = /required|empty|verplicht|format|pattern|patroon|length|lengte|minimum|maximum|invalid|ongeldig/i
                          const isLegacyField = !error.type && fieldKeywords.test(error.condition + ' ' + error.message)
                          return (
                            <div key={error.id} className={`error-item ${isLegacyField ? 'error-item-legacy' : ''}`}>
                              <div className="error-content">
                                <strong>{error.condition}</strong>
                                {error.errorCode && <code className="error-code-badge">{error.errorCode}</code>}
                                {isLegacyField && <span className="legacy-badge">Legacy - may be field validation</span>}
                                <p>{error.message}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteError(error.id)}
                                className="btn-delete-error"
                                title="Delete error"
                              >
                                🗑️
                              </button>
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <p style={{ color: '#999', fontSize: '0.9rem', margin: '8px 0' }}>No process errors added yet</p>
                    )
                  })()}

                  {!isAddingError ? (
                    <button type="button" onClick={handleAddErrorScenario} className="btn-add-error">
                      ➕ Add Process Error
                    </button>
                  ) : (
                    <div className="error-form">
                      <input
                        type="text"
                        value={editingError?.condition || ''}
                        onChange={(e) => setEditingError({ ...editingError!, condition: e.target.value })}
                        placeholder="When does this error occur? E.g.: 'Server timeout', 'Payment declined'"
                        className="error-input"
                      />
                      <input
                        type="text"
                        value={editingError?.errorCode || ''}
                        onChange={(e) => setEditingError({ ...editingError!, errorCode: e.target.value })}
                        placeholder="Error code (optional), e.g.: 'ERR_TIMEOUT', 'ERR_PAYMENT'"
                        className="error-input"
                      />
                      <input
                        type="text"
                        value={editingError?.message || ''}
                        onChange={(e) => setEditingError({ ...editingError!, message: e.target.value })}
                        placeholder="Error message, e.g.: 'Service unavailable, please try again'"
                        className="error-input"
                      />
                      <div className="error-buttons">
                        <button type="button" onClick={handleSaveError} className="btn-save-error">
                          ✅ Add
                        </button>
                        <button type="button" onClick={() => { setEditingError(null); setIsAddingError(false); }} className="btn-cancel-error">
                          ❌ Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label>✅ Expected Outcomes ({(editingElement.successScenarios || []).filter(s => (s.type || 'outcome') !== 'field').length})</label>
                <small style={{ color: '#888', fontSize: '0.8rem', display: 'block', marginBottom: '6px' }}>Process-level expected outcomes. Field-level successes are derived from validation rules.</small>
                <div className="success-scenarios-list">
                  {(() => {
                    const outcomes = (editingElement.successScenarios || []).filter(s => (s.type || 'outcome') !== 'field')
                    return outcomes.length > 0 ? (
                      <div className="successes-grid">
                        {outcomes.map(success => (
                          <div key={success.id} className="success-item">
                            <div className="success-content">
                              <strong>{success.condition}</strong>
                              <p>{success.result}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteSuccess(success.id)}
                              className="btn-delete-success"
                              title="Delete outcome"
                            >
                              🗑️
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ color: '#999', fontSize: '0.9rem', margin: '8px 0' }}>No expected outcomes added yet</p>
                    )
                  })()}

                  {!isAddingSuccess ? (
                    <button type="button" onClick={handleAddSuccessScenario} className="btn-add-success">
                      ➕ Add Expected Outcome
                    </button>
                  ) : (
                    <div className="success-form">
                      <input
                        type="text"
                        value={editingSuccess?.condition || ''}
                        onChange={(e) => setEditingSuccess({ ...editingSuccess!, condition: e.target.value })}
                        placeholder="When is this successful? E.g.: 'Form submitted correctly'"
                        className="success-input"
                      />
                      <input
                        type="text"
                        value={editingSuccess?.result || ''}
                        onChange={(e) => setEditingSuccess({ ...editingSuccess!, result: e.target.value })}
                        placeholder="What happens? E.g.: 'Redirect to dashboard', 'Confirmation shown'"
                        className="success-input"
                      />
                      <div className="success-buttons">
                        <button type="button" onClick={handleSaveSuccess} className="btn-save-success">
                          ✅ Add
                        </button>
                        <button type="button" onClick={() => { setEditingSuccess(null); setIsAddingSuccess(false); }} className="btn-cancel-success">
                          ❌ Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label>📝 Notes</label>
                <textarea
                  value={editingElement.notes || ''}
                  onChange={(e) => setEditingElement({ ...editingElement, notes: e.target.value })}
                  placeholder="Additional notes for testers..."
                  rows={3}
                />
              </div>

              <div className="form-actions">
                <button onClick={handleSaveElement} className="btn-save">
                  💾 Save
                </button>
                <button onClick={handleSaveAndNext} className="btn-save-next">
                  💾➕ Save & Next
                </button>
                <button onClick={() => { setEditingElement(null); setIsAdding(false); }} className="btn-cancel">
                  ❌ Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button onClick={handleSaveAll} className="btn-primary">
            ✅ Save All & Close
          </button>
          <button onClick={onClose} className="btn-secondary">
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
