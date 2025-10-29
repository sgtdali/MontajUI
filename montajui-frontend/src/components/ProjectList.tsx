import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
// 'useNavigate' kaldırıldı
import { useAuth } from '../context/AuthContext'; // YENİ İMPORT

// 'dummyProjects' ve 'projectListKey' sabitleri aynı kalabilir...
const dummyProjects = [
  { ProjeID: 1, ProjeAdi: 'Proje Alpha', OlusturmaTarihi: '2025-10-01', Olusturan: 'Mühendislik' },
  { ProjeID: 2, ProjeAdi: 'Proje Beta', OlusturmaTarihi: '2025-10-05', Olusturan: 'Yönetim' },
  { ProjeID: 3, ProjeAdi: 'Proje Gamma', OlusturmaTarihi: '2025-10-15', Olusturan: 'Mühendislik' },
];
const projectListKey = 'montajui-projects';

type Project = { ProjeID: number; ProjeAdi: string; OlusturmaTarihi: string; Olusturan: string };
function ProjectList() {
  // YENİ: Context'ten 'user' (kullanıcı bilgisi) ve 'logout' (çıkış fonksiyonu) al
  const { user, logout } = useAuth();
  // 'SIMULATED_CURRENT_USER' SABİTİ SİLİNDİ.

  // 'projects' state'i ve 'useEffect' (Adım 22'deki) aynı kalabilir...
  const [projects, setProjects] = useState<Project[]>(() => {
    const savedProjects = localStorage.getItem(projectListKey);
    if (savedProjects) {
      let parsedProjects: Project[] = JSON.parse(savedProjects);
      parsedProjects = parsedProjects.map(project => {
        if (typeof (project as any).Olusturan === 'undefined') {
          return { ...project, Olusturan: 'Bilinmiyor (Eski Veri)' } as Project;
        }
        return project as Project;
      });
      return parsedProjects;
    }
    return dummyProjects as Project[];
  });
  useEffect(() => {
    localStorage.setItem(projectListKey, JSON.stringify(projects));
  }, [projects]); 

  // 'handleLogout' fonksiyonu SİLİNDİ (Context'teki 'logout' kullanılacak).
  // Yeni Proje Oluşturma Fonksiyonu (GÜNCELLENDİ)
  const handleCreateProject = () => {
    const projectName = window.prompt('Yeni projenin adını girin:');
    if (projectName && user) { // Kullanıcı giriş yapmış mı diye kontrol et
      const newProject: Project = {
        ProjeID: Date.now(), 
        ProjeAdi: projectName,
        OlusturmaTarihi: new Date().toISOString().split('T')[0],
        // YENİ: 'SIMULATED_CURRENT_USER' yerine 'user.username'
        Olusturan: user.username 
      };
      setProjects([...projects, newProject]);
    }
  };

  // Proje Silme Fonksiyonu (Değişmedi)
  const handleDeleteProject = (projectId: number) => {
    if (window.confirm('Bu projeyi silmek istediğinizden emin misiniz?')) {
      const updatedProjects = projects.filter(p => p.ProjeID !== projectId);
      setProjects(updatedProjects);
    }
  };

  return (
    <div className="project-list-container">
      <header className="app-header">
        <h1>Projeler</h1>
        {/* YENİ: 'onClick' artık Context'teki 'logout' fonksiyonunu çağırıyor */}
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

      <table className="project-table">
        <thead>
          <tr>
            <th>Proje Adı</th>
            <th>Oluşturma Tarihi</th>
            <th>Oluşturanın Adı</th>
            <th>İşlemler</th>
          </tr>
        </thead>
        <tbody>
          {projects.map(project => (
            <tr key={project.ProjeID}>
              <td>{project.ProjeAdi}</td>
              <td>{project.OlusturmaTarihi}</td>
              <td>{project.Olusturan}</td>
              <td>
                <Link to={`/dashboard/${project.ProjeID}`}>
                  <button className="action-button dashboard">Dashboard</button>
                </Link>
                <Link to={`/editor/${project.ProjeID}`}>
                  <button className="action-button">Editörde Aç</button>
                </Link>
                <button 
                  className="action-button delete"
                  onClick={() => handleDeleteProject(project.ProjeID)}
                >
                  Sil
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ProjectList;

