import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import './AdminPanel.css';

function AdminPanel() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const { register } = useAuth();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);

    try {
      await register(username, password);

      setMessage({ type: 'success', text: `Kullanıcı '${username}' başarıyla oluşturuldu!` });
      setUsername('');
      setPassword('');
    } catch (err) {
      if (err instanceof Error) {
        setMessage({ type: 'error', text: err.message });
      } else {
        setMessage({ type: 'error', text: 'Bilinmeyen bir hata oluştu.' });
      }
    }
  };

  return (
    <div className="admin-panel-container">
      <h2>Admin Paneli</h2>
      <div className="user-creation-form">
        <h3>Yeni Kullanıcı Oluştur</h3>
        <form onSubmit={handleSubmit}>
          {message && (
            <div className={`admin-message ${message.type}`}>
              {message.text}
            </div>
          )}
          <div className="form-group">
            <label htmlFor="new-username">Kullanıcı Adı</label>
            <input
              type="text"
              id="new-username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="new-password">Şifre</label>
            <input
              type="password"
              id="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="admin-submit-btn">
            Kullanıcı Oluştur
          </button>
        </form>
      </div>
    </div>
  );
}

export default AdminPanel;
