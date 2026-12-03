import { useState } from 'react';
import { AuthProvider, useAuth } from './features/auth/AuthContext.tsx';
import { ToastProvider } from './components/ui/ToastProvider.tsx';
import { PublicPortalLogin } from './components/auth/PublicPortalLogin.tsx';
import { DashboardShell, ActiveRoute } from './components/layout/DashboardShell.tsx';
import { KepalaDesaDashboard } from './features/dashboard/KepalaDesaDashboard.tsx';
import { ApbdesDashboard } from './features/finance/ApbdesDashboard.tsx';
import { AssetsDashboard } from './features/assets/AssetsDashboard.tsx';
import { AuditCenterDashboard } from './features/documents/AuditCenterDashboard.tsx';
import { UsersRbacPage } from './features/users/UsersRbacPage.tsx';
import { PhaseRoadmapPage } from './features/roadmap/PhaseRoadmapPage.tsx';

function SmartVillageRouter() {
  const { profile, loading } = useAuth();
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>('kepala-desa');

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-[#166534] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-slate-600">
            Memverifikasi sesi & otorisasi Smart Village...
          </p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return <PublicPortalLogin />;
  }

  return (
    <DashboardShell activeRoute={activeRoute} onNavigate={setActiveRoute}>
      {activeRoute === 'kepala-desa' && (
        <KepalaDesaDashboard onNavigate={setActiveRoute} />
      )}
      {activeRoute === 'apbdes' && <ApbdesDashboard />}
      {activeRoute === 'inventaris' && <AssetsDashboard />}
      {activeRoute === 'arsip-audit' && <AuditCenterDashboard />}
      {activeRoute === 'pengguna' && <UsersRbacPage />}
      {activeRoute === 'roadmap' && <PhaseRoadmapPage />}
    </DashboardShell>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <SmartVillageRouter />
      </AuthProvider>
    </ToastProvider>
  );
}
