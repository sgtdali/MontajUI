import React from "react";
import { Routes, Route } from "react-router-dom";
import "./App.css";

import Login from "./components/Login";
import ProjectList from "./components/ProjectList";
import NodeEditor from "./components/NodeEditor";
import Dashboard from "./components/Dashboard";
import AdminPanel from "./components/AdminPanel";
import AdminRoute from "./components/AdminRoute";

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
        {/* Herkese Açık Rotalar */}
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />

        {/* Korumalı Rotalar */}
        <Route path="/projects" element={<ProjectList />} />
        <Route path="/editor/:projectId" element={<NodeEditor />} />
        <Route path="/dashboard/:projectId" element={<Dashboard />} />

        {/* Sadece Admin'e Özel Rota */}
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
