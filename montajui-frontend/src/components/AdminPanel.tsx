import React, { useState } from 'react';
import type { AxiosError } from 'axios';
import { useNavigate } from 'react-router-dom';
import apiClient from '../apiConfig';

type StatusMessage = {
  type: 'success' | 'error';
  text: string;
} | null;

const AdminPanel: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<StatusMessage>(null);
  const navigate = useNavigate();

  const resetForm = () => {
    setUsername('');
    setPassword('');
    setConfirmPassword('');
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (password !== confirmPassword) {
      setStatusMessage({ type: 'error', text: 'Sifreler eslesmiyor.' });
      return;
    }

    if (!username.trim()) {
      setStatusMessage({ type: 'error', text: 'Kullanici adi gerekli.' });
      return;
    }

    setStatusMessage(null);
    setIsSubmitting(true);

    try {
      await apiClient.post('/api/auth/register', {
        kullaniciAdi: username.trim(),
        sifre: password,
      });

      setStatusMessage({
        type: 'success',
        text: 'Yeni kullanici basariyla olusturuldu.',
      });
      resetForm();
    } catch (error: unknown) {
      const axiosError = error as AxiosError<{
        title?: string;
        detail?: string;
        message?: string;
        errors?: Record<string, string[]>;
      }>;
      const fallback = 'Kullanici olusturulamadi. Lutfen tekrar deneyin.';
      const data = axiosError?.response?.data;
      const message =
        data?.detail ??
        data?.title ??
        data?.message ??
        data?.errors ??
        axiosError?.message ??
        fallback;

      setStatusMessage({
        type: 'error',
        text: typeof message === 'string' ? message : fallback,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="admin-panel-container">
      <div className="admin-panel-card">
        <div className="admin-panel-header">
          <h1>Admin Panel</h1>
          <button
            type="button"
            className="admin-panel-back-button"
            onClick={() => navigate('/projects')}
          >
            Projelere Don
          </button>
        </div>

        <form className="admin-panel-form" onSubmit={handleSubmit}>
          <h2>Yeni Kullanici Olustur</h2>

          {statusMessage && (
            <div
              className={`admin-panel-alert ${statusMessage.type === 'success' ? 'success' : 'error'}`}
              role="alert"
            >
              {statusMessage.text}
            </div>
          )}

          <label htmlFor="username">Kullanici Adi</label>
          <input
            id="username"
            type="text"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="off"
            required
          />

          <label htmlFor="password">Sifre</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            required
          />

          <label htmlFor="confirmPassword">Sifre (Tekrar)</label>
          <input
            id="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
            required
          />

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Kaydediliyor...' : 'Kullanici Olustur'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminPanel;
