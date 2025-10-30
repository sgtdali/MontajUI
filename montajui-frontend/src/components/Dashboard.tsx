import React from 'react';
import { useParams, Link } from 'react-router-dom';

// Chart.js ve React wrapper'ını import ediyoruz
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

// Chart.js'in ihtiyaç duyduğu bileşenleri "kayıt" ediyoruz
ChartJS.register(ArcElement, Tooltip, Legend);
// TODO: Sprint 4 - Bu veriler API'den (/api/dashboard/summary/{projectId}) çekilecek.
const dummyDashboardData = {
  summary: {
    totalTasks: 58,
    completedTasks: 12,
    plannedEndDate: '2026-03-15',
    estimatedEndDate: '2026-04-01',
  },
};
function Dashboard() {
  const { projectId } = useParams();
  // Pasta grafik (Doughnut chart) için veri
  const chartData = {
    labels: ['Tamamlanan Görevler', 'Kalan Görevler'],
    datasets: [
      {
        label: 'Görev Durumu',
        data: [
          dummyDashboardData.summary.completedTasks,
          dummyDashboardData.summary.totalTasks - dummyDashboardData.summary.completedTasks
        ],
        backgroundColor: [
          'rgba(40, 167, 69, 0.7)', // Yeşil (Tamamlanan)
          'rgba(220, 53, 69, 0.7)', // Kırmızı (Kalan)
        ],
        borderColor: [
          'rgba(40, 167, 69, 1)',
          'rgba(220, 53, 69, 1)',
        ],
        borderWidth: 1,
      },
    ],
  };
  return (
    <div className="dashboard-layout">
      <header className="app-header">
        <h1>Proje Dashboard (Proje: {projectId})</h1>
        <Link to="/projects">
          <button className="logout-button" style={{backgroundColor: '#6c757d'}}>
            Proje Listesine Dön
          </button>
        </Link>
      </header>

      <div className="dashboard-container">
        {/* 1. Bilgi Kutuları (Sprint 4 Arayüz Tasarımı) */}
        <div className="info-box-container">
          <div className="info-box">
            <h4>Toplam Görev</h4>
            <p>{dummyDashboardData.summary.totalTasks}</p>
          </div>
          <div className="info-box">
            <h4>Planlanan Bitiş</h4>
            <p>{dummyDashboardData.summary.plannedEndDate}</p>
          </div>
          <div className="info-box">
            <h4>Tahmini Bitiş</h4>
            <p>{dummyDashboardData.summary.estimatedEndDate}</p>
          </div>
        </div>

        {/* 2. Pasta Grafik (Sprint 4 Arayüz Tasarımı) */}
        <div className="chart-container">
          <h3>Genel Tamamlanma Oranı</h3>
          <div className="chart-wrapper">
            <Doughnut data={chartData} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;

