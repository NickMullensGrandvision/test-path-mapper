import { useState } from 'react'
import { TestPath } from '../App'
import { PageElement, PageElementEditor } from './PageElementEditor'
import './NodeLibrary.css'

export interface NodeTemplate {
  id: string
  label: string
  type: 'page'
  description?: string
  url?: string
  pageNotes?: string
  elements?: PageElement[]
  createdAt: Date
}

interface NodeLibraryProps {
  onAddTemplate: (template: NodeTemplate) => void
  onDeleteTemplate: (id: string) => void
  templates: NodeTemplate[]
  testPaths?: TestPath[]
}

export function NodeLibrary({ templates, onAddTemplate, onDeleteTemplate, testPaths = [] }: NodeLibraryProps) {
  const [newLabel, setNewLabel] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [editingTemplate, setEditingTemplate] = useState<NodeTemplate | null>(null)

  // Find which paths use this template
  const getPathsUsingTemplate = (templateLabel: string) => {
    return testPaths.filter(path => 
      path.steps.some(step => step.type === 'page' && step.label === templateLabel)
    )
  }

  const handleAddTemplate = () => {
    if (!newLabel.trim()) {
      alert('Geef een naam aan de pagina!')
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
    alert(`Pagina "${template.label}" toegevoegd aan bibliotheek!`)
  }

  return (
    <div className="node-library">
      <div className="library-header">
        <h2>📄 Pagina Bibliotheek</h2>
        <p>Maak herbruikbare pagina's die je snel kunt toevoegen aan je flows</p>
      </div>

      <div className="add-template-section">
        <h3>➕ Nieuwe pagina toevoegen</h3>
        <div className="template-form">
          <input
            type="text"
            placeholder="Naam van de pagina..."
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            className="template-input"
          />
          <input
            type="text"
            placeholder="Beschrijving (optioneel)..."
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            className="template-input"
          />
          <button onClick={handleAddTemplate} className="btn-add">
            ➕ Toevoegen
          </button>
        </div>
      </div>

      <div className="templates-section">
        <h3>📚 Beschikbare pagina's ({templates.length})</h3>
        
        {templates.length === 0 ? (
          <div className="empty-state">
            <p>Nog geen pagina's in de bibliotheek</p>
            <p>💡 Voeg hierboven je eerste pagina toe</p>
          </div>
        ) : (
          <div className="templates-grid">
            {templates.map((template) => {
              const usedInPaths = getPathsUsingTemplate(template.label)
              return (
                <div key={template.id} className="template-card">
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
                      <strong>📝 Notities:</strong> {template.pageNotes}
                    </div>
                  )}
                  
                  {template.elements && template.elements.length > 0 && (
                    <div className="template-elements">
                      <strong>🔧 Elementen ({template.elements.length}):</strong>
                      <ul>
                        {template.elements.slice(0, 3).map(element => (
                          <li key={element.id}>
                            {element.name} 
                            <span className="element-type-badge">{element.type}</span>
                            {element.requirementType === 'required' && <span className="req-badge req-required">!</span>}
                            {element.requirementType === 'conditional' && <span className="req-badge req-conditional">?</span>}
                          </li>
                        ))}
                        {template.elements.length > 3 && (
                          <li className="more-elements">... en {template.elements.length - 3} meer</li>
                        )}
                      </ul>
                    </div>
                  )}
                  
                  <div className="template-meta">
                    <span className="template-type">page</span>
                    <span className="usage-count" title="Gebruikt in aantal flows">
                      🔗 {usedInPaths.length}
                    </span>
                  </div>

                  {usedInPaths.length > 0 && (
                    <div className="used-in-paths">
                      <strong>Gebruikt in:</strong>
                      <ul>
                        {usedInPaths.map(path => (
                          <li key={path.id}>{path.name}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  <div className="template-actions">
                    <button 
                      className="btn-edit"
                      onClick={() => setEditingTemplate(template)}
                      title="Bewerk pagina details en elementen"
                    >
                      ✏️ Bewerk
                    </button>
                    <button 
                      className="btn-use"
                      onClick={() => {
                        navigator.clipboard.writeText(JSON.stringify({
                          label: template.label,
                          type: template.type,
                          description: template.description
                        }))
                        alert(`"${template.label}" gekopieerd! Gebruik Ctrl+V in Flow Builder.`)
                      }}
                    >
                      📋 Kopieer
                    </button>
                    <button 
                      className="btn-delete-small"
                      onClick={() => {
                        if (confirm(`Pagina "${template.label}" verwijderen?`)) {
                          onDeleteTemplate(template.id)
                        }
                      }}
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              )
            })}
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
          onSave={(elements, pageUrl, pageNotes) => {
            const updatedTemplate: NodeTemplate = {
              ...editingTemplate,
              elements,
              url: pageUrl,
              pageNotes: pageNotes
            }
            onAddTemplate(updatedTemplate)
            setEditingTemplate(null)
          }}
          onClose={() => setEditingTemplate(null)}
        />
      )}
    </div>
  )
}