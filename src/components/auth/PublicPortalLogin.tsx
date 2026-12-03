import { useEffect, useState } from 'react';
import { ShieldCheck, ArrowRight, Building2, Landmark, Users, FileCheck2 } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext.tsx';
import { PublicOverviewResponse } from '../../types/smart-village.ts';
import { formatCompactRupiah, formatNumberId } from '../../lib/format.ts';

export function PublicPortalLogin() {
  const { signInWithGoogle, authError } = useAuth();
  const [overview, setOverview] = useState<PublicOverviewResponse | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [bannerError, setBannerError] = useState(false);
  const [hallError, setHallError] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/public/overview')
      .then((res) => res.json())
      .then((data) => {
        if (active && !data.error) setOverview(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleLogin = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch {
      // handled via AuthContext authError
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B] flex flex-col">
      {/* Top Bar Contract: 3 zones */}
      <header className="bg-white border-b border-slate-200 px-6 lg:px-10 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-8">
          <span className="text-lg font-bold tracking-tight text-[#166534] whitespace-nowrap shrink-0">
            SMART VILLAGE
          </span>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#transparansi" className="hover:text-[#166534] transition-colors whitespace-nowrap shrink-0">
              Transparansi
            </a>
            <a href="#arsitektur" className="hover:text-[#166534] transition-colors whitespace-nowrap shrink-0">
              Modul Terpadu
            </a>
            <a href="#audit-bpk" className="hover:text-[#166534] transition-colors whitespace-nowrap shrink-0">
              Audit BPK/APIP
            </a>
          </nav>

          <button
            type="button"
            onClick={handleLogin}
            disabled={signingIn}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 min-h-10"
          >
            {signingIn ? 'Menghubungkan...' : 'Masuk Sistem'}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 lg:px-10 py-10 lg:py-14 space-y-12">
        {/* Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-8">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Sistem Informasi & Tata Kelola Desa Terpadu · Phase 1 Foundation
              </p>
              <h1 className="mt-3 text-3xl lg:text-4xl font-bold tracking-tight text-[#1E293B] text-balance leading-tight">
                Tata Kelola Pemerintahan Desa yang Transparan, Akuntabel, dan Siap Audit
              </h1>
              <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-2xl">
                Platform terintegrasi untuk manajemen APBDes, inventarisasi aset desa berbasis QR Code,
                serta pusat arsip dokumen pemeriksaan BPK & APIP dalam satu basis data PostgreSQL.
              </p>

              {authError && (
                <div className="mt-5 p-3.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700">
                  {authError}
                </div>
              )}

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handleLogin}
                  disabled={signingIn}
                  className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors disabled:opacity-60 min-h-11"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{signingIn ? 'Memverifikasi Akun...' : 'Masuk dengan Akun Google'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <span className="text-xs text-slate-500">
                  Dilindungi Role-Based Access Control (11 Peran Desa)
                </span>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-slate-500">Wilayah Kerja</p>
                <p className="text-sm font-semibold text-[#1E293B] mt-1">
                  {overview?.profile?.name ?? 'Desa Sukamakmur [DEMO]'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Tahun Anggaran</p>
                <p className="text-sm font-semibold font-mono tabular-nums text-[#1E293B] mt-1">
                  TA {overview?.currentFiscalYear ?? 2026}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Penduduk Terdaftar</p>
                <p className="text-sm font-semibold font-mono tabular-nums text-[#1E293B] mt-1">
                  {overview?.profile ? formatNumberId(overview.profile.populationCount) : '4.820'} Jiwa
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Serapan APBDes</p>
                <p className="text-sm font-semibold font-mono tabular-nums text-[#166534] mt-1">
                  {overview ? `${overview.budgetSummary.realizationPct}%` : '86,2%'}
                </p>
              </div>
            </div>
          </div>

          {/* Visual Showcase with Zero-Broken-Image Policy */}
          <div className="lg:col-span-5 relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[320px]">
            {!bannerError ? (
              <img
                src="/src/assets/images/village_aerial_banner_1796279028864.jpg"
                alt="Pemandangan Balai Desa dan Kawasan Pertanian Desa Sukamakmur"
                referrerPolicy="no-referrer"
                onError={() => setBannerError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#166534]/10 via-slate-100 to-[#10B981]/10 text-center">
                <Landmark className="w-10 h-10 text-[#166534] mb-3" />
                <p className="text-sm font-semibold text-[#1E293B]">Desa Sukamakmur [DEMO]</p>
                <p className="text-xs text-slate-500 mt-1">Portal Tata Kelola Pemerintahan Desa</p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent p-6 text-white">
              <p className="text-xs text-emerald-200 font-medium">
                {overview?.profile?.district ?? 'Kec. Ciampea'} · {overview?.profile?.regency ?? 'Kab. Bogor'}
              </p>
              <p className="text-sm font-semibold mt-1">
                Kepala Desa: {overview?.profile?.headOfVillage ?? 'H. Ahmad Suryana, S.Sos [DEMO]'}
              </p>
            </div>
          </div>
        </section>

        {/* Public Transparency Summary */}
        <section id="transparansi" className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">APBDes TA {overview?.currentFiscalYear ?? 2026} · DEMO</span>
              <Landmark className="w-4 h-4 text-[#166534]" />
            </div>
            <p className="mt-3 text-2xl font-bold font-mono tabular-nums text-[#1E293B]">
              {overview ? formatCompactRupiah(overview.budgetSummary.totalPendapatan) : 'Rp 2,15 M'}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Total Pendapatan & Belanja {overview ? formatCompactRupiah(overview.budgetSummary.totalBelanja) : 'Rp 2,00 M'}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Demografi & Ekonomi Lokal · DEMO</span>
              <Users className="w-4 h-4 text-[#10B981]" />
            </div>
            <p className="mt-3 text-2xl font-bold font-mono tabular-nums text-[#1E293B]">
              {overview?.profile ? formatNumberId(overview.profile.familyCount) : '1.342'} KK
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {overview?.profile?.umkmCount ?? 86} UMKM · {overview?.profile?.farmerCount ?? 412} Petani · {overview?.profile?.posyanduCount ?? 8} Posyandu
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Pusat Arsip & Kesiapan Audit</span>
              <FileCheck2 className="w-4 h-4 text-[#EAB308]" />
            </div>
            <p className="mt-3 text-2xl font-bold font-mono tabular-nums text-[#1E293B]">
              SHA-256 Verified
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Seluruh dokumen final terkunci dengan jejak audit tak terubah
            </p>
          </div>
        </section>

        {/* Architecture & Balai Desa Card */}
        <section id="arsitektur" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-slate-200 rounded-xl p-6 lg:p-8">
          <div className="lg:col-span-4 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 min-h-[220px]">
            {!hallError ? (
              <img
                src="/src/assets/images/village_office_hall_1796279030700.jpg"
                alt="Balai Desa Sukamakmur"
                referrerPolicy="no-referrer"
                onError={() => setHallError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-slate-500">
                <Building2 className="w-8 h-8 text-[#166534] mb-2" />
                <span className="text-xs font-medium">Balai Desa Sukamakmur [DEMO]</span>
              </div>
            )}
          </div>
          <div className="lg:col-span-8 flex flex-col justify-center space-y-4">
            <h2 id="audit-bpk" className="text-xl font-bold text-[#1E293B]">
              Fondasi Phase 1: Integrasi Data Tunggal & Kontrol Akses Berbasis Peran
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Setiap transaksi APBDes, mutasi aset inventaris, dan dokumen pertanggungjawaban dicatat dalam
              satu basis data PostgreSQL dengan validasi otorisasi di sisi server. Auditor BPK/APIP hanya
              memiliki akses baca sesuai penugasan tanpa kemampuan mengubah data sumber maupun audit log.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-slate-700">
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200">
                <span className="font-semibold text-[#166534]">01. Dashboard Kepala Desa</span>
                <p className="text-slate-500 mt-0.5">Ringkasan lintas sektor, agenda, notifikasi, dan tindak lanjut.</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200">
                <span className="font-semibold text-[#166534]">02. APBDes Awal & Realisasi</span>
                <p className="text-slate-500 mt-0.5">Hierarki rekening Permendagri, pagu otomatis, dan grafik Recharts.</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200">
                <span className="font-semibold text-[#166534]">03. Inventaris & QR Code Aset</span>
                <p className="text-slate-500 mt-0.5">Filter kondisi aset, lokasi, dokumen kepemilikan, dan label QR.</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200">
                <span className="font-semibold text-[#166534]">04. Pusat Dokumen & Audit BPK/APIP</span>
                <p className="text-slate-500 mt-0.5">Checklist kelengkapan, permintaan pemeriksa, dan log audit permanen.</p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
