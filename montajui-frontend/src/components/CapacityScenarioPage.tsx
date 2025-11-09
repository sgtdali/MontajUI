import React, { useState } from 'react';
import {
  calculateScenario,
  type ScenarioRequest,
  type ScenarioResult,
} from '../api/operations';
import './CapacityPages.css';

const scenarioProjects = ['MRO-142', 'Yeni Hat', 'Test Rig', 'HF-908 Devreye Alma'];

const CapacityScenarioPage: React.FC = () => {
  const [form, setForm] = useState<ScenarioRequest>({
    projectName: scenarioProjects[0],
    shiftDays: 0,
  });
  const [result, setResult] = useState<ScenarioResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: name === 'shiftDays' ? Number(value) : value,
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      setIsSubmitting(true);
      setError(null);
      const payload: ScenarioRequest = {
        projectName: form.projectName,
        shiftDays: Number(form.shiftDays),
      };
      const response = await calculateScenario(payload);
      setResult(response);
    } catch (err) {
      console.error('Failed to calculate scenario', err);
      setError('Senaryo hesabi yapilamadi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="capacity-page-container">
      <header className="capacity-page-header">
        <h1>Capacity – Scenario Planning</h1>
        <p>Test hypothetical date shifts and see potential impact on people and machines.</p>
      </header>

      <form className="scenario-form" onSubmit={handleSubmit}>
        <label htmlFor="scenario-project">
          Proje
          <select
            id="scenario-project"
            name="projectName"
            value={form.projectName}
            onChange={handleChange}
          >
            {scenarioProjects.map((project) => (
              <option key={project} value={project}>
                {project}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor="scenario-shift">
          Tarih Kaydir (gun)
          <input
            id="scenario-shift"
            type="number"
            name="shiftDays"
            value={form.shiftDays}
            onChange={handleChange}
            min={-30}
            max={30}
          />
        </label>
        <div className="scenario-actions">
          <button type="submit" className="calendar-primary-button" disabled={isSubmitting}>
            {isSubmitting ? 'Hesaplaniyor...' : 'Senaryoyu Hesapla'}
          </button>
        </div>
      </form>

      {error && <div className="calendar-status-message error">{error}</div>}

      {result && (
        <div className="scenario-summary">
          <h4>Hipotez Sonucu</h4>
          <p>
            <strong>{result.projectName}</strong>
            {' '}
            projesi
            {' '}
            {result.shiftDays > 0 ? `${result.shiftDays} gun ileri` : `${Math.abs(result.shiftDays)} gun geri`}
            {' '}
            alinmak isteniyor.
          </p>
          <ul>
            <li>
              {result.impactedPeople}
              {' '}
              kisinin vardiya veya gorevlendirmesi etkilenir.
            </li>
            <li>
              {result.impactedMachines}
              {' '}
              makine/hat yeniden planlanmalidir.
            </li>
            <li>
              Tahmini ek yogunluk gunu:
              {' '}
              {result.overloadDays}
            </li>
          </ul>
        </div>
      )}
    </div>
  );
};

export default CapacityScenarioPage;
