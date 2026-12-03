import React, { useCallback, useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Search,
  Plus,
  QrCode,
  RefreshCw,
  AlertCircle,
  Printer,
  FileCheck2,
  FileX2,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext.tsx';
import { AssetsResponse } from '../../types/smart-village.ts';
import { formatCompactRupiah, formatDateId, formatRupiah } from '../../lib/format.ts';
import { StatusText } from '../../components/ui/StatusText.tsx';
import { Modal } from '../../components/ui/Modal.tsx';
import { useToast } from '../../components/ui/ToastProvider.tsx';

export function AssetsDashboard() {
  const { authFetch, hasPerm } = useAuth();
  const { pushToast } = useToast();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [condition, setCondition] = useState('ALL');
  const [data, setData] = useState<AssetsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedAsset, setSelectedAsset] = useState<AssetsResponse['assets'][number] | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    registerNumber: '',
    name: '',
    categoryCode: 'PRL',
    brandModel: '',
    serialNumber: '',
    quantity: '1',
    unit: 'Unit',
    acquisitionYear: '2026',
    acquisitionPrice: '0',
    fundingSource: 'Dana Desa (DDS)',
    location: '',
    custodianName: '',
    condition: 'Baik',
    hasOwnershipDoc: true,
    notes: '',
  });

  const loadAssets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category !== 'ALL') params.set('category', category);
      if (condition !== 'ALL') params.set('condition', condition);
      const res = await authFetch<AssetsResponse>(`/api/assets?${params.toString()}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data aset desa.');
    } finally {
      setLoading(false);
    }
  }, [authFetch, search, category, condition]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAssets();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadAssets]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await authFetch('/api/assets', {
        method: 'POST',
        body: JSON.stringify({
          registerNumber: form.registerNumber,
          name: form.name,
          categoryCode: form.categoryCode,
          brandModel: form.brandModel || undefined,
          serialNumber: form.serialNumber || undefined,
          quantity: Number(form.quantity),
          unit: form.unit,
          acquisitionYear: Number(form.acquisitionYear),
          acquisitionPrice: Number(form.acquisitionPrice),
          fundingSource: form.fundingSource,
          location: form.location,
          custodianName: form.custodianName,
          condition: form.condition,
          hasOwnershipDoc: form.hasOwnershipDoc,
          notes: form.notes || undefined,
        }),
      });
      pushToast({
        tone: 'success',
        title: 'Aset desa ditambahkan',
        description: `Kode inventaris & QR Code otomatis dibuat untuk ${form.name}.`,
      });
      setCreateOpen(false);
      setForm({
        registerNumber: '',
        name: '',
        categoryCode: 'PRL',
        brandModel: '',
        serialNumber: '',
        quantity: '1',
        unit: 'Unit',
        acquisitionYear: '2026',
        acquisitionPrice: '0',
        fundingSource: 'Dana Desa (DDS)',
        location: '',
        custodianName: '',
        condition: 'Baik',
        hasOwnershipDoc: true,
        notes: '',
      });
      await loadAssets();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Gagal menyimpan aset',
        description: err instanceof Error ? err.message : 'Periksa data input aset.',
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
          onClick={loadAssets}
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
            Buku Inventaris Desa · Pelacakan Kondisi & Label QR Code Aset
          </p>
          <h2 className="text-xl font-bold text-[#1E293B] mt-0.5">
            Master Inventaris & Aset Desa
          </h2>
        </div>

        {hasPerm('assets:write') && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors whitespace-nowrap min-h-10"
          >
            <Plus className="w-4 h-4" />
            <span>Catat Aset Baru</span>
          </button>
        )}
      </div>

      {/* Summary KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Total Nilai Perolehan Aset</p>
          <p className="mt-2 text-xl font-bold font-mono tabular-nums text-[#166534]">
            {formatCompactRupiah(summary.totalValuation)}
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {summary.totalCount} Item Terdaftar
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Aset Kondisi Baik</p>
          <p className="mt-2 text-xl font-bold font-mono tabular-nums text-[#10B981]">
            {summary.baik} Item
          </p>
          <p className="mt-1 text-xs text-slate-600">Siap operasional pemerintahan</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Perlu Pemeliharaan / Rusak</p>
          <p className="mt-2 text-xl font-bold font-mono tabular-nums text-[#D97706]">
            {summary.rusakRingan + summary.perluTindakan} Item
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {summary.rusakRingan} rusak ringan · {summary.perluTindakan} berat/perbaikan
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Belum Ada Dokumen Kepemilikan</p>
          <p className="mt-2 text-xl font-bold font-mono tabular-nums text-[#DC2626]">
            {summary.missingDocs} Aset
          </p>
          <p className="mt-1 text-xs text-slate-600">Perlu unggah bukti kepemilikan ke DMS</p>
        </div>
      </section>

      {/* Filter Bar & Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter Kategori Aset"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg min-h-9"
            >
              <option value="ALL">Semua Kategori Aset</option>
              {(data?.categories || []).map((c) => (
                <option key={c.id} value={c.code}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter Kondisi Aset"
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg min-h-9"
            >
              <option value="ALL">Semua Kondisi</option>
              <option value="Baik">Baik</option>
              <option value="Rusak Ringan">Rusak Ringan</option>
              <option value="Rusak Berat">Rusak Berat</option>
              <option value="Dalam Perbaikan">Dalam Perbaikan</option>
              <option value="Tidak Ditemukan">Tidak Ditemukan</option>
            </select>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode inventaris, barang, lokasi..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#166534]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Kode Inventaris</th>
                <th className="py-3 px-4">Nama Barang & Spesifikasi</th>
                <th className="py-3 px-4">Lokasi & PJ</th>
                <th className="py-3 px-4 text-right">Tahun</th>
                <th className="py-3 px-4 text-right">Harga Perolehan</th>
                <th className="py-3 px-4">Kondisi</th>
                <th className="py-3 px-4">Bukti Milik</th>
                <th className="py-3 px-4 text-right">Label QR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {!data || data.assets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    Tidak ada aset inventaris yang cocok dengan kriteria pencarian.
                  </td>
                </tr>
              ) : (
                data.assets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono tabular-nums font-medium text-[#166534] whitespace-nowrap">
                      {asset.inventoryCode}
                    </td>
                    <td className="py-3 px-4 min-w-[240px]">
                      <p className="font-medium text-[#1E293B]">{asset.name}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {asset.categoryName} · {asset.brandModel || 'Standar'} · {asset.quantity} {asset.unit}
                      </p>
                    </td>
                    <td className="py-3 px-4 min-w-[180px]">
                      <p className="text-[#1E293B]">{asset.location}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{asset.custodianName}</p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {asset.acquisitionYear}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#1E293B] whitespace-nowrap">
                      {formatRupiah(asset.acquisitionPrice)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusText status={asset.condition} />
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {asset.hasOwnershipDoc ? (
                        <span className="inline-flex items-center gap-1 text-[#16A34A] font-medium">
                          <FileCheck2 className="w-3.5 h-3.5" />
                          <span>Ada</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#DC2626] font-medium">
                          <FileX2 className="w-3.5 h-3.5" />
                          <span>Belum</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedAsset(asset)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#166534] border border-slate-200 rounded-lg hover:bg-slate-50"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>Kartu & QR</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Asset Detail & Printable QR Code Modal */}
      <Modal
        open={Boolean(selectedAsset)}
        onClose={() => setSelectedAsset(null)}
        title="Kartu Inventaris Barang & Label QR Code"
        subtitle={selectedAsset?.inventoryCode}
        maxWidthClass="max-w-lg"
      >
        {selectedAsset && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row items-center gap-5 p-4 border border-slate-200 rounded-xl bg-[#F8FAFC]">
              <div className="bg-white p-3 rounded-lg border border-slate-200 shrink-0">
                <QRCodeSVG
                  value={JSON.stringify({
                    kode: selectedAsset.inventoryCode,
                    reg: selectedAsset.registerNumber,
                    nama: selectedAsset.name,
                    tahun: selectedAsset.acquisitionYear,
                    lokasi: selectedAsset.location,
                  })}
                  size={120}
                  fgColor="#166534"
                />
              </div>
              <div className="space-y-1.5 text-xs min-w-0">
                <p className="font-mono font-semibold text-[#166534]">{selectedAsset.inventoryCode}</p>
                <p className="text-sm font-bold text-[#1E293B]">{selectedAsset.name}</p>
                <p className="text-slate-600">
                  Register: <span className="font-mono">{selectedAsset.registerNumber}</span>
                </p>
                <p className="text-slate-600">Lokasi: {selectedAsset.location}</p>
                <StatusText status={selectedAsset.condition} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 border border-slate-200 rounded-lg">
                <p className="text-slate-500">Harga Perolehan</p>
                <p className="font-mono font-semibold text-[#1E293B] mt-0.5">
                  {formatRupiah(selectedAsset.acquisitionPrice)}
                </p>
              </div>
              <div className="p-3 border border-slate-200 rounded-lg">
                <p className="text-slate-500">Sumber Dana</p>
                <p className="font-medium text-[#1E293B] mt-0.5">{selectedAsset.fundingSource}</p>
              </div>
              <div className="p-3 border border-slate-200 rounded-lg">
                <p className="text-slate-500">Penanggung Jawab</p>
                <p className="font-medium text-[#1E293B] mt-0.5">{selectedAsset.custodianName}</p>
              </div>
              <div className="p-3 border border-slate-200 rounded-lg">
                <p className="text-slate-500">Pemeriksaan Fisik Terakhir</p>
                <p className="font-mono text-[#1E293B] mt-0.5">
                  {formatDateId(selectedAsset.lastInspectedAt)}
                </p>
              </div>
            </div>

            {selectedAsset.notes && (
              <div className="p-3 border border-slate-200 rounded-lg text-xs text-slate-600">
                <strong className="text-[#1E293B]">Catatan Pemeriksaan:</strong> {selectedAsset.notes}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#166534] border border-[#166534] rounded-lg hover:bg-emerald-50 min-h-10"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak Label QR</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedAsset(null)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#166534] rounded-lg min-h-10"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Create Asset Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Registrasi Aset Inventaris Desa"
        subtitle="Kode inventaris & QR Code akan dihasilkan otomatis"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kategori Aset
              </label>
              <select
                value={form.categoryCode}
                onChange={(e) => setForm({ ...form, categoryCode: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                required
              >
                {(data?.categories || []).map((c) => (
                  <option key={c.id} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nomor Register
              </label>
              <input
                type="text"
                required
                value={form.registerNumber}
                onChange={(e) => setForm({ ...form, registerNumber: e.target.value })}
                placeholder="Contoh: REG-009/PRL/2026"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Nama Barang / Aset</label>
            <input
              type="text"
              required
              minLength={3}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Contoh: Printer Laser Pelayanan Administrasi"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Jumlah</label>
              <input
                type="number"
                min="1"
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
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
              <label className="block text-xs font-medium text-slate-700 mb-1">Tahun</label>
              <input
                type="number"
                min="1980"
                max="2035"
                required
                value={form.acquisitionYear}
                onChange={(e) => setForm({ ...form, acquisitionYear: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Kondisi</label>
              <select
                value={form.condition}
                onChange={(e) => setForm({ ...form, condition: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              >
                <option value="Baik">Baik</option>
                <option value="Rusak Ringan">Rusak Ringan</option>
                <option value="Rusak Berat">Rusak Berat</option>
                <option value="Dalam Perbaikan">Dalam Perbaikan</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Harga Perolehan (Rp)
              </label>
              <input
                type="number"
                min="0"
                required
                value={form.acquisitionPrice}
                onChange={(e) => setForm({ ...form, acquisitionPrice: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Sumber Dana</label>
              <input
                type="text"
                required
                value={form.fundingSource}
                onChange={(e) => setForm({ ...form, fundingSource: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Lokasi Aset</label>
              <input
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Contoh: Ruang Pelayanan Balai Desa"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Penanggung Jawab
              </label>
              <input
                type="text"
                required
                value={form.custodianName}
                onChange={(e) => setForm({ ...form, custodianName: e.target.value })}
                placeholder="Contoh: Kaur Tata Usaha & Umum"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.hasOwnershipDoc}
              onChange={(e) => setForm({ ...form, hasOwnershipDoc: e.target.checked })}
              className="rounded border-slate-300 text-[#166534]"
            />
            <span>Dokumen bukti kepemilikan / faktur sudah diarsipkan di DMS</span>
          </label>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg min-h-10"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532d] disabled:opacity-60 min-h-10"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Aset'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
