import { useState } from 'react'
import './PageElementEditor.css'

export interface ErrorScenario {
  id: string
  condition: string // Wanneer treedt deze error op?
  message: string   // Wat is de foutmelding?
}

export interface PageElement {
  id: string
  name: string
  type: 'input' | 'checkbox' | 'radio' | 'dropdown' | 'upload' | 'button' | 'link' | 'textarea' | 'datepicker' | 'search' | 'slider' | 'toggle'
  selector: string
  xpath?: string                    // Fallback selector van extension
  action?: 'click' | 'type' | 'select' | 'check' | 'uncheck' | 'hover' | 'upload'
  testValue?: string
  placeholder?: string              // Placeholder text van input velden
  options?: string[]                // Dropdown/radio opties
  validation?: {                    // HTML5 validatie attributen
    required?: boolean
    pattern?: string
    minLength?: number
    maxLength?: number
    min?: number
    max?: number
  }
  requirementType?: 'required' | 'conditional' | 'optional'
  errorScenarios?: ErrorScenario[]
  successBehavior?: string
  notes?: string
}

interface PageElementEditorProps {
  pageName: string
  elements: PageElement[]
  pageUrl?: string
  pageNotes?: string
  onSave: (elements: PageElement[], pageUrl?: string, pageNotes?: string) => void
  onClose: () => void
}

export function PageElementEditor({ pageName, elements, pageUrl = '', pageNotes = '', onSave, onClose }: PageElementEditorProps) {
  const [localElements, setLocalElements] = useState<PageElement[]>(elements)
  const [editingElement, setEditingElement] = useState<PageElement | null>(null)
  const [isAdding, setIsAdding] = useState(false)
  const [editingError, setEditingError] = useState<{ condition: string; message: string } | null>(null)
  const [isAddingError, setIsAddingError] = useState(false)
  const [localPageUrl, setLocalPageUrl] = useState(pageUrl)
  const [localPageNotes, setLocalPageNotes] = useState(pageNotes)

  const elementTypes = [
    { value: 'input', label: '📝 Input Field', icon: '📝' },
    { value: 'checkbox', label: '☑️ Checkbox', icon: '☑️' },
    { value: 'radio', label: '🔘 Radio Button', icon: '🔘' },
    { value: 'dropdown', label: '📋 Dropdown', icon: '📋' },
    { value: 'upload', label: '📤 Upload Field', icon: '📤' },
    { value: 'button', label: '🔘 Button', icon: '🔘' },
    { value: 'link', label: '🔗 Link', icon: '🔗' },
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
      alert('Naam is verplicht!')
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
    // Direct opslaan naar parent zodat wijzigingen niet verloren gaan
    onSave(updatedElements, localPageUrl, localPageNotes)
    
    setEditingElement(null)
    setIsAdding(false)
  }

  const handleSaveAndNext = () => {
    if (!editingElement) return
    
    if (!editingElement.name.trim()) {
      alert('Naam is verplicht!')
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
    // Direct opslaan naar parent zodat wijzigingen niet verloren gaan
    onSave(updatedElements, localPageUrl, localPageNotes)
    
    // Create a new element for next entry
    const newElement: PageElement = {
      id: `element_${Date.now()}`,
      name: '',
      type: editingElement.type, // Keep same type for convenience
      selector: '',
      action: editingElement.action, // Keep same action
      testValue: '',
      requirementType: 'optional',
      errorScenarios: [],
      notes: ''
    }
    setEditingElement(newElement)
    setIsAdding(true)
  }

  const handleDeleteElement = (id: string) => {
    if (confirm('Element verwijderen?')) {
      const updatedElements = localElements.filter(el => el.id !== id)
      setLocalElements(updatedElements)
      // Direct opslaan naar parent zodat wijzigingen niet verloren gaan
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
      alert('Conditie en boodschap zijn verplicht!')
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

  const handleSaveAll = () => {
    onSave(localElements, localPageUrl, localPageNotes)
    onClose()
  }

  const getTypeIcon = (type: string) => {
    return elementTypes.find(t => t.value === type)?.icon || '📝'
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content page-element-editor" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>📝 Elementen beheren: {pageName}</h2>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {!editingElement ? (
            <>
              <div className="page-details-section">
                <h3>📄 Pagina Details</h3>
                <div className="page-details-form">
                  <div className="form-group-inline">
                    <label>🌐 URL / Route</label>
                    <input
                      type="text"
                      value={localPageUrl}
                      onChange={(e) => setLocalPageUrl(e.target.value)}
                      onBlur={() => onSave(localElements, localPageUrl, localPageNotes)}
                      placeholder="Bijv: /login, https://app.example.com/dashboard"
                      className="page-detail-input"
                    />
                  </div>
                  <div className="form-group-inline">
                    <label>📝 Notities</label>
                    <textarea
                      value={localPageNotes}
                      onChange={(e) => setLocalPageNotes(e.target.value)}
                      onBlur={() => onSave(localElements, localPageUrl, localPageNotes)}
                      placeholder="Extra informatie over deze pagina..."
                      rows={2}
                      className="page-detail-textarea"
                    />
                  </div>
                </div>
              </div>

              <div className="elements-list">
                <h3>🔧 Elementen ({localElements.length})</h3>
                {localElements.length === 0 ? (
                  <div className="empty-state">
                    <p>Nog geen elementen toegevoegd</p>
                    <p>💡 Klik op "➕ Nieuw Element" om te beginnen</p>
                  </div>
                ) : (
                  <div className="elements-grid">
                    {localElements.map(element => (
                      <div key={element.id} className="element-card">
                        <div className="element-header">
                          <span className="element-icon">{getTypeIcon(element.type)}</span>
                          <strong>{element.name}</strong>
                          {element.requirementType === 'required' && <span className="required-badge">Verplicht</span>}
                          {element.requirementType === 'conditional' && <span className="conditional-badge">Conditioneel</span>}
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
                              <span className="label">Actie:</span>
                              <span>{element.action}</span>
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
                                  <li className="more-errors">... en {element.errorScenarios.length - 2} meer</li>
                                )}
                              </ul>
                            </div>
                          )}
                          {element.successBehavior && (
                            <div className="element-row success-info">
                              <span className="label">✅ Succes:</span>
                              <span>{element.successBehavior}</span>
                            </div>
                          )}
                        </div>
                        <div className="element-actions">
                          <button onClick={() => { setEditingElement(element); setIsAdding(false); }} className="btn-edit-small">
                            ✏️ Bewerk
                          </button>
                          <button onClick={() => handleDeleteElement(element.id)} className="btn-delete-small">
                            🗑️ Verwijder
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button onClick={handleAddElement} className="btn-add-element">
                ➕ Nieuw Element Toevoegen
              </button>
            </>
          ) : (
            <div className="element-form">
              <h3>{isAdding ? '➕ Nieuw Element' : '✏️ Element Bewerken'}</h3>
              
              <div className="form-group">
                <label>Element Naam *</label>
                <input
                  type="text"
                  value={editingElement.name}
                  onChange={(e) => setEditingElement({ ...editingElement, name: e.target.value })}
                  placeholder="Bijv: Email Input, Submit Button"
                />
              </div>

              <div className="form-group">
                <label>Type *</label>
                <select
                  value={editingElement.type}
                  onChange={(e) => {
                    const type = e.target.value as PageElement['type']
                    setEditingElement({ 
                      ...editingElement, 
                      type,
                      action: getDefaultAction(type) as PageElement['action']
                    })
                  }}
                >
                  {elementTypes.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Selector (CSS/data-testid)</label>
                <input
                  type="text"
                  value={editingElement.selector}
                  onChange={(e) => setEditingElement({ ...editingElement, selector: e.target.value })}
                  placeholder="#email, [data-testid='login-btn'] (optioneel)"
                />
              </div>

              <div className="form-group">
                <label>Actie</label>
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
                <label>Test Waarde</label>
                <input
                  type="text"
                  value={editingElement.testValue || ''}
                  onChange={(e) => setEditingElement({ ...editingElement, testValue: e.target.value })}
                  placeholder="Voorbeeld input of selectie"
                />
              </div>

              <div className="form-group">
                <label>Veld Verplicht Status</label>
                <select
                  value={editingElement.requirementType || 'optional'}
                  onChange={(e) => setEditingElement({ ...editingElement, requirementType: e.target.value as PageElement['requirementType'] })}
                >
                  <option value="optional">⚪ Niet verplicht (Optioneel)</option>
                  <option value="conditional">🟡 Conditioneel verplicht</option>
                  <option value="required">🔴 Verplicht</option>
                </select>
                <small style={{ color: '#666', fontSize: '0.85rem', marginTop: '4px', display: 'block' }}>
                  Conditioneel = verplicht onder bepaalde voorwaarden
                </small>
              </div>

              <div className="form-group">
                <label>❌ Error Scenario's ({editingElement.errorScenarios?.length || 0})</label>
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
                            title="Error verwijderen"
                          >
                            🗑️
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: '#999', fontSize: '0.9rem', margin: '8px 0' }}>Nog geen error scenario's toegevoegd</p>
                  )}
                  
                  {!isAddingError ? (
                    <button type="button" onClick={handleAddErrorScenario} className="btn-add-error">
                      ➕ Error Scenario Toevoegen
                    </button>
                  ) : (
                    <div className="error-form">
                      <input
                        type="text"
                        value={editingError?.condition || ''}
                        onChange={(e) => setEditingError({ ...editingError!, condition: e.target.value })}
                        placeholder="Wanneer treedt deze error op? Bijv: 'Veld leeg', 'Ongeldig formaat'"
                        className="error-input"
                      />
                      <input
                        type="text"
                        value={editingError?.message || ''}
                        onChange={(e) => setEditingError({ ...editingError!, message: e.target.value })}
                        placeholder="Error boodschap, bijv: 'Dit veld is verplicht'"
                        className="error-input"
                      />
                      <div className="error-buttons">
                        <button type="button" onClick={handleSaveError} className="btn-save-error">
                          ✅ Toevoegen
                        </button>
                        <button type="button" onClick={() => { setEditingError(null); setIsAddingError(false); }} className="btn-cancel-error">
                          ❌ Annuleren
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label>✅ Succes Gedrag</label>
                <input
                  type="text"
                  value={editingElement.successBehavior || ''}
                  onChange={(e) => setEditingElement({ ...editingElement, successBehavior: e.target.value })}
                  placeholder="Bijv: 'Groen vinkje verschijnt', 'Ga naar volgende stap'"
                />
                <small style={{ color: '#666', fontSize: '0.85rem', marginTop: '4px', display: 'block' }}>
                  Wat gebeurt er als de actie succesvol is?
                </small>
              </div>

              <div className="form-group">
                <label>📝 Notities</label>
                <textarea
                  value={editingElement.notes || ''}
                  onChange={(e) => setEditingElement({ ...editingElement, notes: e.target.value })}
                  placeholder="Extra opmerkingen voor testers..."
                  rows={3}
                />
              </div>

              <div className="form-actions">
                <button onClick={handleSaveElement} className="btn-save">
                  💾 Opslaan
                </button>
                <button onClick={handleSaveAndNext} className="btn-save-next">
                  💾➕ Opslaan & Volgende
                </button>
                <button onClick={() => { setEditingElement(null); setIsAdding(false); }} className="btn-cancel">
                  ❌ Annuleren
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button onClick={handleSaveAll} className="btn-primary">
            ✅ Alles Opslaan & Sluiten
          </button>
          <button onClick={onClose} className="btn-secondary">
            Annuleren
          </button>
        </div>
      </div>
    </div>
  )
}
