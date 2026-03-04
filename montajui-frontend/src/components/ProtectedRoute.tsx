import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

type ProtectedRouteProps = {
  children?: React.ReactNode;
  requiredRole?: string;
};

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredRole,
}) => {
  const { user, isAuthReady, hasRole } = useAuth();
  const location = useLocation();

  if (!isAuthReady) {
    return <div>Yukleniyor...</div>;
  }

  if (!user) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  if (requiredRole && !hasRole(requiredRole)) {
    return <Navigate to="/projects" replace />;
  }

  const isToolUser = user.role.toLowerCase() === 'tooluser';
  if (isToolUser) {
    const allowed = ['/equipment'];
    const isAllowedPath = allowed.some((prefix) => location.pathname.startsWith(prefix));
    if (!isAllowedPath) {
      return <Navigate to="/equipment" replace />;
    }
  }



  if (children) {
    return <>{children}</>;
  }

  return <Outlet />;
};

export default ProtectedRoute;
