import React from 'react';

interface ImportExportPanelProps {
  onImportExcel: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDownloadTemplate: () => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
}

export function ImportExportPanel({ onImportExcel, onDownloadTemplate, fileInputRef }: ImportExportPanelProps) {
  return (
    <div className="sidebar-section">
      <h3>Excel Import:</h3>
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls"
        onChange={onImportExcel}
        style={{ display: 'none' }}
      />
      <button onClick={() => fileInputRef.current?.click()} className="btn-import">📥 Importeer Excel</button>
      <button onClick={onDownloadTemplate} className="btn-template">📄 Download Template</button>
    </div>
  );
}
