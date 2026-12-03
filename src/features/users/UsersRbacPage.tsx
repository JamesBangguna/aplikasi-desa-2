import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, RefreshCw, AlertCircle } from 'lucide-react';
import { useAuth } from '../auth/AuthContext.tsx';
import { UsersRbacResponse } from '../../types/smart-village.ts';
import { ROLE_DEFINITIONS } from '../../lib/rbac.ts';
import { useToast } from '../../components/ui/ToastProvider.tsx';
import { StatusText } from '../../components/ui/StatusText.tsx';

export function UsersRbacPage() {
  const { authFetch, refreshProfile } = useAuth();
  const { pushToast } = useToast();

  const [data, setData] = useState<UsersRbacResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch<UsersRbacResponse>('/api/users');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data pengguna RBAC.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleRoleChange = async (userId: string, roleCode: string, roleName: string) => {
    try {
      await authFetch(`/api/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ roleCode, positionTitle: roleName }),
      });
      pushToast({
        tone: 'success',
        title: 'Peran RBAC diperbarui',
        description: `Pengguna kini memiliki hak akses ${roleName}.`,
      });
      await loadUsers();
      await refreshProfile();
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Gagal mengubah peran',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan server.',
      });
    }
  };

  if (loading && !data) {
    return <div className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />;
  }

  if (error && !data) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <AlertCircle className="w-8 h-8 text-[#DC2626] mx-auto mb-3" />
        <p className="text-sm font-semibold">{error}</p>
        <button
          type="button"
          onClick={loadUsers}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#166534] rounded-lg"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Muat Ulang</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs text-slate-500">
          Keamanan Sisi Server · Prinsip Least Privilege & Pemisahan Kewenangan Desa
        </p>
        <h2 className="text-xl font-bold text-[#1E293B] mt-0.5">
          Manajemen Pengguna & Matriks 11 Peran RBAC
        </h2>
      </div>

      {/* Users Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#1E293B]">
            Pengguna Terdaftar ({data?.users.length ?? 0})
          </h3>
          <span className="text-xs text-slate-500">
            Validasi otorisasi aktif pada seluruh endpoint API
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Nama & Email</th>
                <th className="py-3 px-4">Jabatan / Posisi</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Peran RBAC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {data?.users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-[#1E293B]">{u.fullName}</p>
                    <p className="text-[11px] text-slate-500">{u.email}</p>
                  </td>
                  <td className="py-3 px-4 text-slate-700">{u.positionTitle}</td>
                  <td className="py-3 px-4">
                    <StatusText status={u.isActive ? 'ACTIVE' : 'Nonaktif'} />
                  </td>
                  <td className="py-3 px-4">
                    <select
                      aria-label={`Pilih peran untuk ${u.email}`}
                      value={u.roleCode}
                      onChange={(e) => {
                        const def = ROLE_DEFINITIONS.find((r) => r.code === e.target.value);
                        handleRoleChange(u.id, e.target.value, def?.name || e.target.value);
                      }}
                      className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white font-medium"
                    >
                      {ROLE_DEFINITIONS.map((r) => (
                        <option key={r.code} value={r.code}>
                          {r.name} ({r.code})
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 11 Roles Reference Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#166534]" />
          <h3 className="text-sm font-semibold text-[#1E293B]">
            Struktur Kewenangan 11 Peran Pemerintahan Desa
          </h3>
        </div>
        <div className="divide-y divide-slate-100">
          {ROLE_DEFINITIONS.map((role) => (
            <div key={role.code} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#1E293B]">
                  {role.name}{' '}
                  <span className="font-mono text-xs text-slate-400 font-normal">
                    · {role.code}
                  </span>
                </p>
                <p className="text-xs text-slate-600 mt-0.5">{role.description}</p>
              </div>
              <p className="text-[11px] font-mono text-slate-500 md:text-right shrink-0 max-w-md">
                {role.permissions.join(' · ')}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
