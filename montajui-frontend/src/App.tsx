import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import Login from './components/Login';
import ProjectList from './components/ProjectList';
import ProjectDetail from './components/ProjectDetail';
import NodeEditor from './components/NodeEditor';
import Dashboard from './components/Dashboard';
import ProtectedRoute from './components/ProtectedRoute';
import AdminPanel from './components/AdminPanel';
import MainNavigation from './components/MainNavigation';
import GoldenLine from './components/golden-line/GoldenLine'; // Serbest akış tasarım modülü (moved to dedicated folder)
import GoldenLineProjects from './components/golden-line/GoldenLineProjects';
import GoldenLineCatalog from './components/golden-line/GoldenLineCatalog';

import EquipmentList from './components/equipment/EquipmentList';
import LogisticsModule from './components/logistics/LogisticsModule';
import PersonnelModule from './components/personnel/PersonnelModule';
import PersonnelCalendarView from './components/personnel/PersonnelCalendarView';
import PersonnelListView from './components/personnel/PersonnelListView';
import PersonnelProfileView from './components/personnel/PersonnelProfileView';
import PersonnelReportsView from './components/personnel/PersonnelReportsView';
import OverviewDashboardPage from './components/OverviewDashboardPage';
import SahaOperasyonModule from './components/saha-operasyon/SahaOperasyonModule';
import PlanningModule from './components/planning/PlanningModule';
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
          <Route path="/projects/:projectId" element={<ProjectDetail />} />
          <Route path="/equipment" element={<EquipmentList />} />
          <Route path="/editor/:projectId" element={<NodeEditor />} />
          <Route path="/dashboard/:projectId" element={<Dashboard />} />
          <Route path="/reports/overview" element={<OverviewDashboardPage />} />
          <Route path="/logistics" element={<LogisticsModule />} />
          <Route path="/saha-operasyon" element={<SahaOperasyonModule />} />
          <Route path="/planning" element={<PlanningModule />} />
          <Route path="/golden-line" element={<GoldenLineProjects />} />
          <Route path="/golden-line/catalog" element={<GoldenLineCatalog />} />
          <Route path="/golden-line/editor/:projectId" element={<GoldenLine />} />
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
