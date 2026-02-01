import { useState } from 'react'
import './PageElementEditor.css'

export interface ErrorScenario {
  id: string
  condition: string // When does this error occur?
  message: string   // What is the error message?
}

export interface SuccessScenario {
  id: string
  condition: string // When is this successful?
  result: string    // What happens then?
}

export interface ConditionalScenario {
  id: string
  condition: string // When does this field become required?
  reason: string    // Why is it required then?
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
}

interface PageElementEditorProps {
  pageName: string
  elements: PageElement[]
  pageUrl?: string
  pageNotes?: string
  onSave: (elements: PageElement[], pageUrl?: string, pageNotes?: string, newLabel?: string) => void
  onClose: () => void
}

export function PageElementEditor({ pageName, elements, pageUrl = '', pageNotes = '', onSave, onClose }: PageElementEditorProps) {
  const [localElements, setLocalElements] = useState<PageElement[]>(elements)
  const [editingElement, setEditingElement] = useState<PageElement | null>(null)
  const [isAdding, setIsAdding] = useState(false)
  const [editingError, setEditingError] = useState<{ condition: string; message: string } | null>(null)
  const [isAddingError, setIsAddingError] = useState(false)
  const [editingSuccess, setEditingSuccess] = useState<{ condition: string; result: string } | null>(null)
  const [isAddingSuccess, setIsAddingSuccess] = useState(false)
  const [editingConditional, setEditingConditional] = useState<{ condition: string; reason: string } | null>(null)
  const [isAddingConditional, setIsAddingConditional] = useState(false)
  const [localPageUrl, setLocalPageUrl] = useState(pageUrl)
  const [localPageNotes, setLocalPageNotes] = useState(pageNotes)
  const [localLabel, setLocalLabel] = useState(pageName)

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

  const handleSaveElement = () => {
    if (!editingElement) return

    if (!editingElement.name.trim()) {
      alert('Name is required!')
      return
    }

    let updatedElements: PageElement[]
    if (isAdding) {
      updatedElements = [...localElements, editingElement]
    } else {
      updatedElements = localElements.map(el =>
        el.id === editingElement.id ? editingElement : el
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

    let updatedElements: PageElement[]
    if (isAdding) {
      updatedElements = [...localElements, editingElement]
    } else {
      updatedElements = localElements.map(el =>
        el.id === editingElement.id ? editingElement : el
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
    setEditingError({ condition: '', message: '' })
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
      message: editingError.message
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
      result: editingSuccess.result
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
                          {element.errorScenarios && element.errorScenarios.length > 0 && (
                            <div className="error-scenarios-summary">
                              <strong>❌ Errors ({element.errorScenarios.length}):</strong>
                              <ul>
                                {element.errorScenarios.slice(0, 2).map(err => (
                                  <li key={err.id}>
                                    <em>{err.condition}:</em> {err.message}
                                  </li>
                                ))}
                                {element.errorScenarios.length > 2 && (
                                  <li className="more-errors">... and {element.errorScenarios.length - 2} more</li>
                                )}
                              </ul>
                            </div>
                          )}
                          {element.successScenarios && element.successScenarios.length > 0 && (
                            <div className="success-scenarios-summary">
                              <strong>✅ Success ({element.successScenarios.length}):</strong>
                              <ul>
                                {element.successScenarios.slice(0, 2).map(suc => (
                                  <li key={suc.id}>
                                    <em>{suc.condition}:</em> {suc.result}
                                  </li>
                                ))}
                                {element.successScenarios.length > 2 && (
                                  <li className="more-successes">... and {element.successScenarios.length - 2} more</li>
                                )}
                              </ul>
                            </div>
                          )}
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

              <div className="form-group">
                <label>❌ Error Scenarios ({editingElement.errorScenarios?.length || 0})</label>
                <div className="error-scenarios-list">
                  {editingElement.errorScenarios && editingElement.errorScenarios.length > 0 ? (
                    <div className="errors-grid">
                      {editingElement.errorScenarios.map(error => (
                        <div key={error.id} className="error-item">
                          <div className="error-content">
                            <strong>{error.condition}</strong>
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
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: '#999', fontSize: '0.9rem', margin: '8px 0' }}>No error scenarios added yet</p>
                  )}

                  {!isAddingError ? (
                    <button type="button" onClick={handleAddErrorScenario} className="btn-add-error">
                      ➕ Add Error Scenario
                    </button>
                  ) : (
                    <div className="error-form">
                      <input
                        type="text"
                        value={editingError?.condition || ''}
                        onChange={(e) => setEditingError({ ...editingError!, condition: e.target.value })}
                        placeholder="When does this error occur? E.g.: 'Field empty', 'Invalid format'"
                        className="error-input"
                      />
                      <input
                        type="text"
                        value={editingError?.message || ''}
                        onChange={(e) => setEditingError({ ...editingError!, message: e.target.value })}
                        placeholder="Error message, e.g.: 'This field is required'"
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
                <label>✅ Success Scenarios ({editingElement.successScenarios?.length || 0})</label>
                <div className="success-scenarios-list">
                  {editingElement.successScenarios && editingElement.successScenarios.length > 0 ? (
                    <div className="successes-grid">
                      {editingElement.successScenarios.map(success => (
                        <div key={success.id} className="success-item">
                          <div className="success-content">
                            <strong>{success.condition}</strong>
                            <p>{success.result}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteSuccess(success.id)}
                            className="btn-delete-success"
                            title="Delete success scenario"
                          >
                            🗑️
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: '#999', fontSize: '0.9rem', margin: '8px 0' }}>No success scenarios added yet</p>
                  )}

                  {!isAddingSuccess ? (
                    <button type="button" onClick={handleAddSuccessScenario} className="btn-add-success">
                      ➕ Add Success Scenario
                    </button>
                  ) : (
                    <div className="success-form">
                      <input
                        type="text"
                        value={editingSuccess?.condition || ''}
                        onChange={(e) => setEditingSuccess({ ...editingSuccess!, condition: e.target.value })}
                        placeholder="When is this successful? E.g.: 'Valid email entered'"
                        className="success-input"
                      />
                      <input
                        type="text"
                        value={editingSuccess?.result || ''}
                        onChange={(e) => setEditingSuccess({ ...editingSuccess!, result: e.target.value })}
                        placeholder="What happens? E.g.: 'Green checkmark appears', 'Navigate to dashboard'"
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
