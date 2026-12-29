import { createContext, useState, useEffect } from 'react';
import { adminGetMe, adminLogin as apiAdminLogin, adminLogout as apiAdminLogout } from '../api/adminApiServices';

export const AdminAuthContext = createContext(null);

export const AdminAuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(() => {
    const saved = localStorage.getItem('admin_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  const clearSession = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    setAdmin(null);
  };

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('admin_token');
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await adminGetMe();
        if (res?.user?.role === 'admin') {
          setAdmin(res.user);
          localStorage.setItem('admin_user', JSON.stringify(res.user));
        } else {
          clearSession();
        }
      } catch (err) {
        // Expired/invalid token or a non-admin account: sign out. Network
        // errors keep the cached session so a flaky connection doesn't log out.
        const code = err.response?.status;
        if (code === 401 || code === 403 || code === 404) clearSession();
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (credentials) => {
    const res = await apiAdminLogin(credentials);
    if (!res?.token || !res.user) throw new Error(res?.message || 'Login failed');
    setAdmin(res.user);
    return res;
  };

  const logout = () => {
    setAdmin(null);
    apiAdminLogout();
  };

  const hasPermission = (perm) => {
    if (!admin) return false;
    if (admin.adminRole === 'super_admin') return true;
    return Array.isArray(admin.adminPermissions) && admin.adminPermissions.includes(perm);
  };

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        isAuthenticated: !!admin,
        loading,
        login,
        logout,
        hasPermission,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};
