import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import './App.css';

import Login from './components/Login';
import ProjectList from './components/ProjectList';
import NodeEditor from './components/NodeEditor';
import Dashboard from './components/Dashboard';
import ProtectedRoute from './components/ProtectedRoute';
import AdminPanel from './components/AdminPanel';
import MainNavigation from './components/MainNavigation';
import EquipmentList from './components/EquipmentList';
import InstructionPanel from './components/InstructionPanel';
import InstructionDesignerDemo from './components/InstructionDesignerDemo';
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

import './components/Login.css';
import './components/ProjectList.css';
import './components/NodeEditor.css';
import './components/Dashboard.css';
import './components/Modal.css';
import './components/AdminPanel.css';
import './components/MainNavigation.css';
import './components/EquipmentList.css';
import './components/InstructionPanel.css';
import './components/InstructionDesignerDemo.css';
import './components/personnel/PersonnelModule.css';
import './components/CapacityPages.css';
import './components/SiteLogsPage.css';
import './components/IssuesPage.css';
import './components/OverviewDashboardPage.css';
import './components/planning/PlanningPage.css';

function App() {
  return (
    <div className="App">
      <Routes>
        <Route path="/" element={<Login />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/home" element={<MainNavigation />} />
          <Route path="/projects" element={<ProjectList />} />
          <Route path="/equipment" element={<EquipmentList />} />
          <Route path="/instructions" element={<InstructionPanel />} />
          <Route path="/instruction-designer" element={<InstructionDesignerDemo />} />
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
    </div>
  );
}

export default App;
