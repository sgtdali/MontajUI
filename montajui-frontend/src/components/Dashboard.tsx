// src/components/Dashboard.tsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../apiConfig';
import { Bar, Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import './Dashboard.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

interface DashboardStats {
  toplamProjeSayisi: number;
  toplamGorevSayisi: number;
  toplamKullaniciSayisi: number;
}

const dummyChartData = {
  labels: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs'],
  datasets: [
    {
      label: 'Tamamlanan Görevler',
      data: [12, 19, 3, 5, 2],
      backgroundColor: 'rgba(75, 192, 192, 0.6)',
    },
  ],
};

const dummyPieData = {
  labels: ['Beklemede', 'Devam Ediyor', 'Tamamlandı'],
  datasets: [
    {
      data: [300, 50, 100],
      backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56'],
    },
  ],
};

const Dashboard = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const response = await axios.get<DashboardStats>(
          `${API_BASE_URL}/api/dashboard/stats`
        );
        setStats(response.data);
        setError(null);
      } catch (err) {
        console.error('Dashboard istatistikleri çekilirken hata:', err);
        setError('İstatistikler yüklenemedi.');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  return (
    <div className="dashboard-container">
      <h2>Genel Bakış (Dashboard)</h2>

      {loading && <p>İstatistikler yükleniyor...</p>}
      {error && <p className="error">{error}</p>}

      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <h3>Toplam Proje</h3>
            <p>{stats.toplamProjeSayisi}</p>
          </div>
          <div className="stat-card">
            <h3>Toplam Görev (Node)</h3>
            <p>{stats.toplamGorevSayisi}</p>
          </div>
          <div className="stat-card">
            <h3>Toplam Kullanıcı</h3>
            <p>{stats.toplamKullaniciSayisi}</p>
          </div>
        </div>
      )}

      <div className="charts-grid">
        <div className="chart-card">
          <h3>Görev Tamamlanma (Aylık - Sahte Veri)</h3>
          <Bar data={dummyChartData} />
        </div>
        <div className="chart-card">
          <h3>Görev Durumları (Sahte Veri)</h3>
          <Pie data={dummyPieData} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

