import React, { useMemo, useState } from 'react';
import CapacityPeoplePage from '../CapacityPeoplePage';
import CapacityMachinesPage from '../CapacityMachinesPage';
import CapacityScenarioPage from '../CapacityScenarioPage';
import PlanningPage from '../planning/PlanningPage';

type CapacityViewKey = 'people' | 'machines' | 'scenario' | 'planning';

type CapacityView = {
  key: CapacityViewKey;
  label: string;
  description: string;
};

const capacityViews: CapacityView[] = [
  {
    key: 'people',
    label: 'Personel',
    description: 'Haftalik dagilim ve yukler',
  },
  {
    key: 'machines',
    label: 'Makineler',
    description: 'Tezgah ve ekipman kullanimi',
  },
  {
    key: 'scenario',
    label: 'Senaryo',
    description: 'Ne olursa planlari',
  },
  {
    key: 'planning',
    label: 'Planlama',
    description: 'WBS ve Gantt',
  },
];

const PersonnelCapacityView: React.FC = () => {
  const [activeView, setActiveView] = useState<CapacityViewKey>('people');

  const activePanel = useMemo(() => {
    switch (activeView) {
      case 'machines':
        return <CapacityMachinesPage />;
      case 'scenario':
        return <CapacityScenarioPage />;
      case 'planning':
        return <PlanningPage />;
      case 'people':
      default:
        return <CapacityPeoplePage />;
    }
  }, [activeView]);

  return (
    <section className="personnel-capacity-tab">
      <div className="personnel-capacity-tab-switcher" role="tablist" aria-label="Kapasite alt secenekleri">
        {capacityViews.map((view) => {
          const isActive = view.key === activeView;
          return (
            <button
              key={view.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`personnel-capacity-tab-button${isActive ? ' active' : ''}`}
              onClick={() => setActiveView(view.key)}
            >
              <span className="personnel-capacity-tab-label">{view.label}</span>
              <small>{view.description}</small>
            </button>
          );
        })}
      </div>
      <div className="personnel-capacity-content" role="tabpanel">
        {activePanel}
      </div>
    </section>
  );
};

export default PersonnelCapacityView;
