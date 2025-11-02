import React from "react";
import type { AppNode } from "../types/flow";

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
  const nodeLabel =
    (selectedNode?.data as any)?.label !== undefined
      ? (selectedNode?.data as any)?.label
      : "";

  return (
    <aside className="inspector-panel">
      {!selectedNode ? (
        <>
          <h3>Detaylar</h3>
          <p>Bir dugum secin ve detaylarini goruntuleyin.</p>
        </>
      ) : (
        <>
          <h3>Dugum Detaylari</h3>
          <div className="form-group">
            <label htmlFor="label">Etiket (Montaj adi)</label>
            <input
              type="text"
              id="label"
              value={nodeLabel}
              onChange={(e) => updateNodeLabel(selectedNode.id, e.target.value)}
              className="inspector-input"
            />
          </div>

          {selectedNode.type !== "grup" && (
            <>
              <div className="form-group">
                <label htmlFor="department">Departman</label>
                <select
                  id="department"
                  value={(selectedNode.data as any)?.department ?? ""}
                  onChange={(e) =>
                    updateNodeDepartment(selectedNode.id, e.target.value)
                  }
                  className="inspector-input"
                >
                  <option value="">Departman seciniz...</option>
                  <option value="Mekanik">Mekanik</option>
                  <option value="Elektrik">Elektrik</option>
                  <option value="Akışkan">Akışkan</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="duration">Sure (gun)</label>
                <input
                  type="number"
                  id="duration"
                  min="0"
                  value={(selectedNode.data as any)?.duration ?? 0}
                  onChange={(e) =>
                    updateNodeDuration(
                      selectedNode.id,
                      parseFloat(e.target.value)
                    )
                  }
                  className="inspector-input"
                />
              </div>

              <div className="form-group">
                <label htmlFor="completion">Tamamlanma (%)</label>
                <input
                  type="number"
                  id="completion"
                  min="0"
                  max="100"
                  value={(selectedNode.data as any)?.completion ?? 0}
                  onChange={(e) =>
                    updateNodeCompletion(
                      selectedNode.id,
                      parseInt(e.target.value, 10)
                    )
                  }
                  className="inspector-input"
                />
              </div>

              <div className="form-group">
                <label>Oncekiler</label>
                <ul className="dependency-list">
                  {predecessors.length > 0 ? (
                    predecessors.map((node) => (
                      <li key={node.id}>
                        {(node.data as any)?.label ?? node.id}
                      </li>
                    ))
                  ) : (
                    <li className="empty">Oncek bulunmuyor</li>
                  )}
                </ul>
              </div>

              <div className="form-group">
                <label>Sonrakiler</label>
                <ul className="dependency-list">
                  {successors.length > 0 ? (
                    successors.map((node) => (
                      <li key={node.id}>
                        {(node.data as any)?.label ?? node.id}
                      </li>
                    ))
                  ) : (
                    <li className="empty">Sonraki bulunmuyor</li>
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
