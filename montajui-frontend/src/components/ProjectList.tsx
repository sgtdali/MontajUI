import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient from '../apiConfig'; // API istemcisini import et
import './ProjectList.css'; // Stil dosyası (varsa)

// Backend'den gelen Project modeline uygun tip tanımı
// 'Olusturan' alanı backend modelinde (Project.cs) olmadığı için kaldırıldı.
type Project = {
  projeID: number;
  projeAdi: string;
  olusturmaTarihi: string; // API'den string (ISO 8601) olarak gelebilir
};

function ProjectList() {
  const { user, logout } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Verileri API'den çekme
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setIsLoading(true);
        setError(null);
        // API'ye GET isteği at
        const response = await apiClient.get<Project[]>('/api/projects');
        
        // Gelen verideki tarihleri formatla
        const formattedProjects = response.data.map(p => ({
            ...p,
            olusturmaTarihi: new Date(p.olusturmaTarihi).toLocaleDateString('tr-TR') // Tarihi lokal formata çevir
        }));
        setProjects(formattedProjects);
      } catch (err) {
        console.error("Projeler yüklenirken hata:", err);
        setError("Projeler yüklenemedi. API bağlantınızı veya backend'in çalıştığını kontrol edin.");
      } finally {
        setIsLoading(false);
      }
    };

    // 'localStorage' veya 'dummyProjects' kullanımı kaldırıldı.
    // Sadece API'den veri çek.
    fetchProjects();
  }, []); // Sadece bileşen yüklendiğinde bir kez çalışır

  // Yeni Proje Oluşturma (API ile)
  const handleCreateProject = async () => {
    const projectName = window.prompt('Yeni projenin adını girin:');
    if (projectName && user) { // Proje adı ve kullanıcı varsa
      
      // API'ye gönderilecek yeni proje nesnesi
      const newProjectPayload = {
        projeAdi: projectName,
        // OlusturmaTarihi backend tarafından otomatik atanmalı (DateTime.UtcNow)
        // Backend'de [Required] olduğu için buradan gönderiyoruz:
        olusturmaTarihi: new Date().toISOString()
      };

      try {
        // API'ye POST isteği at
        const response = await apiClient.post<Project>('/api/projects', newProjectPayload);
        
        // Dönen projeyi (ID'si atanmış ve tarihi formatlanmış olarak) state'e ekle
        const createdProject = {
            ...response.data,
            olusturmaTarihi: new Date(response.data.olusturmaTarihi).toLocaleDateString('tr-TR')
        };
        setProjects([...projects, createdProject]);

      } catch (err) {
        console.error("Proje oluşturulurken hata:", err);
        setError("Proje oluşturulamadı.");
      }
    }
  };

  // Proje Silme (API ile)
  const handleDeleteProject = async (projectId: number) => {
    if (window.confirm('Bu projeyi silmek istediğinizden emin misiniz?')) {
      try {
        // API'ye DELETE isteği at
        await apiClient.delete(`/api/projects/${projectId}`);
        
        // Projeyi state'ten kaldır
        const updatedProjects = projects.filter(p => p.projeID !== projectId);
        setProjects(updatedProjects);
      } catch (err) {
        console.error("Proje silinirken hata:", err);
        setError("Proje silinemedi.");
      }
    }
  };

  // Yüklenme durumu
  if (isLoading) {
    return <div className="project-list-container"><h1>Projeler Yükleniyor...</h1></div>;
  }

  return (
    <div className="project-list-container">
      <header className="app-header">
        <h1>Projeler</h1>
        {user && (
            <span style={{ color: 'white', marginRight: '20px' }}>
                Hoş geldin, {user.username}
            </span>
        )}
        <button className="logout-button" onClick={logout}>
          Çıkış Yap
        </button>
      </header>

      <div className="project-list-controls">
        <button 
          className="create-project-button"
          onClick={handleCreateProject}
        >
          Yeni Proje Oluştur
        </button>
      </div>

      {/* Hata mesajı alanı */}
      {error && <div className="error-message" style={{ color: 'red', margin: '10px 0' }}>{error}</div>}

      <table className="project-table">
        <thead>
          <tr>
            <th>Proje Adı</th>
            <th>Oluşturma Tarihi</th>
            {/* 'Oluşturan' sütunu kaldırıldı */}
            <th>İşlemler</th>
          </tr>
        </thead>
        <tbody>
          {/* Proje yoksa mesaj göster */}
          {projects.length === 0 && !isLoading ? (
             <tr>
                <td colSpan={3}>Gösterilecek proje bulunamadı.</td>
             </tr>
          ) : (
            projects.map(project => (
              <tr key={project.projeID}>
                <td>{project.projeAdi}</td>
                <td>{project.olusturmaTarihi}</td>
                {/* 'Olusturan' verisi kaldırıldı */}
                <td>
                  <Link to={`/dashboard/${project.projeID}`}>
                    <button className="action-button dashboard">Dashboard</button>
                  </Link>
                  <Link to={`/editor/${project.projeID}`}>
                    <button className="action-button">Editörde Aç</button>
                  </Link>
                  <button 
                    className="action-button delete"
                    onClick={() => handleDeleteProject(project.projeID)}
                  >
                    Sil
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default ProjectList;
