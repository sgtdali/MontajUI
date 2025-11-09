import React, { useEffect, useMemo, useState } from 'react';
import type { PlanningTask } from '../../types/planning';

export type PlanningTaskFormValues = {
  name: string;
  durationDays: number;
  wbsCode: string;
  percentComplete: number;
  parentTaskId: number | null;
  isSummary: boolean;
  sortOrder: number;
};

type PlanningTaskModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: PlanningTaskFormValues) => Promise<void>;
  isSaving: boolean;
  existingTask?: PlanningTask | null;
  tasks: PlanningTask[];
};

const PlanningTaskModal: React.FC<PlanningTaskModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  isSaving,
  existingTask,
  tasks,
}) => {
  const [formState, setFormState] = useState<PlanningTaskFormValues>(() => buildInitialState(existingTask, tasks));

  useEffect(() => {
    if (isOpen) {
      setFormState(buildInitialState(existingTask, tasks));
    }
  }, [existingTask, isOpen, tasks]);

  const parentOptions = useMemo(
    () => tasks.filter((task) => !existingTask || task.id !== existingTask.id),
    [existingTask, tasks],
  );

  if (!isOpen) {
    return null;
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onSubmit(formState);
    onClose();
  };

  return (
    <div className="planning-modal" role="dialog" aria-modal="true">
      <div className="planning-modal-content">
        <h3>{existingTask ? 'Gorevi Duzenle' : 'Yeni Gorev'}</h3>
        <form onSubmit={handleSubmit}>
          <label htmlFor="planning-task-name">
            Gorev Adi
            <input
              id="planning-task-name"
              type="text"
              value={formState.name}
              onChange={(event) => setFormState((prev) => ({ ...prev, name: event.target.value }))}
              required
            />
          </label>
          <label htmlFor="planning-task-duration">
            Sure (gun)
            <input
              id="planning-task-duration"
              type="number"
              min={1}
              value={formState.durationDays}
              onChange={(event) => setFormState((prev) => ({
                ...prev,
                durationDays: Number(event.target.value) || 1,
              }))}
              required
            />
          </label>
          <label htmlFor="planning-task-wbs">
            WBS Kodu
            <input
              id="planning-task-wbs"
              type="text"
              value={formState.wbsCode}
              onChange={(event) => setFormState((prev) => ({ ...prev, wbsCode: event.target.value }))}
            />
          </label>
          <label htmlFor="planning-task-percent">
            Tamamlanma %
            <input
              id="planning-task-percent"
              type="number"
              min={0}
              max={100}
              value={formState.percentComplete}
              onChange={(event) => setFormState((prev) => ({
                ...prev,
                percentComplete: Number(event.target.value) || 0,
              }))}
            />
          </label>
          <label htmlFor="planning-task-parent">
            Parent Gorev
            <select
              id="planning-task-parent"
              value={formState.parentTaskId ?? ''}
              onChange={(event) => setFormState((prev) => ({
                ...prev,
                parentTaskId: event.target.value ? Number(event.target.value) : null,
              }))}
            >
              <option value="">(Bagimsiz)</option>
              {parentOptions.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.name}
                </option>
              ))}
            </select>
          </label>
          <label className="planning-checkbox">
            <input
              type="checkbox"
              checked={formState.isSummary}
              onChange={(event) => setFormState((prev) => ({
                ...prev,
                isSummary: event.target.checked,
              }))}
            />
            Özet Gorev
          </label>
          <label htmlFor="planning-task-order">
            Siralama
            <input
              id="planning-task-order"
              type="number"
              value={formState.sortOrder}
              onChange={(event) => setFormState((prev) => ({
                ...prev,
                sortOrder: Number(event.target.value) || prev.sortOrder,
              }))}
            />
          </label>
          <div className="planning-modal-actions">
            <button type="button" onClick={onClose}>
              Vazgec
            </button>
            <button type="submit" disabled={isSaving}>
              {isSaving ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const buildInitialState = (task: PlanningTask | null | undefined, tasks: PlanningTask[]): PlanningTaskFormValues => ({
  name: task?.name ?? '',
  durationDays: task?.durationDays ?? 1,
  wbsCode: task?.wbsCode ?? '',
  percentComplete: task?.percentComplete ?? 0,
  parentTaskId: task?.parentTaskId ?? null,
  isSummary: task?.isSummary ?? false,
  sortOrder: task?.sortOrder ?? (tasks.length + 1),
});

export default PlanningTaskModal;
