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
import LogisticsModule from './components/logistics/LogisticsModule';
import PersonnelModule from './components/personnel/PersonnelModule';
import PersonnelCalendarView from './components/personnel/PersonnelCalendarView';
import PersonnelListView from './components/personnel/PersonnelListView';
import PersonnelProfileView from './components/personnel/PersonnelProfileView';
import PersonnelReportsView from './components/personnel/PersonnelReportsView';
import SiteLogsPage from './components/SiteLogsPage';
import IssuesPage from './components/IssuesPage';
import OverviewDashboardPage from './components/OverviewDashboardPage';
import ProjectScheduler from './components/project-scheduler/ProjectScheduler';
import { Toaster } from './components/ui/sonner';

import './components/ProjectList.css';
import './components/NodeEditor.css';
import './components/Dashboard.css';
import './components/Modal.css';

import './components/equipment/EquipmentList.css';
import './components/personnel/PersonnelModule.css';
import './components/OverviewDashboardPage.css';

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/home" element={<MainNavigation />} />
          <Route path="/projects" element={<ProjectList />} />
          <Route path="/projects/scheduler" element={<ProjectScheduler />} />
          <Route path="/equipment" element={<EquipmentList />} />
          <Route path="/instructions" element={<InstructionPanel />} />
          <Route path="/editor/:projectId" element={<NodeEditor />} />
          <Route path="/dashboard/:projectId" element={<Dashboard />} />
          <Route path="/site/logs" element={<SiteLogsPage />} />
          <Route path="/issues" element={<IssuesPage />} />
          <Route path="/reports/overview" element={<OverviewDashboardPage />} />
          <Route path="/logistics" element={<LogisticsModule />} />
          <Route path="/personnel" element={<PersonnelModule />}>
            <Route index element={<Navigate to="list" replace />} />
            <Route path="list" element={<PersonnelListView />} />
            <Route path="calendar" element={<PersonnelCalendarView />} />
            <Route path="profile/:personnelId" element={<PersonnelProfileView />} />
            <Route path="reports" element={<PersonnelReportsView />} />
          </Route>
        </Route>
        <Route element={<ProtectedRoute requiredRole="Admin" />}>
          <Route path="/admin" element={<AdminPanel />} />
        </Route>
      </Routes>
      <Toaster position="top-center" richColors closeButton />
    </>
  );
}

export default App;
