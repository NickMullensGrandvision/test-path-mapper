import React from 'react';

interface AddNodePanelProps {
  onAddNode: (type: string, templateId?: string) => void;
  isEditMode: boolean;
  editingId: string | null;
  availableFlows: any[];
}

export function AddNodePanel({ onAddNode, isEditMode, editingId, availableFlows }: AddNodePanelProps) {
  return (
    <div className="sidebar-section">
      <h3>Voeg toe:</h3>
      <button onClick={() => onAddNode('start')} className="btn-add btn-start" disabled={!isEditMode && editingId !== null}>🟢 Start</button>
      <button onClick={() => onAddNode('entryPoint')} className="btn-add btn-entry-point" disabled={!isEditMode && editingId !== null}>🎯 Entry Point</button>
      <button onClick={() => onAddNode('action')} className="btn-add" disabled={!isEditMode && editingId !== null}>⚡ Actie</button>
      <button onClick={() => onAddNode('decision')} className="btn-add" disabled={!isEditMode && editingId !== null}>🔀 Beslissing</button>
      <button onClick={() => onAddNode('systemAction')} className="btn-add btn-system-action" disabled={!isEditMode && editingId !== null}>🖥️ System Action</button>
      <button onClick={() => onAddNode('externalService')} className="btn-add btn-external-service" disabled={!isEditMode && editingId !== null}>🌐 External Service</button>
      <button onClick={() => onAddNode('eventAsync')} className="btn-add btn-event-async" disabled={!isEditMode && editingId !== null}>⏳ Event / Async</button>
      <button onClick={() => onAddNode('error')} className="btn-add btn-error" disabled={!isEditMode && editingId !== null}>🚨 Error</button>
      <button onClick={() => onAddNode('endpoint')} className="btn-add" disabled={!isEditMode && editingId !== null}>🏁 Eindpunt</button>
      {availableFlows.length > 0 && (
        <button onClick={() => onAddNode('flowTransition')} className="btn-add btn-flow-transition" disabled={!isEditMode && editingId !== null}>🔗 Ga naar Flow ({availableFlows.length})</button>
      )}
    </div>
  );
}
