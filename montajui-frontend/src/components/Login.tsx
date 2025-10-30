import React, { useState } from 'react';
// YENİ: 'useNavigate' yerine 'useAuth' hook'unu kullanacağız
import { useAuth } from '../context/AuthContext';
function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  // YENİ: Context'ten 'login' fonksiyonunu al
  const { login } = useAuth();
  // Form gönderildiğinde çalışacak fonksiyon
  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    // TODO: Normalde burada API'ye gidip şifre kontrolü yapılır.
    // Şimdilik şifreyi kontrol etmeden, 'username' ile giriş yapıyoruz.
    // YENİ: Context'teki login fonksiyonunu çağır
    login(username);
    // 'navigate' komutuna gerek kalmadı,
    // 'login' fonksiyonu (AuthContext.js'de) yönlendirmeyi kendi yapıyor.
  };
  return (
    <div className="login-container">
      <form onSubmit={handleSubmit}>
        <h2>MontajUI Giriş</h2>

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

        <button type="submit">Giriş Yap</button>
      </form>
    </div>
  );
}

export default Login;

