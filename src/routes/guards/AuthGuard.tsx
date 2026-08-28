import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';

export const AuthGuard: React.FC = () => {
  const { isAuthenticated, checkAuth } = useAuthStore();
  const location = useLocation();

  const token = localStorage.getItem('accessToken');
  if (token && !isAuthenticated) {
    checkAuth();
  }

  if (!isAuthenticated) {
    const returnUrl = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?returnUrl=${returnUrl}`} replace />;
  }

  return <Outlet />;
};
