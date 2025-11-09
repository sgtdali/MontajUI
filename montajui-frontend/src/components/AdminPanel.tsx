import React, { useCallback, useEffect, useState } from 'react';
import type { AxiosError } from 'axios';
import { useNavigate } from 'react-router-dom';
import apiClient from '../apiConfig';
import { useAuth } from '../context/AuthContext';

type StatusMessage = {
  type: 'success' | 'error';
  text: string;
} | null;

type ApiErrorResponse = {
  title?: string;
  detail?: string;
  message?: string;
  errors?: Record<string, string[]>;
};

type UserSummary = {
  userID: number;
  kullaniciAdi: string;
  rol: string;
};

const extractErrorMessage = (error: unknown, fallback: string): string => {
  const axiosError = error as AxiosError<ApiErrorResponse | string | undefined>;
  const data = axiosError?.response?.data;

  if (typeof data === 'string' && data.length > 0) {
    return data;
  }

  if (data && typeof data === 'object') {
    if (typeof data.detail === 'string' && data.detail.length > 0) {
      return data.detail;
    }
    if (typeof data.title === 'string' && data.title.length > 0) {
      return data.title;
    }
    if (typeof data.message === 'string' && data.message.length > 0) {
      return data.message;
    }
    if (data.errors) {
      const firstError = Object.values(data.errors)
        .flat()
        .find((item) => typeof item === 'string' && item.length > 0);
      if (firstError) {
        return firstError;
      }
    }
  }

  return axiosError?.message ?? fallback;
};

const AdminPanel: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<StatusMessage>(null);
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [passwordInputs, setPasswordInputs] = useState<Record<number, string>>({});
  const [roleSelections, setRoleSelections] = useState<Record<number, string>>({});
  const [loadingActions, setLoadingActions] = useState<Set<string>>(new Set());
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const currentUserId = currentUser?.userId ?? null;

  const setActionLoading = useCallback((userId: number, action: string, isLoading: boolean) => {
    setLoadingActions((prev) => {
      const next = new Set(prev);
      const key = `${userId}:${action}`;
      if (isLoading) {
        next.add(key);
      } else {
        next.delete(key);
      }
      return next;
    });
  }, []);

  const isActionLoading = useCallback(
    (userId: number, action: string) => loadingActions.has(`${userId}:${action}`),
    [loadingActions],
  );

  const loadUsers = useCallback(async () => {
    setIsLoadingUsers(true);
    setUsersError(null);
    try {
      const response = await apiClient.get<UserSummary[]>('/api/auth/users');
      setUsers(response.data);
    } catch (error: unknown) {
      setUsersError(extractErrorMessage(error, 'Kullanici listesi yuklenemedi.'));
    } finally {
      setIsLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const resetForm = () => {
    setUsername('');
    setPassword('');
    setConfirmPassword('');
  };

  const clearPerUserState = (userId: number) => {
    setPasswordInputs((prev) => {
      if (!(userId in prev)) {
        return prev;
      }
      const { [userId]: _removedPassword, ...rest } = prev;
      return rest;
    });
    setRoleSelections((prev) => {
      if (!(userId in prev)) {
        return prev;
      }
      const { [userId]: _removedRole, ...rest } = prev;
      return rest;
    });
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
      await loadUsers();
    } catch (error: unknown) {
      setStatusMessage({
        type: 'error',
        text: extractErrorMessage(error, 'Kullanici olusturulamadi. Lutfen tekrar deneyin.'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteUser = async (userId: number) => {
    if (currentUserId === userId) {
      setStatusMessage({
        type: 'error',
        text: 'Kendi hesabiniz silinemez.',
      });
      return;
    }

    const userToDelete = users.find((item) => item.userID === userId);
    const confirmation = window.confirm(
      userToDelete
        ? `"${userToDelete.kullaniciAdi}" kullanicisini silmek istediginize emin misiniz?`
        : 'Bu kullaniciyi silmek istediginize emin misiniz?',
    );
    if (!confirmation) {
      return;
    }

    setStatusMessage(null);
    setActionLoading(userId, 'delete', true);
    try {
      await apiClient.delete(`/api/auth/users/${userId}`);
      setUsers((prev) => prev.filter((item) => item.userID !== userId));
      clearPerUserState(userId);
      setStatusMessage({
        type: 'success',
        text: 'Kullanici silindi.',
      });
    } catch (error: unknown) {
      setStatusMessage({
        type: 'error',
        text: extractErrorMessage(error, 'Kullanici silinemedi.'),
      });
    } finally {
      setActionLoading(userId, 'delete', false);
    }
  };

  const handleRoleUpdate = async (userId: number) => {
    const userRecord = users.find((item) => item.userID === userId);
    if (!userRecord) {
      setStatusMessage({
        type: 'error',
        text: 'Kullanici bulunamadi.',
      });
      return;
    }

    const selectedRole = (roleSelections[userId] ?? userRecord.rol).trim();
    if (selectedRole.length === 0) {
      setStatusMessage({
        type: 'error',
        text: 'Rol secilmelidir.',
      });
      return;
    }

    if (selectedRole === userRecord.rol) {
      setStatusMessage({
        type: 'error',
        text: 'Rol degistirilmedi.',
      });
      return;
    }

    setStatusMessage(null);
    setActionLoading(userId, 'role', true);
    try {
      await apiClient.put(`/api/auth/users/${userId}/role`, {
        rol: selectedRole,
      });
      setUsers((prev) =>
        prev.map((item) =>
          item.userID === userId
            ? {
                ...item,
                rol: selectedRole,
              }
            : item,
        ),
      );
      setRoleSelections((prev) => {
        const { [userId]: _removedRole, ...rest } = prev;
        return rest;
      });
      setStatusMessage({
        type: 'success',
        text: 'Rol guncellendi.',
      });
    } catch (error: unknown) {
      setStatusMessage({
        type: 'error',
        text: extractErrorMessage(error, 'Rol guncellenemedi.'),
      });
    } finally {
      setActionLoading(userId, 'role', false);
    }
  };

  const handlePasswordReset = async (userId: number) => {
    const trimmedPassword = (passwordInputs[userId] ?? '').trim();

    if (trimmedPassword.length === 0) {
      setStatusMessage({
        type: 'error',
        text: 'Yeni sifre bos olamaz.',
      });
      return;
    }

    setStatusMessage(null);
    setActionLoading(userId, 'password', true);
    try {
      await apiClient.put(`/api/auth/users/${userId}/password`, {
        yeniSifre: trimmedPassword,
      });
      setPasswordInputs((prev) => {
        const { [userId]: _removedPassword, ...rest } = prev;
        return rest;
      });
      setStatusMessage({
        type: 'success',
        text: 'Sifre guncellendi.',
      });
    } catch (error: unknown) {
      setStatusMessage({
        type: 'error',
        text: extractErrorMessage(error, 'Sifre guncellenemedi.'),
      });
    } finally {
      setActionLoading(userId, 'password', false);
    }
  };

  return (
    <div className="admin-panel-container">
      <div className="admin-panel-card">
        <div className="admin-panel-header">
          <h1>Admin Panel</h1>
          <div className="admin-panel-header-actions">
            <button
              type="button"
              className="admin-panel-back-button"
              onClick={() => navigate('/home')}
            >
              Ana Navigasyon
            </button>
            <button
              type="button"
              className="admin-panel-secondary-button"
              onClick={() => navigate('/projects')}
            >
              Projelere Dön
            </button>
          </div>
        </div>

        {statusMessage && (
          <div
            className={`admin-panel-alert ${statusMessage.type === 'success' ? 'success' : 'error'}`}
            role="alert"
          >
            {statusMessage.text}
          </div>
        )}

        <div className="admin-panel-sections">
          <section className="admin-panel-section">
            <h2>Yeni Kullanici Olustur</h2>
            <form className="admin-panel-form" onSubmit={handleSubmit}>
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
          </section>

          <section className="admin-panel-section">
            <div className="admin-panel-section-header">
              <h2>Kullanici Listesi</h2>
              <button
                type="button"
                className="admin-panel-refresh-button"
                onClick={() => {
                  setStatusMessage(null);
                  void loadUsers();
                }}
                disabled={isLoadingUsers}
              >
                {isLoadingUsers ? 'Yukleniyor...' : 'Yenile'}
              </button>
            </div>

            {usersError && (
              <div className="admin-panel-alert error" role="alert">
                {usersError}
              </div>
            )}

            {isLoadingUsers ? (
              <div className="admin-panel-placeholder">Kullanici listesi yukleniyor...</div>
            ) : users.length === 0 ? (
              <div className="admin-panel-placeholder">Kayitli kullanici bulunamadi.</div>
            ) : (
              <div className="admin-panel-table-wrapper">
                <table className="admin-panel-table">
                  <thead>
                    <tr>
                      <th>Kullanici</th>
                      <th>Rol</th>
                      <th>Sifre Yenile</th>
                      <th>Islemler</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((userItem) => {
                      const roleValue = roleSelections[userItem.userID] ?? userItem.rol;
                      const passwordValue = passwordInputs[userItem.userID] ?? '';
                      const deleting = isActionLoading(userItem.userID, 'delete');
                      const updatingRole = isActionLoading(userItem.userID, 'role');
                      const updatingPassword = isActionLoading(userItem.userID, 'password');
                      const isCurrentUser = currentUserId === userItem.userID;

                      return (
                        <tr key={userItem.userID}>
                          <td>
                            <div className="admin-panel-user-name">{userItem.kullaniciAdi}</div>
                            {isCurrentUser && <span className="admin-panel-current-tag">Siz</span>}
                          </td>
                          <td>
                            <div className="admin-panel-role-actions">
                              <select
                                value={roleValue}
                                onChange={(event) =>
                                  setRoleSelections((prev) => ({
                                    ...prev,
                                    [userItem.userID]: event.target.value,
                                  }))
                                }
                                disabled={updatingRole}
                              >
                                <option value="User">User</option>
                                <option value="Admin">Admin</option>
                                <option value="ToolUser">ToolUser</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => handleRoleUpdate(userItem.userID)}
                                disabled={updatingRole}
                                className="admin-panel-secondary-button"
                              >
                                {updatingRole ? 'Kaydediliyor...' : 'Guncelle'}
                              </button>
                            </div>
                          </td>
                          <td>
                            <div className="admin-panel-password-actions">
                              <input
                                type="password"
                                value={passwordValue}
                                placeholder="Yeni sifre"
                                onChange={(event) =>
                                  setPasswordInputs((prev) => ({
                                    ...prev,
                                    [userItem.userID]: event.target.value,
                                  }))
                                }
                                disabled={updatingPassword}
                              />
                              <button
                                type="button"
                                onClick={() => handlePasswordReset(userItem.userID)}
                                disabled={updatingPassword}
                                className="admin-panel-secondary-button"
                              >
                                {updatingPassword ? 'Kaydediliyor...' : 'Sifreyi Kaydet'}
                              </button>
                            </div>
                          </td>
                          <td>
                            <button
                              type="button"
                              onClick={() => void handleDeleteUser(userItem.userID)}
                              className="admin-panel-delete-button"
                              disabled={isCurrentUser || deleting}
                            >
                              {deleting ? 'Siliniyor...' : 'Sil'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
