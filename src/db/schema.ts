import {
  bigint,
  boolean,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ============================================================================
// 1. AUTH & ROLE-BASED ACCESS CONTROL (RBAC)
// ============================================================================

export const roles = pgTable('roles', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  level: integer('level').notNull().default(10),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const permissions = pgTable('permissions', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: text('code').notNull().unique(),
  module: text('module').notNull(),
  action: text('action').notNull(),
  description: text('description').notNull(),
});

export const rolePermissions = pgTable(
  'role_permissions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    roleId: uuid('role_id')
      .references(() => roles.id, { onDelete: 'cascade' })
      .notNull(),
    permissionId: uuid('permission_id')
      .references(() => permissions.id, { onDelete: 'cascade' })
      .notNull(),
  },
  (table) => [
    index('idx_role_perm_role').on(table.roleId),
    index('idx_role_perm_perm').on(table.permissionId),
  ]
);

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull().unique(),
    fullName: text('full_name').notNull(),
    roleCode: text('role_code').notNull().default('MASYARAKAT'),
    positionTitle: text('position_title').notNull().default('Warga Desa'),
    phone: text('phone'),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_users_email').on(table.email),
    index('idx_users_role').on(table.roleCode),
  ]
);

// ============================================================================
// 2. VILLAGE PROFILE, AGENDAS & NOTIFICATIONS
// ============================================================================

export const villageProfiles = pgTable('village_profiles', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  district: text('district').notNull(),
  regency: text('regency').notNull(),
  province: text('province').notNull(),
  headOfVillage: text('head_of_village').notNull(),
  secretary: text('secretary').notNull(),
  populationCount: integer('population_count').notNull().default(0),
  familyCount: integer('family_count').notNull().default(0),
  umkmCount: integer('umkm_count').notNull().default(0),
  farmerCount: integer('farmer_count').notNull().default(0),
  tourismCount: integer('tourism_count').notNull().default(0),
  toddlerCount: integer('toddler_count').notNull().default(0),
  posyanduCount: integer('posyandu_count').notNull().default(0),
  serviceRequestsMonth: integer('service_requests_month').notNull().default(0),
  isDemo: boolean('is_demo').default(true).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const villageAgendas = pgTable('village_agendas', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  eventDate: text('event_date').notNull(),
  location: text('location').notNull(),
  picName: text('pic_name').notNull(),
  status: text('status').notNull(),
  isDemo: boolean('is_demo').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: uuid('id').defaultRandom().primaryKey(),
  targetRole: text('target_role').notNull().default('ALL'),
  title: text('title').notNull(),
  message: text('message').notNull(),
  category: text('category').notNull(),
  severity: text('severity').notNull().default('info'),
  isRead: boolean('is_read').default(false).notNull(),
  isDemo: boolean('is_demo').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================================
// 3. KEUANGAN & APBDES
// ============================================================================

export const fiscalYears = pgTable('fiscal_years', {
  id: uuid('id').defaultRandom().primaryKey(),
  year: integer('year').notNull().unique(),
  status: text('status').notNull().default('ACTIVE'),
  isCurrent: boolean('is_current').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const fundingSources = pgTable('funding_sources', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
});

export const budgetAccounts = pgTable(
  'budget_accounts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    code: text('code').notNull().unique(),
    name: text('name').notNull(),
    accountType: text('account_type').notNull(), // PENDAPATAN | BELANJA | PEMBIAYAAN
    level: integer('level').notNull(), // 1 Bidang, 2 Subbidang, 3 Kegiatan
    parentCode: text('parent_code'),
    isEditable: boolean('is_editable').default(true).notNull(),
  },
  (table) => [
    index('idx_budget_accounts_type').on(table.accountType),
    index('idx_budget_accounts_code').on(table.code),
  ]
);

export const budgetEntries = pgTable(
  'budget_entries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    fiscalYearId: uuid('fiscal_year_id')
      .references(() => fiscalYears.id, { onDelete: 'cascade' })
      .notNull(),
    accountId: uuid('account_id')
      .references(() => budgetAccounts.id, { onDelete: 'restrict' })
      .notNull(),
    fundingSourceId: uuid('funding_source_id')
      .references(() => fundingSources.id, { onDelete: 'restrict' })
      .notNull(),
    versionType: text('version_type').notNull().default('AWAL'), // AWAL | PERUBAHAN
    activityName: text('activity_name').notNull(),
    description: text('description').notNull(),
    volume: numeric('volume', { precision: 14, scale: 2 }).notNull().default('1'),
    unit: text('unit').notNull().default('Paket'),
    unitPrice: bigint('unit_price', { mode: 'number' }).notNull().default(0),
    totalBudget: bigint('total_budget', { mode: 'number' }).notNull().default(0),
    realizedAmount: bigint('realized_amount', { mode: 'number' }).notNull().default(0),
    executorName: text('executor_name').notNull(),
    approvalStatus: text('approval_status').notNull().default('DISETUJUI'),
    hasEvidence: boolean('has_evidence').default(true).notNull(),
    isDemo: boolean('is_demo').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_budget_entries_year').on(table.fiscalYearId),
    index('idx_budget_entries_account').on(table.accountId),
  ]
);

export const budgetMonthlyTrends = pgTable(
  'budget_monthly_trends',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    fiscalYearId: uuid('fiscal_year_id')
      .references(() => fiscalYears.id, { onDelete: 'cascade' })
      .notNull(),
    monthIndex: integer('month_index').notNull(),
    monthLabel: text('month_label').notNull(),
    plannedCumulative: bigint('planned_cumulative', { mode: 'number' }).notNull(),
    realizedCumulative: bigint('realized_cumulative', { mode: 'number' }).notNull(),
    isDemo: boolean('is_demo').default(true).notNull(),
  },
  (table) => [index('idx_budget_monthly_year').on(table.fiscalYearId)]
);

// ============================================================================
// 4. INVENTARIS & ASET DESA
// ============================================================================

export const assetCategories = pgTable('asset_categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
});

export const villageAssets = pgTable(
  'village_assets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    inventoryCode: text('inventory_code').notNull().unique(),
    registerNumber: text('register_number').notNull(),
    name: text('name').notNull(),
    categoryId: uuid('category_id')
      .references(() => assetCategories.id, { onDelete: 'restrict' })
      .notNull(),
    brandModel: text('brand_model'),
    serialNumber: text('serial_number'),
    quantity: integer('quantity').notNull().default(1),
    unit: text('unit').notNull().default('Unit'),
    acquisitionYear: integer('acquisition_year').notNull(),
    acquisitionPrice: bigint('acquisition_price', { mode: 'number' }).notNull(),
    fundingSource: text('funding_source').notNull(),
    location: text('location').notNull(),
    custodianName: text('custodian_name').notNull(),
    condition: text('condition').notNull().default('Baik'),
    ownershipStatus: text('ownership_status').notNull().default('Milik Desa'),
    usageStatus: text('usage_status').notNull().default('Digunakan Operasional'),
    hasOwnershipDoc: boolean('has_ownership_doc').default(true).notNull(),
    lastInspectedAt: text('last_inspected_at'),
    notes: text('notes'),
    isDemo: boolean('is_demo').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_assets_category').on(table.categoryId),
    index('idx_assets_condition').on(table.condition),
    index('idx_assets_year').on(table.acquisitionYear),
  ]
);

// ============================================================================
// 5. DOCUMENT MANAGEMENT SYSTEM (DMS) & AUDIT BPK / APIP
// ============================================================================

export const documentCategories = pgTable('document_categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  folderSlug: text('folder_slug').notNull(),
});

export const documents = pgTable(
  'documents',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    docNumber: text('doc_number').notNull().unique(),
    title: text('title').notNull(),
    categoryId: uuid('category_id')
      .references(() => documentCategories.id, { onDelete: 'restrict' })
      .notNull(),
    subcategory: text('subcategory').notNull(),
    fiscalYear: integer('fiscal_year').notNull(),
    docDate: text('doc_date').notNull(),
    activityCode: text('activity_code'),
    accountCode: text('account_code'),
    fundingSource: text('funding_source'),
    transactionValue: bigint('transaction_value', { mode: 'number' }),
    executorName: text('executor_name'),
    status: text('status').notNull().default('Perlu Verifikasi'),
    version: integer('version').notNull().default(1),
    checksumSha256: text('checksum_sha256').notNull(),
    uploadedBy: text('uploaded_by').notNull(),
    isLocked: boolean('is_locked').default(false).notNull(),
    isDemo: boolean('is_demo').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_docs_category').on(table.categoryId),
    index('idx_docs_year').on(table.fiscalYear),
    index('idx_docs_status').on(table.status),
  ]
);

export const documentChecklistItems = pgTable(
  'document_checklist_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    activityName: text('activity_name').notNull(),
    fiscalYear: integer('fiscal_year').notNull(),
    requiredDocName: text('required_doc_name').notNull(),
    categoryCode: text('category_code').notNull(),
    status: text('status').notNull().default('Belum Lengkap'),
    linkedDocId: uuid('linked_doc_id').references(() => documents.id, {
      onDelete: 'set null',
    }),
    isDemo: boolean('is_demo').default(true).notNull(),
  },
  (table) => [index('idx_checklist_year').on(table.fiscalYear)]
);

export const auditRequests = pgTable(
  'audit_requests',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    requestNumber: text('request_number').notNull().unique(),
    auditorInstitution: text('auditor_institution').notNull(),
    auditYear: integer('audit_year').notNull(),
    title: text('title').notNull(),
    categoryCode: text('category_code').notNull(),
    dueDate: text('due_date').notNull(),
    assigneeName: text('assignee_name').notNull(),
    status: text('status').notNull().default('Requested'),
    submittedAt: text('submitted_at'),
    followUpNote: text('follow_up_note'),
    isDemo: boolean('is_demo').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_audit_req_year').on(table.auditYear),
    index('idx_audit_req_status').on(table.status),
  ]
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    actorEmail: text('actor_email').notNull(),
    actorRole: text('actor_role').notNull(),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull(),
    beforeValue: text('before_value'),
    afterValue: text('after_value'),
    ipAddress: text('ip_address'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_audit_logs_created').on(table.createdAt),
    index('idx_audit_logs_entity').on(table.entityType),
  ]
);

// ============================================================================
// RELATIONS
// ============================================================================

export const rolePermissionsRelations = relations(rolePermissions, ({ one }) => ({
  role: one(roles, { fields: [rolePermissions.roleId], references: [roles.id] }),
  permission: one(permissions, {
    fields: [rolePermissions.permissionId],
    references: [permissions.id],
  }),
}));

export const budgetEntriesRelations = relations(budgetEntries, ({ one }) => ({
  fiscalYear: one(fiscalYears, {
    fields: [budgetEntries.fiscalYearId],
    references: [fiscalYears.id],
  }),
  account: one(budgetAccounts, {
    fields: [budgetEntries.accountId],
    references: [budgetAccounts.id],
  }),
  fundingSource: one(fundingSources, {
    fields: [budgetEntries.fundingSourceId],
    references: [fundingSources.id],
  }),
}));

export const villageAssetsRelations = relations(villageAssets, ({ one }) => ({
  category: one(assetCategories, {
    fields: [villageAssets.categoryId],
    references: [assetCategories.id],
  }),
}));

export const documentsRelations = relations(documents, ({ one }) => ({
  category: one(documentCategories, {
    fields: [documents.categoryId],
    references: [documentCategories.id],
  }),
}));
