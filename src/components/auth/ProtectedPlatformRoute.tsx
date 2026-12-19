import React, { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/useAuthStore';

export function ProtectedPlatformRoute() {
  const location = useLocation();
  const {
    isAuthenticated,
    accessToken,
    accessTokenExpiresAt,
    rotateRefreshToken,
  } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated || !accessTokenExpiresAt) return;
    const checkExpiry = () => {
      const nowSec = Math.floor(Date.now() / 1000);
      // Automatically rotate refresh token when <= 90 seconds remain on access JWT
      if (accessTokenExpiresAt - nowSec <= 90) {
        rotateRefreshToken();
      }
    };
    checkExpiry();
    const id = setInterval(checkExpiry, 30_000);
    return () => clearInterval(id);
  }, [isAuthenticated, accessTokenExpiresAt, rotateRefreshToken]);

  if (!isAuthenticated || !accessToken) {
    const redirectParam = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/auth/login?redirect=${redirectParam}`} replace />;
  }

  return <Outlet />;
}
