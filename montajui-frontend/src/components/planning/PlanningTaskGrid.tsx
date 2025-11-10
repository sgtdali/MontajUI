import React, { useMemo } from 'react';
import type {
  PlanningTask,
  PlanningTaskAssignment,
} from '../../types/planning';

type PlanningTaskGridProps = {
  tasks: PlanningTask[];
  isLoading: boolean;
  dependencyDrafts: Record<number, string>;
  onDependencyDraftChange: (taskId: number, value: string) => void;
  onDependencyDraftBlur: (taskId: number) => void;
  onAddTask: () => void;
  onEditTask: (task: PlanningTask) => void;
  onDeleteTask: (task: PlanningTask) => void;
  onAssignTask: (task: PlanningTask) => void;
  onRemoveAssignment: (assignmentId: number) => void;
  onIndentTask: (task: PlanningTask) => void;
  onOutdentTask: (task: PlanningTask) => void;
  overloadedTaskIds: Set<number>;
};

const PlanningTaskGrid: React.FC<PlanningTaskGridProps> = ({
  tasks,
  isLoading,
  dependencyDrafts,
  onDependencyDraftChange,
  onDependencyDraftBlur,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onAssignTask,
  onRemoveAssignment,
  onIndentTask,
  onOutdentTask,
  overloadedTaskIds,
}) => {
  const orderedTasks = useMemo(
    () => [...tasks].sort((a, b) => (a.sortOrder - b.sortOrder) || (a.id - b.id)),
    [tasks],
  );

  const taskLookup = useMemo(() => {
    const map = new Map<number, PlanningTask>();
    orderedTasks.forEach((task) => map.set(task.id, task));
    return map;
  }, [orderedTasks]);

  const getIndentLevel = (task: PlanningTask) => {
    let level = 0;
    let parentId = task.parentTaskId;
    const visited = new Set<number>();
    while (parentId) {
      if (visited.has(parentId)) {
        break;
      }
      visited.add(parentId);
      level += 1;
      parentId = taskLookup.get(parentId)?.parentTaskId ?? null;
    }
    return level;
  };

  return (
    <section className="planning-grid">
      <div className="planning-grid-head">
        <div>
          <h2>Gorev Listesi</h2>
          <p>WBS hiyerarsisi, bagimliliklar ve kaynak sinyalleri</p>
        </div>
        <button type="button" className="planning-primary" onClick={onAddTask}>
          + Gorev Ekle
        </button>
      </div>

      <div className="planning-table-wrapper">
        <table>
          <thead>
            <tr>
              <th style={{ width: '26%' }}>Gorev</th>
              <th>Sure (gun)</th>
              <th>Planlanan Baslangic</th>
              <th>Planlanan Bitis</th>
              <th>%</th>
              <th>Bagimliliklar</th>
              <th>Kaynaklar</th>
              <th>Aksiyonlar</th>
            </tr>
          </thead>
          <tbody>
            {orderedTasks.map((task) => {
              const rowClassNames = [
                task.isCritical ? 'planning-row-critical' : '',
                overloadedTaskIds.has(task.id) ? 'planning-row-overloaded' : '',
              ].join(' ').trim();

              return (
                <tr key={task.id} className={rowClassNames || undefined}>
                  <td>
                    <div className="planning-task-name">
                      <span
                        className="planning-task-indent"
                        style={{ marginLeft: `${getIndentLevel(task) * 16}px` }}
                      >
                        {task.wbsCode ?? '--'}
                      </span>
                      <div className="planning-task-title">
                        <strong>{task.name}</strong>
                        <TaskFlags
                          isSummary={task.isSummary}
                          isCritical={task.isCritical}
                          isOverloaded={overloadedTaskIds.has(task.id)}
                        />
                      </div>
                    </div>
                  </td>
                  <td>{task.durationDays}</td>
                  <td>{formatDate(task.plannedStart)}</td>
                  <td>{formatDate(task.plannedFinish)}</td>
                  <td>
                    <div className="planning-progress">
                      <div
                        className="planning-progress-bar"
                        style={{ width: `${task.percentComplete}%` }}
                      />
                      <span>{task.percentComplete}%</span>
                    </div>
                  </td>
                  <td>
                    <input
                      type="text"
                      className="planning-dependency-input"
                      placeholder="ID, ID"
                      value={dependencyDrafts[task.id] ?? ''}
                      onChange={(event) => onDependencyDraftChange(task.id, event.target.value)}
                      onBlur={() => onDependencyDraftBlur(task.id)}
                    />
                    <small className="planning-input-hint">ID degerlerini virgulle girin.</small>
                  </td>
                  <td>
                    <AssignmentCell
                      assignments={task.assignments ?? []}
                      onAssign={() => onAssignTask(task)}
                      onRemoveAssignment={onRemoveAssignment}
                    />
                  </td>
                  <td>
                    <div className="planning-actions">
                      <button type="button" onClick={() => onEditTask(task)}>
                        Duzenle
                      </button>
                      <button type="button" onClick={() => onAssignTask(task)}>
                        Kaynak Ata
                      </button>
                      <button type="button" onClick={() => onIndentTask(task)}>
                        Iceri
                      </button>
                      <button type="button" onClick={() => onOutdentTask(task)}>
                        Disari
                      </button>
                      <button type="button" onClick={() => onDeleteTask(task)}>
                        Sil
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!isLoading && orderedTasks.length === 0 && (
              <tr>
                <td colSpan={8} className="planning-empty">
                  Bu projede gorev yok. Baslamak icin "Gorev Ekle" butonunu kullanin.
                </td>
              </tr>
            )}
            {isLoading && (
              <tr>
                <td colSpan={8} className="planning-empty">
                  Gorevler yukleniyor...
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};

const TaskFlags: React.FC<{
  isSummary: boolean;
  isCritical: boolean;
  isOverloaded: boolean;
}> = ({ isSummary, isCritical, isOverloaded }) => (
  <div className="planning-task-flags">
    {isCritical && <span className="planning-flag critical">Critical</span>}
    {isSummary && <span className="planning-flag summary">Summary</span>}
    {isOverloaded && <span className="planning-flag overload">Overload</span>}
  </div>
);

const AssignmentCell: React.FC<{
  assignments: PlanningTaskAssignment[];
  onAssign: () => void;
  onRemoveAssignment: (assignmentId: number) => void;
}> = ({ assignments, onAssign, onRemoveAssignment }) => (
  <div className="planning-assignments-cell">
    <div className="planning-assignment-tags">
      {assignments.map((assignment) => (
        <button
          type="button"
          key={assignment.id}
          className="planning-chip"
          title="Atamayi kaldir"
          onClick={() => onRemoveAssignment(assignment.id)}
        >
          {assignment.personnelName || 'Personel'}
          <span aria-hidden="true">x</span>
        </button>
      ))}
    </div>
    <button type="button" className="planning-link-button" onClick={onAssign}>
      {assignments.length > 0 ? 'Duzenle' : 'Kaynak Ata'}
    </button>
  </div>
);

const formatDate = (value?: string | null) => {
  if (!value) {
    return '--';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '--';
  }
  return date.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
};

export default PlanningTaskGrid;
