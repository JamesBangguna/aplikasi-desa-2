import crypto from 'crypto';
import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  assetCategories,
  auditLogs,
  auditRequests,
  budgetAccounts,
  budgetEntries,
  budgetMonthlyTrends,
  documentCategories,
  documentChecklistItems,
  documents,
  fiscalYears,
  fundingSources,
  notifications,
  permissions,
  rolePermissions,
  roles,
  villageAgendas,
  villageAssets,
  villageProfiles,
} from './schema.ts';
import { ROLE_DEFINITIONS } from '../lib/rbac.ts';

let seedPromise: Promise<void> | null = null;

function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runIdempotentSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runIdempotentSeed(): Promise<void> {
  // Check if roles and village profile already exist
  const [{ existingProfiles }] = await db
    .select({ existingProfiles: count() })
    .from(villageProfiles);
  const [{ existingRoles }] = await db
    .select({ existingRoles: count() })
    .from(roles);

  if (Number(existingProfiles) > 0 && Number(existingRoles) > 0) {
    return;
  }

  await db.transaction(async (tx) => {
    // 1. Seed Roles & Permissions
    if (Number(existingRoles) === 0) {
      const insertedRoles = await tx
        .insert(roles)
        .values(
          ROLE_DEFINITIONS.map((r) => ({
            code: r.code,
            name: r.name,
            description: r.description,
            level: r.level,
          }))
        )
        .onConflictDoNothing()
        .returning();

      const uniquePermissions = Array.from(
        new Set(ROLE_DEFINITIONS.flatMap((r) => r.permissions))
      );

      const insertedPerms = await tx
        .insert(permissions)
        .values(
          uniquePermissions.map((code) => {
            const [module, action] = code.split(':');
            return {
              code,
              module,
              action,
              description: `Izin ${action} pada modul ${module}`,
            };
          })
        )
        .onConflictDoNothing()
        .returning();

      const roleByCode = new Map(insertedRoles.map((r) => [r.code, r.id]));
      const permByCode = new Map(insertedPerms.map((p) => [p.code, p.id]));

      const rpRows: { roleId: string; permissionId: string }[] = [];
      for (const rDef of ROLE_DEFINITIONS) {
        const roleId = roleByCode.get(rDef.code);
        if (!roleId) continue;
        for (const pCode of rDef.permissions) {
          const permId = permByCode.get(pCode);
          if (permId) rpRows.push({ roleId, permissionId: permId });
        }
      }
      if (rpRows.length > 0) {
        await tx.insert(rolePermissions).values(rpRows);
      }
    }

    if (Number(existingProfiles) > 0) return;

    // 2. Seed Village Profile [DEMO]
    await tx.insert(villageProfiles).values({
      code: '3201052004',
      name: 'Desa Sukamakmur [DEMO]',
      district: 'Kec. Ciampea',
      regency: 'Kab. Bogor',
      province: 'Jawa Barat',
      headOfVillage: 'H. Ahmad Suryana, S.Sos [DEMO]',
      secretary: 'Rina Kurniawati, S.AP [DEMO]',
      populationCount: 4820,
      familyCount: 1342,
      umkmCount: 86,
      farmerCount: 412,
      tourismCount: 5,
      toddlerCount: 318,
      posyanduCount: 8,
      serviceRequestsMonth: 142,
      isDemo: true,
    });

    // 3. Seed Agendas & Notifications [DEMO]
    await tx.insert(villageAgendas).values([
      {
        title: '[DEMO] Musyawarah Desa Penetapan RKPDes TA 2027',
        category: 'Perencanaan',
        eventDate: '2026-12-10',
        location: 'Balai Desa Sukamakmur',
        picName: 'Kaur Perencanaan',
        status: 'Terjadwal',
        isDemo: true,
      },
      {
        title: '[DEMO] Pemeriksaan Fisik Aset & Stock Opname Semester II',
        category: 'Inventaris',
        eventDate: '2026-12-14',
        location: 'Seluruh Dusun I - IV',
        picName: 'Kaur Tata Usaha & Umum',
        status: 'Berjalan',
        isDemo: true,
      },
      {
        title: '[DEMO] Pra-Evaluasi Dokumen SPJ oleh Tim APIP Inspektorat',
        category: 'Audit',
        eventDate: '2026-12-18',
        location: 'Ruang Sekretariat Desa',
        picName: 'Sekretaris Desa',
        status: 'Persiapan',
        isDemo: true,
      },
      {
        title: '[DEMO] Posyandu Melati & Penimbangan Balita Terpadu',
        category: 'Kesehatan',
        eventDate: '2026-12-20',
        location: 'Posyandu RW 03',
        picName: 'Petugas Kesehatan Desa',
        status: 'Terjadwal',
        isDemo: true,
      },
    ]);

    await tx.insert(notifications).values([
      {
        targetRole: 'ALL',
        title: '[DEMO] Permintaan Dokumen BPKP/APIP TA 2026',
        message: 'Terdapat 2 permintaan dokumen pemeriksaan dengan tenggat 15 Desember 2026 yang memerlukan kelengkapan kuitansi.',
        category: 'Audit',
        severity: 'warning',
        isDemo: true,
      },
      {
        targetRole: 'KAUR_KEUANGAN',
        title: '[DEMO] Realisasi Dana Desa Tahap II Mencapai 78,4%',
        message: 'Verifikasi bukti transfer dan BAST pekerjaan drainase Dusun II menunggu persetujuan Kepala Desa.',
        category: 'Keuangan',
        severity: 'info',
        isDemo: true,
      },
      {
        targetRole: 'KAUR_TATA_USAHA',
        title: '[DEMO] 2 Aset Desa Belum Memiliki Dokumen Kepemilikan Digital',
        message: 'Segera unggah sertifikat tanah kas desa dan BPKB kendaraan operasional ke DMS.',
        category: 'Inventaris',
        severity: 'warning',
        isDemo: true,
      },
    ]);

    // 4. Seed Fiscal Years & Funding Sources
    const [fy2025, fy2026] = await tx
      .insert(fiscalYears)
      .values([
        { year: 2025, status: 'CLOSED', isCurrent: false },
        { year: 2026, status: 'ACTIVE', isCurrent: true },
      ])
      .returning();

    const insertedSources = await tx
      .insert(fundingSources)
      .values([
        { code: 'DDS', name: 'Dana Desa (APBN)', description: 'Transfer Pemerintah Pusat' },
        { code: 'ADD', name: 'Alokasi Dana Desa', description: 'Bagian Dana Perimbangan Kabupaten' },
        { code: 'PAD', name: 'Pendapatan Asli Desa', description: 'Hasil usaha & aset desa' },
        { code: 'PBH', name: 'Bagi Hasil Pajak & Retribusi', description: 'Bagi hasil pajak daerah' },
        { code: 'PBP', name: 'Bantuan Keuangan Provinsi/Kabupaten', description: 'Bantuan khusus infrastruktur' },
      ])
      .returning();

    const srcMap = new Map(insertedSources.map((s) => [s.code, s.id]));

    // 5. Seed Hierarchical Budget Accounts
    const insertedAccounts = await tx
      .insert(budgetAccounts)
      .values([
        { code: '4.1', name: 'Pendapatan Asli Desa', accountType: 'PENDAPATAN', level: 1, parentCode: '4' },
        { code: '4.2', name: 'Pendapatan Transfer', accountType: 'PENDAPATAN', level: 1, parentCode: '4' },
        { code: '4.3', name: 'Pendapatan Lain-lain', accountType: 'PENDAPATAN', level: 1, parentCode: '4' },
        { code: '5.1', name: 'Bidang Penyelenggaraan Pemerintahan Desa', accountType: 'BELANJA', level: 1, parentCode: '5' },
        { code: '5.2', name: 'Bidang Pelaksanaan Pembangunan Desa', accountType: 'BELANJA', level: 1, parentCode: '5' },
        { code: '5.3', name: 'Bidang Pembinaan Kemasyarakatan', accountType: 'BELANJA', level: 1, parentCode: '5' },
        { code: '5.4', name: 'Bidang Pemberdayaan Masyarakat', accountType: 'BELANJA', level: 1, parentCode: '5' },
        { code: '5.5', name: 'Bidang Penanggulangan Bencana, Keadaan Darurat & Mendesak', accountType: 'BELANJA', level: 1, parentCode: '5' },
        { code: '6.1', name: 'Penerimaan Pembiayaan (SiLPA)', accountType: 'PEMBIAYAAN', level: 1, parentCode: '6' },
        { code: '6.2', name: 'Pengeluaran Pembiayaan (Penyertaan Modal BUMDes)', accountType: 'PEMBIAYAAN', level: 1, parentCode: '6' },
      ])
      .returning();

    const accMap = new Map(insertedAccounts.map((a) => [a.code, a.id]));

    // 6. Seed APBDes 2026 & 2025 Entries [DEMO]
    await tx.insert(budgetEntries).values([
      // 2026 Pendapatan
      {
        fiscalYearId: fy2026.id,
        accountId: accMap.get('4.1')!,
        fundingSourceId: srcMap.get('PAD')!,
        versionType: 'AWAL',
        activityName: '[DEMO] Hasil Pengelolaan Tanah Kas Desa & Pasar Desa',
        description: 'Retribusi pasar desa & sewa kios BUMDes',
        volume: '12',
        unit: 'Bulan',
        unitPrice: 12500000,
        totalBudget: 150000000,
        realizedAmount: 132000000,
        executorName: 'Kaur Keuangan [DEMO]',
        approvalStatus: 'DISETUJUI',
        hasEvidence: true,
        isDemo: true,
      },
      {
        fiscalYearId: fy2026.id,
        accountId: accMap.get('4.2')!,
        fundingSourceId: srcMap.get('DDS')!,
        versionType: 'AWAL',
        activityName: '[DEMO] Dana Desa (APBN) TA 2026',
        description: 'Penyaluran Dana Desa Tahap I, II, dan III',
        volume: '1',
        unit: 'Tahun',
        unitPrice: 1120000000,
        totalBudget: 1120000000,
        realizedAmount: 980000000,
        executorName: 'Kaur Keuangan [DEMO]',
        approvalStatus: 'DISETUJUI',
        hasEvidence: true,
        isDemo: true,
      },
      {
        fiscalYearId: fy2026.id,
        accountId: accMap.get('4.2')!,
        fundingSourceId: srcMap.get('ADD')!,
        versionType: 'AWAL',
        activityName: '[DEMO] Alokasi Dana Desa (ADD) TA 2026',
        description: 'Alokasi dana perimbangan kabupaten',
        volume: '1',
        unit: 'Tahun',
        unitPrice: 645000000,
        totalBudget: 645000000,
        realizedAmount: 540000000,
        executorName: 'Kaur Keuangan [DEMO]',
        approvalStatus: 'DISETUJUI',
        hasEvidence: true,
        isDemo: true,
      },
      {
        fiscalYearId: fy2026.id,
        accountId: accMap.get('4.2')!,
        fundingSourceId: srcMap.get('PBH')!,
        versionType: 'AWAL',
        activityName: '[DEMO] Bagi Hasil Pajak & Retribusi Daerah',
        description: 'Transfer bagi hasil pajak daerah kabupaten',
        volume: '1',
        unit: 'Tahun',
        unitPrice: 145000000,
        totalBudget: 145000000,
        realizedAmount: 121000000,
        executorName: 'Kaur Keuangan [DEMO]',
        approvalStatus: 'DISETUJUI',
        hasEvidence: true,
        isDemo: true,
      },
      {
        fiscalYearId: fy2026.id,
        accountId: accMap.get('4.3')!,
        fundingSourceId: srcMap.get('PBP')!,
        versionType: 'AWAL',
        activityName: '[DEMO] Bantuan Keuangan Khusus Infrastruktur Provinsi',
        description: 'Hibah sarana irigasi & akses wisata',
        volume: '1',
        unit: 'Paket',
        unitPrice: 85000000,
        totalBudget: 85000000,
        realizedAmount: 85000000,
        executorName: 'Kaur Keuangan [DEMO]',
        approvalStatus: 'DISETUJUI',
        hasEvidence: true,
        isDemo: true,
      },
      // 2026 Belanja
      {
        fiscalYearId: fy2026.id,
        accountId: accMap.get('5.1')!,
        fundingSourceId: srcMap.get('ADD')!,
        versionType: 'AWAL',
        activityName: '[DEMO] Penghasilan Tetap, Tunjangan Perangkat & Operasional Kantor',
        description: 'Siltap Kepala Desa, Perangkat, BPD & operasional pemerintahan',
        volume: '12',
        unit: 'Bulan',
        unitPrice: 43500000,
        totalBudget: 522000000,
        realizedAmount: 478500000,
        executorName: 'Sekretaris Desa [DEMO]',
        approvalStatus: 'DISETUJUI',
        hasEvidence: true,
        isDemo: true,
      },
      {
        fiscalYearId: fy2026.id,
        accountId: accMap.get('5.1')!,
        fundingSourceId: srcMap.get('PAD')!,
        versionType: 'AWAL',
        activityName: '[DEMO] Digitalisasi Layanan Administrasi & Sistem Arsip DMS',
        description: 'Pengadaan server arsip desa & perangkat pelayanan mandiri',
        volume: '1',
        unit: 'Paket',
        unitPrice: 68000000,
        totalBudget: 68000000,
        realizedAmount: 62500000,
        executorName: 'Kaur Tata Usaha [DEMO]',
        approvalStatus: 'DISETUJUI',
        hasEvidence: true,
        isDemo: true,
      },
      {
        fiscalYearId: fy2026.id,
        accountId: accMap.get('5.2')!,
        fundingSourceId: srcMap.get('DDS')!,
        versionType: 'AWAL',
        activityName: '[DEMO] Pembangunan Rabat Beton Jalan Usaha Tani Dusun II (420m)',
        description: 'Pekerjaan perkerasan jalan pertanian & gorong-gorong',
        volume: '420',
        unit: 'Meter',
        unitPrice: 950000,
        totalBudget: 399000000,
        realizedAmount: 365000000,
        executorName: 'TPK Pembangunan [DEMO]',
        approvalStatus: 'DISETUJUI',
        hasEvidence: true,
        isDemo: true,
      },
      {
        fiscalYearId: fy2026.id,
        accountId: accMap.get('5.2')!,
        fundingSourceId: srcMap.get('DDS')!,
        versionType: 'AWAL',
        activityName: '[DEMO] Rehabilitasi Saluran Drainase & Air Bersih RW 04',
        description: 'Pembangunan drainase lingkungan & sumur resapan',
        volume: '1',
        unit: 'Paket',
        unitPrice: 245000000,
        totalBudget: 245000000,
        realizedAmount: 198000000,
        executorName: 'TPK Pembangunan [DEMO]',
        approvalStatus: 'DISETUJUI',
        hasEvidence: false,
        isDemo: true,
      },
      {
        fiscalYearId: fy2026.id,
        accountId: accMap.get('5.2')!,
        fundingSourceId: srcMap.get('PBP')!,
        versionType: 'AWAL',
        activityName: '[DEMO] Penyelenggaraan Posyandu, PMT Balita & Pencegahan Stunting',
        description: 'Operasional 8 Posyandu, alat ukur antropometri & gizi balita',
        volume: '12',
        unit: 'Bulan',
        unitPrice: 12000000,
        totalBudget: 144000000,
        realizedAmount: 126000000,
        executorName: 'Petugas Kesehatan [DEMO]',
        approvalStatus: 'DISETUJUI',
        hasEvidence: true,
        isDemo: true,
      },
      {
        fiscalYearId: fy2026.id,
        accountId: accMap.get('5.3')!,
        fundingSourceId: srcMap.get('PBH')!,
        versionType: 'AWAL',
        activityName: '[DEMO] Pembinaan Karang Taruna, Linmas & Lembaga Adat Desa',
        description: 'Honorarium Linmas, pelatihan kepemudaan & festival budaya desa',
        volume: '1',
        unit: 'Tahun',
        unitPrice: 142000000,
        totalBudget: 142000000,
        realizedAmount: 110000000,
        executorName: 'Kaur Kesra [DEMO]',
        approvalStatus: 'DISETUJUI',
        hasEvidence: true,
        isDemo: true,
      },
      {
        fiscalYearId: fy2026.id,
        accountId: accMap.get('5.4')!,
        fundingSourceId: srcMap.get('DDS')!,
        versionType: 'AWAL',
        activityName: '[DEMO] Penguatan Ketahanan Pangan, Bibit Unggul & Pelatihan UMKM',
        description: 'Pengadaan hand tractor kelompok tani & kemasan produk UMKM',
        volume: '1',
        unit: 'Paket',
        unitPrice: 285000000,
        totalBudget: 285000000,
        realizedAmount: 215000000,
        executorName: 'Pengelola Ekonomi [DEMO]',
        approvalStatus: 'DISETUJUI',
        hasEvidence: false,
        isDemo: true,
      },
      {
        fiscalYearId: fy2026.id,
        accountId: accMap.get('5.5')!,
        fundingSourceId: srcMap.get('DDS')!,
        versionType: 'AWAL',
        activityName: '[DEMO] Bantuan Langsung Tunai (BLT-DD) & Siaga Bencana Desa',
        description: 'Penyaluran BLT ekstrem 45 KPM selama 12 bulan & posko bencana',
        volume: '12',
        unit: 'Bulan',
        unitPrice: 16500000,
        totalBudget: 198000000,
        realizedAmount: 165000000,
        executorName: 'Kaur Keuangan [DEMO]',
        approvalStatus: 'DISETUJUI',
        hasEvidence: true,
        isDemo: true,
      },
      // 2026 Pembiayaan
      {
        fiscalYearId: fy2026.id,
        accountId: accMap.get('6.1')!,
        fundingSourceId: srcMap.get('PAD')!,
        versionType: 'AWAL',
        activityName: '[DEMO] SiLPA Tahun Anggaran Sebelumnya (2025)',
        description: 'Sisa lebih perhitungan anggaran tahun 2025',
        volume: '1',
        unit: 'Paket',
        unitPrice: 108000000,
        totalBudget: 108000000,
        realizedAmount: 108000000,
        executorName: 'Kaur Keuangan [DEMO]',
        approvalStatus: 'DISETUJUI',
        hasEvidence: true,
        isDemo: true,
      },
      {
        fiscalYearId: fy2026.id,
        accountId: accMap.get('6.2')!,
        fundingSourceId: srcMap.get('DDS')!,
        versionType: 'AWAL',
        activityName: '[DEMO] Penyertaan Modal BUMDes Maju Bersama (Wisata & Pangan)',
        description: 'Pengembangan unit wisata agro & gerai UMKM desa',
        volume: '1',
        unit: 'Paket',
        unitPrice: 200000000,
        totalBudget: 200000000,
        realizedAmount: 150000000,
        executorName: 'Kaur Keuangan [DEMO]',
        approvalStatus: 'DISETUJUI',
        hasEvidence: true,
        isDemo: true,
      },
      // 2025 Summary entries for multi-year comparison
      {
        fiscalYearId: fy2025.id,
        accountId: accMap.get('4.2')!,
        fundingSourceId: srcMap.get('DDS')!,
        versionType: 'AWAL',
        activityName: '[DEMO] Pendapatan Transfer Desa TA 2025',
        description: 'Total realisasi transfer pusat & daerah 2025',
        volume: '1',
        unit: 'Tahun',
        unitPrice: 1890000000,
        totalBudget: 1890000000,
        realizedAmount: 1875000000,
        executorName: 'Kaur Keuangan [DEMO]',
        approvalStatus: 'DISETUJUI',
        hasEvidence: true,
        isDemo: true,
      },
      {
        fiscalYearId: fy2025.id,
        accountId: accMap.get('5.2')!,
        fundingSourceId: srcMap.get('DDS')!,
        versionType: 'AWAL',
        activityName: '[DEMO] Total Belanja Pembangunan & Pemerintahan TA 2025',
        description: 'Realisasi belanja seluruh bidang TA 2025',
        volume: '1',
        unit: 'Tahun',
        unitPrice: 1850000000,
        totalBudget: 1850000000,
        realizedAmount: 1767000000,
        executorName: 'Sekretaris Desa [DEMO]',
        approvalStatus: 'DISETUJUI',
        hasEvidence: true,
        isDemo: true,
      },
    ]);

    // 7. Seed Monthly Trends for 2026
    const months = [
      ['Jan', 140000000, 118000000],
      ['Feb', 280000000, 245000000],
      ['Mar', 460000000, 412000000],
      ['Apr', 640000000, 588000000],
      ['Mei', 850000000, 770000000],
      ['Jun', 1080000000, 965000000],
      ['Jul', 1290000000, 1160000000],
      ['Agu', 1490000000, 1345000000],
      ['Sep', 1680000000, 1510000000],
      ['Okt', 1840000000, 1650000000],
      ['Nov', 1960000000, 1780000000],
      ['Des', 2003000000, 1870000000],
    ] as const;

    await tx.insert(budgetMonthlyTrends).values(
      months.map(([label, planned, realized], idx) => ({
        fiscalYearId: fy2026.id,
        monthIndex: idx + 1,
        monthLabel: label,
        plannedCumulative: planned,
        realizedCumulative: realized,
        isDemo: true,
      }))
    );

    // 8. Seed Asset Categories & 10 Village Assets [DEMO]
    const insertedAssetCats = await tx
      .insert(assetCategories)
      .values([
        { code: 'TNH', name: 'Tanah' },
        { code: 'PRL', name: 'Peralatan dan Mesin' },
        { code: 'GDG', name: 'Gedung dan Bangunan' },
        { code: 'JLN', name: 'Jalan, Jaringan dan Instalasi' },
        { code: 'ATL', name: 'Aset Tetap Lainnya' },
        { code: 'KDP', name: 'Konstruksi Dalam Pengerjaan' },
      ])
      .returning();

    const acMap = new Map(insertedAssetCats.map((c) => [c.code, c.id]));

    await tx.insert(villageAssets).values([
      {
        inventoryCode: 'INV-320105-TNH-001',
        registerNumber: 'REG-001/TNH/2018',
        name: '[DEMO] Tanah Kas Desa Blok Sawah Timur (4.200 m2)',
        categoryId: acMap.get('TNH')!,
        brandModel: 'Lahan Produktif',
        serialNumber: 'SHM-320105-0082',
        quantity: 1,
        unit: 'Bidang',
        acquisitionYear: 2018,
        acquisitionPrice: 840000000,
        fundingSource: 'Kekayaan Asli Desa',
        location: 'Dusun I Blok Timur',
        custodianName: 'Kaur Tata Usaha & Umum',
        condition: 'Baik',
        ownershipStatus: 'Sertifikat Hak Pakai Desa',
        usageStatus: 'Disewakan (PADes)',
        hasOwnershipDoc: true,
        lastInspectedAt: '2026-11-12',
        notes: 'Patok batas terverifikasi saat stock opname 2026',
        isDemo: true,
      },
      {
        inventoryCode: 'INV-320105-GDG-002',
        registerNumber: 'REG-002/GDG/2021',
        name: '[DEMO] Gedung Balai Desa & Ruang Pelayanan Terpadu',
        categoryId: acMap.get('GDG')!,
        brandModel: 'Bangunan Permanen 2 Lantai',
        serialNumber: 'IMB-2021-014',
        quantity: 1,
        unit: 'Unit',
        acquisitionYear: 2021,
        acquisitionPrice: 685000000,
        fundingSource: 'Dana Desa & Bantuan Provinsi',
        location: 'Kompleks Kantor Desa RW 01',
        custodianName: 'Sekretaris Desa',
        condition: 'Baik',
        ownershipStatus: 'Milik Pemerintah Desa',
        usageStatus: 'Operasional Pemerintahan',
        hasOwnershipDoc: true,
        lastInspectedAt: '2026-11-15',
        isDemo: true,
      },
      {
        inventoryCode: 'INV-320105-PRL-003',
        registerNumber: 'REG-003/PRL/2023',
        name: '[DEMO] Mobil Siaga Kesehatan & Layanan Darurat Desa',
        categoryId: acMap.get('PRL')!,
        brandModel: 'Suzuki APV Ambulance',
        serialNumber: 'F-9921-KJD',
        quantity: 1,
        unit: 'Unit',
        acquisitionYear: 2023,
        acquisitionPrice: 235000000,
        fundingSource: 'Dana Desa (DDS)',
        location: 'Garasi Balai Desa',
        custodianName: 'Petugas Kesehatan Desa',
        condition: 'Baik',
        ownershipStatus: 'BPKB Atas Nama Pemdes',
        usageStatus: 'Siaga 24 Jam',
        hasOwnershipDoc: false,
        lastInspectedAt: '2026-11-18',
        notes: 'Salinan digital BPKB belum diunggah ke DMS',
        isDemo: true,
      },
      {
        inventoryCode: 'INV-320105-PRL-004',
        registerNumber: 'REG-004/PRL/2026',
        name: '[DEMO] Paket Workstation Pelayanan & Server Arsip Lokal',
        categoryId: acMap.get('PRL')!,
        brandModel: 'Lenovo ThinkCentre + Synology NAS',
        serialNumber: 'SN-LNV-882190',
        quantity: 4,
        unit: 'Unit',
        acquisitionYear: 2026,
        acquisitionPrice: 62500000,
        fundingSource: 'PADes',
        location: 'Ruang Operator Pelayanan',
        custodianName: 'Operator Desa',
        condition: 'Baik',
        ownershipStatus: 'Milik Pemerintah Desa',
        usageStatus: 'Operasional Pelayanan',
        hasOwnershipDoc: true,
        lastInspectedAt: '2026-11-20',
        isDemo: true,
      },
      {
        inventoryCode: 'INV-320105-PRL-005',
        registerNumber: 'REG-005/PRL/2022',
        name: '[DEMO] Traktor Tangan (Hand Tractor) Kelompok Tani Harapan',
        categoryId: acMap.get('PRL')!,
        brandModel: 'Quick G1000 Boxer',
        serialNumber: 'QT-2022-4412',
        quantity: 2,
        unit: 'Unit',
        acquisitionYear: 2022,
        acquisitionPrice: 48000000,
        fundingSource: 'Dana Desa (Ketahanan Pangan)',
        location: 'Gudang Poktan Dusun III',
        custodianName: 'Ketua Poktan Harapan',
        condition: 'Rusak Ringan',
        ownershipStatus: 'Milik Desa (Pinjam Pakai)',
        usageStatus: 'Operasional Pertanian',
        hasOwnershipDoc: true,
        lastInspectedAt: '2026-10-30',
        notes: 'Perlu servis berkala belt & oli mesin',
        isDemo: true,
      },
      {
        inventoryCode: 'INV-320105-JLN-006',
        registerNumber: 'REG-006/JLN/2026',
        name: '[DEMO] Jalan Rabat Beton Usaha Tani Dusun II (420m)',
        categoryId: acMap.get('JLN')!,
        brandModel: 'Cor Beton K-250',
        serialNumber: 'INF-2026-JUT02',
        quantity: 1,
        unit: 'Ruas',
        acquisitionYear: 2026,
        acquisitionPrice: 365000000,
        fundingSource: 'Dana Desa (DDS)',
        location: 'Dusun II Blok Pasir',
        custodianName: 'Kaur Pembangunan',
        condition: 'Baik',
        ownershipStatus: 'Aset Infrastruktur Desa',
        usageStatus: 'Akses Publik',
        hasOwnershipDoc: true,
        lastInspectedAt: '2026-11-22',
        isDemo: true,
      },
      {
        inventoryCode: 'INV-320105-PRL-007',
        registerNumber: 'REG-007/PRL/2020',
        name: '[DEMO] Mesin Pompa Air Irigasi Submersible 5 HP',
        categoryId: acMap.get('PRL')!,
        brandModel: 'Ebara 5HP',
        serialNumber: 'EBR-2020-112',
        quantity: 1,
        unit: 'Unit',
        acquisitionYear: 2020,
        acquisitionPrice: 22000000,
        fundingSource: 'Dana Desa (DDS)',
        location: 'Sumur Artesis Dusun IV',
        custodianName: 'Pengelola Irigasi Desa',
        condition: 'Dalam Perbaikan',
        ownershipStatus: 'Milik Pemerintah Desa',
        usageStatus: 'Perbaikan Teknis',
        hasOwnershipDoc: false,
        lastInspectedAt: '2026-10-15',
        notes: 'Sedang perbaikan gulungan dinamo di bengkel resmi',
        isDemo: true,
      },
      {
        inventoryCode: 'INV-320105-GDG-008',
        registerNumber: 'REG-008/GDG/2019',
        name: '[DEMO] Bangunan Posyandu Terpadu Melati & Gudang Logistik',
        categoryId: acMap.get('GDG')!,
        brandModel: 'Bangunan Semi-Permanen',
        serialNumber: 'GDG-2019-009',
        quantity: 1,
        unit: 'Unit',
        acquisitionYear: 2019,
        acquisitionPrice: 145000000,
        fundingSource: 'ADD',
        location: 'RW 03 Dusun II',
        custodianName: 'Kader Posyandu Melati',
        condition: 'Rusak Berat',
        ownershipStatus: 'Milik Pemerintah Desa',
        usageStatus: 'Butuh Renovasi Atap',
        hasOwnershipDoc: true,
        lastInspectedAt: '2026-11-05',
        notes: 'Diusulkan renovasi rangka atap pada APBDes 2027',
        isDemo: true,
      },
    ]);

    // 9. Seed Document Categories, DMS Documents, Checklist & Audit Requests [DEMO]
    const insertedDocCats = await tx
      .insert(documentCategories)
      .values([
        { code: 'PERENCANAAN', name: 'Dokumen Perencanaan', folderSlug: '01_PERENCANAAN' },
        { code: 'KEUANGAN', name: 'Dokumen Keuangan', folderSlug: '02_APBDES' },
        { code: 'PENGADAAN', name: 'Pengadaan Barang & Jasa', folderSlug: '05_PENGADAAN' },
        { code: 'ASET', name: 'Dokumen Aset & Inventaris', folderSlug: '07_INVENTARIS_ASET' },
        { code: 'PEMBANGUNAN', name: 'Kegiatan Pembangunan', folderSlug: '06_PEMBANGUNAN' },
        { code: 'KELEMBAGAAN', name: 'Kelembagaan & Pemerintahan', folderSlug: '08_DOKUMEN_KELEMBAGAAN' },
        { code: 'PEMERIKSAAN', name: 'Dokumen Pemeriksaan BPK/APIP', folderSlug: '09_TINDAK_LANJUT' },
      ])
      .returning();

    const dcMap = new Map(insertedDocCats.map((c) => [c.code, c.id]));

    const insertedDocs = await tx
      .insert(documents)
      .values([
        {
          docNumber: 'DOC-2026-PRN-001',
          title: '[DEMO] Peraturan Desa Tentang RKPDes Tahun Anggaran 2026',
          categoryId: dcMap.get('PERENCANAAN')!,
          subcategory: 'RKP Desa',
          fiscalYear: 2026,
          docDate: '2025-11-28',
          activityCode: 'PRN-2026-01',
          accountCode: '5.1',
          fundingSource: 'ADD',
          executorName: 'Sekretaris Desa [DEMO]',
          status: 'Final Terkunci',
          version: 2,
          checksumSha256: sha256Hex('DOC-2026-PRN-001-v2'),
          uploadedBy: 'sekdes@sukamakmur.desa.id',
          isLocked: true,
          isDemo: true,
        },
        {
          docNumber: 'DOC-2026-KEU-002',
          title: '[DEMO] Perdes APBDes Awal Tahun Anggaran 2026 & Lampiran Rekening',
          categoryId: dcMap.get('KEUANGAN')!,
          subcategory: 'APBDes Awal',
          fiscalYear: 2026,
          docDate: '2025-12-29',
          activityCode: 'KEU-2026-01',
          accountCode: '4.2',
          fundingSource: 'DDS',
          transactionValue: 2145000000,
          executorName: 'Kaur Keuangan [DEMO]',
          status: 'Final Terkunci',
          version: 1,
          checksumSha256: sha256Hex('DOC-2026-KEU-002-v1'),
          uploadedBy: 'keuangan@sukamakmur.desa.id',
          isLocked: true,
          isDemo: true,
        },
        {
          docNumber: 'DOC-2026-PMB-003',
          title: '[DEMO] RAB & Gambar Teknis Rabat Beton Jalan Usaha Tani Dusun II',
          categoryId: dcMap.get('PEMBANGUNAN')!,
          subcategory: 'RAB Kegiatan',
          fiscalYear: 2026,
          docDate: '2026-02-10',
          activityCode: '5.2.01',
          accountCode: '5.2',
          fundingSource: 'DDS',
          transactionValue: 399000000,
          executorName: 'TPK Pembangunan [DEMO]',
          status: 'Lengkap',
          version: 1,
          checksumSha256: sha256Hex('DOC-2026-PMB-003-v1'),
          uploadedBy: 'perencanaan@sukamakmur.desa.id',
          isLocked: false,
          isDemo: true,
        },
        {
          docNumber: 'DOC-2026-PNG-004',
          title: '[DEMO] Kuitansi & Faktur Material Cor Beton K-250 (Tahap I & II)',
          categoryId: dcMap.get('PENGADAAN')!,
          subcategory: 'Bukti Pembelian',
          fiscalYear: 2026,
          docDate: '2026-05-18',
          activityCode: '5.2.01',
          accountCode: '5.2',
          fundingSource: 'DDS',
          transactionValue: 268500000,
          executorName: 'TPK Pembangunan [DEMO]',
          status: 'Lengkap',
          version: 1,
          checksumSha256: sha256Hex('DOC-2026-PNG-004-v1'),
          uploadedBy: 'keuangan@sukamakmur.desa.id',
          isLocked: false,
          isDemo: true,
        },
        {
          docNumber: 'DOC-2026-PMB-005',
          title: '[DEMO] Berita Acara Serah Terima (BAST) Jalan Usaha Tani Dusun II',
          categoryId: dcMap.get('PEMBANGUNAN')!,
          subcategory: 'Berita Acara Serah Terima',
          fiscalYear: 2026,
          docDate: '2026-08-22',
          activityCode: '5.2.01',
          accountCode: '5.2',
          fundingSource: 'DDS',
          transactionValue: 365000000,
          executorName: 'Kepala Desa [DEMO]',
          status: 'Final Terkunci',
          version: 1,
          checksumSha256: sha256Hex('DOC-2026-PMB-005-v1'),
          uploadedBy: 'sekdes@sukamakmur.desa.id',
          isLocked: true,
          isDemo: true,
        },
        {
          docNumber: 'DOC-2026-KEU-006',
          title: '[DEMO] Rekening Koran Kas Desa & Bukti Setor Pajak PPh/PPN Triwulan III',
          categoryId: dcMap.get('KEUANGAN')!,
          subcategory: 'Bukti Setor Pajak',
          fiscalYear: 2026,
          docDate: '2026-10-04',
          activityCode: 'KEU-2026-PJK',
          accountCode: '5.1',
          fundingSource: 'ADD',
          transactionValue: 48200000,
          executorName: 'Kaur Keuangan [DEMO]',
          status: 'Perlu Verifikasi',
          version: 1,
          checksumSha256: sha256Hex('DOC-2026-KEU-006-v1'),
          uploadedBy: 'keuangan@sukamakmur.desa.id',
          isLocked: false,
          isDemo: true,
        },
        {
          docNumber: 'DOC-2026-AST-007',
          title: '[DEMO] Buku Inventaris Aset Desa & Kartu Inventaris Barang (KIB) 2026',
          categoryId: dcMap.get('ASET')!,
          subcategory: 'Buku Inventaris',
          fiscalYear: 2026,
          docDate: '2026-11-15',
          activityCode: 'AST-2026-01',
          accountCode: '5.1',
          fundingSource: 'PAD',
          executorName: 'Kaur Tata Usaha [DEMO]',
          status: 'Lengkap',
          version: 3,
          checksumSha256: sha256Hex('DOC-2026-AST-007-v3'),
          uploadedBy: 'tu@sukamakmur.desa.id',
          isLocked: false,
          isDemo: true,
        },
        {
          docNumber: 'DOC-2026-PMB-008',
          title: '[DEMO] Dokumentasi Foto 0%-50%-100% Drainase Lingkungan RW 04',
          categoryId: dcMap.get('PEMBANGUNAN')!,
          subcategory: 'Foto Hasil Pekerjaan',
          fiscalYear: 2026,
          docDate: '2026-11-19',
          activityCode: '5.2.02',
          accountCode: '5.2',
          fundingSource: 'DDS',
          transactionValue: 198000000,
          executorName: 'TPK Pembangunan [DEMO]',
          status: 'Perlu Perbaikan',
          version: 1,
          checksumSha256: sha256Hex('DOC-2026-PMB-008-v1'),
          uploadedBy: 'operator@sukamakmur.desa.id',
          isLocked: false,
          isDemo: true,
        },
        {
          docNumber: 'DOC-2026-INS-009',
          title: '[DEMO] Surat Tugas Pemeriksaan Reguler Inspektorat Kabupaten TA 2026',
          categoryId: dcMap.get('PEMERIKSAAN')!,
          subcategory: 'Surat Tugas Pemeriksaan',
          fiscalYear: 2026,
          docDate: '2026-11-25',
          activityCode: 'AUD-2026-01',
          executorName: 'APIP Inspektorat [DEMO]',
          status: 'Final Terkunci',
          version: 1,
          checksumSha256: sha256Hex('DOC-2026-INS-009-v1'),
          uploadedBy: 'sekdes@sukamakmur.desa.id',
          isLocked: true,
          isDemo: true,
        },
      ])
      .returning();

    // 10. Seed Checklist Items [DEMO]
    await tx.insert(documentChecklistItems).values([
      {
        activityName: '[DEMO] Rabat Beton Jalan Usaha Tani Dusun II',
        fiscalYear: 2026,
        requiredDocName: 'Dokumen APBDes & Penetapan Pagu',
        categoryCode: 'KEUANGAN',
        status: 'Lengkap',
        linkedDocId: insertedDocs[1].id,
        isDemo: true,
      },
      {
        activityName: '[DEMO] Rabat Beton Jalan Usaha Tani Dusun II',
        fiscalYear: 2026,
        requiredDocName: 'RAB & Gambar Teknis Rencana',
        categoryCode: 'PEMBANGUNAN',
        status: 'Lengkap',
        linkedDocId: insertedDocs[2].id,
        isDemo: true,
      },
      {
        activityName: '[DEMO] Rabat Beton Jalan Usaha Tani Dusun II',
        fiscalYear: 2026,
        requiredDocName: 'Kuitansi & Bukti Pembelian Material',
        categoryCode: 'PENGADAAN',
        status: 'Lengkap',
        linkedDocId: insertedDocs[3].id,
        isDemo: true,
      },
      {
        activityName: '[DEMO] Rabat Beton Jalan Usaha Tani Dusun II',
        fiscalYear: 2026,
        requiredDocName: 'Berita Acara Serah Terima (BAST)',
        categoryCode: 'PEMBANGUNAN',
        status: 'Lengkap',
        linkedDocId: insertedDocs[4].id,
        isDemo: true,
      },
      {
        activityName: '[DEMO] Rehabilitasi Saluran Drainase RW 04',
        fiscalYear: 2026,
        requiredDocName: 'Foto Kondisi 0%, 50%, 100%',
        categoryCode: 'PEMBANGUNAN',
        status: 'Perlu Perbaikan',
        linkedDocId: insertedDocs[7].id,
        isDemo: true,
      },
      {
        activityName: '[DEMO] Rehabilitasi Saluran Drainase RW 04',
        fiscalYear: 2026,
        requiredDocName: 'Kuitansi & Bukti Setor Pajak Material',
        categoryCode: 'KEUANGAN',
        status: 'Belum Lengkap',
        linkedDocId: null,
        isDemo: true,
      },
      {
        activityName: '[DEMO] Penguatan Ketahanan Pangan & UMKM',
        fiscalYear: 2026,
        requiredDocName: 'Daftar Penerima Manfaat & BAST Bantuan',
        categoryCode: 'PENGADAAN',
        status: 'Perlu Verifikasi',
        linkedDocId: null,
        isDemo: true,
      },
    ]);

    // 11. Seed Audit Requests (BPK / APIP) [DEMO]
    await tx.insert(auditRequests).values([
      {
        requestNumber: 'REQ-APIP-2026-001',
        auditorInstitution: 'APIP / Inspektorat',
        auditYear: 2026,
        title: '[DEMO] Buku Kas Umum, Rekening Koran & Bukti Setor Pajak Semester I-II',
        categoryCode: 'KEUANGAN',
        dueDate: '2026-12-12',
        assigneeName: 'Kaur Keuangan [DEMO]',
        status: 'Submitted',
        submittedAt: '2026-11-28',
        followUpNote: 'Sudah diunggah beserta lampiran NTPN pajak.',
        isDemo: true,
      },
      {
        requestNumber: 'REQ-APIP-2026-002',
        auditorInstitution: 'APIP / Inspektorat',
        auditYear: 2026,
        title: '[DEMO] Paket SPJ Pembangunan Rabat Beton Jalan Usaha Tani Dusun II',
        categoryCode: 'PEMBANGUNAN',
        dueDate: '2026-12-15',
        assigneeName: 'Sekretaris Desa [DEMO]',
        status: 'Ready',
        followUpNote: 'RAB, Kuitansi, Foto progres, dan BAST telah terhubung.',
        isDemo: true,
      },
      {
        requestNumber: 'REQ-BPK-2026-003',
        auditorInstitution: 'BPK RI',
        auditYear: 2026,
        title: '[DEMO] Daftar Aset Desa & Bukti Kepemilikan Kendaraan/Tanah Kas Desa',
        categoryCode: 'ASET',
        dueDate: '2026-12-18',
        assigneeName: 'Kaur Tata Usaha [DEMO]',
        status: 'In Preparation',
        followUpNote: 'Menunggu scan digital BPKB Mobil Siaga Desa.',
        isDemo: true,
      },
      {
        requestNumber: 'REQ-BPK-2026-004',
        auditorInstitution: 'BPK RI',
        auditYear: 2026,
        title: '[DEMO] Tindak Lanjut Temuan Administrasi Drainase RW 04',
        categoryCode: 'PEMERIKSAAN',
        dueDate: '2026-12-22',
        assigneeName: 'Kaur Perencanaan [DEMO]',
        status: 'Follow-up Required',
        followUpNote: 'Koordinat geotagging foto progres 100% perlu dilengkapi.',
        isDemo: true,
      },
    ]);

    // 12. Initial Audit Log Entry
    await tx.insert(auditLogs).values([
      {
        actorEmail: 'system@smartvillage.local',
        actorRole: 'SYSTEM',
        action: 'INITIAL_DEMO_SEED',
        entityType: 'SYSTEM',
        entityId: 'PHASE_1_FOUNDATION',
        afterValue: JSON.stringify({ seededTables: 12, isDemo: true }),
        ipAddress: '127.0.0.1',
      },
    ]);
  });
}
