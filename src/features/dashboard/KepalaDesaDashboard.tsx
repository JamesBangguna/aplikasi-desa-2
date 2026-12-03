import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from 'recharts';
import { RefreshCw, CalendarDays, Bell, AlertCircle, FileWarning } from 'lucide-react';
import { useAuth } from '../auth/AuthContext.tsx';
import { KepalaDesaDashboardResponse } from '../../types/smart-village.ts';
import { formatCompactRupiah, formatDateId, formatNumberId } from '../../lib/format.ts';
import { StatusText } from '../../components/ui/StatusText.tsx';
import { ActiveRoute } from '../../components/layout/DashboardShell.tsx';

export function KepalaDesaDashboard({
  onNavigate,
}: {
  onNavigate: (route: ActiveRoute) => void;
}) {
  const { authFetch } = useAuth();
  const [data, setData] = useState<KepalaDesaDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch<KepalaDesaDashboardResponse>('/api/dashboard/kepala-desa');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat dashboard Kepala Desa.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse p-5" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <AlertCircle className="w-8 h-8 text-[#DC2626] mx-auto mb-3" />
        <p className="text-sm font-semibold text-[#1E293B]">
          {error || 'Data dashboard tidak tersedia.'}
        </p>
        <button
          type="button"
          onClick={loadData}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532d]"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Muat Ulang</span>
        </button>
      </div>
    );
  }

  const { kpis, charts, profile } = data;

  return (
    <div className="space-y-8">
      {/* Header Summary Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">
            {profile?.name ?? 'Desa Sukamakmur [DEMO]'} · {profile?.district} · {profile?.regency}
          </p>
          <h2 className="text-xl font-bold text-[#1E293B] mt-0.5">
            Ringkasan Eksekutif Pemerintah Desa TA {data.currentYear}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500">
            Kepala Desa: <strong className="text-[#1E293B]">{profile?.headOfVillage}</strong>
          </span>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 min-h-9"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {/* 6 Primary KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Penduduk & KK · DEMO</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#1E293B]">
            {formatNumberId(kpis.populationCount)}
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {formatNumberId(kpis.familyCount)} Kepala Keluarga
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('apbdes')}
          className="bg-white border border-slate-200 rounded-xl p-5 text-left hover:border-[#166534] transition-colors"
        >
          <p className="text-xs text-slate-500">Total APBDes TA {data.currentYear}</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#166534]">
            {formatCompactRupiah(kpis.totalApbdes)}
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            Realisasi Belanja {kpis.realizationPct}%
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('inventaris')}
          className="bg-white border border-slate-200 rounded-xl p-5 text-left hover:border-[#166534] transition-colors"
        >
          <p className="text-xs text-slate-500">Aset & Inventaris Desa</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#1E293B]">
            {formatCompactRupiah(kpis.totalAssetValue)}
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {kpis.totalAssets} Item Tercatat
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('arsip-audit')}
          className="bg-white border border-slate-200 rounded-xl p-5 text-left hover:border-[#166534] transition-colors"
        >
          <p className="text-xs text-slate-500">Kesiapan Dokumen Audit</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#10B981]">
            {kpis.docCompletenessPct}%
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {kpis.totalDocuments} Arsip Terindeks
          </p>
        </button>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Ekonomi Lokal · DEMO</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#1E293B]">
            {formatNumberId(kpis.umkmCount)} UMKM
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {kpis.farmerCount} Petani · {kpis.tourismCount} Wisata
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Kesehatan Posyandu · DEMO</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#1E293B]">
            {formatNumberId(kpis.toddlerCount)} Balita
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {kpis.posyanduCount} Posyandu Aktif
          </p>
        </div>
      </section>

      {/* Primary Charts Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#1E293B]">
                Kurva Realisasi APBDes Bulanan TA {data.currentYear}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Perbandingan rencana kumulatif dan realisasi (dalam Juta Rupiah · DEMO)
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.monthlyRealization}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="bulan" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip
                  formatter={(value) => [`Rp ${formatNumberId(Number(value ?? 0))} Jt`, '']}
                  contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="rencana"
                  name="Rencana Kumulatif"
                  stroke="#94A3B8"
                  fill="#F1F5F9"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="realisasi"
                  name="Realisasi Kumulatif"
                  stroke="#166534"
                  fill="#10B981"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[#1E293B]">
              Anggaran vs Realisasi Belanja per Bidang
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Distribusi pagu dan serapan per bidang pemerintahan desa (Juta Rp · DEMO)
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.bidangRealization} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  type="category"
                  dataKey="bidang"
                  width={135}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip
                  formatter={(value) => [`Rp ${formatNumberId(Number(value ?? 0))} Jt`, '']}
                  contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="anggaran" name="Anggaran" fill="#CBD5E1" radius={[0, 4, 4, 0]} />
                <Bar dataKey="realisasi" name="Realisasi" fill="#166534" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Secondary Cross-Sector Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[#1E293B]">
              Perkembangan Ekonomi Lokal (UMKM & Hasil Panen)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tren kuartalan unit UMKM terverifikasi dan produksi komoditas (Ton · DEMO)
            </p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.economyGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="kuartal" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="umkm" name="UMKM Aktif" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pertanianTon" name="Panen (Ton)" fill="#EAB308" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[#1E293B]">
              Pelayanan Administrasi & Cakupan Kesehatan Posyandu
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Surat diterbitkan per bulan dan cakupan imunisasi dasar (%) · DEMO
            </p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.serviceAndHealth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="bulan" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="suratSelesai" name="Surat Selesai" fill="#166534" radius={[4, 4, 0, 0]} />
                <Bar
                  dataKey="cakupanImunisasi"
                  name="Imunisasi (%)"
                  fill="#10B981"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Operational Lists: Agendas, Notifications, Audit Follow-ups */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Agendas & Notifications */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-[#1E293B] flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-[#166534]" />
                <span>Agenda Pemerintah Desa</span>
              </h3>
              <span className="text-xs text-slate-500">{data.agendas.length} kegiatan</span>
            </div>
            <div className="divide-y divide-slate-100">
              {data.agendas.map((ag) => (
                <div key={ag.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#1E293B]">{ag.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatDateId(ag.eventDate)} · {ag.location} · {ag.picName}
                    </p>
                  </div>
                  <StatusText status={ag.status} />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-[#1E293B] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#EAB308]" />
                <span>Notifikasi Sistem & Prioritas</span>
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {data.notifications.map((n) => (
                <div key={n.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-xs font-semibold text-[#1E293B]">{n.title}</p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Incomplete Docs & Audit Requests */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-[#1E293B] flex items-center gap-2">
                <FileWarning className="w-4 h-4 text-[#DC2626]" />
                <span>Dokumen & Tindak Lanjut Pemeriksaan</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('arsip-audit')}
                className="text-xs font-semibold text-[#166534] hover:underline"
              >
                Kelola di Pusat Audit
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {data.auditRequests.map((req) => (
                <div key={req.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-slate-500">
                      {req.requestNumber} · {req.auditorInstitution}
                    </p>
                    <p className="text-sm font-medium text-[#1E293B] mt-0.5">{req.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      PJ: {req.assigneeName} · Tenggat {formatDateId(req.dueDate)}
                    </p>
                  </div>
                  <StatusText status={req.status} />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-[#1E293B]">
                Aktivitas Audit Log Terbaru
              </h3>
              <span className="text-xs text-slate-500">Tercatat Otomatis</span>
            </div>
            <div className="divide-y divide-slate-100">
              {data.recentLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <span className="font-mono font-medium text-[#1E293B]">{log.action}</span>
                    <span className="text-slate-400 mx-1.5">·</span>
                    <span className="text-slate-600 truncate">{log.actorEmail}</span>
                  </div>
                  <span className="font-mono tabular-nums text-slate-400 shrink-0">
                    {formatDateId(log.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
