import React, { useEffect, useState } from 'react';
import type { CreatePlanningProjectRequest } from '../../types/planning';

type PlanningProjectModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: CreatePlanningProjectRequest) => Promise<void>;
  isSaving: boolean;
};

const PlanningProjectModal: React.FC<PlanningProjectModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  isSaving,
}) => {
  const [formState, setFormState] = useState<CreatePlanningProjectRequest>({
    code: '',
    name: '',
    startDate: new Date().toISOString().slice(0, 10),
    isActive: true,
  });

  useEffect(() => {
    if (isOpen) {
      setFormState({
        code: '',
        name: '',
        startDate: new Date().toISOString().slice(0, 10),
        isActive: true,
      });
    }
  }, [isOpen]);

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
        <h3>Yeni Planlama Projesi</h3>
        <form onSubmit={handleSubmit}>
          <label htmlFor="planning-project-code">
            Kod
            <input
              id="planning-project-code"
              type="text"
              value={formState.code}
              onChange={(event) => setFormState((prev) => ({ ...prev, code: event.target.value }))}
              required
            />
          </label>
          <label htmlFor="planning-project-name">
            Ad
            <input
              id="planning-project-name"
              type="text"
              value={formState.name}
              onChange={(event) => setFormState((prev) => ({ ...prev, name: event.target.value }))}
              required
            />
          </label>
          <label htmlFor="planning-project-start">
            Baslangic Tarihi
            <input
              id="planning-project-start"
              type="date"
              value={formState.startDate}
              onChange={(event) => setFormState((prev) => ({ ...prev, startDate: event.target.value }))}
              required
            />
          </label>
          <label className="planning-checkbox">
            <input
              type="checkbox"
              checked={formState.isActive}
              onChange={(event) => setFormState((prev) => ({ ...prev, isActive: event.target.checked }))}
            />
            Aktif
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

export default PlanningProjectModal;
