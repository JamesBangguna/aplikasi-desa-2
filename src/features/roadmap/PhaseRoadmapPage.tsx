import { CheckCircle2, Clock } from 'lucide-react';

const PHASES = [
  {
    phase: 'PHASE 1 — FOUNDATION',
    status: 'Selesai & Aktif',
    done: true,
    items: [
      'Arsitektur modular full-stack + PostgreSQL (Cloud SQL) & Drizzle ORM',
      'Sistem autentikasi Google Sign-In & 11 Peran RBAC tervalidasi di server',
      'Layout dashboard responsif, sidebar, breadcrumb, tabel & grafik Recharts',
      'Dashboard Kepala Desa, APBDes Awal, Inventaris Aset QR, dan Pusat Dokumen & Audit [DEMO]',
    ],
  },
  {
    phase: 'PHASE 2 — PELAYANAN ADMINISTRASI DESA',
    status: 'Menunggu Konfirmasi Lanjut',
    done: false,
    items: [
      'Registrasi & profil penduduk terhubung data kartu keluarga',
      'Pengajuan surat mandiri (Domisili, Usaha, SKTM, Pengantar KTP/KK, Kelahiran, Kematian, Nikah)',
      'Alur verifikasi operator, persetujuan pejabat, nomor surat otomatis, PDF + QR Code verifikasi',
    ],
  },
  {
    phase: 'PHASE 3 — EKONOMI LOKAL & KESEHATAN POSYANDU',
    status: 'Terjadwal',
    done: false,
    items: [
      'Direktori UMKM desa, katalog produk, kontak WhatsApp & peta lokasi',
      'Pertanian & peternakan: kelompok tani, kalender tanam, panen, distribusi pupuk/bibit',
      'Pariwisata desa & Pemantauan Posyandu (balita, ibu hamil, imunisasi, risiko stunting)',
    ],
  },
  {
    phase: 'PHASE 4–7 — PENGEMBANGAN LANJUTAN APBDES, ASET, DMS & AUDIT ZIP PACKAGE',
    status: 'Terjadwal',
    done: false,
    items: [
      'Input realisasi pendapatan/belanja dengan unggah bukti transaksi & koreksi berjejak audit',
      'Mutasi, pemeliharaan, dan stock opname fisik inventaris desa',
      'Export ExcelJS, PDFKit ber-kop resmi desa, dan generator paket ZIP Audit BPK/APIP',
    ],
  },
];

export function PhaseRoadmapPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-slate-500">
          Implementasi Bertahap Sesuai Spesifikasi Master Prompt SMART VILLAGE
        </p>
        <h2 className="text-xl font-bold text-[#1E293B] mt-0.5">
          Status Pembangunan Modul (Phase 1 – Phase 8)
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {PHASES.map((p) => (
          <div key={p.phase} className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-[#1E293B]">{p.phase}</h3>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  p.done ? 'text-[#16A34A]' : 'text-[#D97706]'
                }`}
              >
                {p.done ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Clock className="w-4 h-4" />
                )}
                <span>{p.status}</span>
              </span>
            </div>
            <ul className="mt-4 space-y-2 text-xs text-slate-600 list-disc pl-5">
              {p.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
