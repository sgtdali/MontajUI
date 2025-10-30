import axios from 'axios';

// Backend'in çalıştığı adresi (MontajUI.Backend/Properties/launchSettings.json dosyasından alındı)
const API_BASE_URL = 'http://localhost:5041';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

/*
 * NOT: Gelecekte, kullanıcı girişi (Login) işlemi yaptıktan sonra
 * alacağımız JWT token'ı her API isteğine otomatik olarak eklemek için
 * aşağıdaki "interceptor" (önleyici) bloğunu aktif hale getireceğiz.
 * Şimdilik yorum satırı olarak kalabilir.
 */
/*
apiClient.interceptors.request.use(
  (config) => {
    // 'token' anahtarını, AuthContext'te kullandığınız anahtarla (örn. 'authToken') değiştirin
    const token = localStorage.getItem('token'); 
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);
*/

export default apiClient;
