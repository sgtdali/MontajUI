import React from 'react';

type Props = {
  projectName: string;
  onBackClick: () => void;
  onSaveClick: () => void; // YENİ: Kaydetme fonksiyonu için prop
};

export default function NodeEditorHeader({ projectName, onBackClick, onSaveClick }: Props) {
  return (
    <header className="app-header">
      <h1>Montaj Akış Editörü (Proje: {projectName})</h1>
      <div>
        {/* YENİ: Kaydet Butonu */}
        <button 
          className="logout-button" 
          style={{ backgroundColor: '#007bff', marginRight: '10px' }} 
          onClick={onSaveClick}
        >
          Kaydet
        </button>

        <button 
          className="logout-button" 
          style={{ backgroundColor: '#6c757d' }} 
          onClick={onBackClick}
        >
          Proje Listesine Dön
        </button>
      </div>
    </header>
  );
}
