import crypto from 'crypto';
import { desc, eq } from 'drizzle-orm';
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
  roles,
  users,
  villageAgendas,
  villageAssets,
  villageProfiles,
} from './schema.ts';
import { ensureSeeded } from './seed.ts';

export async function getPublicOverviewData() {
  try {
    await ensureSeeded();
    const [profile] = await db.select().from(villageProfiles).limit(1);
    const years = await db.select().from(fiscalYears).orderBy(desc(fiscalYears.year));
    const currentYear = years.find((y) => y.isCurrent) ?? years[0];

    let totalPendapatan = 0;
    let totalBelanja = 0;
    let totalRealisasiBelanja = 0;

    if (currentYear) {
      const entries = await db
        .select({
          totalBudget: budgetEntries.totalBudget,
          realizedAmount: budgetEntries.realizedAmount,
          accountType: budgetAccounts.accountType,
        })
        .from(budgetEntries)
        .innerJoin(budgetAccounts, eq(budgetEntries.accountId, budgetAccounts.id))
        .where(eq(budgetEntries.fiscalYearId, currentYear.id));

      for (const e of entries) {
        if (e.accountType === 'PENDAPATAN') totalPendapatan += Number(e.totalBudget);
        if (e.accountType === 'BELANJA') {
          totalBelanja += Number(e.totalBudget);
          totalRealisasiBelanja += Number(e.realizedAmount);
        }
      }
    }

    return {
      profile,
      currentFiscalYear: currentYear?.year ?? 2026,
      budgetSummary: {
        totalPendapatan,
        totalBelanja,
        totalRealisasiBelanja,
        realizationPct:
          totalBelanja > 0 ? Number(((totalRealisasiBelanja / totalBelanja) * 100).toFixed(1)) : 0,
      },
    };
  } catch (error) {
    console.error('Database query failed (getPublicOverviewData):', error);
    throw new Error('Gagal memuat ringkasan data publik desa.', { cause: error });
  }
}

export async function getKepalaDesaDashboardData() {
  try {
    await ensureSeeded();
    const [profile] = await db.select().from(villageProfiles).limit(1);
    const years = await db.select().from(fiscalYears).orderBy(desc(fiscalYears.year));
    const currentYear = years.find((y) => y.isCurrent) ?? years[0];

    const entries = currentYear
      ? await db
          .select({
            id: budgetEntries.id,
            activityName: budgetEntries.activityName,
            totalBudget: budgetEntries.totalBudget,
            realizedAmount: budgetEntries.realizedAmount,
            hasEvidence: budgetEntries.hasEvidence,
            accountCode: budgetAccounts.code,
            accountName: budgetAccounts.name,
            accountType: budgetAccounts.accountType,
          })
          .from(budgetEntries)
          .innerJoin(budgetAccounts, eq(budgetEntries.accountId, budgetAccounts.id))
          .where(eq(budgetEntries.fiscalYearId, currentYear.id))
      : [];

    const monthlyTrends = currentYear
      ? await db
          .select()
          .from(budgetMonthlyTrends)
          .where(eq(budgetMonthlyTrends.fiscalYearId, currentYear.id))
      : [];

    const assets = await db
      .select({
        id: villageAssets.id,
        condition: villageAssets.condition,
        acquisitionPrice: villageAssets.acquisitionPrice,
        hasOwnershipDoc: villageAssets.hasOwnershipDoc,
        categoryName: assetCategories.name,
      })
      .from(villageAssets)
      .innerJoin(assetCategories, eq(villageAssets.categoryId, assetCategories.id));

    const allDocs = await db.select().from(documents);
    const checklist = await db.select().from(documentChecklistItems);
    const requests = await db.select().from(auditRequests);
    const agendas = await db.select().from(villageAgendas);
    const notifs = await db.select().from(notifications);
    const recentLogs = await db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(8);

    let totalPendapatan = 0;
    let totalBelanja = 0;
    let totalRealisasiBelanja = 0;
    const bidangMap = new Map<string, { bidang: string; anggaran: number; realisasi: number }>();

    for (const e of entries) {
      if (e.accountType === 'PENDAPATAN') totalPendapatan += Number(e.totalBudget);
      if (e.accountType === 'BELANJA') {
        totalBelanja += Number(e.totalBudget);
        totalRealisasiBelanja += Number(e.realizedAmount);
        const key = e.accountCode;
        const curr = bidangMap.get(key) ?? {
          bidang: e.accountName.replace('Bidang ', ''),
          anggaran: 0,
          realisasi: 0,
        };
        curr.anggaran += Number(e.totalBudget);
        curr.realisasi += Number(e.realizedAmount);
        bidangMap.set(key, curr);
      }
    }

    const totalAssetValue = assets.reduce((acc, a) => acc + Number(a.acquisitionPrice), 0);
    const completeDocs = allDocs.filter(
      (d) => d.status === 'Lengkap' || d.status === 'Final Terkunci'
    ).length;
    const docCompletenessPct =
      allDocs.length > 0 ? Math.round((completeDocs / allDocs.length) * 100) : 0;

    return {
      profile,
      currentYear: currentYear?.year ?? 2026,
      kpis: {
        populationCount: profile?.populationCount ?? 0,
        familyCount: profile?.familyCount ?? 0,
        umkmCount: profile?.umkmCount ?? 0,
        farmerCount: profile?.farmerCount ?? 0,
        tourismCount: profile?.tourismCount ?? 0,
        toddlerCount: profile?.toddlerCount ?? 0,
        posyanduCount: profile?.posyanduCount ?? 0,
        totalApbdes: totalPendapatan,
        totalBelanja,
        totalRealisasi: totalRealisasiBelanja,
        realizationPct:
          totalBelanja > 0 ? Number(((totalRealisasiBelanja / totalBelanja) * 100).toFixed(1)) : 0,
        totalAssets: assets.length,
        totalAssetValue,
        totalDocuments: allDocs.length,
        docCompletenessPct,
      },
      charts: {
        monthlyRealization: monthlyTrends
          .sort((a, b) => a.monthIndex - b.monthIndex)
          .map((m) => ({
            bulan: m.monthLabel,
            rencana: Math.round(m.plannedCumulative / 1000000),
            realisasi: Math.round(m.realizedCumulative / 1000000),
          })),
        bidangRealization: Array.from(bidangMap.values()).map((b) => ({
          bidang: b.bidang.length > 22 ? `${b.bidang.slice(0, 22)}...` : b.bidang,
          anggaran: Math.round(b.anggaran / 1000000),
          realisasi: Math.round(b.realisasi / 1000000),
        })),
        economyGrowth: [
          { kuartal: 'Q1 [DEMO]', umkm: 68, pertanianTon: 145, wisataPengunjung: 1420 },
          { kuartal: 'Q2 [DEMO]', umkm: 74, pertanianTon: 162, wisataPengunjung: 1890 },
          { kuartal: 'Q3 [DEMO]', umkm: 81, pertanianTon: 190, wisataPengunjung: 2340 },
          { kuartal: 'Q4 [DEMO]', umkm: 86, pertanianTon: 178, wisataPengunjung: 2610 },
        ],
        serviceAndHealth: [
          { bulan: 'Jul', suratSelesai: 118, cakupanImunisasi: 91 },
          { bulan: 'Agu', suratSelesai: 126, cakupanImunisasi: 93 },
          { bulan: 'Sep', suratSelesai: 134, cakupanImunisasi: 94 },
          { bulan: 'Okt', suratSelesai: 129, cakupanImunisasi: 95 },
          { bulan: 'Nov', suratSelesai: 142, cakupanImunisasi: 96 },
        ],
      },
      agendas,
      notifications: notifs,
      incompleteItems: checklist.filter((c) => c.status !== 'Lengkap'),
      auditRequests: requests,
      recentLogs,
    };
  } catch (error) {
    console.error('Database query failed (getKepalaDesaDashboardData):', error);
    throw new Error('Gagal memuat data dashboard Kepala Desa.', { cause: error });
  }
}

export async function getApbdesData(yearParam?: number, versionType = 'AWAL') {
  try {
    await ensureSeeded();
    const years = await db.select().from(fiscalYears).orderBy(desc(fiscalYears.year));
    const targetYear =
      years.find((y) => y.year === yearParam) ?? years.find((y) => y.isCurrent) ?? years[0];

    const accounts = await db.select().from(budgetAccounts);
    const sources = await db.select().from(fundingSources);

    const rows = targetYear
      ? await db
          .select({
            id: budgetEntries.id,
            versionType: budgetEntries.versionType,
            activityName: budgetEntries.activityName,
            description: budgetEntries.description,
            volume: budgetEntries.volume,
            unit: budgetEntries.unit,
            unitPrice: budgetEntries.unitPrice,
            totalBudget: budgetEntries.totalBudget,
            realizedAmount: budgetEntries.realizedAmount,
            executorName: budgetEntries.executorName,
            approvalStatus: budgetEntries.approvalStatus,
            hasEvidence: budgetEntries.hasEvidence,
            isDemo: budgetEntries.isDemo,
            accountId: budgetAccounts.id,
            accountCode: budgetAccounts.code,
            accountName: budgetAccounts.name,
            accountType: budgetAccounts.accountType,
            fundingSourceCode: fundingSources.code,
            fundingSourceName: fundingSources.name,
          })
          .from(budgetEntries)
          .innerJoin(budgetAccounts, eq(budgetEntries.accountId, budgetAccounts.id))
          .innerJoin(fundingSources, eq(budgetEntries.fundingSourceId, fundingSources.id))
          .where(eq(budgetEntries.fiscalYearId, targetYear.id))
      : [];

    const filteredRows =
      versionType === 'ALL' ? rows : rows.filter((r) => r.versionType === versionType || versionType === 'PERUBAHAN');

    const monthlyTrends = targetYear
      ? await db
          .select()
          .from(budgetMonthlyTrends)
          .where(eq(budgetMonthlyTrends.fiscalYearId, targetYear.id))
      : [];

    let totalPendapatan = 0;
    let realisasiPendapatan = 0;
    let totalBelanja = 0;
    let realisasiBelanja = 0;
    let totalPembiayaanNetto = 0;

    const sourceSummary = new Map<string, { name: string; anggaran: number; realisasi: number }>();
    const bidangSummary = new Map<string, { code: string; name: string; anggaran: number; realisasi: number }>();

    for (const r of filteredRows) {
      if (r.accountType === 'PENDAPATAN') {
        totalPendapatan += Number(r.totalBudget);
        realisasiPendapatan += Number(r.realizedAmount);
      } else if (r.accountType === 'BELANJA') {
        totalBelanja += Number(r.totalBudget);
        realisasiBelanja += Number(r.realizedAmount);

        const b = bidangSummary.get(r.accountCode) ?? {
          code: r.accountCode,
          name: r.accountName,
          anggaran: 0,
          realisasi: 0,
        };
        b.anggaran += Number(r.totalBudget);
        b.realisasi += Number(r.realizedAmount);
        bidangSummary.set(r.accountCode, b);
      } else if (r.accountType === 'PEMBIAYAAN') {
        if (r.accountCode.startsWith('6.1')) totalPembiayaanNetto += Number(r.totalBudget);
        else totalPembiayaanNetto -= Number(r.totalBudget);
      }

      const s = sourceSummary.get(r.fundingSourceCode) ?? {
        name: r.fundingSourceCode,
        anggaran: 0,
        realisasi: 0,
      };
      s.anggaran += Number(r.totalBudget);
      s.realisasi += Number(r.realizedAmount);
      sourceSummary.set(r.fundingSourceCode, s);
    }

    return {
      fiscalYears: years,
      selectedYear: targetYear?.year ?? 2026,
      accounts,
      fundingSources: sources,
      entries: filteredRows,
      summary: {
        totalPendapatan,
        realisasiPendapatan,
        totalBelanja,
        realisasiBelanja,
        sisaAnggaran: totalBelanja - realisasiBelanja,
        persentaseRealisasi:
          totalBelanja > 0 ? Number(((realisasiBelanja / totalBelanja) * 100).toFixed(1)) : 0,
        totalPembiayaanNetto,
        surplusDefisit: totalPendapatan - totalBelanja,
      },
      charts: {
        byBidang: Array.from(bidangSummary.values()).map((b) => ({
          bidang: `${b.code} ${b.name.replace('Bidang ', '').slice(0, 20)}`,
          anggaran: Math.round(b.anggaran / 1000000),
          realisasi: Math.round(b.realisasi / 1000000),
        })),
        bySource: Array.from(sourceSummary.values()).map((s) => ({
          sumber: s.name,
          anggaran: Math.round(s.anggaran / 1000000),
          realisasi: Math.round(s.realisasi / 1000000),
        })),
        monthlyTrends: monthlyTrends
          .sort((a, b) => a.monthIndex - b.monthIndex)
          .map((m) => ({
            bulan: m.monthLabel,
            rencana: Math.round(m.plannedCumulative / 1000000),
            realisasi: Math.round(m.realizedCumulative / 1000000),
          })),
      },
    };
  } catch (error) {
    console.error('Database query failed (getApbdesData):', error);
    throw new Error('Gagal memuat data APBDes.', { cause: error });
  }
}

export async function createBudgetEntryRecord(input: {
  fiscalYear: number;
  accountCode: string;
  fundingSourceCode: string;
  versionType: 'AWAL' | 'PERUBAHAN';
  activityName: string;
  description: string;
  volume: number;
  unit: string;
  unitPrice: number;
  realizedAmount: number;
  executorName: string;
}) {
  try {
    await ensureSeeded();
    const [fy] = await db
      .select()
      .from(fiscalYears)
      .where(eq(fiscalYears.year, input.fiscalYear))
      .limit(1);
    if (!fy) throw new Error('Tahun anggaran tidak ditemukan.');

    const [acc] = await db
      .select()
      .from(budgetAccounts)
      .where(eq(budgetAccounts.code, input.accountCode))
      .limit(1);
    if (!acc) throw new Error('Kode rekening tidak ditemukan.');

    const [src] = await db
      .select()
      .from(fundingSources)
      .where(eq(fundingSources.code, input.fundingSourceCode))
      .limit(1);
    if (!src) throw new Error('Sumber dana tidak ditemukan.');

    const computedTotal = Math.round(input.volume * input.unitPrice);
    if (input.realizedAmount > computedTotal) {
      throw new Error('Nilai realisasi tidak boleh melebihi pagu anggaran.');
    }

    const inserted = await db
      .insert(budgetEntries)
      .values({
        fiscalYearId: fy.id,
        accountId: acc.id,
        fundingSourceId: src.id,
        versionType: input.versionType,
        activityName: input.activityName,
        description: input.description,
        volume: String(input.volume),
        unit: input.unit,
        unitPrice: input.unitPrice,
        totalBudget: computedTotal,
        realizedAmount: input.realizedAmount,
        executorName: input.executorName,
        approvalStatus: 'DRAFT',
        hasEvidence: false,
        isDemo: false,
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Database mutation failed (createBudgetEntryRecord):', error);
    if (error instanceof Error && (error.message.includes('tidak') || error.message.includes('pagu'))) {
      throw error;
    }
    throw new Error('Gagal menyimpan entri anggaran APBDes.', { cause: error });
  }
}

export async function getAssetsData(filters?: {
  search?: string;
  category?: string;
  condition?: string;
}) {
  try {
    await ensureSeeded();
    const categories = await db.select().from(assetCategories);
    const rows = await db
      .select({
        id: villageAssets.id,
        inventoryCode: villageAssets.inventoryCode,
        registerNumber: villageAssets.registerNumber,
        name: villageAssets.name,
        categoryId: villageAssets.categoryId,
        categoryCode: assetCategories.code,
        categoryName: assetCategories.name,
        brandModel: villageAssets.brandModel,
        serialNumber: villageAssets.serialNumber,
        quantity: villageAssets.quantity,
        unit: villageAssets.unit,
        acquisitionYear: villageAssets.acquisitionYear,
        acquisitionPrice: villageAssets.acquisitionPrice,
        fundingSource: villageAssets.fundingSource,
        location: villageAssets.location,
        custodianName: villageAssets.custodianName,
        condition: villageAssets.condition,
        ownershipStatus: villageAssets.ownershipStatus,
        usageStatus: villageAssets.usageStatus,
        hasOwnershipDoc: villageAssets.hasOwnershipDoc,
        lastInspectedAt: villageAssets.lastInspectedAt,
        notes: villageAssets.notes,
        isDemo: villageAssets.isDemo,
      })
      .from(villageAssets)
      .innerJoin(assetCategories, eq(villageAssets.categoryId, assetCategories.id))
      .orderBy(desc(villageAssets.acquisitionYear));

    const totalCount = rows.length;
    const totalValuation = rows.reduce((acc, a) => acc + Number(a.acquisitionPrice), 0);
    const conditionCounts = rows.reduce(
      (acc, a) => {
        if (a.condition === 'Baik') acc.baik += 1;
        else if (a.condition === 'Rusak Ringan') acc.rusakRingan += 1;
        else acc.perluTindakan += 1;
        if (!a.hasOwnershipDoc) acc.missingDocs += 1;
        return acc;
      },
      { baik: 0, rusakRingan: 0, perluTindakan: 0, missingDocs: 0 }
    );

    const search = (filters?.search ?? '').trim().toLowerCase();
    const filtered = rows.filter((a) => {
      if (filters?.category && filters.category !== 'ALL' && a.categoryCode !== filters.category) {
        return false;
      }
      if (filters?.condition && filters.condition !== 'ALL' && a.condition !== filters.condition) {
        return false;
      }
      if (search) {
        const hay = `${a.inventoryCode} ${a.name} ${a.location} ${a.custodianName} ${a.brandModel ?? ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    return {
      categories,
      summary: {
        totalCount,
        totalValuation,
        ...conditionCounts,
      },
      assets: filtered,
    };
  } catch (error) {
    console.error('Database query failed (getAssetsData):', error);
    throw new Error('Gagal memuat data inventaris aset desa.', { cause: error });
  }
}

export async function createAssetRecord(input: {
  inventoryCode?: string;
  registerNumber: string;
  name: string;
  categoryCode: string;
  brandModel?: string;
  serialNumber?: string;
  quantity: number;
  unit: string;
  acquisitionYear: number;
  acquisitionPrice: number;
  fundingSource: string;
  location: string;
  custodianName: string;
  condition: string;
  ownershipStatus: string;
  usageStatus: string;
  hasOwnershipDoc: boolean;
  notes?: string;
}) {
  try {
    await ensureSeeded();
    const [cat] = await db
      .select()
      .from(assetCategories)
      .where(eq(assetCategories.code, input.categoryCode))
      .limit(1);
    if (!cat) throw new Error('Kategori aset tidak ditemukan.');

    const generatedCode =
      input.inventoryCode ||
      `INV-320105-${cat.code}-${String(Math.floor(100 + Math.random() * 900))}`;

    const inserted = await db
      .insert(villageAssets)
      .values({
        inventoryCode: generatedCode,
        registerNumber: input.registerNumber,
        name: input.name,
        categoryId: cat.id,
        brandModel: input.brandModel ?? null,
        serialNumber: input.serialNumber ?? null,
        quantity: input.quantity,
        unit: input.unit,
        acquisitionYear: input.acquisitionYear,
        acquisitionPrice: input.acquisitionPrice,
        fundingSource: input.fundingSource,
        location: input.location,
        custodianName: input.custodianName,
        condition: input.condition,
        ownershipStatus: input.ownershipStatus,
        usageStatus: input.usageStatus,
        hasOwnershipDoc: input.hasOwnershipDoc,
        lastInspectedAt: new Date().toISOString().slice(0, 10),
        notes: input.notes ?? null,
        isDemo: false,
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Database mutation failed (createAssetRecord):', error);
    throw new Error('Gagal menambahkan aset inventaris desa.', { cause: error });
  }
}

export async function getDocumentsAndAuditData(filters?: {
  year?: number;
  category?: string;
  status?: string;
  search?: string;
}) {
  try {
    await ensureSeeded();
    const categories = await db.select().from(documentCategories);
    const docs = await db
      .select({
        id: documents.id,
        docNumber: documents.docNumber,
        title: documents.title,
        categoryId: documents.categoryId,
        categoryCode: documentCategories.code,
        categoryName: documentCategories.name,
        folderSlug: documentCategories.folderSlug,
        subcategory: documents.subcategory,
        fiscalYear: documents.fiscalYear,
        docDate: documents.docDate,
        activityCode: documents.activityCode,
        accountCode: documents.accountCode,
        fundingSource: documents.fundingSource,
        transactionValue: documents.transactionValue,
        executorName: documents.executorName,
        status: documents.status,
        version: documents.version,
        checksumSha256: documents.checksumSha256,
        uploadedBy: documents.uploadedBy,
        isLocked: documents.isLocked,
        isDemo: documents.isDemo,
        createdAt: documents.createdAt,
      })
      .from(documents)
      .innerJoin(documentCategories, eq(documents.categoryId, documentCategories.id))
      .orderBy(desc(documents.createdAt));

    const checklist = await db.select().from(documentChecklistItems);
    const requests = await db
      .select()
      .from(auditRequests)
      .orderBy(desc(auditRequests.createdAt));
    const logs = await db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(25);

    const assetsWithoutDoc = await db
      .select({ id: villageAssets.id })
      .from(villageAssets)
      .where(eq(villageAssets.hasOwnershipDoc, false));

    const txWithoutEvidence = await db
      .select({ id: budgetEntries.id })
      .from(budgetEntries)
      .where(eq(budgetEntries.hasEvidence, false));

    const search = (filters?.search ?? '').trim().toLowerCase();
    const filteredDocs = docs.filter((d) => {
      if (filters?.year && d.fiscalYear !== filters.year) return false;
      if (filters?.category && filters.category !== 'ALL' && d.categoryCode !== filters.category)
        return false;
      if (filters?.status && filters.status !== 'ALL' && d.status !== filters.status) return false;
      if (search) {
        const hay = `${d.docNumber} ${d.title} ${d.subcategory} ${d.accountCode ?? ''} ${d.executorName ?? ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const totalDocs = docs.length;
    const completeDocs = docs.filter(
      (d) => d.status === 'Lengkap' || d.status === 'Final Terkunci'
    ).length;
    const pendingVerify = docs.filter((d) => d.status === 'Perlu Verifikasi').length;
    const needsFix = docs.filter(
      (d) => d.status === 'Belum Lengkap' || d.status === 'Perlu Perbaikan'
    ).length;
    const checklistComplete = checklist.filter((c) => c.status === 'Lengkap').length;

    return {
      categories,
      summary: {
        totalDocs,
        completeDocs,
        pendingVerify,
        needsFix,
        completenessPct: totalDocs > 0 ? Math.round((completeDocs / totalDocs) * 100) : 0,
        checklistTotal: checklist.length,
        checklistComplete,
        assetsWithoutDocCount: assetsWithoutDoc.length,
        txWithoutEvidenceCount: txWithoutEvidence.length,
        openAuditRequests: requests.filter((r) => r.status !== 'Reviewed').length,
      },
      documents: filteredDocs,
      checklist,
      auditRequests: requests,
      auditLogs: logs,
    };
  } catch (error) {
    console.error('Database query failed (getDocumentsAndAuditData):', error);
    throw new Error('Gagal memuat data pusat dokumen dan audit.', { cause: error });
  }
}

export async function createDocumentRecord(
  input: {
    docNumber: string;
    title: string;
    categoryCode: string;
    subcategory: string;
    fiscalYear: number;
    docDate: string;
    activityCode?: string;
    accountCode?: string;
    fundingSource?: string;
    transactionValue?: number;
    executorName?: string;
    status: string;
  },
  uploadedByEmail: string
) {
  try {
    await ensureSeeded();
    const [cat] = await db
      .select()
      .from(documentCategories)
      .where(eq(documentCategories.code, input.categoryCode))
      .limit(1);
    if (!cat) throw new Error('Kategori dokumen tidak ditemukan.');

    const checksum = crypto
      .createHash('sha256')
      .update(`${input.docNumber}|${input.title}|${input.docDate}|${Date.now()}`)
      .digest('hex');

    const inserted = await db
      .insert(documents)
      .values({
        docNumber: input.docNumber,
        title: input.title,
        categoryId: cat.id,
        subcategory: input.subcategory,
        fiscalYear: input.fiscalYear,
        docDate: input.docDate,
        activityCode: input.activityCode ?? null,
        accountCode: input.accountCode ?? null,
        fundingSource: input.fundingSource ?? null,
        transactionValue: input.transactionValue ?? null,
        executorName: input.executorName ?? null,
        status: input.status,
        version: 1,
        checksumSha256: checksum,
        uploadedBy: uploadedByEmail,
        isLocked: input.status === 'Final Terkunci',
        isDemo: false,
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Database mutation failed (createDocumentRecord):', error);
    throw new Error('Gagal mendaftarkan dokumen arsip desa.', { cause: error });
  }
}

export async function updateAuditRequestStatusRecord(
  id: string,
  status: string,
  followUpNote?: string
) {
  try {
    const [existing] = await db
      .select()
      .from(auditRequests)
      .where(eq(auditRequests.id, id))
      .limit(1);
    if (!existing) throw new Error('Permintaan dokumen pemeriksaan tidak ditemukan.');

    const updated = await db
      .update(auditRequests)
      .set({
        status,
        followUpNote: followUpNote ?? existing.followUpNote,
        submittedAt:
          status === 'Submitted' && !existing.submittedAt
            ? new Date().toISOString().slice(0, 10)
            : existing.submittedAt,
        updatedAt: new Date(),
      })
      .where(eq(auditRequests.id, id))
      .returning();

    return { before: existing, after: updated[0] };
  } catch (error) {
    console.error('Database mutation failed (updateAuditRequestStatusRecord):', error);
    throw new Error('Gagal memperbarui status permintaan pemeriksa.', { cause: error });
  }
}

export async function getUsersAndRolesData() {
  try {
    await ensureSeeded();
    const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
    const allRoles = await db.select().from(roles);
    return { users: allUsers, roles: allRoles };
  } catch (error) {
    console.error('Database query failed (getUsersAndRolesData):', error);
    throw new Error('Gagal memuat daftar pengguna dan peran RBAC.', { cause: error });
  }
}

export async function updateUserRoleRecord(
  targetUserId: string,
  roleCode: string,
  positionTitle?: string,
  isActive?: boolean
) {
  try {
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.id, targetUserId))
      .limit(1);
    if (!existing) throw new Error('Pengguna tidak ditemukan.');

    const updated = await db
      .update(users)
      .set({
        roleCode,
        positionTitle: positionTitle ?? existing.positionTitle,
        isActive: isActive !== undefined ? isActive : existing.isActive,
        updatedAt: new Date(),
      })
      .where(eq(users.id, targetUserId))
      .returning();

    return { before: existing, after: updated[0] };
  } catch (error) {
    console.error('Database mutation failed (updateUserRoleRecord):', error);
    throw new Error('Gagal memperbarui peran pengguna.', { cause: error });
  }
}
