import { Request, Response, NextFunction } from 'express';
import { DecodedIdToken } from 'firebase-admin/auth';
import { count, eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { auditLogs, users } from '../db/schema.ts';
import {
  hasPermission,
  OWNER_EMAIL,
  PermissionCode,
  ROLE_MAP,
  RoleCode,
} from '../lib/rbac.ts';

export interface DbUserRecord {
  id: string;
  uid: string;
  email: string;
  fullName: string;
  roleCode: string;
  positionTitle: string;
  isActive: boolean;
}

export interface AuthRequest extends Request {
  firebaseUser?: DecodedIdToken;
  dbUser?: DbUserRecord;
}

async function syncAuthenticatedUser(decoded: DecodedIdToken): Promise<DbUserRecord> {
  const email = (decoded.email || '').trim();
  const normalizedEmail = email.toLowerCase();
  const fullName = decoded.name || email.split('@')[0] || 'Pengguna Desa';

  const existing = await db
    .select()
    .from(users)
    .where(eq(users.uid, decoded.uid))
    .limit(1);

  if (existing.length > 0) {
    const user = existing[0];
    // Ensure owner email always has SUPER_ADMIN access if not manually downgraded
    if (
      normalizedEmail === OWNER_EMAIL.toLowerCase() &&
      user.roleCode !== 'SUPER_ADMIN'
    ) {
      const updated = await db
        .update(users)
        .set({ roleCode: 'SUPER_ADMIN', positionTitle: 'Super Admin Desa', updatedAt: new Date() })
        .where(eq(users.id, user.id))
        .returning();
      return updated[0];
    }
    return user;
  }

  // First user or designated owner becomes SUPER_ADMIN; others default to MASYARAKAT
  const [{ totalUsers }] = await db.select({ totalUsers: count() }).from(users);
  const isOwner =
    normalizedEmail === OWNER_EMAIL.toLowerCase() || Number(totalUsers) === 0;
  const defaultRole: RoleCode = isOwner ? 'SUPER_ADMIN' : 'MASYARAKAT';
  const positionTitle = isOwner
    ? 'Super Admin Sistem Desa'
    : ROLE_MAP[defaultRole].name;

  const inserted = await db
    .insert(users)
    .values({
      uid: decoded.uid,
      email: email || `${decoded.uid}@smartvillage.local`,
      fullName,
      roleCode: defaultRole,
      positionTitle,
      isActive: true,
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email: email || `${decoded.uid}@smartvillage.local`,
        fullName,
        updatedAt: new Date(),
      },
    })
    .returning();

  return inserted[0];
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Akses ditolak: Token autentikasi tidak ditemukan.',
    });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    const dbUser = await syncAuthenticatedUser(decodedToken);

    if (!dbUser.isActive) {
      return res.status(403).json({
        error: 'Akun dinonaktifkan. Hubungi Super Admin desa.',
      });
    }

    req.firebaseUser = decodedToken;
    req.dbUser = dbUser;
    next();
  } catch (error) {
    console.error('Token verification failed:', error);
    return res.status(401).json({
      error: 'Sesi tidak valid atau kedaluwarsa. Silakan login kembali.',
    });
  }
};

export const requirePermission = (permission: PermissionCode) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const user = req.dbUser;
    if (!user) {
      return res.status(401).json({ error: 'Autentikasi diperlukan.' });
    }

    // Strict server-side least-privilege enforcement
    if (!hasPermission(user.roleCode, permission)) {
      return res.status(403).json({
        error: `Akses ditolak: Peran ${user.roleCode} tidak memiliki izin (${permission}).`,
      });
    }

    next();
  };
};

export async function recordAuditLog(params: {
  user?: DbUserRecord;
  action: string;
  entityType: string;
  entityId: string;
  beforeValue?: unknown;
  afterValue?: unknown;
  ipAddress?: string;
}) {
  try {
    await db.insert(auditLogs).values({
      userId: params.user?.id ?? null,
      actorEmail: params.user?.email ?? 'system@smartvillage.local',
      actorRole: params.user?.roleCode ?? 'SYSTEM',
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      beforeValue: params.beforeValue ? JSON.stringify(params.beforeValue) : null,
      afterValue: params.afterValue ? JSON.stringify(params.afterValue) : null,
      ipAddress: params.ipAddress ?? 'internal',
    });
  } catch (err) {
    console.error('Failed to write immutable audit log:', err);
  }
}
