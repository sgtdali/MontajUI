import React from 'react';
import type { PlanningProject } from '../../types/planning';

type PlanningToolbarProps = {
  projects: PlanningProject[];
  selectedProjectId: number | null;
  onProjectChange: (projectId: number | null) => void;
  onOpenProjectModal: () => void;
  onRecalculate: () => void;
  isRecalculating: boolean;
  filterValue: string;
  onFilterChange: (value: string) => void;
  isProjectLoading: boolean;
};

const PlanningToolbar: React.FC<PlanningToolbarProps> = ({
  projects,
  selectedProjectId,
  onProjectChange,
  onOpenProjectModal,
  onRecalculate,
  isRecalculating,
  filterValue,
  onFilterChange,
  isProjectLoading,
}) => (
  <div className="planning-toolbar">
    <div className="planning-toolbar-group">
      <label className="planning-toolbar-field" htmlFor="planning-project-select">
        <span>Proje</span>
        <select
          id="planning-project-select"
          value={selectedProjectId ?? ''}
          onChange={(event) => {
            const value = event.target.value;
            onProjectChange(value ? Number(value) : null);
          }}
          disabled={isProjectLoading}
        >
          {projects.length === 0 && <option value="">Proje bulunamadi</option>}
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.code} — {project.name}
            </option>
          ))}
        </select>
      </label>

      <label className="planning-toolbar-field" htmlFor="planning-task-filter">
        <span>Gorev Ara</span>
        <input
          id="planning-task-filter"
          type="search"
          placeholder="Task adi veya WBS"
          value={filterValue}
          onChange={(event) => onFilterChange(event.target.value)}
        />
      </label>
    </div>

    <div className="planning-toolbar-actions">
      <button
        type="button"
        className="planning-secondary"
        onClick={onOpenProjectModal}
      >
        Yeni Proje
      </button>
      <button
        type="button"
        className="planning-primary"
        onClick={onRecalculate}
        disabled={isRecalculating || !selectedProjectId}
      >
        {isRecalculating ? 'Hesaplaniyor...' : 'Takvimi Yeniden Hesapla'}
      </button>
    </div>
  </div>
);

export default PlanningToolbar;
