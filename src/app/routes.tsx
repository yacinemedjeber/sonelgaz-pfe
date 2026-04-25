import React from 'react';
import { createBrowserRouter } from 'react-router';
import { RootLayout } from './layouts/RootLayout';
import { MainLayout } from './layouts/MainLayout';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { Dashboard } from './pages/Dashboard';
import { Consumption } from './pages/Consumption';
import { Bill } from './pages/Bill';
import { BillCalculator } from './pages/BillCalculator';
import { Comparison } from './pages/Comparison';
import { Tips } from './pages/Tips';
import { Complaint } from './pages/Complaint';
import { Admin } from './pages/Admin';
import { Settings } from './pages/Settings';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { VerifyIdentity } from './pages/VerifyIdentity';
import { ForgotPassword } from './pages/ForgotPassword';
import { SystemStatus } from './pages/SystemStatus';
import { Meters } from './pages/Meters';
import { NotFound } from './pages/NotFound';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      // Auth Routes - Direct children of RootLayout
      {
        path: 'login',
        element: <Login />,
      },
      {
        path: 'register',
        element: <Register />,
      },
      {
        path: 'verify-identity',
        element: <VerifyIdentity />,
      },
      {
        path: 'forgot-password',
        element: <ForgotPassword />,
      },
      // Main App Routes - Protected
      {
        path: '',
        element: (
          <ProtectedRoute excludeAdmin>
            <MainLayout />
          </ProtectedRoute>
        ),
        children: [
          {
            index: true,
            element: <Dashboard />,
          },
          {
            path: 'consumption',
            element: <Consumption />,
          },
          {
            path: 'meters',
            element: <Meters />,
          },
          {
            path: 'bill',
            element: <Bill />,
          },
          {
            path: 'bill-calculator',
            element: <BillCalculator />,
          },
          {
            path: 'comparison',
            element: <Comparison />,
          },
          {
            path: 'tips',
            element: <Tips />,
          },
          {
            path: 'complaints',
            element: <Complaint />,
          },
          {
            path: 'settings',
            element: <Settings />,
          },
          {
            path: '*',
            element: <NotFound />,
          },
        ],
      },
      // Admin Routes - Separate layout without excludeAdmin
      {
        path: 'admin',
        element: (
          <ProtectedRoute adminOnly>
            <MainLayout />
          </ProtectedRoute>
        ),
        children: [
          {
            index: true,
            element: <Admin />,
          },
          {
            path: 'system-status',
            element: <SystemStatus />,
          },
          {
            path: '*',
            element: <NotFound />,
          },
        ],
      },
    ],
  },
], {
  basename: '/sonelgaz' // React Router requires no trailing slash
});