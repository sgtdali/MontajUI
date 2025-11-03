import React from "react";
import type { BreadcrumbItem } from "../hooks/useFlowState";

type NodeEditorHeaderProps = {
  projectName: string;
  onBackClick: () => void;
  onSaveClick: () => void;
  breadcrumbItems: BreadcrumbItem[];
  onBreadcrumbClick: (id: string | null) => void;
  isCriticalPathEnabled: boolean;
  onToggleCriticalPath: (enabled: boolean) => void;
};

const NodeEditorHeader: React.FC<NodeEditorHeaderProps> = ({
  projectName,
  onBackClick,
  onSaveClick,
  breadcrumbItems,
  onBreadcrumbClick,
  isCriticalPathEnabled,
  onToggleCriticalPath,
}) => {
  return (
    <header className="node-editor-header">
      <div className="header-left">
        <button
          type="button"
          onClick={onBackClick}
          className="header-button back-button"
        >
          &lt; Projeler
        </button>

        <nav className="breadcrumb-nav" aria-label="Montaj konumu">
          {breadcrumbItems.map((item, index) => {
            const isLast = index === breadcrumbItems.length - 1;
            const label = index === 0 ? projectName : item.label;
            const key = item.id ?? "root";

            return (
              <span key={key} className="breadcrumb-segment">
                {index > 0 && <span className="breadcrumb-separator">/</span>}
                {isLast ? (
                  <span className="breadcrumb-label active">{label}</span>
                ) : (
                  <button
                    type="button"
                    className="breadcrumb-button"
                    onClick={() => onBreadcrumbClick(item.id)}
                  >
                    {label}
                  </button>
                )}
              </span>
            );
          })}
        </nav>
      </div>

      <div className="header-right">
        <label className="critical-toggle">
          <input
            type="checkbox"
            checked={isCriticalPathEnabled}
            onChange={(event) => onToggleCriticalPath(event.target.checked)}
          />
          <span>Kritik yolu göster</span>
        </label>
        <button
          type="button"
          onClick={onSaveClick}
          className="header-button save-button"
        >
          Kaydet
        </button>
      </div>
    </header>
  );
};

export default NodeEditorHeader;
