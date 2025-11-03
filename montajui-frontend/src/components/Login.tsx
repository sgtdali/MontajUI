import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const { login, user, isAuthenticating, authError, isAuthReady } = useAuth();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    await login(username.trim(), password);
  };

  if (isAuthReady && user) {
    return <Navigate to="/projects" replace />;
  }

  return (
    <div className="login-container">
      <form onSubmit={handleSubmit}>
        <h2>MontajUI Giris</h2>

        {authError && (
          <div className="error-message" role="alert">
            {authError}
          </div>
        )}

        <div className="form-group">
          <label htmlFor="username">Kullanici Adi</label>
          <input
            type="text"
            id="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Sifre</label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        </div>

        <button type="submit" disabled={isAuthenticating}>
          {isAuthenticating ? 'Giris yapiliyor...' : 'Giris Yap'}
        </button>
      </form>
    </div>
  );
};

export default Login;
