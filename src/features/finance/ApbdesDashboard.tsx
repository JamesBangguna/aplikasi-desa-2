import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus, Search, RefreshCw, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuth } from '../auth/AuthContext.tsx';
import { ApbdesResponse } from '../../types/smart-village.ts';
import { formatCompactRupiah, formatNumberId, formatRupiah } from '../../lib/format.ts';
import { StatusText } from '../../components/ui/StatusText.tsx';
import { Modal } from '../../components/ui/Modal.tsx';
import { useToast } from '../../components/ui/ToastProvider.tsx';

export function ApbdesDashboard() {
  const { authFetch, hasPerm } = useAuth();
  const { pushToast } = useToast();

  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [versionType, setVersionType] = useState<'AWAL' | 'PERUBAHAN' | 'ALL'>('AWAL');
  const [accountFilter, setAccountFilter] = useState<'ALL' | 'PENDAPATAN' | 'BELANJA' | 'PEMBIAYAAN'>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [data, setData] = useState<ApbdesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add Entry Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    accountCode: '5.2',
    fundingSourceCode: 'DDS',
    versionType: 'AWAL' as 'AWAL' | 'PERUBAHAN',
    activityName: '',
    description: '',
    volume: '1',
    unit: 'Paket',
    unitPrice: '0',
    realizedAmount: '0',
    executorName: '',
  });

  const loadApbdes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch<ApbdesResponse>(
        `/api/finance/apbdes?year=${selectedYear}&version=${versionType}`
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data APBDes.');
    } finally {
      setLoading(false);
    }
  }, [authFetch, selectedYear, versionType]);

  useEffect(() => {
    loadApbdes();
  }, [loadApbdes]);

  const filteredEntries = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.entries.filter((e) => {
      if (accountFilter !== 'ALL' && e.accountType !== accountFilter) return false;
      if (q) {
        const hay = `${e.accountCode} ${e.accountName} ${e.activityName} ${e.fundingSourceCode} ${e.executorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, accountFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / pageSize));
  const pagedEntries = filteredEntries.slice((page - 1) * pageSize, page * pageSize);

  const computedTotal = useMemo(() => {
    const vol = Number(form.volume) || 0;
    const price = Number(form.unitPrice) || 0;
    return Math.round(vol * price);
  }, [form.volume, form.unitPrice]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await authFetch('/api/finance/apbdes', {
        method: 'POST',
        body: JSON.stringify({
          fiscalYear: selectedYear,
          accountCode: form.accountCode,
          fundingSourceCode: form.fundingSourceCode,
          versionType: form.versionType,
          activityName: form.activityName,
          description: form.description,
          volume: Number(form.volume),
          unit: form.unit,
          unitPrice: Number(form.unitPrice),
          realizedAmount: Number(form.realizedAmount),
          executorName: form.executorName,
        }),
      });
      pushToast({
        tone: 'success',
        title: 'Entri APBDes tersimpan',
        description: `${form.activityName} berhasil ditambahkan ke database PostgreSQL.`,
      });
      setModalOpen(false);
      setForm({
        accountCode: '5.2',
        fundingSourceCode: 'DDS',
        versionType: 'AWAL',
        activityName: '',
        description: '',
        volume: '1',
        unit: 'Paket',
        unitPrice: '0',
        realizedAmount: '0',
        executorName: '',
      });
      await loadApbdes();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Gagal menyimpan anggaran',
        description: err instanceof Error ? err.message : 'Periksa kembali input Anda.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-96 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <AlertCircle className="w-8 h-8 text-[#DC2626] mx-auto mb-3" />
        <p className="text-sm font-semibold">{error}</p>
        <button
          type="button"
          onClick={loadApbdes}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#166534] rounded-lg"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Coba Lagi</span>
        </button>
      </div>
    );
  }

  const summary = data!.summary;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">
            Pengelolaan Keuangan Desa · Klasifikasi Rekening Terstruktur
          </p>
          <h2 className="text-xl font-bold text-[#1E293B] mt-0.5">
            APBDes Tahun Anggaran {data?.selectedYear}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Pilih Tahun Anggaran"
            value={selectedYear}
            onChange={(e) => {
              setSelectedYear(Number(e.target.value));
              setPage(1);
            }}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-[#1E293B] min-h-10"
          >
            {(data?.fiscalYears || []).map((fy) => (
              <option key={fy.id} value={fy.year}>
                TA {fy.year} ({fy.status})
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['AWAL', 'PERUBAHAN', 'ALL'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => {
                  setVersionType(v);
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  versionType === v
                    ? 'bg-white text-[#1E293B] shadow-sm'
                    : 'text-slate-600 hover:text-[#1E293B]'
                }`}
              >
                {v === 'AWAL' ? 'APBDes Awal' : v === 'PERUBAHAN' ? 'Perubahan' : 'Semua'}
              </button>
            ))}
          </div>

          {hasPerm('finance:write') && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors whitespace-nowrap min-h-10"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Anggaran</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Total Pendapatan Desa</p>
          <p className="mt-2 text-xl font-bold font-mono tabular-nums text-[#166534]">
            {formatRupiah(summary.totalPendapatan)}
          </p>
          <p className="mt-1 text-xs text-slate-600 font-mono tabular-nums">
            Realisasi: {formatCompactRupiah(summary.realisasiPendapatan)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Total Pagu Belanja</p>
          <p className="mt-2 text-xl font-bold font-mono tabular-nums text-[#1E293B]">
            {formatRupiah(summary.totalBelanja)}
          </p>
          <p className="mt-1 text-xs text-slate-600 font-mono tabular-nums">
            Serapan: {summary.persentaseRealisasi}%
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Realisasi Belanja</p>
          <p className="mt-2 text-xl font-bold font-mono tabular-nums text-[#10B981]">
            {formatRupiah(summary.realisasiBelanja)}
          </p>
          <p className="mt-1 text-xs text-slate-600 font-mono tabular-nums">
            Sisa Pagu: {formatCompactRupiah(summary.sisaAnggaran)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Surplus / Pembiayaan Netto</p>
          <p className="mt-2 text-xl font-bold font-mono tabular-nums text-[#1E293B]">
            {formatRupiah(summary.surplusDefisit)}
          </p>
          <p className="mt-1 text-xs text-slate-600 font-mono tabular-nums">
            Pembiayaan: {formatCompactRupiah(summary.totalPembiayaanNetto)}
          </p>
        </div>
      </section>

      {/* Recharts Analytics */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-[#1E293B]">Anggaran vs Realisasi per Bidang</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Dalam Juta Rupiah (TA {data?.selectedYear})</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.charts.byBidang ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="bidang" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  formatter={(val) => [`Rp ${formatNumberId(Number(val ?? 0))} Jt`, '']}
                  contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="anggaran" name="Pagu Anggaran" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="realisasi" name="Realisasi" fill="#166534" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-[#1E293B]">Realisasi Berdasarkan Sumber Dana</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">DDS, ADD, PADes, Bagi Hasil & Bantuan</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.charts.bySource ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="sumber" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  formatter={(val) => [`Rp ${formatNumberId(Number(val ?? 0))} Jt`, '']}
                  contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="anggaran" name="Anggaran" fill="#EAB308" radius={[4, 4, 0, 0]} />
                <Bar dataKey="realisasi" name="Realisasi" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Financial Ledger Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(['ALL', 'PENDAPATAN', 'BELANJA', 'PEMBIAYAAN'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setAccountFilter(tab);
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  accountFilter === tab
                    ? 'bg-white text-[#1E293B] shadow-sm'
                    : 'text-slate-600 hover:text-[#1E293B]'
                }`}
              >
                {tab === 'ALL' ? 'Semua Rekening' : tab}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari kegiatan, kode rekening..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#166534]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Kode</th>
                <th className="py-3 px-4">Uraian Kegiatan / Bidang</th>
                <th className="py-3 px-4">Sumber</th>
                <th className="py-3 px-4 text-right">Anggaran (Rp)</th>
                <th className="py-3 px-4 text-right">Realisasi (Rp)</th>
                <th className="py-3 px-4 text-right">Sisa Pagu (Rp)</th>
                <th className="py-3 px-4 text-right">Serapan</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {pagedEntries.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    Tidak ada rincian APBDes yang sesuai dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                pagedEntries.map((row) => {
                  const sisa = Number(row.totalBudget) - Number(row.realizedAmount);
                  const pct =
                    row.totalBudget > 0
                      ? ((row.realizedAmount / row.totalBudget) * 100).toFixed(1)
                      : '0.0';
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono tabular-nums font-medium text-[#166534] whitespace-nowrap">
                        {row.accountCode}
                      </td>
                      <td className="py-3 px-4 min-w-[260px]">
                        <p className="font-medium text-[#1E293B]">{row.activityName}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {row.accountName} · {row.volume} {row.unit} × {formatRupiah(row.unitPrice)} · {row.executorName}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                        {row.fundingSourceCode}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#1E293B] whitespace-nowrap">
                        {formatRupiah(row.totalBudget)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#16A34A] whitespace-nowrap">
                        {formatRupiah(row.realizedAmount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {formatRupiah(sisa)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium whitespace-nowrap">
                        {pct}%
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusText status={row.approvalStatus} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>
            Menampilkan {pagedEntries.length} dari {filteredEntries.length} rekening
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
              aria-label="Halaman sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono tabular-nums">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
              aria-label="Halaman berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Create Budget Entry Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Tambah Entri APBDes TA ${selectedYear}`}
        subtitle="Jumlah anggaran dihitung otomatis oleh sistem: Volume × Harga Satuan"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Rekening Bidang
              </label>
              <select
                value={form.accountCode}
                onChange={(e) => setForm({ ...form, accountCode: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                required
              >
                {(data?.accounts || []).map((acc) => (
                  <option key={acc.id} value={acc.code}>
                    {acc.code} — {acc.name} ({acc.accountType})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Sumber Dana
              </label>
              <select
                value={form.fundingSourceCode}
                onChange={(e) => setForm({ ...form, fundingSourceCode: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                required
              >
                {(data?.fundingSources || []).map((s) => (
                  <option key={s.id} value={s.code}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Kegiatan
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={form.activityName}
              onChange={(e) => setForm({ ...form, activityName: e.target.value })}
              placeholder="Contoh: Pembangunan Pos Kamling Dusun III"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Uraian Rincian
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Rincian belanja atau objek pendapatan"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Volume</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.volume}
                onChange={(e) => setForm({ ...form, volume: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Satuan</label>
              <input
                type="text"
                required
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Harga Satuan (Rp)
              </label>
              <input
                type="number"
                min="0"
                required
                value={form.unitPrice}
                onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-600">Kalkulasi Jumlah Pagu:</span>
            <span className="text-sm font-bold font-mono tabular-nums text-[#166534]">
              {formatRupiah(computedTotal)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Pelaksana Kegiatan
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={form.executorName}
                onChange={(e) => setForm({ ...form, executorName: e.target.value })}
                placeholder="Nama pelaksana / Kaur"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Realisasi Awal (Opsional, Rp)
              </label>
              <input
                type="number"
                min="0"
                max={computedTotal}
                value={form.realizedAmount}
                onChange={(e) => setForm({ ...form, realizedAmount: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg min-h-10"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532d] disabled:opacity-60 min-h-10"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Entri Anggaran'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
