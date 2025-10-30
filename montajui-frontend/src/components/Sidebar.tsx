import React from 'react';
import { CSVLink } from 'react-csv';

type Props = {
  projectId: string;
  onDragStart: (event: React.DragEvent, nodeType: string, nodeLabel: string) => void;
  handleExportToMSProject: () => void;
  handleImportFromMSProject: () => void;
  handleUploadEBOM: () => void;
  handleUpload3DModel: () => void;
  csvData: any[];
  csvHeaders: any[];
  csvLinkRef: React.RefObject<any>;
  ebomInputRef: React.RefObject<HTMLInputElement>;
  projectInputRef: React.RefObject<HTMLInputElement>;
};

export default function Sidebar({
  projectId,
  onDragStart,
  handleExportToMSProject,
  handleImportFromMSProject,
  handleUploadEBOM,
  handleUpload3DModel,
  csvData,
  csvHeaders,
  csvLinkRef,
  ebomInputRef,
  projectInputRef,
}: Props) {
  return (
    <aside className="sidebar">
      <h3>Düğüm Tipleri</h3>
      <p>Yeni bir düğüm eklemek için tuvale sürükleyin:</p>

      <div
        className="dndnode"
        onDragStart={(event) => onDragStart(event as any, 'default', 'Montaj Adımı')}
        draggable
      >
        Montaj Adımı
      </div>

      <div
        className="dndnode"
        style={{ borderColor: '#555', color: '#555', background: '#f0f0f0' }}
        onDragStart={(event) => onDragStart(event as any, 'grup', 'Grup')}
        draggable
      >
        Grup (Alt Akış)
      </div>

      <h3 style={{ marginTop: '20px' }}>Entegrasyon</h3>
      <button className="sidebar-button export" onClick={handleExportToMSProject}>
        MS Project'e Aktar (XML)
      </button>
      <CSVLink
        data={csvData}
        headers={csvHeaders}
        filename={`montajui_proje_${projectId}.csv`}
        style={{ display: 'none' }}
        ref={csvLinkRef}
        target="_blank"
      />
      <button className="sidebar-button import" onClick={handleImportFromMSProject}>
        MS Project'ten Yükle
      </button>
      <h3 style={{ marginTop: '20px' }}>Faz 2: Veri Yükleme</h3>
      <button 
        className="sidebar-button upload-ebom"
        onClick={handleUploadEBOM}
      >
        EBOM Yükle (Excel)
      </button>
      <button 
        className="sidebar-button upload-3d"
        onClick={handleUpload3DModel}
      >
        3D Model Yükle
      </button>

      {/* Hidden inputs for future uploads if needed */}
      <input type="file" ref={ebomInputRef} style={{ display: 'none' }} />
      <input type="file" ref={projectInputRef} style={{ display: 'none' }} />
    </aside>
  );
}
