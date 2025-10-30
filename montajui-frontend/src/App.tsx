import React from 'react';
// YENİ: 'BrowserRouter as Router' import'unu KALIYORUZ
import { Routes, Route } from 'react-router-dom';
import './App.css';

// Bileşenleri (Component) import edelim
import Login from './components/Login';
import ProjectList from './components/ProjectList';
import NodeEditor from './components/NodeEditor';
import Dashboard from './components/Dashboard'; 

// Stil dosyalarını import edelim
import './components/Login.css';
import './components/ProjectList.css'; 
import './components/NodeEditor.css';
import './components/Dashboard.css'; 
import './components/Modal.css';
function App() {
  return (
    // <Router> SARGISINI BURADAN KALDIRDIK
    <div className="App">
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/projects" element={<ProjectList />} />
        <Route path="/editor/:projectId" element={<NodeEditor />} /> 
        <Route path="/dashboard/:projectId" element={<Dashboard />} /> 
      </Routes>
    </div>
    // </Router> SARGISINI BURADAN KALDIRDIK
  );
}

export default App;

