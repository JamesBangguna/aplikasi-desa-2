import { z } from 'zod';
import { ROLE_DEFINITIONS } from './rbac.ts';

const validRoleCodes = ROLE_DEFINITIONS.map((r) => r.code) as [string, ...string[]];

export const createBudgetEntrySchema = z.object({
  fiscalYear: z.number().int().min(2020).max(2035),
  accountCode: z.string().min(1, 'Kode rekening wajib dipilih'),
  fundingSourceCode: z.string().min(1, 'Sumber dana wajib dipilih'),
  versionType: z.enum(['AWAL', 'PERUBAHAN']).default('AWAL'),
  activityName: z.string().min(3, 'Nama kegiatan minimal 3 karakter').max(180),
  description: z.string().min(3, 'Uraian anggaran minimal 3 karakter').max(300),
  volume: z.number().positive('Volume harus lebih dari 0'),
  unit: z.string().min(1, 'Satuan wajib diisi').max(40),
  unitPrice: z.number().int().nonnegative('Harga satuan tidak boleh negatif'),
  realizedAmount: z.number().int().nonnegative().default(0),
  executorName: z.string().min(2, 'Pelaksana kegiatan wajib diisi').max(120),
});

export const createAssetSchema = z.object({
  inventoryCode: z.string().min(3).max(60).optional(),
  registerNumber: z.string().min(1, 'Nomor register wajib diisi').max(40),
  name: z.string().min(3, 'Nama barang minimal 3 karakter').max(180),
  categoryCode: z.string().min(1, 'Kategori aset wajib dipilih'),
  brandModel: z.string().max(100).optional(),
  serialNumber: z.string().max(100).optional(),
  quantity: z.number().int().positive().default(1),
  unit: z.string().min(1).max(40).default('Unit'),
  acquisitionYear: z.number().int().min(1980).max(2035),
  acquisitionPrice: z.number().int().nonnegative('Harga perolehan tidak boleh negatif'),
  fundingSource: z.string().min(2, 'Sumber dana wajib diisi').max(80),
  location: z.string().min(2, 'Lokasi aset wajib diisi').max(120),
  custodianName: z.string().min(2, 'Penanggung jawab wajib diisi').max(120),
  condition: z.enum([
    'Baik',
    'Rusak Ringan',
    'Rusak Berat',
    'Dalam Perbaikan',
    'Tidak Ditemukan',
    'Diusulkan Penghapusan',
  ]),
  ownershipStatus: z.string().min(2).max(80).default('Milik Desa'),
  usageStatus: z.string().min(2).max(80).default('Digunakan Operasional'),
  hasOwnershipDoc: z.boolean().default(true),
  notes: z.string().max(300).optional(),
});

export const createDocumentSchema = z.object({
  docNumber: z.string().min(3, 'Nomor dokumen wajib diisi').max(80),
  title: z.string().min(3, 'Nama dokumen minimal 3 karakter').max(220),
  categoryCode: z.string().min(1, 'Kategori dokumen wajib dipilih'),
  subcategory: z.string().min(2, 'Subkategori wajib diisi').max(120),
  fiscalYear: z.number().int().min(2020).max(2035),
  docDate: z.string().min(4, 'Tanggal dokumen wajib diisi'),
  activityCode: z.string().max(80).optional(),
  accountCode: z.string().max(60).optional(),
  fundingSource: z.string().max(60).optional(),
  transactionValue: z.number().int().nonnegative().optional(),
  executorName: z.string().max(120).optional(),
  status: z
    .enum([
      'Lengkap',
      'Belum Lengkap',
      'Perlu Verifikasi',
      'Perlu Perbaikan',
      'Final Terkunci',
    ])
    .default('Perlu Verifikasi'),
});

export const updateAuditRequestStatusSchema = z.object({
  status: z.enum([
    'Requested',
    'In Preparation',
    'Ready',
    'Submitted',
    'Reviewed',
    'Follow-up Required',
  ]),
  followUpNote: z.string().max(400).optional(),
});

export const updateUserRoleSchema = z.object({
  roleCode: z.enum(validRoleCodes),
  positionTitle: z.string().min(2).max(120).optional(),
  isActive: z.boolean().optional(),
});
