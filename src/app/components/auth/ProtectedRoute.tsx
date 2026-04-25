import React, { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { useAuth, UserRole } from '../../contexts/AuthContext';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
  adminOnly?: boolean; // For admin-only pages
  excludeAdmin?: boolean; // For user-only pages (exclude admins)
}

export function ProtectedRoute({ children, allowedRoles, adminOnly = false, excludeAdmin = false }: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F6F8FB] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-[#008AC9] animate-spin" />
          <p className="text-sm text-[#6B7280]">جاري التحميل... / Chargement...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // If excludeAdmin is true, redirect admins to admin page
  if (excludeAdmin && user?.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  // If adminOnly is true, only admins can access
  if (adminOnly && user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  // If specific roles are required, check if user has the required role
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    // Redirect based on role
    if (user.role === 'admin') {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}