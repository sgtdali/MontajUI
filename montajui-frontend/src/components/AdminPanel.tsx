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

  const buttonBase =
    'inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60';
  const primaryButtonClasses = `${buttonBase} bg-inventory-primary text-white hover:bg-neutral-900 focus-visible:outline-neutral-900`;
  const secondaryButtonClasses = `${buttonBase} bg-neutral-900 text-white hover:bg-black focus-visible:outline-neutral-900`;
  const subtleButtonClasses = `${buttonBase} bg-neutral-800 text-white hover:bg-neutral-900 focus-visible:outline-neutral-900`;
  const infoButtonClasses = `${buttonBase} bg-sky-600 text-white hover:bg-sky-700 focus-visible:outline-sky-700`;
  const dangerButtonClasses = `${buttonBase} bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-700 disabled:bg-red-400`;

  return (
    <div className="min-h-screen bg-inventory-bg px-4 py-10 sm:px-6 lg:px-10">
      <div className="mx-auto w-full max-w-5xl rounded-2xl bg-white p-6 shadow-inventory ring-1 ring-inventory-border-subtle sm:p-8">
        <div className="flex flex-col gap-4 border-b border-inventory-border-subtle pb-6 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-3xl font-semibold text-inventory-text-main">Admin Panel</h1>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className={secondaryButtonClasses} onClick={() => navigate('/home')}>
              Ana Navigasyon
            </button>
            <button type="button" className={subtleButtonClasses} onClick={() => navigate('/projects')}>
              Projelere Dön
            </button>
          </div>
        </div>

        {statusMessage && (
          <div
            className={`mt-6 rounded-xl border px-4 py-3 text-sm font-medium ${
              statusMessage.type === 'success'
                ? 'border-green-200 bg-green-50 text-green-700'
                : 'border-red-200 bg-red-50 text-red-600'
            }`}
            role="alert"
          >
            {statusMessage.text}
          </div>
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-inventory-border-subtle bg-inventory-panel p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-inventory-text-main">Yeni Kullanici Olustur</h2>
            <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <label htmlFor="username" className="text-sm font-medium text-inventory-text-main">
                  Kullanici Adi
                </label>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="off"
                  required
                  className="w-full rounded-lg border border-inventory-border-subtle bg-white px-3 py-3 text-sm text-inventory-text-main shadow-sm outline-none transition focus:border-inventory-primary focus:ring-2 focus:ring-inventory-primary/60"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium text-inventory-text-main">
                  Sifre
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  required
                  className="w-full rounded-lg border border-inventory-border-subtle bg-white px-3 py-3 text-sm text-inventory-text-main shadow-sm outline-none transition focus:border-inventory-primary focus:ring-2 focus:ring-inventory-primary/60"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="confirmPassword" className="text-sm font-medium text-inventory-text-main">
                  Sifre (Tekrar)
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  required
                  className="w-full rounded-lg border border-inventory-border-subtle bg-white px-3 py-3 text-sm text-inventory-text-main shadow-sm outline-none transition focus:border-inventory-primary focus:ring-2 focus:ring-inventory-primary/60"
                />
              </div>

              <button type="submit" disabled={isSubmitting} className={primaryButtonClasses}>
                {isSubmitting ? 'Kaydediliyor...' : 'Kullanici Olustur'}
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-inventory-border-subtle bg-inventory-panel p-6 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-xl font-semibold text-inventory-text-main">Kullanici Listesi</h2>
              <button
                type="button"
                className={infoButtonClasses}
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
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600" role="alert">
                {usersError}
              </div>
            )}

            {isLoadingUsers ? (
              <div className="mt-4 rounded-xl border border-dashed border-inventory-border-subtle bg-white/70 px-4 py-5 text-center text-sm text-inventory-text-muted">
                Kullanici listesi yukleniyor...
              </div>
            ) : users.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-inventory-border-subtle bg-white/70 px-4 py-5 text-center text-sm text-inventory-text-muted">
                Kayitli kullanici bulunamadi.
              </div>
            ) : (
              <div className="mt-6 overflow-x-auto rounded-2xl border border-inventory-border-subtle bg-white shadow-sm">
                <table className="min-w-full divide-y divide-inventory-border-subtle text-sm">
                  <thead className="bg-inventory-bg text-left text-xs font-semibold uppercase tracking-wide text-inventory-text-muted">
                    <tr>
                      <th className="px-4 py-3">Kullanici</th>
                      <th className="px-4 py-3">Rol</th>
                      <th className="px-4 py-3">Sifre Yenile</th>
                      <th className="px-4 py-3">Islemler</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-inventory-border-subtle bg-white">
                    {users.map((userItem) => {
                      const roleValue = roleSelections[userItem.userID] ?? userItem.rol;
                      const passwordValue = passwordInputs[userItem.userID] ?? '';
                      const deleting = isActionLoading(userItem.userID, 'delete');
                      const updatingRole = isActionLoading(userItem.userID, 'role');
                      const updatingPassword = isActionLoading(userItem.userID, 'password');
                      const isCurrentUser = currentUserId === userItem.userID;

                      return (
                        <tr key={userItem.userID}>
                          <td className="px-4 py-4 align-top">
                            <div className="font-semibold text-inventory-text-main">{userItem.kullaniciAdi}</div>
                            {isCurrentUser && (
                              <span className="mt-2 inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                                Siz
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-4 align-top">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                              <select
                                value={roleValue}
                                onChange={(event) =>
                                  setRoleSelections((prev) => ({
                                    ...prev,
                                    [userItem.userID]: event.target.value,
                                  }))
                                }
                                disabled={updatingRole}
                                className="w-full rounded-lg border border-inventory-border-subtle bg-white px-3 py-2 text-sm text-inventory-text-main outline-none transition focus:border-inventory-primary focus:ring-2 focus:ring-inventory-primary/60"
                              >
                                <option value="User">User</option>
                                <option value="Admin">Admin</option>
                                <option value="ToolUser">ToolUser</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => handleRoleUpdate(userItem.userID)}
                                disabled={updatingRole}
                                className={subtleButtonClasses}
                              >
                                {updatingRole ? 'Kaydediliyor...' : 'Guncelle'}
                              </button>
                            </div>
                          </td>
                          <td className="px-4 py-4 align-top">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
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
                                className="w-full rounded-lg border border-inventory-border-subtle bg-white px-3 py-2 text-sm text-inventory-text-main outline-none transition focus:border-inventory-primary focus:ring-2 focus:ring-inventory-primary/60"
                              />
                              <button
                                type="button"
                                onClick={() => handlePasswordReset(userItem.userID)}
                                disabled={updatingPassword}
                                className={subtleButtonClasses}
                              >
                                {updatingPassword ? 'Kaydediliyor...' : 'Sifreyi Kaydet'}
                              </button>
                            </div>
                          </td>
                          <td className="px-4 py-4 align-top">
                            <button
                              type="button"
                              onClick={() => void handleDeleteUser(userItem.userID)}
                              className={dangerButtonClasses}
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
