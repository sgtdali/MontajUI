import React, { useEffect, useState } from 'react';
import type { PersonnelSummary } from '../../types/personnel';
import type { PlanningTask } from '../../types/planning';

type PlanningAssignmentModalProps = {
  isOpen: boolean;
  task: PlanningTask | null;
  personnel: PersonnelSummary[];
  onClose: () => void;
  onSubmit: (personnelIds: number[]) => Promise<void>;
  isSaving: boolean;
};

const PlanningAssignmentModal: React.FC<PlanningAssignmentModalProps> = ({
  isOpen,
  task,
  personnel,
  onClose,
  onSubmit,
  isSaving,
}) => {
  const [selection, setSelection] = useState<number[]>([]);

  useEffect(() => {
    if (isOpen) {
      setSelection([]);
    }
  }, [isOpen, task?.id]);

  if (!isOpen || !task) {
    return null;
  }

  const toggleSelection = (personId: number, checked: boolean) => {
    setSelection((prev) => {
      if (checked) {
        return [...prev, personId];
      }
      return prev.filter((id) => id !== personId);
    });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onSubmit(selection);
    onClose();
  };

  const assignedIds = new Set(task.assignments?.map((assignment) => assignment.personnelId) ?? []);

  return (
    <div className="planning-modal" role="dialog" aria-modal="true">
      <div className="planning-modal-content planning-assignment-modal">
        <h3>{task.name} icin Kaynak Ata</h3>
        <form onSubmit={handleSubmit}>
          <div className="planning-list">
            {personnel.map((person) => {
              const disabled = assignedIds.has(person.personnelId);
              const isChecked = selection.includes(person.personnelId);
              return (
                <label key={person.personnelId} className="planning-checkbox">
                  <input
                    type="checkbox"
                    disabled={disabled}
                    checked={isChecked}
                    onChange={(event) => toggleSelection(person.personnelId, event.target.checked)}
                  />
                  {person.fullName}
                  {person.department ? ` (${person.department})` : ''}
                  {disabled && <span className="planning-tag">atanmis</span>}
                </label>
              );
            })}
          </div>
          <div className="planning-modal-actions">
            <button type="button" onClick={onClose}>
              Vazgec
            </button>
            <button type="submit" disabled={selection.length === 0 || isSaving}>
              {isSaving ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PlanningAssignmentModal;
