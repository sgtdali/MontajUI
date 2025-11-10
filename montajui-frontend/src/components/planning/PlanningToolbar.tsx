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
  autoRecalculate: boolean;
  onToggleAutoRecalc: () => void;
  showCriticalOnly: boolean;
  onToggleShowCritical: () => void;
  zoomMode: 'days' | 'weeks';
  onZoomChange: (mode: 'days' | 'weeks') => void;
  taskStats: {
    total: number;
    unscheduled: number;
    critical: number;
  };
  resourceSummary: {
    overloadedPersonnel: number;
    overloadedTasks: number;
  };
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
  autoRecalculate,
  onToggleAutoRecalc,
  showCriticalOnly,
  onToggleShowCritical,
  zoomMode,
  onZoomChange,
  taskStats,
  resourceSummary,
}) => (
  <div className="planning-toolbar">
    <div className="planning-toolbar-top">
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
                {project.code} - {project.name}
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

    <div className="planning-toolbar-bottom">
      <div className="planning-toolbar-switches">
        <button
          type="button"
          className={`planning-toggle ${autoRecalculate ? 'active' : ''}`}
          onClick={onToggleAutoRecalc}
        >
          Oto Hesapla
        </button>
        <button
          type="button"
          className={`planning-toggle ${showCriticalOnly ? 'active' : ''}`}
          onClick={onToggleShowCritical}
        >
          Kritikleri Goster
        </button>
        <div className="planning-toggle-group" role="group" aria-label="Zoom">
          <button
            type="button"
            className={`planning-toggle ${zoomMode === 'days' ? 'active' : ''}`}
            onClick={() => onZoomChange('days')}
          >
            Gun
          </button>
          <button
            type="button"
            className={`planning-toggle ${zoomMode === 'weeks' ? 'active' : ''}`}
            onClick={() => onZoomChange('weeks')}
          >
            Hafta
          </button>
        </div>
      </div>

      <div className="planning-toolbar-summary">
        <div className="planning-summary-card">
          <span>Toplam Gorev</span>
          <strong>{taskStats.total}</strong>
          <small>{taskStats.unscheduled} tarih bekliyor</small>
        </div>
        <div className="planning-summary-card">
          <span>Kritik Yol</span>
          <strong>{taskStats.critical}</strong>
          <small>kritik gorevi</small>
        </div>
        <div className="planning-summary-card warning">
          <span>Kapasite</span>
          <strong>{resourceSummary.overloadedPersonnel}</strong>
          <small>{resourceSummary.overloadedTasks} task yuksek yukte</small>
        </div>
      </div>
    </div>
  </div>
);

export default PlanningToolbar;
