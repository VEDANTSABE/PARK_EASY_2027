import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest, getToken, setToken } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 3800 ? null : prev));
    }, 4000);
  }, []);

  const fetchNotifications = useCallback(async () => {
    if (!getToken()) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const data = await apiRequest('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Ignore transient notification poll error
    }
  }, []);

  const refreshMe = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest('/auth/me');
      setUser(data.user);
      setProfile(data.profile || null);
      await fetchNotifications();
    } catch {
      setToken(null);
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, [fetchNotifications]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  useEffect(() => {
    if (!user) return;
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [user, fetchNotifications]);

  const login = async (email, password) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setToken(data.token);
    setUser(data.user);
    setProfile(data.profile || null);
    await fetchNotifications();
    return data;
  };

  const register = async (payload, isFormData = false) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: payload,
      isFormData,
    });
    setToken(data.token);
    setUser(data.user);
    setProfile(data.profile || null);
    await fetchNotifications();
    return data;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setProfile(null);
    setNotifications([]);
    setUnreadCount(0);
    showToast('Logged out successfully.', 'info');
  };

  const markNotificationRead = async (id) => {
    await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const markAllRead = async () => {
    await apiRequest('/notifications/read-all', { method: 'POST' });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const toggleFavorite = async (listingId) => {
    if (!user) {
      showToast('Please log in to save favourite parking spaces.', 'error');
      return false;
    }
    const res = await apiRequest(`/auth/favorites/${listingId}`, { method: 'POST' });
    setUser((prev) => ({ ...prev, favorites: res.favorites }));
    showToast(res.saved ? 'Saved to favourites.' : 'Removed from favourites.', 'info');
    return res.saved;
  };

  const getDashboardPath = (role = user?.role) => {
    if (role === 'individual_owner') return '/dashboard/individual-owner';
    if (role === 'commercial_owner') return '/dashboard/commercial-owner';
    if (role === 'admin') return '/dashboard/admin';
    return '/dashboard/customer';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        notifications,
        unreadCount,
        toast,
        setToast,
        showToast,
        login,
        register,
        logout,
        refreshMe,
        fetchNotifications,
        markNotificationRead,
        markAllRead,
        toggleFavorite,
        getDashboardPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
