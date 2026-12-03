import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  createAssetRecord,
  createBudgetEntryRecord,
  createDocumentRecord,
  getApbdesData,
  getAssetsData,
  getDocumentsAndAuditData,
  getKepalaDesaDashboardData,
  getPublicOverviewData,
  getUsersAndRolesData,
  updateAuditRequestStatusRecord,
  updateUserRoleRecord,
} from './src/db/queries.ts';
import {
  AuthRequest,
  recordAuditLog,
  requireAuth,
  requirePermission,
} from './src/middleware/auth.ts';
import {
  createAssetSchema,
  createBudgetEntrySchema,
  createDocumentSchema,
  updateAuditRequestStatusSchema,
  updateUserRoleSchema,
} from './src/lib/validations.ts';
import { ROLE_MAP } from './src/lib/rbac.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', true);
app.use(express.json({ limit: '1mb' }));

// Lightweight in-memory rate limiter for API routes
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function apiRateLimiter(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
    return next();
  }
  bucket.count += 1;
  if (bucket.count > 180) {
    return res.status(429).json({
      error: 'Terlalu banyak permintaan. Silakan tunggu beberapa saat.',
    });
  }
  next();
}

app.use('/api', apiRateLimiter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'smart-village', timestamp: new Date().toISOString() });
});

// Public aggregated overview (anonymized / non-sensitive DEMO summary)
app.get('/api/public/overview', async (_req, res) => {
  try {
    const data = await getPublicOverviewData();
    res.json(data);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal memuat ringkasan publik.';
    res.status(500).json({ error: msg });
  }
});

// Authenticated user profile + RBAC permissions
app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
  const user = req.dbUser!;
  const roleDef = ROLE_MAP[user.roleCode] ?? ROLE_MAP.MASYARAKAT;
  res.json({
    user: {
      id: user.id,
      uid: user.uid,
      email: user.email,
      fullName: user.fullName,
      roleCode: user.roleCode,
      roleName: roleDef.name,
      roleDescription: roleDef.description,
      positionTitle: user.positionTitle,
      permissions: roleDef.permissions,
    },
  });
});

// 1. Dashboard Kepala Desa
app.get(
  '/api/dashboard/kepala-desa',
  requireAuth,
  requirePermission('dashboard:view'),
  async (_req: AuthRequest, res) => {
    try {
      const data = await getKepalaDesaDashboardData();
      res.json(data);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal memuat dashboard Kepala Desa.';
      res.status(500).json({ error: msg });
    }
  }
);

// 2. Dashboard & Pengelolaan APBDes
app.get(
  '/api/finance/apbdes',
  requireAuth,
  requirePermission('finance:view'),
  async (req: AuthRequest, res) => {
    try {
      const yearParam = req.query.year ? Number(req.query.year) : undefined;
      const versionType = typeof req.query.version === 'string' ? req.query.version : 'AWAL';
      const data = await getApbdesData(yearParam, versionType);
      res.json(data);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal memuat data APBDes.';
      res.status(500).json({ error: msg });
    }
  }
);

app.post(
  '/api/finance/apbdes',
  requireAuth,
  requirePermission('finance:write'),
  async (req: AuthRequest, res) => {
    const parsed = createBudgetEntrySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Data input anggaran tidak valid.',
      });
    }

    try {
      const created = await createBudgetEntryRecord(parsed.data);
      await recordAuditLog({
        user: req.dbUser,
        action: 'CREATE_BUDGET_ENTRY',
        entityType: 'BUDGET_ENTRY',
        entityId: created.id,
        afterValue: {
          activityName: created.activityName,
          totalBudget: created.totalBudget,
          accountCode: parsed.data.accountCode,
        },
        ipAddress: req.ip,
      });
      res.status(201).json({ entry: created });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal menyimpan entri APBDes.';
      res.status(400).json({ error: msg });
    }
  }
);

// 3. Dashboard Inventaris & Aset Desa
app.get(
  '/api/assets',
  requireAuth,
  requirePermission('assets:view'),
  async (req: AuthRequest, res) => {
    try {
      const data = await getAssetsData({
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        condition: typeof req.query.condition === 'string' ? req.query.condition : undefined,
      });
      res.json(data);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal memuat inventaris aset.';
      res.status(500).json({ error: msg });
    }
  }
);

app.post(
  '/api/assets',
  requireAuth,
  requirePermission('assets:write'),
  async (req: AuthRequest, res) => {
    const parsed = createAssetSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Data aset tidak valid.',
      });
    }

    try {
      const created = await createAssetRecord(parsed.data);
      await recordAuditLog({
        user: req.dbUser,
        action: 'CREATE_VILLAGE_ASSET',
        entityType: 'VILLAGE_ASSET',
        entityId: created.id,
        afterValue: {
          inventoryCode: created.inventoryCode,
          name: created.name,
          acquisitionPrice: created.acquisitionPrice,
        },
        ipAddress: req.ip,
      });
      res.status(201).json({ asset: created });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal menambahkan aset desa.';
      res.status(400).json({ error: msg });
    }
  }
);

// 4. Pusat Dokumen (DMS) & Audit Readiness BPK/APIP
app.get(
  '/api/documents/audit-center',
  requireAuth,
  requirePermission('documents:view'),
  async (req: AuthRequest, res) => {
    try {
      const year = req.query.year ? Number(req.query.year) : undefined;
      const data = await getDocumentsAndAuditData({
        year: year && !Number.isNaN(year) ? year : undefined,
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        status: typeof req.query.status === 'string' ? req.query.status : undefined,
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
      });

      await recordAuditLog({
        user: req.dbUser,
        action: 'ACCESS_AUDIT_CENTER',
        entityType: 'DMS_AUDIT_CENTER',
        entityId: String(year ?? 'ALL'),
        ipAddress: req.ip,
      });

      res.json(data);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal memuat pusat dokumen & audit.';
      res.status(500).json({ error: msg });
    }
  }
);

app.post(
  '/api/documents/register',
  requireAuth,
  requirePermission('documents:write'),
  async (req: AuthRequest, res) => {
    const parsed = createDocumentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Metadata dokumen tidak valid.',
      });
    }

    try {
      const created = await createDocumentRecord(parsed.data, req.dbUser!.email);
      await recordAuditLog({
        user: req.dbUser,
        action: 'REGISTER_DOCUMENT',
        entityType: 'DOCUMENT',
        entityId: created.id,
        afterValue: {
          docNumber: created.docNumber,
          title: created.title,
          checksumSha256: created.checksumSha256,
        },
        ipAddress: req.ip,
      });
      res.status(201).json({ document: created });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal mendaftarkan dokumen.';
      res.status(400).json({ error: msg });
    }
  }
);

app.patch(
  '/api/audit-requests/:id/status',
  requireAuth,
  requirePermission('audit:manage'),
  async (req: AuthRequest, res) => {
    const parsed = updateAuditRequestStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Status permintaan audit tidak valid.',
      });
    }

    try {
      const { before, after } = await updateAuditRequestStatusRecord(
        req.params.id,
        parsed.data.status,
        parsed.data.followUpNote
      );
      await recordAuditLog({
        user: req.dbUser,
        action: 'UPDATE_AUDIT_REQUEST_STATUS',
        entityType: 'AUDIT_REQUEST',
        entityId: after.id,
        beforeValue: { status: before.status },
        afterValue: { status: after.status, followUpNote: after.followUpNote },
        ipAddress: req.ip,
      });
      res.json({ auditRequest: after });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal memperbarui status permintaan audit.';
      res.status(400).json({ error: msg });
    }
  }
);

// 5. Pengguna & RBAC Management (Super Admin only)
app.get(
  '/api/users',
  requireAuth,
  requirePermission('users:manage'),
  async (_req: AuthRequest, res) => {
    try {
      const data = await getUsersAndRolesData();
      res.json(data);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal memuat daftar pengguna.';
      res.status(500).json({ error: msg });
    }
  }
);

app.patch(
  '/api/users/:id/role',
  requireAuth,
  requirePermission('users:manage'),
  async (req: AuthRequest, res) => {
    const parsed = updateUserRoleSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Data peran tidak valid.',
      });
    }

    try {
      const { before, after } = await updateUserRoleRecord(
        req.params.id,
        parsed.data.roleCode,
        parsed.data.positionTitle,
        parsed.data.isActive
      );
      await recordAuditLog({
        user: req.dbUser,
        action: 'UPDATE_USER_RBAC_ROLE',
        entityType: 'USER',
        entityId: after.id,
        beforeValue: { roleCode: before.roleCode, isActive: before.isActive },
        afterValue: { roleCode: after.roleCode, isActive: after.isActive },
        ipAddress: req.ip,
      });
      res.json({ user: after });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Gagal mengubah peran pengguna.';
      res.status(400).json({ error: msg });
    }
  }
);

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SMART VILLAGE server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
