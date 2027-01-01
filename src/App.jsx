import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';

import Toast from './components/Toast';
import { useContext } from 'react';
import { AuthContext } from './context/AuthContext';

// Pages
import Register from './pages/Register';
import About from './pages/About';
import Suggest from './pages/Suggest';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Home from './pages/dashboard/Home';
const Progress = lazy(() => import('./pages/dashboard/Progress'));
const Recite = lazy(() => import('./pages/dashboard/RecitePremium'));
const ListeningStation = lazy(() => import('./pages/dashboard/ListeningStation'));
const Community = lazy(() => import('./pages/dashboard/CommunityDashboard'));
const Review = lazy(() => import('./pages/dashboard/Review'));
const Profile = lazy(() => import('./pages/Profile'));
const ErrorLog = lazy(() => import('./pages/ErrorLog'));
import ReviewSession from './pages/ReviewSession';
const MutashabihatLog = lazy(() => import('./pages/MutashabihatLog'));
const MutashabihatReview = lazy(() => import('./pages/MutashabihatReview'));
const MutashabihatDrill = lazy(() => import('./pages/MutashabihatDrill'));
const Settings = lazy(() => import('./pages/Settings'));
import ErrorBoundary from './components/ErrorBoundary';
import Splash from './components/Splash';
import AppStatusBanners from './components/AppStatusBanners';
import ReminderCatchUp from './components/ReminderCatchUp';
import HardRedirect from './components/HardRedirect';

// Auth Guards
import ProtectedRoute from './components/ProtectedRoute';
import PublicOnlyRoute from './components/PublicOnlyRoute';
import AnimatedPage from './components/AnimatedPage';
import ResponsiveLayout from './components/layout/ResponsiveLayout';

function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <Router>
            <div className="min-h-screen bg-background">
              <Toast />
              <AppStatusBanners />
              <ReminderCatchUp />
              <RouteBoundary>
              <Routes>
              {/* Global Root Transition Logic */}
                <Route path="/" element={<RootRedirect />} />
                <Route path="/about" element={<About />} />
                {/* The box is public: it works signed in and signed out, and says
                    which of the two it is doing. */}
                <Route path="/suggest" element={<Suggest />} />

              {/* Public Routes with standalone layout */}
                <Route
                  path="/register"
                  element={
                    <PublicOnlyRoute>
                      <AnimatedPage>
                        <Register />
                      </AnimatedPage>
                    </PublicOnlyRoute>
                  }
                />
              
                <Route
                  path="/login"
                  element={
                    <PublicOnlyRoute>
                      <AnimatedPage>
                        <Login />
                      </AnimatedPage>
                    </PublicOnlyRoute>
                  }
                />

                <Route
                  path="/forgot-password"
                  element={
                    <AnimatedPage>
                      <ForgotPassword />
                    </AnimatedPage>
                  }
                />

                <Route
                  path="/reset-password"
                  element={
                    <AnimatedPage>
                      <ResetPassword />
                    </AnimatedPage>
                  }
                />

              {/* Unified Dashboard Hub */}
                <Route element={<ProtectedRoute><ResponsiveLayout /></ProtectedRoute>}>
                  <Route path="/dashboard" element={<Dashboard />}>
                    <Route index element={<Home />} />
                    <Route path="progress" element={<Progress />} />
                    <Route path="recite" element={<Recite />} />
                    <Route path="listen" element={<ListeningStation />} />
                    <Route path="community" element={<Community />} />
                    <Route path="review" element={<Review />} />
                  
                  {/* Specialized Tools Consolidated Under Dashboard Layout */}
                    <Route path="errors" element={<ErrorLog />} />
                    <Route path="review-session" element={<ReviewSession />} />
                    <Route path="mutashabihat" element={<MutashabihatLog />} />
                    <Route path="mutashabihat-review" element={<MutashabihatReview />} />
                    <Route path="mutashabihat-drill" element={<MutashabihatDrill />} />
                    <Route path="profile" element={<Profile />} />
                    <Route path="settings" element={<Settings />} />
                  </Route>
                </Route>

                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
              </RouteBoundary>
            </div>
          </Router>
        </AuthProvider>
      </ToastProvider>
  </ThemeProvider>
);
}

// Resets the boundary on navigation so one failed screen does not stick.
function RouteBoundary({ children }) {
  const { pathname } = useLocation();
  return <ErrorBoundary key={pathname}>{children}</ErrorBoundary>;
}

function RootRedirect() {
  const { token, loading } = useContext(AuthContext);
  if (loading) return <Splash />;
  return token ? <HardRedirect to="/dashboard" /> : <HardRedirect to="/login" />;
}

export default App;
