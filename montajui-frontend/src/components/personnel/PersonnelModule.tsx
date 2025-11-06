import React from 'react';
import { Outlet } from 'react-router-dom';
import { PersonnelFilterProvider } from '../../context/PersonnelFiltersContext';
import PersonnelLayout from './PersonnelLayout';

const PersonnelModule: React.FC = () => (
  <PersonnelFilterProvider>
    <PersonnelLayout>
      <Outlet />
    </PersonnelLayout>
  </PersonnelFilterProvider>
);

export default PersonnelModule;
