import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import './Login.css'; // Make sure CSS is imported

function Login() {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useAuth();

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isLoginMode) {
      login(username, password);
    } else {
      console.log('Kayıt Ol modu:', username, password);
      alert('Kayıt olma özelliği henüz aktif değil.');
    }
  };

  return (
    <div className="login-container">
      <form onSubmit={handleSubmit}>
        {/* === YENİ: Toggle Butonları === */}
        <div className="login-toggle">
          <button
            type="button"
            className={`login-toggle-btn ${isLoginMode ? 'active' : ''}`}
            onClick={() => setIsLoginMode(true)}
          >
            Giriş Yap
          </button>
          <button
            type="button"
            className={`login-toggle-btn ${!isLoginMode ? 'active' : ''}`}
            onClick={() => setIsLoginMode(false)}
          >
            Kayıt Ol
          </button>
        </div>
        {/* === === */}

        {/* Dinamik Başlık */}
        <h2>{isLoginMode ? 'MontajUI Giriş' : 'Yeni Hesap Oluştur'}</h2>

        <div className="form-group">
          <label htmlFor="username">Kullanıcı Adı</label>
          <input
            type="text"
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Şifre</label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {/* Dinamik Submit Butonu */}
        <button type="submit" className="login-submit-btn">
          {isLoginMode ? 'Giriş Yap' : 'Kayıt Ol'}
        </button>
      </form>
    </div>
  );
}

export default Login;
