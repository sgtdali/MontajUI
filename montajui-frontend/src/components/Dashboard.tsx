import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import './Dashboard.css';

ChartJS.register(ArcElement, Tooltip, Legend);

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

  const chartData = {
    labels: ['Tamamlanan Görevler', 'Kalan Görevler'],
    datasets: [
      {
        label: 'Görev Durumu',
        data: [
          dummyDashboardData.summary.completedTasks,
          dummyDashboardData.summary.totalTasks - dummyDashboardData.summary.completedTasks,
        ],
        backgroundColor: ['rgba(34,197,94,0.8)', 'rgba(248,113,113,0.8)'],
        borderColor: ['rgba(22,163,74,1)', 'rgba(239,68,68,1)'],
        borderWidth: 2,
      },
    ],
  };

  return (
    <div className="dashboard-layout">
      <header className="dashboard-header">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.4em] text-inventory-text-muted">Proje #{projectId}</p>
          <h1>Proje Dashboard</h1>
        </div>
        <Link to="/projects">
          <button type="button">
            Proje Listesine Dön
          </button>
        </Link>
      </header>

      <div className="dashboard-container">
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
