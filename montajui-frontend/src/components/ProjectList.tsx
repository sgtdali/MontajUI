import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { bridge } from '../api/bridge';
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
  const { user } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const response = await bridge.getProjects();
        const formatted = (response as ProjectApi[]).map(mapProject);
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
      const response = await bridge.createProject(
        {
        projeAdi: projectName,
      },
        user?.username,
      );
      const created = mapProject(response as ProjectApi);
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
      await bridge.deleteProject(projectId);
      setProjects((prev) => prev.filter((project) => project.projeID !== projectId));
    } catch (err) {
      console.error('Proje silinirken hata:', err);
      setError('Proje silinemedi.');
    }
  };

  if (isLoading) {
    return (
      <div className="project-page">
        <div className="project-list-container">
          <div className="project-loading">Projeler yukleniyor...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="project-page">
      <div className="project-list-container">
        <header className="project-header">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.4em] text-inventory-text-muted">REPKON</p>
            <h1>Projeler</h1>
            <p className="mt-2 text-sm text-inventory-text-muted">
              Aktif projeleri yonetin ve yeni calismalar baslatin.
            </p>
          </div>
          <div className="project-header-actions">
            {user?.role === 'Admin' && (
              <button type="button" className="project-admin-button" onClick={() => navigate('/admin')}>
                Admin Panel
              </button>
            )}
            <button type="button" className="project-secondary-button" onClick={() => navigate('/home')}>
              Ana Navigasyon
            </button>
          </div>
        </header>

        <div className="project-list-controls">
          <p className="text-sm text-inventory-text-muted">
            Toplam proje sayisi: <span className="font-semibold text-inventory-text-main">{projects.length}</span>
          </p>
          <button type="button" className="create-project-button" onClick={handleCreateProject}>
            Yeni Proje Olustur
          </button>
        </div>

        {error && (
          <div className="project-error" role="alert">
            {error}
          </div>
        )}

        <div className="project-table-wrapper">
          <table className="project-table">
            <thead>
              <tr>
                <th>Proje</th>
                <th>Olusturma Tarihi</th>
                <th>Olusturan</th>
                <th>Son Duzenleme</th>
                <th>Son Duzenleyen</th>
                <th>Islemler</th>
              </tr>
            </thead>
            <tbody>
              {projects.length === 0 ? (
                <tr>
                  <td colSpan={6} className="project-empty">
                    Gosterilecek proje bulunamadi.
                  </td>
                </tr>
              ) : (
                projects.map((project) => (
                  <tr key={project.projeID}>
                    <td>
                      <p className="font-semibold text-inventory-text-main">{project.projeAdi}</p>
                      <span className="text-xs text-inventory-text-muted">ID: {project.projeID}</span>
                    </td>
                    <td>{project.olusturmaTarihi}</td>
                    <td>{project.olusturanKullanici}</td>
                    <td>{project.sonDuzenlemeTarihi}</td>
                    <td>{project.sonDuzenleyenKullanici}</td>
                    <td>
                      <div className="project-action-cell">
                        <Link to={`/dashboard/${project.projeID}`}>
                          <button className="project-action-button dashboard" type="button">
                            Dashboard
                          </button>
                        </Link>
                        <Link to={`/editor/${project.projeID}`}>
                          <button className="project-action-button editor" type="button">
                            Editoru Ac
                          </button>
                        </Link>
                        <button
                          type="button"
                          className="project-action-button delete"
                          onClick={() => handleDeleteProject(project.projeID)}
                        >
                          Sil
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ProjectList;

