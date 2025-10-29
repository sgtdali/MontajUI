// src/context/AuthContext.tsx
import React, { createContext, useContext, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../apiConfig';

interface User {
  kullaniciAdi: string;
  userID: number;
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

  const login = async (kullaniciAdi: string, sifre: string) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/login`, {
        kullaniciAdi,
        sifre,
      });
      const { token, kullaniciAdi: userName, userID } = response.data;
      localStorage.setItem('authToken', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser({ kullaniciAdi: userName, userID });
    } catch (error) {
      console.error('Giriş hatası:', error);
      throw new Error('Geçersiz kullanıcı adı veya şifre.');
    }
  };

  const register = async (kullaniciAdi: string, sifre: string) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/register`, {
        kullaniciAdi,
        sifre,
      });
      const { token, kullaniciAdi: userName, userID } = response.data;
      localStorage.setItem('authToken', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser({ kullaniciAdi: userName, userID });
    } catch (error) {
      console.error('Kayıt hatası:', error);
      throw new Error('Kullanıcı adı zaten alınmış veya bir hata oluştu.');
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

