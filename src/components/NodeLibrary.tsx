import { useState, useRef } from 'react'
import { TestPath } from '../App'
import { PageElement, PageElementEditor, type ValidationSet, type ValidationRule } from './PageElementEditor'
import { exportPageDataToExcel, importPageConditionsFromExcel } from '../utils/excelImport'
import './NodeLibrary.css'

// Interface for extension recording import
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

export interface NodeTemplate {
  id: string
  label: string
  type: 'page'
  description?: string
  url?: string
  screenshot?: string              // Base64 screenshot from extension recording
  pageNotes?: string
  elements?: PageElement[]
  recordedAt?: Date                // When recorded via extension
  createdAt: Date
}

interface NodeLibraryProps {
  onAddTemplate: (template: NodeTemplate, oldLabel?: string) => void
  onDeleteTemplate: (id: string) => void
  templates: NodeTemplate[]
  testPaths?: TestPath[]
  validationSets?: ValidationSet[]
  onAddValidationSet?: (vs: ValidationSet) => void
  onDeleteValidationSet?: (id: string) => void
}

export function NodeLibrary({ templates, onAddTemplate, onDeleteTemplate, testPaths = [], validationSets = [], onAddValidationSet, onDeleteValidationSet }: NodeLibraryProps) {
  const [newLabel, setNewLabel] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [editingTemplate, setEditingTemplate] = useState<NodeTemplate | null>(null)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const pageDataImportRef = useRef<HTMLInputElement>(null)
  // Validation set management state
  const [showVsManager, setShowVsManager] = useState(false)
  const [editingVs, setEditingVs] = useState<ValidationSet | null>(null)
  const [newVsName, setNewVsName] = useState('')
  const [newRuleType, setNewRuleType] = useState<ValidationRule['type']>('required')
  const [newRuleValue, setNewRuleValue] = useState('')
  const [newRuleErrorCode, setNewRuleErrorCode] = useState('')
  const [newRuleMessage, setNewRuleMessage] = useState('')

  // Find which paths use this template
  const getPathsUsingTemplate = (templateLabel: string) => {
    return testPaths.filter(path => 
      path.steps.some(step => step.type === 'page' && step.label === templateLabel)
    );
  }

  // Import recorded page from extension JSON
  const handleImportRecording = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data: RecordedPage = JSON.parse(e.target?.result as string)

        // Map extension element types to PageElement types
        const mapElementType = (type: string): PageElement['type'] => {
          const typeMap: Record<string, PageElement['type']> = {
            'text': 'input',
            'email': 'input',
            'password': 'input',
            'number': 'input',
            'tel': 'input',
            'url': 'input',
            'checkbox': 'checkbox',
            'radio': 'radio',
            'select': 'dropdown',
            'file': 'upload',
            'submit': 'button',
            'button': 'button',
            'a': 'link',
            'textarea': 'textarea',
            'date': 'datepicker',
            'search': 'search',
            'range': 'slider',
          }
          return typeMap[type.toLowerCase()] || 'input'
        }

        // Map extension action based on type
        const getDefaultAction = (type: PageElement['type']): PageElement['action'] => {
          const actionMap: Record<string, PageElement['action']> = {
            'input': 'type',
            'textarea': 'type',
            'search': 'type',
            'checkbox': 'check',
            'radio': 'check',
            'dropdown': 'select',
            'datepicker': 'select',
            'button': 'click',
            'link': 'click',
            'upload': 'upload',
            'slider': 'type',
            'toggle': 'click',
          }
          return actionMap[type] || 'click'
        }

        // Convert recorded elements to PageElements
        const elements: PageElement[] = data.elements.map((el, index) => {
          const elementType = mapElementType(el.type)
          return {
            id: `recorded_${Date.now()}_${index}`,
            name: el.name || `Element ${index + 1}`,
            type: elementType,
            selector: el.selector,
            xpath: el.xpath,
            placeholder: el.placeholder,
            options: el.options,
            validation: el.validation,
            action: getDefaultAction(elementType),
            requirementType: el.validation?.required ? 'required' : 'optional',
          }
        })

        // Create NodeTemplate from recording
        const template: NodeTemplate = {
          id: `recorded_${Date.now()}`,
          label: data.title || 'Recorded Page',
          type: 'page',
          url: data.url,
          screenshot: data.screenshot,
          elements,
          recordedAt: new Date(data.recordedAt),
          createdAt: new Date(),
        }

        onAddTemplate(template)
        alert(`Page "${template.label}" imported with ${elements.length} elements!`)

        // Reset file input
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
      } catch (error) {
        alert(`Error importing: ${error}`)
      }
    }
    reader.readAsText(file)
  }

  const handleAddTemplate = () => {
    if (!newLabel.trim()) {
      alert('Please enter a page name!')
      return
    }

    const template: NodeTemplate = {
      id: `template_${Date.now()}`,
      label: newLabel.trim(),
      type: 'page',
      description: newDescription.trim() || undefined,
      createdAt: new Date()
    }

    onAddTemplate(template)
    setNewLabel('')
    setNewDescription('')
    alert(`Page "${template.label}" added to library!`)
  }

  return (
    <div className="node-library">
      {/* Sidebar with actions on the left */}
      <div className="library-sidebar">
        <div className="sidebar-section">
          <h3>New page:</h3>
          <input
            type="text"
            placeholder="Name..."
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            className="sidebar-input"
          />
          <input
            type="text"
            placeholder="Description..."
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            className="sidebar-input"
          />
          <button onClick={handleAddTemplate} className="btn-add">➕ Add</button>
        </div>
        <div className="sidebar-section">
          <h3>Import / Export:</h3>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImportRecording}
            style={{ display: 'none' }}
            id="recording-import"
          />
          <button
            className="btn-import"
            onClick={() => fileInputRef.current?.click()}
            title="Import page recording from browser extension"
          >
            📥 Import Recording
          </button>
          <button
            className="btn-import"
            onClick={() => exportPageDataToExcel(templates, validationSets)}
            title="Export all page data to Excel (elements, conditions, validation sets)"
          >
            📤 Export Page Data
          </button>
          <input
            ref={pageDataImportRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={async (event) => {
              const file = event.target.files?.[0]
              if (!file) return
              try {
                const result = await importPageConditionsFromExcel(file, templates)
                result.templates.forEach(t => onAddTemplate(t))
                result.validationSets.forEach(vs => onAddValidationSet?.(vs))
                alert(`Imported conditions for ${result.templates.length} templates and ${result.validationSets.length} validation sets`)
              } catch (error) {
                alert(`Import error: ${error}`)
              }
              if (pageDataImportRef.current) pageDataImportRef.current.value = ''
            }}
            style={{ display: 'none' }}
            id="page-data-import"
          />
          <button
            className="btn-import"
            onClick={() => pageDataImportRef.current?.click()}
            title="Import page conditions and validation sets from Excel"
          >
            📥 Import Page Data
          </button>
        </div>
        <div className="sidebar-section">
          <h3>Selection:</h3>
          <button
            className="btn-edit"
            disabled={!selectedTemplateId}
            onClick={() => {
              const t = templates.find(t => t.id === selectedTemplateId)
              if (t) setEditingTemplate(t)
            }}
          >
            ✏️ Edit
          </button>
          <button
            className="btn-use"
            disabled={!selectedTemplateId}
            onClick={() => {
              const t = templates.find(t => t.id === selectedTemplateId)
              if (t) {
                const newTemplate = {
                  ...t,
                  id: `template_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
                  label: `Copy of ${t.label}`,
                  createdAt: new Date()
                }
                onAddTemplate(newTemplate)
                alert(`Copy created: ${newTemplate.label}`)
              }
            }}
          >
            📋 Duplicate
          </button>
          <button
            className="btn-delete-small"
            disabled={!selectedTemplateId}
            onClick={() => {
              const t = templates.find(t => t.id === selectedTemplateId)
              if (t && confirm(`Delete page "${t.label}"?`)) {
                onDeleteTemplate(t.id)
                setSelectedTemplateId(null)
              }
            }}
          >
            🗑️ Delete
          </button>
          <span className="selection-count">
            {selectedTemplateId ? templates.find(t => t.id === selectedTemplateId)?.label || '' : 'No selection'}
          </span>
        </div>
      </div>
      {/* Main content with page list in the center */}
      <div className="library-main">
        <div className="library-header">
          <h2>📄 Page Library</h2>
          <p>Create reusable pages you can quickly add to your flows</p>
        </div>
        <div className="templates-section">
          <h3>📚 Available pages ({templates.length})</h3>
          {templates.length === 0 ? (
            <div className="empty-state">
              <p>No pages in the library yet</p>
              <p>💡 Add your first page on the left</p>
            </div>
          ) : (
            <div className="library-pages-list">
              <div className="templates-grid">
                {templates.map((template) => {
                  const usedInPaths = getPathsUsingTemplate(template.label)
                  const isSelected = selectedTemplateId === template.id
                  return (
                    <div
                      key={template.id}
                      className={`template-card${isSelected ? ' selected' : ''}`}
                      tabIndex={0}
                      onClick={() => setSelectedTemplateId(template.id)}
                      onKeyDown={e => { if (e.key === 'Enter') setSelectedTemplateId(template.id) }}
                      style={{ cursor: 'pointer', border: isSelected ? '2px solid #007bff' : undefined }}
                    >
                      <div className="template-header">
                        <span className="template-icon">📄</span>
                        <h4>{template.label}</h4>
                      </div>
                      {template.description && (
                        <p className="template-description">{template.description}</p>
                      )}
                      {template.url && (
                        <div className="template-url">
                          <strong>🌐 URL:</strong> <code>{template.url}</code>
                        </div>
                      )}
                      {template.pageNotes && (
                        <div className="template-page-notes">
                          <strong>📝 Notes:</strong> {template.pageNotes}
                        </div>
                      )}
                      {template.elements && template.elements.length > 0 && (
                        <div className="template-elements">
                          <strong>🔧 Elements ({template.elements.length}):</strong>
                          <div className="element-table" role="table" aria-label="Elements overview">
                            <div className="element-row element-header" role="row">
                              <div className="element-col element-col-name" role="columnheader">Name</div>
                              <div className="element-col element-col-type" role="columnheader">Type</div>
                              <div className="element-col element-col-status" role="columnheader">Status</div>
                            </div>
                            {template.elements.map(element => (
                              <div className="element-row" role="row" key={element.id}>
                                <div className="element-col element-col-name" role="cell">
                                  <span
                                    className="element-label-ellipsis"
                                    title={element.name}
                                    tabIndex={0}
                                    aria-label={element.name}
                                  >
                                    {element.name}
                                  </span>
                                </div>
                                <div className="element-col element-col-type" role="cell">
                                  <span className="element-type-badge">{element.type}</span>
                                </div>
                                <div className="element-col element-col-status" role="cell">
                                  {element.requirementType === 'required' && (
                                    <span className="req-badge req-required" aria-label="Required" title="Required">🔴</span>
                                  )}
                                  {element.requirementType === 'conditional' && (
                                    <span className="req-badge req-conditional" aria-label="Conditional" title="Conditional">🟡</span>
                                  )}
                                  {element.requirementType === 'optional' && (
                                    <span className="req-badge req-optional" aria-label="Optional" title="Optional">🔵</span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="template-meta">
                        <span className="template-type">page</span>
                        <span className="usage-count" title="Used in flows">
                          🔗 {usedInPaths.length}
                        </span>
                      </div>
                      {usedInPaths.length > 0 && (
                        <div className="used-in-paths">
                          <strong>Used in:</strong>
                          <ul>
                            {usedInPaths.map(path => (
                              <li key={path.id}>{path.name}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
        {/* Validation Sets Section */}
        <div className="templates-section" style={{ marginTop: '24px' }}>
          <h3>
            🛡️ Validation Sets ({validationSets.length})
            <button
              onClick={() => setShowVsManager(!showVsManager)}
              style={{ marginLeft: '12px', fontSize: '0.85rem', padding: '4px 12px', background: '#7b1fa2', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
            >
              {showVsManager ? 'Hide' : 'Manage'}
            </button>
          </h3>
          {showVsManager && (
            <div className="vs-manager">
              {/* Create new validation set */}
              <div className="vs-create-form">
                <input
                  type="text"
                  placeholder="New validation set name..."
                  value={newVsName}
                  onChange={(e) => setNewVsName(e.target.value)}
                  className="sidebar-input"
                  style={{ marginBottom: '8px' }}
                />
                <button
                  onClick={() => {
                    if (!newVsName.trim()) { alert('Name is required!'); return }
                    const vs: ValidationSet = {
                      id: `vs_${Date.now()}`,
                      name: newVsName.trim(),
                      rules: [],
                    }
                    onAddValidationSet?.(vs)
                    setNewVsName('')
                    setEditingVs(vs)
                  }}
                  className="btn-add"
                  style={{ marginBottom: '16px' }}
                >
                  ➕ New Validation Set
                </button>
              </div>

              {/* List existing validation sets */}
              {validationSets.length === 0 ? (
                <p style={{ color: '#999', fontSize: '0.9rem' }}>No validation sets yet. Create one above.</p>
              ) : (
                <div className="vs-list">
                  {validationSets.map(vs => (
                    <div key={vs.id} className={`vs-card${editingVs?.id === vs.id ? ' vs-card-active' : ''}`}>
                      <div className="vs-card-header">
                        <strong>{vs.name}</strong>
                        <span style={{ color: '#777', fontSize: '0.85rem' }}>{vs.rules.length} rules</span>
                        <div className="vs-card-actions">
                          <button
                            onClick={() => setEditingVs(editingVs?.id === vs.id ? null : vs)}
                            className="btn-edit-small"
                            style={{ padding: '2px 8px', fontSize: '0.8rem' }}
                          >
                            {editingVs?.id === vs.id ? 'Close' : 'Edit'}
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Delete validation set "${vs.name}"?`)) {
                                onDeleteValidationSet?.(vs.id)
                                if (editingVs?.id === vs.id) setEditingVs(null)
                              }
                            }}
                            className="btn-delete-small"
                            style={{ padding: '2px 8px', fontSize: '0.8rem' }}
                          >
                            🗑️
                          </button>
                        </div>
                      </div>

                      {/* Inline rule editor */}
                      {editingVs?.id === vs.id && (
                        <div className="vs-rules-editor">
                          {vs.rules.length > 0 && (
                            <div className="vs-rules-list">
                              {vs.rules.map(rule => (
                                <div key={rule.id} className="vs-rule-row">
                                  <span className="rule-type">{rule.type}</span>
                                  {rule.value !== undefined && rule.value !== '' && <span className="rule-value">: {String(rule.value)}</span>}
                                  {rule.errorCode && <code className="rule-error-code">{rule.errorCode}</code>}
                                  {rule.message && <span className="rule-message">{rule.message}</span>}
                                  <button
                                    onClick={() => {
                                      const updated = { ...vs, rules: vs.rules.filter(r => r.id !== rule.id) }
                                      onAddValidationSet?.(updated)
                                      setEditingVs(updated)
                                    }}
                                    style={{ background: '#c62828', color: 'white', border: 'none', borderRadius: '3px', padding: '1px 6px', cursor: 'pointer', marginLeft: 'auto', fontSize: '0.8rem' }}
                                  >
                                    ✕
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="vs-add-rule">
                            <select value={newRuleType} onChange={(e) => setNewRuleType(e.target.value as ValidationRule['type'])} style={{ padding: '6px', borderRadius: '4px', border: '1px solid #ccc' }}>
                              <option value="required">required</option>
                              <option value="minLength">minLength</option>
                              <option value="maxLength">maxLength</option>
                              <option value="pattern">pattern</option>
                              <option value="min">min</option>
                              <option value="max">max</option>
                              <option value="custom">custom</option>
                            </select>
                            <input type="text" placeholder="Value" value={newRuleValue} onChange={(e) => setNewRuleValue(e.target.value)} style={{ padding: '6px', borderRadius: '4px', border: '1px solid #ccc', width: '80px' }} />
                            <input type="text" placeholder="Error code" value={newRuleErrorCode} onChange={(e) => setNewRuleErrorCode(e.target.value)} style={{ padding: '6px', borderRadius: '4px', border: '1px solid #ccc', width: '100px' }} />
                            <input type="text" placeholder="Message" value={newRuleMessage} onChange={(e) => setNewRuleMessage(e.target.value)} style={{ padding: '6px', borderRadius: '4px', border: '1px solid #ccc', flex: 1 }} />
                            <button
                              onClick={() => {
                                const newRule: ValidationRule = {
                                  id: `rule_${Date.now()}`,
                                  type: newRuleType,
                                  value: newRuleValue || undefined,
                                  errorCode: newRuleErrorCode || undefined,
                                  message: newRuleMessage || undefined,
                                }
                                const updated = { ...vs, rules: [...vs.rules, newRule] }
                                onAddValidationSet?.(updated)
                                setEditingVs(updated)
                                setNewRuleValue('')
                                setNewRuleErrorCode('')
                                setNewRuleMessage('')
                              }}
                              style={{ background: '#4caf50', color: 'white', border: 'none', borderRadius: '4px', padding: '6px 12px', cursor: 'pointer', fontWeight: 600 }}
                            >
                              ➕ Add Rule
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Page Element Editor Modal */}
        {editingTemplate && (
          <PageElementEditor
            pageName={editingTemplate.label}
            elements={editingTemplate.elements || []}
            pageUrl={editingTemplate.url || ''}
            pageNotes={editingTemplate.pageNotes || ''}
            validationSets={validationSets}
            onSave={(elements, pageUrl, pageNotes, newLabel) => {
              const oldLabel = editingTemplate.label;
              const updatedTemplate: NodeTemplate = {
                ...editingTemplate,
                label: newLabel?.trim() || editingTemplate.label,
                elements,
                url: pageUrl,
                pageNotes: pageNotes
              }
              // Pass old label for sync
              onAddTemplate(updatedTemplate, oldLabel)
              setEditingTemplate(null)
            }}
            onClose={() => setEditingTemplate(null)}
          />
        )}
      </div>
    </div>
  )


}