import React from 'react';
import { Routes, Route } from 'react-router-dom';
import './App.css';

import Login from './components/Login';
import ProjectList from './components/ProjectList';
import NodeEditor from './components/NodeEditor';
import Dashboard from './components/Dashboard';
import ProtectedRoute from './components/ProtectedRoute';
import AdminPanel from './components/AdminPanel';

import './components/Login.css';
import './components/ProjectList.css';
import './components/NodeEditor.css';
import './components/Dashboard.css';
import './components/Modal.css';
import './components/AdminPanel.css';

function App() {
  return (
    <div className="App">
      <Routes>
        <Route path="/" element={<Login />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/projects" element={<ProjectList />} />
          <Route path="/editor/:projectId" element={<NodeEditor />} />
          <Route path="/dashboard/:projectId" element={<Dashboard />} />
        </Route>
        <Route element={<ProtectedRoute requiredRole="Admin" />}>
          <Route path="/admin" element={<AdminPanel />} />
        </Route>
      </Routes>
    </div>
  );
}

export default App;
