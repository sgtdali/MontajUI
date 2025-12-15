import React, { useState } from "react";
import type { AppNode } from "../types/flow";
import { uploadNodeImage, resolveMediaUrl } from "../api/media";

type Props = {
  selectedNode: AppNode | null;
  predecessors: AppNode[];
  successors: AppNode[];
  updateNodeLabel: (nodeId: string, label: string) => void;
  updateNodeDepartment: (nodeId: string, department: string) => void;
  updateNodeCompletion: (nodeId: string, completion: number) => void;
  updateNodeDuration: (nodeId: string, duration: number) => void;
  updateNodeImage: (nodeId: string, imagePath: string | null) => void;
  style?: React.CSSProperties;
};

export default function InspectorPanel({
  selectedNode,
  predecessors,
  successors,
  updateNodeLabel,
  updateNodeDepartment,
  updateNodeCompletion,
  updateNodeDuration,
  updateNodeImage,
  style,
}: Props) {
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  const nodeLabel =
    (selectedNode?.data as any)?.label !== undefined
      ? (selectedNode?.data as any)?.label
      : "";

  const imagePath = (selectedNode?.data as any)?.imagePath ?? null;
  const imageUrl = resolveMediaUrl(imagePath);

  const handleImageChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (!selectedNode) {
      return;
    }
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    setImageError(null);
    setIsUploadingImage(true);
    try {
      const response = await uploadNodeImage(file);
      updateNodeImage(selectedNode.id, response.relativePath);
    } catch (error) {
      console.error("Node resmi yuklenemedi:", error);
      setImageError("Resim yuklenemedi. Lutfen tekrar deneyin.");
    } finally {
      setIsUploadingImage(false);
      event.target.value = "";
    }
  };

  const handleRemoveImage = () => {
    if (!selectedNode) {
      return;
    }
    updateNodeImage(selectedNode.id, null);
  };

  return (
    <aside className="inspector-panel" style={style}>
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
                <label htmlFor="node-image">Resim</label>
                {imageUrl && (
                  <div className="inspector-image-preview">
                    <img src={imageUrl} alt="Node" />
                    <button
                      type="button"
                      className="inspector-button"
                      onClick={handleRemoveImage}
                    >
                      Resmi Kaldir
                    </button>
                  </div>
                )}
                <input
                  type="file"
                  id="node-image"
                  accept="image/*"
                  onChange={handleImageChange}
                  disabled={isUploadingImage}
                />
                {isUploadingImage && (
                  <div className="inspector-image-status">Yukleniyor...</div>
                )}
                {imageError && (
                  <div className="inspector-image-error">{imageError}</div>
                )}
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
