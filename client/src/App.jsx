import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

import HomePage from './pages/HomePage';
import FindParkingPage from './pages/FindParkingPage';
import ParkingDetailsPage from './pages/ParkingDetailsPage';
import ListYourSpacePage from './pages/ListYourSpacePage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import CustomerDashboard from './pages/CustomerDashboard';
import OwnerDashboard from './pages/OwnerDashboard';
import AdminDashboard from './pages/AdminDashboard';

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading, getDashboardPath } = useAuth();
  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }
  return children;
}

function DashboardRedirect() {
  const { user, loading, getDashboardPath } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getDashboardPath(user.role)} replace />;
}

function ToastBanner() {
  const { toast, setToast } = useAuth();
  if (!toast) return null;
  const styles = {
    success: 'bg-emerald-600 text-white',
    error: 'bg-red-600 text-white',
    info: 'bg-slate-900 text-white',
  };
  return (
    <div className="fixed bottom-5 right-5 z-[60] max-w-sm animate-fade-in">
      <div
        onClick={() => setToast(null)}
        className={`px-4 py-3 rounded-2xl shadow-xl text-sm font-semibold cursor-pointer flex items-center gap-2 ${
          styles[toast.type] || styles.info
        }`}
      >
        <span>{toast.message}</span>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen flex flex-col bg-slate-50">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/find-parking" element={<FindParkingPage />} />
              <Route path="/parking/:id" element={<ParkingDetailsPage />} />
              <Route path="/list-your-space" element={<ListYourSpacePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route path="/dashboard" element={<DashboardRedirect />} />
              <Route
                path="/dashboard/customer"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/individual-owner"
                element={
                  <ProtectedRoute allowedRoles={['individual_owner']}>
                    <OwnerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/commercial-owner"
                element={
                  <ProtectedRoute allowedRoles={['commercial_owner']}>
                    <OwnerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
          <ToastBanner />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
