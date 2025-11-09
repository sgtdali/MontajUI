import React from 'react';

type PlanningLayoutProps = {
  children: React.ReactNode;
};

const PlanningLayout: React.FC<PlanningLayoutProps> = ({ children }) => (
  <div className="planning-module">
    <header className="planning-module-header">
      <div>
        <span className="planning-module-eyebrow">Planlama Merkezi</span>
        <h1>Project Planning</h1>
        <p>
          WBS, bagimlilik ve kaynak atamalari icin hafif ama guclu bir arayuz. Takimi tek takvim
          uzerinde hizalayin ve planlari hizla guncelleyin.
        </p>
      </div>
      <div className="planning-module-meta">
        <div>
          <strong>Haftalik mod</strong>
          <span>FS bagimliliklar ve hafta ici calisma gunleri</span>
        </div>
        <div>
          <strong>Canli veriler</strong>
          <span>Personel kartlariyla ayni API uzerinden beslenir</span>
        </div>
      </div>
    </header>

    <section className="planning-module-content">
      {children}
    </section>
  </div>
);

export default PlanningLayout;
