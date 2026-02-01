import { useState, useRef } from 'react'
import { TestPath } from '../App'
import { PageElement, PageElementEditor } from './PageElementEditor'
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
}

export function NodeLibrary({ templates, onAddTemplate, onDeleteTemplate, testPaths = [] }: NodeLibraryProps) {
  const [newLabel, setNewLabel] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [editingTemplate, setEditingTemplate] = useState<NodeTemplate | null>(null)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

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
          <h3>Import:</h3>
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
        {/* Page Element Editor Modal */}
        {editingTemplate && (
          <PageElementEditor
            pageName={editingTemplate.label}
            elements={editingTemplate.elements || []}
            pageUrl={editingTemplate.url || ''}
            pageNotes={editingTemplate.pageNotes || ''}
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