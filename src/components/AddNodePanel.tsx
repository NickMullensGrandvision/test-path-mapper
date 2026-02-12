interface AddNodePanelProps {
  onAddNode: (type: string, templateId?: string) => void;
  isEditMode: boolean;
  editingId: string | null;
}

export function AddNodePanel({ onAddNode, isEditMode, editingId }: AddNodePanelProps) {
  return (
    <div className="sidebar-section">
      <h3>Add:</h3>
      <button onClick={() => onAddNode('start')} className="btn-add btn-start" disabled={!isEditMode && editingId !== null}>🟢 Start</button>
      <button onClick={() => onAddNode('entryPoint')} className="btn-add btn-entry-point" disabled={!isEditMode && editingId !== null}>🎯 Entry Point</button>
      <button onClick={() => onAddNode('action')} className="btn-add" disabled={!isEditMode && editingId !== null}>⚡ Action</button>
      <button onClick={() => onAddNode('decision')} className="btn-add" disabled={!isEditMode && editingId !== null}>🔀 Decision</button>
      <button onClick={() => onAddNode('systemAction')} className="btn-add btn-system-action" disabled={!isEditMode && editingId !== null}>🖥️ System Action</button>
      <button onClick={() => onAddNode('externalService')} className="btn-add btn-external-service" disabled={!isEditMode && editingId !== null}>🌐 External Service</button>
      <button onClick={() => onAddNode('eventAsync')} className="btn-add btn-event-async" disabled={!isEditMode && editingId !== null}>⏳ Event / Async</button>
      <button onClick={() => onAddNode('error')} className="btn-add btn-error" disabled={!isEditMode && editingId !== null}>🚨 Error</button>
      <button onClick={() => onAddNode('endpoint')} className="btn-add" disabled={!isEditMode && editingId !== null}>🏁 Endpoint</button>
    </div>
  );
}
