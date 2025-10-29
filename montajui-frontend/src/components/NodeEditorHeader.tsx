import React from 'react';

type Props = {
  projectName: string;
  onBackClick: () => void;
};

export default function NodeEditorHeader({ projectName, onBackClick }: Props) {
  return (
    <header className="app-header">
      <h1>Montaj Akış Editörü (Proje: {projectName})</h1>
      <button className="logout-button" style={{ backgroundColor: '#6c757d' }} onClick={onBackClick}>
        Proje Listesine Dön
      </button>
    </header>
  );
}

