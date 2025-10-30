import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../apiConfig';
import { jwtDecode } from 'jwt-decode';

interface DecodedToken {
  nameid: string;
  sub: string;
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': string;
  exp: number;
}

interface User {
  kullaniciAdi: string;
  userID: number;
  rol: string;
}

interface AuthContextType {
  user: User | null;
  login: (kullaniciAdi: string, sifre: string) => Promise<void>;
  logout: () => void;
  register: (kullaniciAdi: string, sifre: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      return;
    }

    try {
      const decoded = jwtDecode<DecodedToken>(token);
      const isExpired = decoded.exp * 1000 <= Date.now();
      if (isExpired) {
        logout();
        return;
      }

      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      const userRole = decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];
      const userId = Number.parseInt(decoded.nameid, 10);

      setUser({
        kullaniciAdi: decoded.sub,
        userID: userId,
        rol: userRole
      });
    } catch (error) {
      console.error('Token decode hatası:', error);
      logout();
    }
  }, []);

  const login = async (kullaniciAdi: string, sifre: string) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/login`, {
        kullaniciAdi,
        sifre
      });

      const { token } = response.data;
      localStorage.setItem('authToken', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

      const decoded = jwtDecode<DecodedToken>(token);
      const userRole = decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];
      const userId = Number.parseInt(decoded.nameid, 10);

      setUser({
        kullaniciAdi: decoded.sub,
        userID: userId,
        rol: userRole
      });
    } catch (error) {
      console.error('Giriş hatası:', error);
      throw new Error('Geçersiz kullanıcı adı veya şifre.');
    }
  };

  const register = async (kullaniciAdi: string, sifre: string) => {
    try {
      await axios.post(`${API_BASE_URL}/api/auth/register`, {
        kullaniciAdi,
        sifre
      });

      console.log('Yeni kullanıcı başarıyla oluşturuldu.');
      alert('Yeni kullanıcı oluşturuldu!');
    } catch (error) {
      console.error('Kayıt hatası:', error);
      throw new Error('Kullanıcı adı zaten alınmış veya yetkiniz yok.');
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('authToken');
    delete axios.defaults.headers.common['Authorization'];
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, register }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
};
