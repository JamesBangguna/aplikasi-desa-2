import { CheckCircle2, AlertTriangle, Clock, Lock, XCircle } from 'lucide-react';

export function StatusText({ status }: { status: string }) {
  const s = status.trim();

  if (s === 'Final Terkunci') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#166534] whitespace-nowrap">
        <Lock className="w-3.5 h-3.5 shrink-0" />
        <span>{s}</span>
      </span>
    );
  }

  if (
    s === 'Lengkap' ||
    s === 'Baik' ||
    s === 'DISETUJUI' ||
    s === 'Reviewed' ||
    s === 'Submitted' ||
    s === 'Ready' ||
    s === 'ACTIVE'
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16A34A] whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{s}</span>
      </span>
    );
  }

  if (
    s === 'Rusak Ringan' ||
    s === 'Perlu Verifikasi' ||
    s === 'Dalam Perbaikan' ||
    s === 'In Preparation' ||
    s === 'Requested' ||
    s === 'DRAFT' ||
    s === 'Persiapan' ||
    s === 'Berjalan'
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D97706] whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>{s}</span>
      </span>
    );
  }

  if (
    s === 'Rusak Berat' ||
    s === 'Tidak Ditemukan' ||
    s === 'Belum Lengkap' ||
    s === 'Perlu Perbaikan' ||
    s === 'Follow-up Required'
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DC2626] whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>{s}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
      <XCircle className="w-3.5 h-3.5 shrink-0" />
      <span>{s}</span>
    </span>
  );
}
