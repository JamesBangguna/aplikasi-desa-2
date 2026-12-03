import React, { useState } from 'react';
import {
  LayoutDashboard,
  Landmark,
  Boxes,
  FolderCheck,
  ShieldAlert,
  LogOut,
  Menu,
  X,
  FileText,
  Store,
  HeartPulse,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext.tsx';
import { cn } from '../../lib/format.ts';

export type ActiveRoute =
  | 'kepala-desa'
  | 'apbdes'
  | 'inventaris'
  | 'arsip-audit'
  | 'pengguna'
  | 'roadmap';

interface DashboardShellProps {
  activeRoute: ActiveRoute;
  onNavigate: (route: ActiveRoute) => void;
  children: React.ReactNode;
}

const ROUTE_TITLES: Record<ActiveRoute, string> = {
  'kepala-desa': 'Dashboard Kepala Desa',
  apbdes: 'Keuangan & APBDes Awal',
  inventaris: 'Inventaris & Aset Desa',
  'arsip-audit': 'Pusat Dokumen & Audit BPK/APIP',
  pengguna: 'Pengguna & Hak Akses RBAC',
  roadmap: 'Peta Jalan Modul (Phase 2 – 8)',
};

export function DashboardShell({ activeRoute, onNavigate, children }: DashboardShellProps) {
  const { profile, logout, hasPerm } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const primaryNav: {
    id: ActiveRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
  }[] = [
    {
      id: 'kepala-desa',
      label: 'Dashboard Kepala Desa',
      icon: LayoutDashboard,
      visible: hasPerm('dashboard:view'),
    },
    {
      id: 'apbdes',
      label: 'Keuangan & APBDes',
      icon: Landmark,
      visible: hasPerm('finance:view'),
    },
    {
      id: 'inventaris',
      label: 'Inventaris & Aset',
      icon: Boxes,
      visible: hasPerm('assets:view'),
    },
    {
      id: 'arsip-audit',
      label: 'Pusat Dokumen & Audit',
      icon: FolderCheck,
      visible: hasPerm('documents:view') || hasPerm('audit:view'),
    },
    {
      id: 'pengguna',
      label: 'Pengguna & RBAC',
      icon: ShieldAlert,
      visible: hasPerm('users:manage'),
    },
  ];

  const handleSelect = (route: ActiveRoute) => {
    onNavigate(route);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B] flex">
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed lg:sticky top-0 left-0 z-50 h-screen w-[264px] shrink-0 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-base font-bold tracking-tight text-[#166534] whitespace-nowrap">
              SMART VILLAGE
            </span>
            <p className="text-[11px] text-slate-500 mt-0.5">Desa Sukamakmur · TA 2026</p>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden min-w-10 min-h-10 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Tutup menu navigasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <div>
            <p className="px-3 text-[11px] font-semibold text-slate-400 tracking-wide mb-2">
              Modul Aktif (Phase 1)
            </p>
            <div className="space-y-1">
              {primaryNav
                .filter((item) => item.visible)
                .map((item) => {
                  const Icon = item.icon;
                  const isActive = activeRoute === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={cn(
                        'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left min-h-10',
                        isActive
                          ? 'bg-[#166534] text-white'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-[#1E293B]'
                      )}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
            </div>
          </div>

          <div>
            <p className="px-3 text-[11px] font-semibold text-slate-400 tracking-wide mb-2">
              Tahap Lanjutan
            </p>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => handleSelect('roadmap')}
                className={cn(
                  'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left min-h-10',
                  activeRoute === 'roadmap'
                    ? 'bg-slate-100 text-[#166534]'
                    : 'text-slate-600 hover:bg-slate-100'
                )}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span>Administrasi Surat (Ph 2)</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => handleSelect('roadmap')}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors text-left min-h-10"
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Store className="w-3.5 h-3.5 shrink-0" />
                  <span>Ekonomi, Tani & Wisata (Ph 3)</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => handleSelect('roadmap')}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors text-left min-h-10"
              >
                <span className="flex items-center gap-2.5 truncate">
                  <HeartPulse className="w-3.5 h-3.5 shrink-0" />
                  <span>Kesehatan Posyandu (Ph 3)</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              </button>
            </div>
          </div>
        </nav>

        {/* User Footer */}
        <div className="p-4 border-t border-slate-200 bg-[#F8FAFC]">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#1E293B] truncate">
              {profile?.fullName}
            </p>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">
              {profile?.roleName} · {profile?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="mt-3 w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors min-h-9"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar Sesi</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden min-w-11 min-h-11 flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                aria-label="Buka menu navigasi"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
                <span className="text-slate-400 hidden sm:inline whitespace-nowrap">Smart Village</span>
                <span className="text-slate-300 hidden sm:inline">/</span>
                <h1 className="font-semibold text-[#1E293B] truncate">
                  {ROUTE_TITLES[activeRoute]}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="hidden md:inline text-xs text-slate-500 whitespace-nowrap">
                Peran Aktif: <strong className="text-[#166534] font-semibold">{profile?.roleName}</strong>
              </span>
              {activeRoute !== 'arsip-audit' && (hasPerm('documents:view') || hasPerm('audit:view')) && (
                <button
                  type="button"
                  onClick={() => handleSelect('arsip-audit')}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors whitespace-nowrap shrink-0 min-h-9"
                >
                  Cek Kesiapan Audit
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
