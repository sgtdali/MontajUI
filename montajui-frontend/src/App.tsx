import React from "react";
import { Routes, Route } from "react-router-dom";
import "./App.css";

import Login from "./components/Login";
import ProjectList from "./components/ProjectList";
import NodeEditor from "./components/NodeEditor";
import Dashboard from "./components/Dashboard";
import AdminPanel from "./components/AdminPanel";
import AdminRoute from "./components/AdminRoute";
import ProtectedRoute from "./components/ProtectedRoute";

import "@xyflow/react/dist/style.css";
import "./components/CustomNode.css";
import "./components/GrupNode.css";
import "./components/Login.css";
import "./components/ProjectList.css";
import "./components/NodeEditor.css";
import "./components/Dashboard.css";
import "./components/Modal.css";
import "./components/AdminPanel.css";

function App() {
  return (
    <div className="App">
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route
          path="/projects"
          element={
            <ProtectedRoute>
              <ProjectList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/editor/:projectId"
          element={
            <ProtectedRoute>
              <NodeEditor />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/:projectId"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminPanel />
            </AdminRoute>
          }
        />
      </Routes>
    </div>
  );
}

export default App;
