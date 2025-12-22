import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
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

const normalizeProjectType = (value?: string | null): ProjectType | null => {
  if (!value) return null;
  return value.toLowerCase() === 'line' ? 'line' : 'machine';
};

const inferProjectType = (name: string): ProjectType => {
  if (/^hf\d+/i.test(name.trim())) {
    return 'line';
  }
  return 'machine';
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

const ProjectDetail: React.FC = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = Number(projectId);
    if (!Number.isFinite(id)) {
      setError('Gecersiz proje ID.');
      setIsLoading(false);
      return;
    }

    const fetchProject = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const response = await bridge.getProjects();
        const formatted = (response as ProjectApi[]).map(mapProject);
        const found = formatted.find((item) => item.projeID === id) ?? null;
        if (!found) {
          setError('Proje bulunamadi.');
        }
        setProject(found);
      } catch (err) {
        console.error('Proje detayi yuklenirken hata:', err);
        setError('Proje detayi yuklenemedi. Baglanti veya backend durumunu kontrol edin.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchProject();
  }, [projectId]);

  if (isLoading) {
    return (
      <div className="project-page">
        <div className="project-list-container">
          <div className="project-loading">Proje yukleniyor...</div>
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
            <h1>Proje Detaylari</h1>
            <p className="mt-2 text-sm text-inventory-text-muted">
              Proje bilgilerini goruntuleyin ve editor akisini baslatin.
            </p>
          </div>
          <div className="project-header-actions">
            <button type="button" className="project-secondary-button" onClick={() => navigate('/projects')}>
              Geri Don
            </button>
            {project && (
              <>
                <button
                  type="button"
                  className="project-primary-button"
                  onClick={() => navigate(`/editor/${project.projeID}`)}
                >
                  Editoru Ac
                </button>
                <button
                  type="button"
                  className="project-secondary-button"
                  onClick={() => navigate(`/dashboard/${project.projeID}`)}
                >
                  Dashboard
                </button>
              </>
            )}
          </div>
        </header>

        {error && (
          <div className="project-error" role="alert">
            {error}
          </div>
        )}

        {project && (
          <div className="project-detail-card">
            <div className="project-detail-grid">
              <div className="project-detail-item">
                <span className="project-detail-label">Proje</span>
                <span className="project-detail-value">{project.projeAdi}</span>
                <span className="project-detail-sub">ID: {project.projeID}</span>
              </div>
              <div className="project-detail-item">
                <span className="project-detail-label">Olusturma Tarihi</span>
                <span className="project-detail-value">{project.olusturmaTarihi}</span>
                <span className="project-detail-sub">Olusturan: {project.olusturanKullanici}</span>
              </div>
              <div className="project-detail-item">
                <span className="project-detail-label">Son Duzenleme</span>
                <span className="project-detail-value">{project.sonDuzenlemeTarihi}</span>
                <span className="project-detail-sub">Duzenleyen: {project.sonDuzenleyenKullanici}</span>
              </div>
              <div className="project-detail-item">
                <span className="project-detail-label">Tur</span>
                <span className="project-detail-value">
                  {project.projectType === 'line' ? 'Hat Projesi' : 'Tek Makine'}
                </span>
                <span className="project-detail-sub">
                  Bagli Hat: {project.parentId ?? '-'}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProjectDetail;
