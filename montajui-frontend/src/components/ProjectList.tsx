// src/components/ProjectList.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios'; // API istekleri için axios'u import et
import './ProjectList.css';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../apiConfig';

// API_BASE_URL artık src/apiConfig.ts içinden geliyor

// Veritabanından gelen Project modeliyle eşleşen interface
interface Project {
  projeID: number;
  projeAdi: string;
  olusturmaTarihi: string; // JSON'da tarih string olarak gelir
}

const ProjectList = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { user } = useAuth(); // AuthContext'i kullanmaya devam et

  // Component yüklendiğinde projeleri API'den çek
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setLoading(true);
        const response = await axios.get<Project[]>(`${API_BASE_URL}/api/projects`);
        setProjects(response.data);
        setError(null);
      } catch (err) {
        console.error("Projeler çekilirken hata oluştu:", err);
        setError("Projeler yüklenemedi. API'nin çalıştığından emin olun.");
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []); // Boş dependency array, sadece bir kez çalışmasını sağlar

  const handleCreateProject = async () => {
    const projeAdi = window.prompt('Yeni projenin adını girin:');
    if (projeAdi && user) {
      try {
        // Yeni projeyi backend API'sine POST et
        const response = await axios.post<Project>(
          `${API_BASE_URL}/api/projects`,
          { projeAdi: projeAdi } // Backend'in beklediği DTO formatı
        );
        
        // Başarılı olursa, dönen yeni projeyi state'e ekle
        setProjects([...projects, response.data]);
        
      } catch (err) {
        console.error("Proje oluşturulurken hata oluştu:", err);
        setError("Proje oluşturulamadı.");
      }
    }
  };

  const handleOpenProject = (projeID: number) => {
    navigate(`/editor/${projeID}`);
  };

  if (loading) {
    return <div className="project-list-container">Projeler yükleniyor...</div>;
  }

  if (error) {
    return <div className="project-list-container error">{error}</div>;
  }

  return (
    <div className="project-list-container">
      <h2>Projeler</h2>
      <button
        className="create-project-button"
        onClick={handleCreateProject}
        disabled={!user} // Kullanıcı giriş yapmamışsa butonu devredışı bırak
      >
        Yeni Proje Oluştur
      </button>
      <table className="project-table">
        <thead>
          <tr>
            <th>Proje Adı</th>
            <th>Oluşturulma Tarihi</th>
            <th>İşlemler</th>
          </tr>
        </thead>
        <tbody>
          {projects.length > 0 ? (
            projects.map((project) => (
              <tr key={project.projeID}>
                <td>{project.projeAdi}</td>
                <td>{new Date(project.olusturmaTarihi).toLocaleDateString()}</td>
                <td>
                  <button onClick={() => handleOpenProject(project.projeID)}>
                    Aç
                  </button>
                  {/* Silme vb. işlemler buraya eklenebilir */}
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={3}>Henüz proje oluşturulmamış.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default ProjectList;
