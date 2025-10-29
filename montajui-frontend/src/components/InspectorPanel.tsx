import React from 'react';
import type { AppNode } from '../types/flow';

type Props = {
  selectedNode: AppNode | null;
  predecessors: AppNode[];
  successors: AppNode[];
  updateNodeLabel: (nodeId: string, label: string) => void;
  updateNodeDepartment: (nodeId: string, department: string) => void;
  updateNodeCompletion: (nodeId: string, completion: number) => void;
  updateNodeDuration: (nodeId: string, duration: number) => void;
};

export default function InspectorPanel({
  selectedNode,
  predecessors,
  successors,
  updateNodeLabel,
  updateNodeDepartment,
  updateNodeCompletion,
  updateNodeDuration,
}: Props) {
  return (
    <aside className="inspector-panel">
      {!selectedNode ? (
        <>
          <h3>Detay Paneli</h3>
          <p>Detayları görmek için bir düğüme tıklayın.</p>
        </>
      ) : (
        <>
          <h3>Düğüm Detayları</h3>
          <div className="form-group">
            <label htmlFor="label">Etiket (Montaj Adı)</label>
            <input
              type="text"
              id="label"
              value={(selectedNode.data as any).label}
              onChange={(e) => updateNodeLabel(selectedNode.id, (e.target as HTMLInputElement).value)}
              className="inspector-input"
            />
          </div>

          {selectedNode.type !== 'grup' && (
            <>
              <div className="form-group">
                <label htmlFor="department">Departman</label>
                <select
                  id="department"
                  value={(selectedNode.data as any)?.department || ''}
                  onChange={(e) => updateNodeDepartment(selectedNode.id, (e.target as HTMLSelectElement).value)}
                  className="inspector-input"
                >
                  <option value="">Departman Seçiniz...</option>
                  <option value="Mekanik">Mekanik</option>
                  <option value="Elektrik">Elektrik</option>
                  <option value="Akışkan">Akışkan</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="duration">Süre (gün)</label>
                <input
                  type="number"
                  id="duration"
                  min="0"
                  value={(selectedNode.data as any)?.duration || 0}
                  onChange={(e) => updateNodeDuration(selectedNode.id, parseFloat((e.target as HTMLInputElement).value))}
                  className="inspector-input"
                />
              </div>

              <div className="form-group">
                <label htmlFor="completion">% Tamamlandı (0-100)</label>
                <input
                  type="number"
                  id="completion"
                  min="0"
                  max="100"
                  value={(selectedNode.data as any)?.completion || 0}
                  onChange={(e) => updateNodeCompletion(selectedNode.id, parseInt((e.target as HTMLInputElement).value, 10))}
                  className="inspector-input"
                />
              </div>

              <div className="form-group">
                <label>Önceler (Bu adıma gelenler):</label>
                <ul className="dependency-list">
                  {predecessors.length > 0 ? (
                    predecessors.map((node) => (
                      <li key={node.id}>{(node.data as any)?.label ?? node.id}</li>
                    ))
                  ) : (
                    <li className="empty">Öncel bulunamadı.</li>
                  )}
                </ul>
              </div>

              <div className="form-group">
                <label>Ardıllar (Bu adımdan gidenler):</label>
                <ul className="dependency-list">
                  {successors.length > 0 ? (
                    successors.map((node) => (
                      <li key={node.id}>{(node.data as any)?.label ?? node.id}</li>
                    ))
                  ) : (
                    <li className="empty">Ardıl bulunamadı.</li>
                  )}
                </ul>
              </div>
            </>
          )}
        </>
      )}
    </aside>
  );
}
