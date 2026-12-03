import React, { useCallback, useEffect, useState } from 'react';
import {
  FileText,
  CheckSquare,
  ClipboardList,
  History,
  Plus,
  Search,
  Lock,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext.tsx';
import { AuditCenterResponse } from '../../types/smart-village.ts';
import { formatDateId, formatRupiah } from '../../lib/format.ts';
import { StatusText } from '../../components/ui/StatusText.tsx';
import { Modal } from '../../components/ui/Modal.tsx';
import { useToast } from '../../components/ui/ToastProvider.tsx';

type AuditTab = 'documents' | 'checklist' | 'requests' | 'logs';

export function AuditCenterDashboard() {
  const { authFetch, hasPerm } = useAuth();
  const { pushToast } = useToast();

  const [tab, setTab] = useState<AuditTab>('documents');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [data, setData] = useState<AuditCenterResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    docNumber: '',
    title: '',
    categoryCode: 'KEUANGAN',
    subcategory: 'Laporan Pertanggungjawaban',
    fiscalYear: '2026',
    docDate: new Date().toISOString().slice(0, 10),
    accountCode: '5.2',
    fundingSource: 'DDS',
    transactionValue: '',
    executorName: '',
    status: 'Perlu Verifikasi',
  });

  const loadCenter = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category !== 'ALL') params.set('category', category);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      const res = await authFetch<AuditCenterResponse>(
        `/api/documents/audit-center?${params.toString()}`
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat pusat dokumen & audit.');
    } finally {
      setLoading(false);
    }
  }, [authFetch, search, category, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCenter();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadCenter]);

  const handleRegisterDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await authFetch('/api/documents/register', {
        method: 'POST',
        body: JSON.stringify({
          docNumber: form.docNumber,
          title: form.title,
          categoryCode: form.categoryCode,
          subcategory: form.subcategory,
          fiscalYear: Number(form.fiscalYear),
          docDate: form.docDate,
          accountCode: form.accountCode || undefined,
          fundingSource: form.fundingSource || undefined,
          transactionValue: form.transactionValue ? Number(form.transactionValue) : undefined,
          executorName: form.executorName || undefined,
          status: form.status,
        }),
      });
      pushToast({
        tone: 'success',
        title: 'Dokumen terdaftar di DMS',
        description: `Checksum SHA-256 & jejak audit telah dicatat untuk ${form.docNumber}.`,
      });
      setModalOpen(false);
      setForm({
        docNumber: '',
        title: '',
        categoryCode: 'KEUANGAN',
        subcategory: 'Laporan Pertanggungjawaban',
        fiscalYear: '2026',
        docDate: new Date().toISOString().slice(0, 10),
        accountCode: '5.2',
        fundingSource: 'DDS',
        transactionValue: '',
        executorName: '',
        status: 'Perlu Verifikasi',
      });
      await loadCenter();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Gagal mendaftarkan dokumen',
        description: err instanceof Error ? err.message : 'Periksa kembali metadata dokumen.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateAuditStatus = async (requestId: string, nextStatus: string) => {
    try {
      await authFetch(`/api/audit-requests/${requestId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      pushToast({
        tone: 'success',
        title: 'Status permintaan audit diperbarui',
        description: `Perubahan status ke "${nextStatus}" tercatat pada audit log permanen.`,
      });
      await loadCenter();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Akses ditolak / gagal',
        description: err instanceof Error ? err.message : 'Tidak dapat memperbarui status.',
      });
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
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
          onClick={loadCenter}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#166534] rounded-lg"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Muat Ulang</span>
        </button>
      </div>
    );
  }

  const summary = data!.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">
            Document Management System (DMS) · Kesiapan Pemeriksaan BPK / APIP / Inspektorat
          </p>
          <h2 className="text-xl font-bold text-[#1E293B] mt-0.5">
            Pusat Dokumen & Kesiapan Audit Desa
          </h2>
        </div>

        {hasPerm('documents:write') && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors whitespace-nowrap min-h-10"
          >
            <Plus className="w-4 h-4" />
            <span>Registrasi Dokumen DMS</span>
          </button>
        )}
      </div>

      {/* Audit Readiness KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Kelengkapan Dokumen</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#166534]">
            {summary.completenessPct}%
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {summary.completeDocs} / {summary.totalDocs} Arsip Lengkap
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Menunggu Verifikasi</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#D97706]">
            {summary.pendingVerify}
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {summary.needsFix} perlu perbaikan / kurang
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Transaksi Tanpa Bukti</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#DC2626]">
            {summary.txWithoutEvidenceCount}
          </p>
          <p className="mt-1 text-xs text-slate-600">Entri realisasi APBDes</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Aset Tanpa Dokumen Milik</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#DC2626]">
            {summary.assetsWithoutDocCount}
          </p>
          <p className="mt-1 text-xs text-slate-600">Sertifikat / BPKB belum diunggah</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Permintaan Pemeriksa Aktif</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#1E293B]">
            {summary.openAuditRequests}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Checklist: {summary.checklistComplete}/{summary.checklistTotal} lengkap
          </p>
        </div>
      </section>

      {/* Main Tab Navigation */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            <button
              type="button"
              onClick={() => setTab('documents')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                tab === 'documents' ? 'bg-white text-[#1E293B] shadow-sm' : 'text-slate-600'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Arsip Dokumen ({data?.documents.length ?? 0})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('checklist')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                tab === 'checklist' ? 'bg-white text-[#1E293B] shadow-sm' : 'text-slate-600'
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>Checklist Kegiatan ({data?.checklist.length ?? 0})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('requests')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                tab === 'requests' ? 'bg-white text-[#1E293B] shadow-sm' : 'text-slate-600'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Permintaan BPK/APIP ({data?.auditRequests.length ?? 0})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('logs')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                tab === 'logs' ? 'bg-white text-[#1E293B] shadow-sm' : 'text-slate-600'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Audit Log Permanen</span>
            </button>
          </div>
        </div>

        {/* Tab 1: DMS Documents */}
        {tab === 'documents' && (
          <div>
            <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#F8FAFC]">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Filter Kategori Dokumen"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg min-h-9"
                >
                  <option value="ALL">Semua Kategori Arsip</option>
                  {(data?.categories || []).map((c) => (
                    <option key={c.id} value={c.code}>
                      {c.folderSlug} — {c.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter Status Dokumen"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg min-h-9"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="Final Terkunci">Final Terkunci</option>
                  <option value="Lengkap">Lengkap</option>
                  <option value="Perlu Verifikasi">Perlu Verifikasi</option>
                  <option value="Perlu Perbaikan">Perlu Perbaikan</option>
                  <option value="Belum Lengkap">Belum Lengkap</option>
                </select>
              </div>
              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nomor dokumen, judul, kode rekening..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#166534]"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-4">Nomor & Versi</th>
                    <th className="py-3 px-4">Nama Dokumen & Keterkaitan</th>
                    <th className="py-3 px-4">Folder Audit</th>
                    <th className="py-3 px-4 text-right">Nilai Transaksi</th>
                    <th className="py-3 px-4">Checksum SHA-256</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {data?.documents.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-500">
                        Tidak ada dokumen arsip yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    data?.documents.map((doc) => (
                      <tr key={doc.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 font-mono font-medium text-[#166534]">
                            {doc.isLocked && <Lock className="w-3 h-3 shrink-0" />}
                            <span>{doc.docNumber}</span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 font-mono">
                            v{doc.version} · TA {doc.fiscalYear}
                          </p>
                        </td>
                        <td className="py-3 px-4 min-w-[260px]">
                          <p className="font-medium text-[#1E293B]">{doc.title}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {doc.subcategory} · {formatDateId(doc.docDate)} ·{' '}
                            {doc.accountCode ? `Rek ${doc.accountCode}` : 'Umum'} ·{' '}
                            {doc.uploadedBy}
                          </p>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                          /{doc.folderSlug}/
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                          {doc.transactionValue ? formatRupiah(doc.transactionValue) : '-'}
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                          {doc.checksumSha256.slice(0, 14)}...
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <StatusText status={doc.status} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 2: Document Completeness Checklist */}
        {tab === 'checklist' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Kegiatan Pemerintahan / Pembangunan</th>
                  <th className="py-3 px-4">Dokumen Wajib Pemeriksaan</th>
                  <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-4">Tahun</th>
                  <th className="py-3 px-4">Status Kelengkapan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {data?.checklist.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-medium text-[#1E293B]">{item.activityName}</td>
                    <td className="py-3 px-4 text-slate-700">{item.requiredDocName}</td>
                    <td className="py-3 px-4 font-mono text-slate-600">{item.categoryCode}</td>
                    <td className="py-3 px-4 font-mono tabular-nums">{item.fiscalYear}</td>
                    <td className="py-3 px-4">
                      <StatusText status={item.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Audit Requests Management */}
        {tab === 'requests' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Nomor & Pemeriksa</th>
                  <th className="py-3 px-4">Permintaan Dokumen & Catatan</th>
                  <th className="py-3 px-4">Penanggung Jawab</th>
                  <th className="py-3 px-4">Batas Waktu</th>
                  <th className="py-3 px-4">Status Pemenuhan</th>
                  {hasPerm('audit:manage') && <th className="py-3 px-4 text-right">Ubah Status</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {data?.auditRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="font-mono font-medium text-[#166534]">{req.requestNumber}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{req.auditorInstitution}</p>
                    </td>
                    <td className="py-3 px-4 min-w-[260px]">
                      <p className="font-medium text-[#1E293B]">{req.title}</p>
                      {req.followUpNote && (
                        <p className="text-[11px] text-slate-500 mt-0.5">{req.followUpNote}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-700">
                      {req.assigneeName}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-mono tabular-nums text-slate-600">
                      {formatDateId(req.dueDate)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusText status={req.status} />
                    </td>
                    {hasPerm('audit:manage') && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <select
                          aria-label={`Ubah status ${req.requestNumber}`}
                          value={req.status}
                          onChange={(e) => handleUpdateAuditStatus(req.id, e.target.value)}
                          className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                        >
                          <option value="Requested">Requested</option>
                          <option value="In Preparation">In Preparation</option>
                          <option value="Ready">Ready</option>
                          <option value="Submitted">Submitted</option>
                          <option value="Reviewed">Reviewed</option>
                          <option value="Follow-up Required">Follow-up Required</option>
                        </select>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 4: Immutable Audit Logs */}
        {tab === 'logs' && (
          <div>
            <div className="px-5 py-3 bg-[#F8FAFC] border-b border-slate-200 text-xs text-slate-600 flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-[#166534]" />
              <span>
                Jejak audit bersifat append-only dan tidak dapat diubah atau dihapus oleh pengguna maupun auditor.
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-4">Waktu Aktivitas</th>
                    <th className="py-3 px-4">Pengguna & Peran</th>
                    <th className="py-3 px-4">Aksi</th>
                    <th className="py-3 px-4">Entitas</th>
                    <th className="py-3 px-4">Detail Perubahan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {data?.auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#1E293B]">{log.actorEmail}</p>
                        <p className="text-[11px] font-mono text-slate-500">{log.actorRole}</p>
                      </td>
                      <td className="py-3 px-4 font-mono font-medium text-[#166534] whitespace-nowrap">
                        {log.action}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                        {log.entityType}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500 max-w-xs truncate">
                        {log.afterValue || log.beforeValue || log.entityId}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Register DMS Document Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Registrasi Arsip Dokumen Pemerintahan (DMS)"
        subtitle="Sistem menghasilkan checksum SHA-256 otomatis untuk integritas arsip"
      >
        <form onSubmit={handleRegisterDoc} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nomor Dokumen
              </label>
              <input
                type="text"
                required
                value={form.docNumber}
                onChange={(e) => setForm({ ...form, docNumber: e.target.value })}
                placeholder="Contoh: DOC-2026-KEU-010"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kategori Audit
              </label>
              <select
                value={form.categoryCode}
                onChange={(e) => setForm({ ...form, categoryCode: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                required
              >
                {(data?.categories || []).map((c) => (
                  <option key={c.id} value={c.code}>
                    {c.folderSlug} — {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama / Judul Dokumen
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Contoh: Kuitansi & BAST Pengadaan Pompa Irigasi Dusun IV"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Subkategori</label>
              <input
                type="text"
                required
                value={form.subcategory}
                onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tahun Anggaran
              </label>
              <input
                type="number"
                required
                value={form.fiscalYear}
                onChange={(e) => setForm({ ...form, fiscalYear: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tanggal Dokumen
              </label>
              <input
                type="date"
                required
                value={form.docDate}
                onChange={(e) => setForm({ ...form, docDate: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kode Rekening
              </label>
              <input
                type="text"
                value={form.accountCode}
                onChange={(e) => setForm({ ...form, accountCode: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nilai Transaksi (Rp)
              </label>
              <input
                type="number"
                min="0"
                value={form.transactionValue}
                onChange={(e) => setForm({ ...form, transactionValue: e.target.value })}
                placeholder="Opsional"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              >
                <option value="Perlu Verifikasi">Perlu Verifikasi</option>
                <option value="Lengkap">Lengkap</option>
                <option value="Final Terkunci">Final Terkunci</option>
                <option value="Perlu Perbaikan">Perlu Perbaikan</option>
              </select>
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
              {submitting ? 'Menyimpan...' : 'Simpan ke Arsip DMS'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
