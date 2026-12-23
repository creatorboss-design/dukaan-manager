import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, HashRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { AppProvider } from "./contexts/AppContext";
import { ToastProvider } from "./contexts/ToastContext";
import { ErrorBoundary } from "./components/shared/ErrorBoundary";
import BackButtonHandler from "./components/shared/BackButtonHandler";
import UpdateBanner from "./components/shared/UpdateBanner";
import LoginModal from "./components/shared/LoginModal";
import Skeleton from "./components/shared/Skeleton";
import { routeImporters, prefetchCoreRoutes } from "./utils/prefetchRoutes";
import { isDownloadableApp, isElectronApp } from "./utils/platform";

import Landing from "./pages/Landing";
import Login from "./pages/Login";

const Dashboard = lazy(routeImporters["/dashboard"]);
const Repairs = lazy(routeImporters["/repairs"]);
const Inventory = lazy(routeImporters["/inventory"]);
const Phones = lazy(routeImporters["/phones"]);
const CashBook = lazy(routeImporters["/cashbook"]);
const Customers = lazy(routeImporters["/customers"]);
const Analytics = lazy(routeImporters["/analytics"]);
const Sales = lazy(routeImporters["/sales"]);
const Settings = lazy(routeImporters["/settings"]);
const Download = lazy(routeImporters["/download"]);
const PendingApproval = lazy(() => import("./pages/PendingApproval"));
const AccountRecovery = lazy(() => import("./pages/AccountRecovery"));
const Team = lazy(routeImporters["/team"]);

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-violet-hero flex items-center justify-center p-6">
      <div className="text-white text-center animate-pop-in">
        <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-md border border-white/20 rounded-full px-4 py-1.5 text-xs font-semibold mb-6">
          <span>✨ Dukaan Manager</span>
        </div>
        <div className="w-16 h-16 rounded-3xl bg-white/20 backdrop-blur-md border border-white/25 flex items-center justify-center text-3xl mx-auto mb-4 shadow-xl">
          🔧
        </div>
        <p className="text-2xl font-display font-extrabold tracking-tight">Dukaan Manager</p>
        <p className="text-white/75 text-sm mt-1">Preparing your shop…</p>
      </div>
    </div>
  );
}

function InShellLoadingFallback() {
  return (
    <div className="min-h-screen bg-[#EAE3FF] flex flex-col">
      <div className="h-16 max-w-2xl w-full mx-auto px-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-white/70 animate-pulse" />
        <div className="space-y-1.5 flex-1">
          <div className="h-3.5 w-32 bg-white/70 rounded-full animate-pulse" />
          <div className="h-2.5 w-20 bg-white/50 rounded-full animate-pulse" />
        </div>
      </div>
      <div className="flex-1 w-full max-w-2xl mx-auto bg-white rounded-t-[2rem] px-4 pt-6 pb-24">
        <Skeleton count={4} />
      </div>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { user, userProfile, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) {
    return isDownloadableApp() ? children : <Navigate to="/login" />;
  }
  if (!userProfile) return <AccountRecovery />;
  if (userProfile?.role === "pending") return <PendingApproval />;
  return children;
}

function RootRoute() {
  const { user, userProfile, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (user) {
    if (!userProfile) return <AccountRecovery />;
    if (userProfile?.role === "pending") return <PendingApproval />;
    return <Navigate to="/dashboard" replace />;
  }
  // Downloadable Android / Windows / Linux apps open straight into the working app.
  // Regular web browsers continue seeing the marketing landing page.
  return isDownloadableApp() ? <Navigate to="/dashboard" replace /> : <Landing />;
}

function AppRoutes() {
  const { user, userProfile } = useAuth();

  useEffect(() => {
    if (user && userProfile && userProfile.role !== "pending") {
      prefetchCoreRoutes();
    }
  }, [user, userProfile]);

  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<RootRoute />} />
      <Route path="/install" element={<Navigate to="/" replace />} />
      <Route path="/download" element={isDownloadableApp() ? <Navigate to="/dashboard" replace /> : <Download />} />
      <Route path="/login" element={<Login />} />

      {/* Protected */}
      <Route path="/dashboard" element={<ProtectedRoute><ErrorBoundary><Dashboard /></ErrorBoundary></ProtectedRoute>} />
      <Route path="/repairs" element={<ProtectedRoute><ErrorBoundary><Repairs /></ErrorBoundary></ProtectedRoute>} />
      <Route path="/inventory" element={<ProtectedRoute><ErrorBoundary><Inventory /></ErrorBoundary></ProtectedRoute>} />
      <Route path="/phones" element={<ProtectedRoute><ErrorBoundary><Phones /></ErrorBoundary></ProtectedRoute>} />
      <Route path="/cashbook" element={<ProtectedRoute><ErrorBoundary><CashBook /></ErrorBoundary></ProtectedRoute>} />
      <Route path="/customers" element={<ProtectedRoute><ErrorBoundary><Customers /></ErrorBoundary></ProtectedRoute>} />
      <Route path="/analytics" element={<ProtectedRoute><ErrorBoundary><Analytics /></ErrorBoundary></ProtectedRoute>} />
      <Route path="/sales" element={<ProtectedRoute><ErrorBoundary><Sales /></ErrorBoundary></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><ErrorBoundary><Settings /></ErrorBoundary></ProtectedRoute>} />
      <Route path="/team" element={<ProtectedRoute><ErrorBoundary><Team /></ErrorBoundary></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

const Router = isElectronApp() ? HashRouter : BrowserRouter;

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppProvider>
          <ToastProvider>
            <Router>
              <BackButtonHandler />
              <UpdateBanner />
              <LoginModal />
              <Suspense fallback={<InShellLoadingFallback />}>
                <AppRoutes />
              </Suspense>
            </Router>
          </ToastProvider>
        </AppProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
