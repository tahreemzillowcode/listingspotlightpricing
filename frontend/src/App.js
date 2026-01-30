import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { isAuthenticated, getUser, clearAuth } from './services/auth';
import Login from './pages/Login';
import SalesRepDashboard from './pages/SalesRepDashboard';
import ManagerDashboard from './pages/ManagerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import './styles/App.css';

function PrivateRoute({ children, allowedRoles }) {
  const user = getUser();
  
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function Header() {
  const user = getUser();

  const handleLogout = () => {
    clearAuth();
    window.location.href = '/login';
  };

  if (!isAuthenticated()) {
    return null;
  }

  return (
    <header className="header">
      <div className="header-content">
        <h1>Spotlight Pricing Exceptions</h1>
        <div className="header-user">
          <div className="user-info">
            <div className="user-email">{user.email}</div>
            <div className="user-role">{user.role.replace('_', ' ')}</div>
          </div>
          <button className="btn btn-secondary" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}

function Dashboard() {
  const user = getUser();

  if (user.role === 'sales_rep') {
    return <SalesRepDashboard />;
  } else if (user.role === 'manager') {
    return <ManagerDashboard />;
  } else if (user.role === 'admin') {
    return <AdminDashboard />;
  }

  return <div>Unknown role</div>;
}

function App() {
  return (
    <Router>
      <div className="app">
        <Header />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route 
            path="/" 
            element={
              <PrivateRoute>
                <Dashboard />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/admin" 
            element={
              <PrivateRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </PrivateRoute>
            } 
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
