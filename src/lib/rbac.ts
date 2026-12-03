export type RoleCode =
  | 'SUPER_ADMIN'
  | 'KEPALA_DESA'
  | 'SEKRETARIS_DESA'
  | 'KAUR_KEUANGAN'
  | 'KAUR_PERENCANAAN'
  | 'KAUR_TATA_USAHA'
  | 'PETUGAS_KESEHATAN'
  | 'PENGELOLA_EKONOMI'
  | 'OPERATOR_DESA'
  | 'MASYARAKAT'
  | 'AUDITOR';

export type PermissionCode =
  | 'dashboard:view'
  | 'finance:view'
  | 'finance:write'
  | 'finance:approve'
  | 'assets:view'
  | 'assets:write'
  | 'documents:view'
  | 'documents:write'
  | 'audit:view'
  | 'audit:manage'
  | 'users:manage'
  | 'public_services:request';

export interface RoleDefinition {
  code: RoleCode;
  name: string;
  description: string;
  level: number;
  permissions: PermissionCode[];
}

export const ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    code: 'SUPER_ADMIN',
    name: 'Super Admin',
    description: 'Mengelola seluruh aplikasi, pengguna, peran RBAC, dan konfigurasi sistem.',
    level: 1,
    permissions: [
      'dashboard:view',
      'finance:view',
      'finance:write',
      'finance:approve',
      'assets:view',
      'assets:write',
      'documents:view',
      'documents:write',
      'audit:view',
      'audit:manage',
      'users:manage',
      'public_services:request',
    ],
  },
  {
    code: 'KEPALA_DESA',
    name: 'Kepala Desa',
    description: 'Melihat seluruh dashboard eksekutif, menyetujui dokumen & anggaran, serta memantau APBDes dan aset.',
    level: 2,
    permissions: [
      'dashboard:view',
      'finance:view',
      'finance:approve',
      'assets:view',
      'documents:view',
      'audit:view',
      'audit:manage',
    ],
  },
  {
    code: 'SEKRETARIS_DESA',
    name: 'Sekretaris Desa',
    description: 'Mengelola administrasi desa, arsip pemerintahan, dan verifikasi kelengkapan dokumen.',
    level: 3,
    permissions: [
      'dashboard:view',
      'finance:view',
      'assets:view',
      'documents:view',
      'documents:write',
      'audit:view',
      'audit:manage',
    ],
  },
  {
    code: 'KAUR_KEUANGAN',
    name: 'Kaur Keuangan',
    description: 'Mengelola data APBDes, transaksi, realisasi anggaran, dan dokumen pertanggungjawaban keuangan.',
    level: 4,
    permissions: [
      'dashboard:view',
      'finance:view',
      'finance:write',
      'documents:view',
      'documents:write',
      'audit:view',
    ],
  },
  {
    code: 'KAUR_PERENCANAAN',
    name: 'Kaur Perencanaan',
    description: 'Mengelola RPJMDes, RKPDes, perencanaan kegiatan pembangunan, RAB, dan dokumen perencanaan.',
    level: 4,
    permissions: [
      'dashboard:view',
      'finance:view',
      'finance:write',
      'documents:view',
      'documents:write',
      'audit:view',
    ],
  },
  {
    code: 'KAUR_TATA_USAHA',
    name: 'Kaur Tata Usaha & Umum',
    description: 'Mengelola inventaris aset desa, persuratan dinas, dan arsip kelembagaan.',
    level: 4,
    permissions: [
      'dashboard:view',
      'assets:view',
      'assets:write',
      'documents:view',
      'documents:write',
      'audit:view',
    ],
  },
  {
    code: 'PETUGAS_KESEHATAN',
    name: 'Petugas Kesehatan',
    description: 'Mengelola data Posyandu, balita, ibu hamil, dan laporan kesehatan desa.',
    level: 5,
    permissions: ['dashboard:view', 'documents:view'],
  },
  {
    code: 'PENGELOLA_EKONOMI',
    name: 'Pengelola Ekonomi',
    description: 'Mengelola direktori UMKM, kelompok tani, komoditas pertanian, dan wisata desa.',
    level: 5,
    permissions: ['dashboard:view', 'documents:view'],
  },
  {
    code: 'OPERATOR_DESA',
    name: 'Operator Desa',
    description: 'Mengelola data operasional harian dan pelayanan administrasi warga sesuai penugasan.',
    level: 6,
    permissions: [
      'dashboard:view',
      'assets:view',
      'documents:view',
      'documents:write',
    ],
  },
  {
    code: 'AUDITOR',
    name: 'Auditor / Pemeriksa (BPK / APIP)',
    description: 'Akses baca terbatas sesuai penugasan pemeriksaan. Tidak dapat mengubah data sumber atau audit log.',
    level: 7,
    permissions: [
      'dashboard:view',
      'finance:view',
      'assets:view',
      'documents:view',
      'audit:view',
    ],
  },
  {
    code: 'MASYARAKAT',
    name: 'Masyarakat',
    description: 'Melihat transparansi informasi publik desa dan mengakses layanan administrasi mandiri.',
    level: 10,
    permissions: ['dashboard:view', 'finance:view', 'public_services:request'],
  },
];

export const ROLE_MAP: Record<string, RoleDefinition> = Object.fromEntries(
  ROLE_DEFINITIONS.map((r) => [r.code, r])
);

export function hasPermission(roleCode: string, permission: PermissionCode): boolean {
  const def = ROLE_MAP[roleCode];
  if (!def) return false;
  return def.permissions.includes(permission);
}

export function isReadOnlyRole(roleCode: string): boolean {
  return roleCode === 'AUDITOR' || roleCode === 'MASYARAKAT';
}

export const OWNER_EMAIL = 'JBANGGUNA@gmail.com';
