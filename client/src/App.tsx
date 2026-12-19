import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/layout/Navbar';
import { AppSidebar } from './components/layout/AppSidebar';
import { Footer } from './components/layout/Footer';
import { ColdStartBanner } from './components/ui/ColdStartBanner';

const LandingPage = lazy(() => import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const SchemesPage = lazy(() => import('./pages/SchemesPage').then((m) => ({ default: m.SchemesPage })));
const SchemeDetailPage = lazy(() => import('./pages/SchemeDetailPage').then((m) => ({ default: m.SchemeDetailPage })));
const EligibilityPage = lazy(() => import('./pages/EligibilityPage').then((m) => ({ default: m.EligibilityPage })));
const ComparePage = lazy(() => import('./pages/ComparePage').then((m) => ({ default: m.ComparePage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const DocumentVaultPage = lazy(() => import('./pages/DocumentVaultPage').then((m) => ({ default: m.DocumentVaultPage })));
const ChatAssistantPage = lazy(() => import('./pages/ChatAssistantPage').then((m) => ({ default: m.ChatAssistantPage })));
const ApplicationTrackerPage = lazy(() => import('./pages/ApplicationTrackerPage').then((m) => ({ default: m.ApplicationTrackerPage })));
const SavedSchemesPage = lazy(() => import('./pages/SavedSchemesPage').then((m) => ({ default: m.SavedSchemesPage })));

const PageLoader: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="w-8 h-8 border-4 border-[#0F2942] border-t-transparent rounded-full animate-spin" />
  </div>
);

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return <PageLoader />;
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const ShellLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const isFullWidth = ['/', '/login', '/register'].includes(location.pathname);

  return (
    <div className="flex flex-col min-h-screen bg-zinc-50">
      <Navbar />
      <div className="flex flex-1">
        {!isFullWidth && <AppSidebar />}
        <main className="flex-1 min-w-0">{children}</main>
      </div>
      <Footer />
      <ColdStartBanner />
    </div>
  );
};

export const App: React.FC = () => {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return (
    <AuthProvider>
      <Router>
        <ShellLayout>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route path="/schemes" element={<SchemesPage />} />
              <Route path="/schemes/:id" element={<SchemeDetailPage />} />
              <Route path="/eligibility" element={<EligibilityPage />} />
              <Route path="/compare" element={<ComparePage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/assistant" element={<ChatAssistantPage />} />
              <Route
                path="/vault"
                element={
                  <ProtectedRoute>
                    <DocumentVaultPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/tracker"
                element={
                  <ProtectedRoute>
                    <ApplicationTrackerPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/saved-schemes"
                element={
                  <ProtectedRoute>
                    <SavedSchemesPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </ShellLayout>
      </Router>
    </AuthProvider>
  );
};

export default App;
