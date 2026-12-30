import crypto from 'crypto';
import { FastifyInstance, FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../prisma';

const ADMIN_SESSION_TTL = '12h';

function hashCode(code: string): string {
  return crypto.createHash('sha256').update(code.trim()).digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

const adminRoutes: FastifyPluginAsync = async (server: FastifyInstance) => {
  const authenticate = (server as unknown as {
    authenticate: (req: FastifyRequest, rep: FastifyReply) => Promise<void>;
  }).authenticate;

  const requireAdmin = async (request: FastifyRequest, reply: FastifyReply) => {
    await authenticate(request, reply);
    if (reply.sent) return;
    const user = request.user as { role?: string } | undefined;
    if (!user || user.role !== 'ADMIN') {
      return reply.code(403).send({ success: false, message: 'Admin access required.' });
    }
  };

  // POST /api/admin/login — separate admin login using ADMIN_EMAIL & ADMIN_PASSWORD env vars
  server.post('/login', async (request, reply) => {
    const body = (request.body || {}) as { email?: unknown; password?: unknown };
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    const expectedEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const expectedPassword = process.env.ADMIN_PASSWORD || '';

    if (!expectedEmail || !expectedPassword) {
      return reply.code(503).send({
        success: false,
        message: 'Admin login is not configured on the server (set ADMIN_EMAIL and ADMIN_PASSWORD).',
      });
    }

    if (!email || !password || !safeEqual(email, expectedEmail) || !safeEqual(password, expectedPassword)) {
      return reply.code(401).send({ success: false, message: 'Invalid admin credentials.' });
    }

    const token = server.jwt.sign(
      { id: 'platform-admin', salonId: 'platform-admin', role: 'ADMIN', name: 'Platform Admin' },
      { expiresIn: ADMIN_SESSION_TTL }
    );

    return reply.send({ success: true, token, user: { email: expectedEmail, role: 'ADMIN', name: 'Platform Admin' } });
  });

  // POST /api/admin/verify-code — public (rate-limited by server.ts) to validate a CSV import access code
  server.post('/verify-code', async (request, reply) => {
    const body = (request.body || {}) as { code?: unknown };
    const rawCode = typeof body.code === 'string' ? body.code.trim() : '';
    if (rawCode.length < 6 || rawCode.length > 100) {
      return reply.code(400).send({ valid: false, message: 'Invalid access code.' });
    }

    const record = await prisma.accessCode.findUnique({ where: { codeHash: hashCode(rawCode) } });
    if (!record || record.revokedAt || record.expiresAt <= new Date()) {
      return reply.code(403).send({ valid: false, message: 'Access code is invalid, revoked, or expired.' });
    }

    await prisma.accessCode.update({
      where: { id: record.id },
      data: { usedCount: { increment: 1 }, lastUsedAt: new Date() },
    });

    return reply.send({ valid: true, label: record.label, expiresAt: record.expiresAt.toISOString() });
  });

  // GET /api/admin/overview — platform metadata ONLY (zero salon customer or revenue data)
  server.get('/overview', { preValidation: [requireAdmin] }, async () => {
    const now = new Date();
    const [totalSalons, activeCodes, totalLeads, totalImports, salons, codes, leads] = await Promise.all([
      prisma.salon.count(),
      prisma.accessCode.count({ where: { revokedAt: null, expiresAt: { gt: now } } }),
      prisma.leakReportLead.count(),
      prisma.importLog.count(),
      prisma.salon.findMany({
        select: {
          id: true,
          name: true,
          createdAt: true,
          users: { select: { email: true, role: true }, take: 3 },
          _count: { select: { importLogs: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.accessCode.findMany({
        select: {
          id: true,
          codePrefix: true,
          label: true,
          expiresAt: true,
          revokedAt: true,
          usedCount: true,
          lastUsedAt: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.leakReportLead.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);

    return {
      success: true,
      data: {
        stats: { totalSalons, activeCodes, totalLeads, totalImports },
        salons,
        codes,
        leads,
      },
    };
  });

  // POST /api/admin/codes — generate a new 1-click expiring access code
  server.post('/codes', { preValidation: [requireAdmin] }, async (request, reply) => {
    const body = (request.body || {}) as { label?: unknown; expiresInDays?: unknown };
    const label = typeof body.label === 'string' && body.label.trim() ? body.label.trim().slice(0, 80) : 'Salon Trial';
    const days = typeof body.expiresInDays === 'number' && Number.isFinite(body.expiresInDays)
      ? Math.min(90, Math.max(1, Math.round(body.expiresInDays)))
      : 7;

    const rawCode = `MR-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

    const created = await prisma.accessCode.create({
      data: {
        codeHash: hashCode(rawCode),
        codePrefix: rawCode.slice(0, 7) + '…',
        label,
        expiresAt,
      },
      select: {
        id: true,
        codePrefix: true,
        label: true,
        expiresAt: true,
        revokedAt: true,
        usedCount: true,
        lastUsedAt: true,
        createdAt: true,
      },
    });

    return reply.send({ success: true, data: { ...created, plainCode: rawCode } });
  });

  // POST /api/admin/codes/:id/revoke — immediately revoke an access code
  server.post('/codes/:id/revoke', { preValidation: [requireAdmin] }, async (request, reply) => {
    const params = request.params as { id?: string };
    if (!params.id) {
      return reply.code(400).send({ success: false, message: 'Code ID required.' });
    }
    await prisma.accessCode.update({
      where: { id: params.id },
      data: { revokedAt: new Date() },
    });
    return reply.send({ success: true });
  });
};

export default adminRoutes;
