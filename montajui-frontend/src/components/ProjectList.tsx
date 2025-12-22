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
  projectType: ProjectType;
  parentId: number | null;
};

type ProjectApi = {
  projeID: number;
  projeAdi: string;
  olusturmaTarihi: string;
  olusturanKullanici?: string | null;
  sonDuzenlemeTarihi?: string | null;
  sonDuzenleyenKullanici?: string | null;
  projectType?: ProjectType | null;
  parentProjectId?: number | null;
};

type ProjectType = 'line' | 'machine';

const formatDate = (value: string) =>
  value ? new Date(value).toLocaleDateString('tr-TR') : '-';

const formatDateTime = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleString('tr-TR') : '-';

const formatUser = (value: string | null | undefined) =>
  value && value.trim().length > 0 ? value : '-';

const inferProjectType = (name: string): ProjectType => {
  if (/^hf\d+/i.test(name.trim())) {
    return 'line';
  }
  return 'machine';
};

const normalizeProjectType = (value?: string | null): ProjectType | null => {
  if (!value) return null;
  return value.toLowerCase() === 'line' ? 'line' : 'machine';
};

const mapProject = (project: ProjectApi): Project => ({
  projeID: project.projeID,
  projeAdi: project.projeAdi,
  olusturmaTarihi: formatDate(project.olusturmaTarihi),
  olusturanKullanici: formatUser(project.olusturanKullanici),
  sonDuzenlemeTarihi: formatDateTime(project.sonDuzenlemeTarihi),
  sonDuzenleyenKullanici: formatUser(project.sonDuzenleyenKullanici),
  projectType: normalizeProjectType(project.projectType) ?? inferProjectType(project.projeAdi),
  parentId: project.parentProjectId ?? null,
});

const ProjectList: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftType, setDraftType] = useState<ProjectType>('machine');
  const [draftParentId, setDraftParentId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<ProjectType | 'all'>('all');
  const [parentFilter, setParentFilter] = useState<string>('all');

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const response = await bridge.getProjects();
        const formatted = (response as ProjectApi[]).map((item) => mapProject(item));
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
    const projectName = draftName.trim();
    if (!projectName || !user) {
      return;
    }

    try {
      const parentId = draftType === 'machine' && draftParentId
        ? Number(draftParentId)
        : null;
      const response = await bridge.createProject(
        {
          projeAdi: projectName,
          projectType: draftType,
          parentProjectId: parentId,
        },
        user?.username,
      );
      const created = mapProject(response as ProjectApi);
      setProjects((prev) => [...prev, created]);
      setDraftName('');
      setDraftType('machine');
      setDraftParentId('');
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

  const parentOptions = projects.filter((project) => project.projectType === 'line');
  const projectsById = new Map(projects.map((project) => [project.projeID, project]));
  const filteredProjects = projects.filter((project) => {
    const matchesSearch = searchQuery.trim().length === 0
      || project.projeAdi.toLowerCase().includes(searchQuery.trim().toLowerCase());
    const matchesType = typeFilter === 'all' || project.projectType === typeFilter;
    const matchesParent = parentFilter === 'all'
      || String(project.parentId ?? '') === parentFilter;
    return matchesSearch && matchesType && matchesParent;
  });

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
          <div>
            <p className="text-sm text-inventory-text-muted">
              Toplam proje sayisi: <span className="font-semibold text-inventory-text-main">{projects.length}</span>
            </p>
            <p className="mt-1 text-xs text-inventory-text-muted">
              Proje turunu ve gerekiyorsa bagli hat projesini girin.
            </p>
          </div>
        </div>

        <div className="project-create-card">
          <h2>Yeni Proje Olustur</h2>
          <div className="project-create-grid">
            <label>
              Proje Adi
              <input
                type="text"
                value={draftName}
                onChange={(event) => setDraftName(event.target.value)}
                placeholder="Orn. HF908 veya F430"
              />
            </label>
            <label>
              Proje Turu
              <select
                value={draftType}
                onChange={(event) => setDraftType(event.target.value as ProjectType)}
              >
                <option value="machine">Tek Makine</option>
                <option value="line">Hat Projesi</option>
              </select>
            </label>
            <label>
              Bagli Hat Projesi
              <select
                value={draftParentId}
                onChange={(event) => setDraftParentId(event.target.value)}
                disabled={draftType !== 'machine'}
              >
                <option value="">Secim yok</option>
                {parentOptions.map((project) => (
                  <option key={project.projeID} value={project.projeID}>
                    {project.projeAdi}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="create-project-button" onClick={handleCreateProject}>
              Yeni Proje Olustur
            </button>
          </div>
        </div>

        <div className="project-filter-card">
          <div className="project-filter-grid">
            <label>
              Proje Ara
              <input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Proje adi girin"
              />
            </label>
            <label>
              Tur Filtresi
              <select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value as ProjectType | 'all')}
              >
                <option value="all">Tum Projeler</option>
                <option value="line">Hat Projeleri</option>
                <option value="machine">Tek Makine</option>
              </select>
            </label>
            <label>
              Hat Projesi
              <select
                value={parentFilter}
                onChange={(event) => setParentFilter(event.target.value)}
                disabled={typeFilter === 'line'}
              >
                <option value="all">Tumu</option>
                {parentOptions.map((project) => (
                  <option key={project.projeID} value={project.projeID}>
                    {project.projeAdi}
                  </option>
                ))}
              </select>
            </label>
          </div>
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
                <th>Tur</th>
                <th>Hat Projesi</th>
                <th>Islemler</th>
              </tr>
            </thead>
            <tbody>
              {projects.length === 0 ? (
                <tr>
                  <td colSpan={8} className="project-empty">
                    Gosterilecek proje bulunamadi.
                  </td>
                </tr>
              ) : (
                filteredProjects.map((project) => {
                  const parentName = project.parentId
                    ? projectsById.get(project.parentId)?.projeAdi
                    : '-';
                  return (
                  <tr key={project.projeID}>
                    <td>
                      <p className="font-semibold text-inventory-text-main">{project.projeAdi}</p>
                      <span className="text-xs text-inventory-text-muted">ID: {project.projeID}</span>
                    </td>
                    <td>{project.olusturmaTarihi}</td>
                    <td>{project.olusturanKullanici}</td>
                    <td>{project.sonDuzenlemeTarihi}</td>
                    <td>{project.sonDuzenleyenKullanici}</td>
                    <td>{project.projectType === 'line' ? 'Hat Projesi' : 'Tek Makine'}</td>
                    <td>{project.projectType === 'machine' ? (parentName ?? '-') : '-'}</td>
                    <td>
                      <div className="project-action-cell">
                        <Link to={`/dashboard/${project.projeID}`}>
                          <button className="project-action-button dashboard" type="button">
                            Dashboard
                          </button>
                        </Link>
                        <Link to={`/projects/${project.projeID}`}>
                          <button className="project-action-button detail" type="button">
                            Detay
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
                );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ProjectList;

