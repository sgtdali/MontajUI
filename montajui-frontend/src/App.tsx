import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import Login from './components/Login';
import ProjectList from './components/ProjectList';
import NodeEditor from './components/NodeEditor';
import Dashboard from './components/Dashboard';
import ProtectedRoute from './components/ProtectedRoute';
import AdminPanel from './components/AdminPanel';
import MainNavigation from './components/MainNavigation';
import EquipmentList from './components/equipment/EquipmentList';
import InstructionPanel from './components/InstructionPanel';
import PersonnelModule from './components/personnel/PersonnelModule';
import PersonnelCalendarView from './components/personnel/PersonnelCalendarView';
import PersonnelListView from './components/personnel/PersonnelListView';
import PersonnelProfileView from './components/personnel/PersonnelProfileView';
import PersonnelReportsView from './components/personnel/PersonnelReportsView';
import PersonnelCapacityView from './components/personnel/PersonnelCapacityView';
import CapacityPeoplePage from './components/CapacityPeoplePage';
import CapacityMachinesPage from './components/CapacityMachinesPage';
import CapacityScenarioPage from './components/CapacityScenarioPage';
import SiteLogsPage from './components/SiteLogsPage';
import IssuesPage from './components/IssuesPage';
import OverviewDashboardPage from './components/OverviewDashboardPage';
import PlanningPage from './components/planning/PlanningPage';

import './components/ProjectList.css';
import './components/NodeEditor.css';
import './components/Dashboard.css';
import './components/Modal.css';
import './components/MainNavigation.css';
import './components/equipment/EquipmentList.css';
import './components/personnel/PersonnelModule.css';
import './components/CapacityPages.css';
import './components/OverviewDashboardPage.css';
import './components/planning/PlanningPage.css';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/home" element={<MainNavigation />} />
        <Route path="/projects" element={<ProjectList />} />
        <Route path="/equipment" element={<EquipmentList />} />
        <Route path="/instructions" element={<InstructionPanel />} />
        <Route path="/editor/:projectId" element={<NodeEditor />} />
        <Route path="/dashboard/:projectId" element={<Dashboard />} />
        <Route path="/capacity/people" element={<CapacityPeoplePage />} />
        <Route path="/capacity/machines" element={<CapacityMachinesPage />} />
        <Route path="/capacity/scenario" element={<CapacityScenarioPage />} />
        <Route path="/site/logs" element={<SiteLogsPage />} />
        <Route path="/issues" element={<IssuesPage />} />
        <Route path="/reports/overview" element={<OverviewDashboardPage />} />
        <Route path="/planning" element={<PlanningPage />} />
        <Route path="/personnel" element={<PersonnelModule />}>
          <Route index element={<Navigate to="list" replace />} />
          <Route path="list" element={<PersonnelListView />} />
          <Route path="calendar" element={<PersonnelCalendarView />} />
          <Route path="capacity" element={<PersonnelCapacityView />} />
          <Route path="profile/:personnelId" element={<PersonnelProfileView />} />
          <Route path="reports" element={<PersonnelReportsView />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute requiredRole="Admin" />}>
        <Route path="/admin" element={<AdminPanel />} />
      </Route>
    </Routes>
  );
}

export default App;
