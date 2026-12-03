export interface AuthenticatedUserProfile {
  id: string;
  uid: string;
  email: string;
  fullName: string;
  roleCode: string;
  roleName: string;
  roleDescription: string;
  positionTitle: string;
  permissions: string[];
}

export interface PublicOverviewResponse {
  profile: {
    code: string;
    name: string;
    district: string;
    regency: string;
    province: string;
    headOfVillage: string;
    secretary: string;
    populationCount: number;
    familyCount: number;
    umkmCount: number;
    farmerCount: number;
    tourismCount: number;
    toddlerCount: number;
    posyanduCount: number;
    serviceRequestsMonth: number;
    isDemo: boolean;
  } | null;
  currentFiscalYear: number;
  budgetSummary: {
    totalPendapatan: number;
    totalBelanja: number;
    totalRealisasiBelanja: number;
    realizationPct: number;
  };
}

export interface KepalaDesaDashboardResponse {
  profile: PublicOverviewResponse['profile'];
  currentYear: number;
  kpis: {
    populationCount: number;
    familyCount: number;
    umkmCount: number;
    farmerCount: number;
    tourismCount: number;
    toddlerCount: number;
    posyanduCount: number;
    totalApbdes: number;
    totalBelanja: number;
    totalRealisasi: number;
    realizationPct: number;
    totalAssets: number;
    totalAssetValue: number;
    totalDocuments: number;
    docCompletenessPct: number;
  };
  charts: {
    monthlyRealization: { bulan: string; rencana: number; realisasi: number }[];
    bidangRealization: { bidang: string; anggaran: number; realisasi: number }[];
    economyGrowth: {
      kuartal: string;
      umkm: number;
      pertanianTon: number;
      wisataPengunjung: number;
    }[];
    serviceAndHealth: { bulan: string; suratSelesai: number; cakupanImunisasi: number }[];
  };
  agendas: {
    id: string;
    title: string;
    category: string;
    eventDate: string;
    location: string;
    picName: string;
    status: string;
    isDemo: boolean;
  }[];
  notifications: {
    id: string;
    title: string;
    message: string;
    category: string;
    severity: string;
    isDemo: boolean;
  }[];
  incompleteItems: {
    id: string;
    activityName: string;
    requiredDocName: string;
    categoryCode: string;
    status: string;
  }[];
  auditRequests: {
    id: string;
    requestNumber: string;
    auditorInstitution: string;
    title: string;
    dueDate: string;
    assigneeName: string;
    status: string;
  }[];
  recentLogs: {
    id: string;
    actorEmail: string;
    actorRole: string;
    action: string;
    entityType: string;
    createdAt: string;
  }[];
}

export interface ApbdesResponse {
  fiscalYears: { id: string; year: number; status: string; isCurrent: boolean }[];
  selectedYear: number;
  accounts: { id: string; code: string; name: string; accountType: string; level: number }[];
  fundingSources: { id: string; code: string; name: string }[];
  entries: {
    id: string;
    versionType: string;
    activityName: string;
    description: string;
    volume: string;
    unit: string;
    unitPrice: number;
    totalBudget: number;
    realizedAmount: number;
    executorName: string;
    approvalStatus: string;
    hasEvidence: boolean;
    isDemo: boolean;
    accountCode: string;
    accountName: string;
    accountType: string;
    fundingSourceCode: string;
    fundingSourceName: string;
  }[];
  summary: {
    totalPendapatan: number;
    realisasiPendapatan: number;
    totalBelanja: number;
    realisasiBelanja: number;
    sisaAnggaran: number;
    persentaseRealisasi: number;
    totalPembiayaanNetto: number;
    surplusDefisit: number;
  };
  charts: {
    byBidang: { bidang: string; anggaran: number; realisasi: number }[];
    bySource: { sumber: string; anggaran: number; realisasi: number }[];
    monthlyTrends: { bulan: string; rencana: number; realisasi: number }[];
  };
}

export interface AssetsResponse {
  categories: { id: string; code: string; name: string }[];
  summary: {
    totalCount: number;
    totalValuation: number;
    baik: number;
    rusakRingan: number;
    perluTindakan: number;
    missingDocs: number;
  };
  assets: {
    id: string;
    inventoryCode: string;
    registerNumber: string;
    name: string;
    categoryCode: string;
    categoryName: string;
    brandModel: string | null;
    serialNumber: string | null;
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
    lastInspectedAt: string | null;
    notes: string | null;
    isDemo: boolean;
  }[];
}

export interface AuditCenterResponse {
  categories: { id: string; code: string; name: string; folderSlug: string }[];
  summary: {
    totalDocs: number;
    completeDocs: number;
    pendingVerify: number;
    needsFix: number;
    completenessPct: number;
    checklistTotal: number;
    checklistComplete: number;
    assetsWithoutDocCount: number;
    txWithoutEvidenceCount: number;
    openAuditRequests: number;
  };
  documents: {
    id: string;
    docNumber: string;
    title: string;
    categoryCode: string;
    categoryName: string;
    folderSlug: string;
    subcategory: string;
    fiscalYear: number;
    docDate: string;
    activityCode: string | null;
    accountCode: string | null;
    fundingSource: string | null;
    transactionValue: number | null;
    executorName: string | null;
    status: string;
    version: number;
    checksumSha256: string;
    uploadedBy: string;
    isLocked: boolean;
    isDemo: boolean;
  }[];
  checklist: {
    id: string;
    activityName: string;
    fiscalYear: number;
    requiredDocName: string;
    categoryCode: string;
    status: string;
    isDemo: boolean;
  }[];
  auditRequests: {
    id: string;
    requestNumber: string;
    auditorInstitution: string;
    auditYear: number;
    title: string;
    categoryCode: string;
    dueDate: string;
    assigneeName: string;
    status: string;
    submittedAt: string | null;
    followUpNote: string | null;
    isDemo: boolean;
  }[];
  auditLogs: {
    id: string;
    actorEmail: string;
    actorRole: string;
    action: string;
    entityType: string;
    entityId: string;
    beforeValue: string | null;
    afterValue: string | null;
    ipAddress: string | null;
    createdAt: string;
  }[];
}

export interface UsersRbacResponse {
  users: {
    id: string;
    uid: string;
    email: string;
    fullName: string;
    roleCode: string;
    positionTitle: string;
    isActive: boolean;
    createdAt: string;
  }[];
  roles: {
    id: string;
    code: string;
    name: string;
    description: string;
    level: number;
  }[];
}
