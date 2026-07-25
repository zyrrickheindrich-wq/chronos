import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Plannings } from './pages/Plannings';
import { NewPlanning } from './pages/NewPlanning';
import { Courses } from './pages/Courses';
import { Rooms } from './pages/Rooms';
import { Professors } from './pages/Professors';
import { Users } from './pages/Users';
import { Calendar } from './pages/Calendar';
import { PlanningTools } from './pages/PlanningTools';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/login" element={<Login />} />
            
            <Route path="/" element={
              <ProtectedRoute requiredRole={['admin', 'ra']}>
                <Layout>
                  <Outlet />
                </Layout>
              </ProtectedRoute>
            }>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="users" element={
                <ProtectedRoute requiredRole="admin">
                  <Users />
                </ProtectedRoute>
              } />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="plannings" element={<Plannings />} />
              <Route path="plannings/new" element={<NewPlanning />} />
              <Route path="schedules" element={<Navigate to="/plannings" replace />} />
              <Route path="schedules/new" element={<Navigate to="/plannings/new" replace />} />
              <Route path="calendar" element={<Calendar />} />
              <Route path="planning" element={<Navigate to="/planning-tools" replace />} />
              <Route path="planning-tools" element={<PlanningTools />} />
              <Route path="courses" element={<Courses />} />
              <Route path="rooms" element={<Rooms />} />
              <Route path="professors" element={<Professors />} />
            </Route>
            
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
