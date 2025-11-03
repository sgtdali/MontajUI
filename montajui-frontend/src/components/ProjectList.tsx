import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient from '../apiConfig';
import './ProjectList.css';

type Project = {
  projeID: number;
  projeAdi: string;
  olusturmaTarihi: string;
  olusturanKullanici: string;
  sonDuzenlemeTarihi: string;
  sonDuzenleyenKullanici: string;
};

type ProjectApi = {
  projeID: number;
  projeAdi: string;
  olusturmaTarihi: string;
  olusturanKullanici?: string | null;
  sonDuzenlemeTarihi?: string | null;
  sonDuzenleyenKullanici?: string | null;
};

const formatDate = (value: string) =>
  value ? new Date(value).toLocaleDateString('tr-TR') : '-';

const formatDateTime = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleString('tr-TR') : '-';

const formatUser = (value: string | null | undefined) =>
  value && value.trim().length > 0 ? value : '-';

const mapProject = (project: ProjectApi): Project => ({
  projeID: project.projeID,
  projeAdi: project.projeAdi,
  olusturmaTarihi: formatDate(project.olusturmaTarihi),
  olusturanKullanici: formatUser(project.olusturanKullanici),
  sonDuzenlemeTarihi: formatDateTime(project.sonDuzenlemeTarihi),
  sonDuzenleyenKullanici: formatUser(project.sonDuzenleyenKullanici),
});

const ProjectList: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const response = await apiClient.get<ProjectApi[]>('/api/projects');
        const formatted = response.data.map(mapProject);
        setProjects(formatted);
      } catch (err) {
        console.error('Projeler yuklenirken hata:', err);
        setError('Projeler yuklenemedi. Baglanti veya backend durumunu kontrol edin.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchProjects();
  }, []);

  const handleCreateProject = async () => {
    const projectName = window.prompt('Yeni projenin adini girin:');
    if (!projectName || !user) {
      return;
    }

    try {
      const response = await apiClient.post<ProjectApi>('/api/projects', {
        projeAdi: projectName,
      });
      const created = mapProject(response.data);
      setProjects((prev) => [...prev, created]);
    } catch (err) {
      console.error('Proje olusturulurken hata:', err);
      setError('Proje olusturulamadi.');
    }
  };

  const handleDeleteProject = async (projectId: number) => {
    if (!window.confirm('Bu projeyi silmek istediginizden emin misiniz?')) {
      return;
    }

    try {
      await apiClient.delete(`/api/projects/${projectId}`);
      setProjects((prev) => prev.filter((project) => project.projeID !== projectId));
    } catch (err) {
      console.error('Proje silinirken hata:', err);
      setError('Proje silinemedi.');
    }
  };

  if (isLoading) {
    return (
      <div className="project-list-container">
        <h1>Projeler Yukleniyor...</h1>
      </div>
    );
  }

  return (
    <div className="project-list-container">
      <header className="app-header">
        <h1>Projeler</h1>
        <div className="header-actions">
          {user && (
            <>
              <span className="welcome-text">Hos geldin, {user.username}</span>
              {user.role === 'Admin' && (
                <button
                  type="button"
                  className="admin-button"
                  onClick={() => navigate('/admin')}
                >
                  Admin Panel
                </button>
              )}
            </>
          )}
          <button type="button" className="logout-button" onClick={logout}>
            Cikis Yap
          </button>
        </div>
      </header>

      <div className="project-list-controls">
        <button type="button" className="create-project-button" onClick={handleCreateProject}>
          Yeni Proje Olustur
        </button>
      </div>

      {error && (
        <div className="error-message" style={{ color: 'red', margin: '10px 0' }} role="alert">
          {error}
        </div>
      )}

      <table className="project-table">
        <thead>
          <tr>
            <th>Proje Adi</th>
            <th>Olusturma Tarihi</th>
            <th>Olusturan Kullanici</th>
            <th>Son Duzenleme Tarihi</th>
            <th>Son Duzenleyen</th>
            <th>Islemler</th>
          </tr>
        </thead>
        <tbody>
          {projects.length === 0 ? (
            <tr>
              <td colSpan={6}>Gosterilecek proje bulunamadi.</td>
            </tr>
          ) : (
            projects.map((project) => (
              <tr key={project.projeID}>
                <td>{project.projeAdi}</td>
                <td>{project.olusturmaTarihi}</td>
                <td>{project.olusturanKullanici}</td>
                <td>{project.sonDuzenlemeTarihi}</td>
                <td>{project.sonDuzenleyenKullanici}</td>
                <td>
                  <Link to={`/dashboard/${project.projeID}`}>
                    <button className="action-button dashboard" type="button">
                      Dashboard
                    </button>
                  </Link>
                  <Link to={`/editor/${project.projeID}`}>
                    <button className="action-button" type="button">
                      Editoru Ac
                    </button>
                  </Link>
                  <button
                    type="button"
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
};

export default ProjectList;
