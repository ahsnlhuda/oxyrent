import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { CustomersPage } from './pages/CustomersPage';
import { CylindersPage } from './pages/CylindersPage';
import { AccessoriesPage } from './pages/AccessoriesPage';
import { PriceListPage } from './pages/PriceListPage';

import { NewRentalPage } from './pages/NewRentalPage';
import { RentalListPage } from './pages/RentalListPage';
import { ReturnsPage } from './pages/ReturnsPage';
import { RefillsPage } from './pages/RefillsPage';
import { CylinderSalesPage } from './pages/CylinderSalesPage';
import { DeliveriesPage } from './pages/DeliveriesPage';

import { PaymentsPage } from './pages/PaymentsPage';
import { ReportsPage } from './pages/ReportsPage';
import { RemindersPage } from './pages/RemindersPage';
import { SettingsPage } from './pages/SettingsPage';
import { UsersPage } from './pages/UsersPage';
import { BranchesPage } from './pages/BranchesPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white font-sans text-xs">
        <div className="animate-spin w-8 h-8 border-4 border-sky-500 border-t-transparent rounded-full mr-3" />
        Memuat OxyRent Pro...
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return <Layout>{children}</Layout>;
};

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/master/customers"
        element={
          <ProtectedRoute>
            <CustomersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/master/cylinders"
        element={
          <ProtectedRoute>
            <CylindersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/master/accessories"
        element={
          <ProtectedRoute>
            <AccessoriesPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/master/price-lists"
        element={
          <ProtectedRoute>
            <PriceListPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/master/branches"
        element={
          <ProtectedRoute>
            <BranchesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/master/users"
        element={
          <ProtectedRoute>
            <UsersPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/transaksi/sewa-baru"
        element={
          <ProtectedRoute>
            <NewRentalPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/transaksi/sewa-list"
        element={
          <ProtectedRoute>
            <RentalListPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/transaksi/jual-beli-tabung"
        element={
          <ProtectedRoute>
            <CylinderSalesPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/transaksi/pengembalian"
        element={
          <ProtectedRoute>
            <ReturnsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/transaksi/isi-ulang"
        element={
          <ProtectedRoute>
            <RefillsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/transaksi/pembayaran"
        element={
          <ProtectedRoute>
            <PaymentsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/pengiriman"
        element={
          <ProtectedRoute>
            <DeliveriesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/laporan"
        element={
          <ProtectedRoute>
            <ReportsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/reminder"
        element={
          <ProtectedRoute>
            <RemindersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/pengaturan"
        element={
          <ProtectedRoute>
            <SettingsPage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
