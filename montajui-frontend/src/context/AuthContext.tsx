import React, { createContext, useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
// 1. Context tipi ve oluşturulması
type User = { username: string } | null;
type AuthContextValue = {
  user: User;
  login: (username: string) => void;
  logout: () => void;
};
const AuthContext = createContext<AuthContextValue | null>(null);

// 2. Provider Bileşeni (Tüm uygulamayı saracak)
// Bu bileşen, kullanıcı bilgisini "sağlar"
export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User>(null); // Başlangıçta giriş yapılmamış
  const navigate = useNavigate();

  // Giriş yapma fonksiyonu
  const login = (username: string) => {
    // Kullanıcı adını bir obje olarak state'e kaydet
    const userData = { username: username };
    setUser(userData);

    // localStorage'a da kaydedelim ki sayfa yenilenince unutulmasın (opsiyonel ama iyi)
    localStorage.setItem('montajui-user', JSON.stringify(userData));
    // Giriş yaptıktan sonra projelere yönlendir
    navigate('/projects');
  };
  // Çıkış yapma fonksiyonu
  const logout = () => {
    setUser(null);
    localStorage.removeItem('montajui-user');
    navigate('/'); // Giriş sayfasına yönlendir
  };

  // Sayfa ilk yüklendiğinde localStorage'ı kontrol et
  // (Bu kısım sayfa yenilendiğinde girişin kalmasını sağlar)
  useEffect(() => {
    const storedUser = localStorage.getItem('montajui-user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);
  // Bu bilgileri (user, login, logout) alt bileşenlere sağla
  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// 3. Kolay kullanım için bir hook
// Artık 'useAuth()' çağırdığımızda context'e erişebileceğiz
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

