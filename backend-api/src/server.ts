import 'dotenv/config';
import fastify, { FastifyRequest, FastifyReply } from 'fastify';
import cors from '@fastify/cors';
import fastifyJwt from '@fastify/jwt';

import authRoutes from './routes/auth';
import customerRoutes from './routes/customers';
import staffRoutes from './routes/staff';
import serviceRoutes from './routes/services';
import appointmentRoutes from './routes/appointments';
import paymentRoutes from './routes/payments';
import inventoryRoutes from './routes/inventory';
import analyticsRoutes from './routes/analytics';
import aiRoutes from './routes/ai';
import importRoutes from './routes/import';
import adminRoutes from './routes/admin';

const isProd = process.env.NODE_ENV === 'production';
const jwtSecret = process.env.JWT_SECRET;
if (isProd && !jwtSecret) {
  throw new Error('FATAL: JWT_SECRET environment variable must be set in production.');
}

const server = fastify({
  logger: true,
  bodyLimit: 5 * 1024 * 1024, // 5MB max request payload
});

// ── In-memory sliding-window rate limiter (zero extra dependencies) ───────────
const rateHits = new Map<string, { count: number; resetAt: number }>();
const RATE_CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of rateHits.entries()) {
    if (entry.resetAt <= now) rateHits.delete(key);
  }
}, RATE_CLEANUP_INTERVAL_MS).unref();

server.addHook('onRequest', async (request, reply) => {
  if (request.url === '/health') return;
  const now = Date.now();
  const isAuth = request.url.startsWith('/auth/');
  const isAi = request.url.startsWith('/api/ai/');
  const bucket = isAuth ? 'auth' : isAi ? 'ai' : 'api';
  const limit = isAuth ? 20 : isAi ? 30 : 200;
  const windowMs = 60 * 1000;
  const key = `${bucket}:${request.ip}`;

  const current = rateHits.get(key);
  if (!current || current.resetAt <= now) {
    rateHits.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  current.count += 1;
  if (current.count > limit) {
    return reply.code(429).send({
      success: false,
      message: 'Too many requests. Please wait a minute and try again.',
    });
  }
});

// ── Security headers ──────────────────────────────────────────────────────────
server.addHook('onSend', async (_request, reply) => {
  reply.header('X-Content-Type-Options', 'nosniff');
  reply.header('X-Frame-Options', 'DENY');
  reply.header('Referrer-Policy', 'strict-origin-when-cross-origin');
});

// ── Plugins ──────────────────────────────────────────────────────────────────
server.register(cors, { origin: process.env.CORS_ORIGIN || '*' });

server.register(fastifyJwt, {
  secret: jwtSecret || 'dev-secret-change-in-production',
});

// Decorate with authenticate hook — every protected route calls this
server.decorate('authenticate', async function (request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
  } catch (err) {
    reply.send(err);
  }
});

// ── Routes (Operational) ────────────────────────────────────────────────────────
server.register(authRoutes, { prefix: '/auth' });

server.register(async (api) => {
  api.register(customerRoutes, { prefix: '/customers' });
  api.register(staffRoutes, { prefix: '/staff' });
  api.register(serviceRoutes, { prefix: '/services' });
  api.register(appointmentRoutes, { prefix: '/appointments' });
  api.register(paymentRoutes, { prefix: '/payments' });
  api.register(inventoryRoutes, { prefix: '/inventory' });
  api.register(importRoutes, { prefix: '/import' });
}, { prefix: '/api' });

// ── Routes (Analytics Engine) ───────────────────────────────────────────────
server.register(analyticsRoutes, { prefix: '/api/analytics' });

// ── Routes (AI Advisor) — separate from analytics, own capability namespace ──
server.register(aiRoutes, { prefix: '/api/ai' });

// ── Routes (Platform Admin) — strictly ADMIN role, no salon client data ─────
server.register(adminRoutes, { prefix: '/api/admin' });

// Health check (public)
server.get('/health', async () => ({ status: 'ok', message: 'Salon API is running 🚀' }));

// ── Start ─────────────────────────────────────────────────────────────────────
const start = async () => {
  try {
    const port = parseInt(process.env.PORT || '3001', 10);
    await server.listen({ port, host: '0.0.0.0' });
    console.log(`✅ Server started on http://localhost:${port}`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

start();
