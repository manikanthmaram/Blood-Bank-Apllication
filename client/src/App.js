import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import Layout from './components/Layout/Layout';
import LoadingSpinner from './components/UI/LoadingSpinner';

// Public Pages
import Home from './pages/Home';
import About from './pages/About';
import BloodBanks from './pages/BloodBanks/BloodBanks';
import BloodBankDetails from './pages/BloodBanks/BloodBankDetails';
import Inventory from './pages/Inventory/Inventory';

// Auth Pages
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import ForgotPassword from './pages/Auth/ForgotPassword';
import ResetPassword from './pages/Auth/ResetPassword';

// Donor Pages
import DonorDashboard from './pages/Donor/DonorDashboard';
import DonorProfile from './pages/Donor/DonorProfile';
import DonationHistory from './pages/Donor/DonationHistory';

// Blood Bank Staff Pages
import StaffDashboard from './pages/Staff/StaffDashboard';
import Donations from './pages/Staff/Donations';
import BloodRequests from './pages/Staff/BloodRequests';

// Hospital Pages
import HospitalDashboard from './pages/Hospital/HospitalDashboard';
import RequestBlood from './pages/Hospital/RequestBlood';
import MyRequests from './pages/Hospital/MyRequests';

// Admin Pages
import AdminDashboard from './pages/Admin/AdminDashboard';
import DonorManagement from './pages/Admin/DonorManagement';
import BloodBankManagement from './pages/Admin/BloodBankManagement';
import Reports from './pages/Admin/Reports';

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};

// Public Route Component (redirect if authenticated)
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  if (user) {
    // Redirect to appropriate dashboard based on role
    const redirectMap = {
      donor: '/donor/dashboard',
      bloodbank_staff: '/staff/dashboard',
      hospital_staff: '/hospital/dashboard',
      admin: '/admin/dashboard'
    };
    return <Navigate to={redirectMap[user.role] || '/'} replace />;
  }

  return children;
};

function App() {
  return (
    <div className="App">
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="blood-banks" element={<BloodBanks />} />
          <Route path="blood-banks/:id" element={<BloodBankDetails />} />
          <Route path="inventory" element={<Inventory />} />
        </Route>

        {/* Auth Routes */}
        <Route path="login" element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        } />
        <Route path="register" element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        } />
        <Route path="forgot-password" element={
          <PublicRoute>
            <ForgotPassword />
          </PublicRoute>
        } />
        <Route path="reset-password/:token" element={
          <PublicRoute>
            <ResetPassword />
          </PublicRoute>
        } />

        {/* Donor Routes */}
        <Route path="/donor" element={
          <ProtectedRoute allowedRoles={['donor']}>
            <Layout />
          </ProtectedRoute>
        }>
          <Route path="dashboard" element={<DonorDashboard />} />
          <Route path="profile" element={<DonorProfile />} />
          <Route path="donations" element={<DonationHistory />} />
        </Route>

        {/* Blood Bank Staff Routes */}
        <Route path="/staff" element={
          <ProtectedRoute allowedRoles={['bloodbank_staff']}>
            <Layout />
          </ProtectedRoute>
        }>
          <Route path="dashboard" element={<StaffDashboard />} />
          <Route path="donations" element={<Donations />} />
          <Route path="requests" element={<BloodRequests />} />
        </Route>

        {/* Hospital Staff Routes */}
        <Route path="/hospital" element={
          <ProtectedRoute allowedRoles={['hospital_staff']}>
            <Layout />
          </ProtectedRoute>
        }>
          <Route path="dashboard" element={<HospitalDashboard />} />
          <Route path="request-blood" element={<RequestBlood />} />
          <Route path="my-requests" element={<MyRequests />} />
        </Route>

        {/* Admin Routes */}
        <Route path="/admin" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <Layout />
          </ProtectedRoute>
        }>
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="donors" element={<DonorManagement />} />
          <Route path="blood-banks" element={<BloodBankManagement />} />
          <Route path="reports" element={<Reports />} />
        </Route>

        {/* Catch all route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default App;
