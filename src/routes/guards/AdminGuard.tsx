import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';

export const AdminGuard: React.FC = () => {
  const { isAuthenticated, hasAdminAccess, isAdmin, checkAuth } = useAuthStore();

  const token = localStorage.getItem('accessToken');
  if (token && !isAuthenticated) {
    checkAuth();
  }

  if (!isAuthenticated) {
    return <Navigate to="/login?returnUrl=/admin" replace />;
  }

  if (!hasAdminAccess && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};
