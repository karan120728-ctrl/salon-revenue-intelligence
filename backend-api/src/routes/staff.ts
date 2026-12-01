import { FastifyInstance, FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../prisma';

const staffRoutes: FastifyPluginAsync = async (server: FastifyInstance) => {
  server.get('/', { preValidation: [(server as unknown as { authenticate: (req: FastifyRequest, rep: FastifyReply) => Promise<void> }).authenticate] }, async (request) => {
    const user = request.user as { salonId: string };
    const staffMembers = await prisma.staff.findMany({
      where: { salonId: user.salonId },
      orderBy: { name: 'asc' }
    });
    return { success: true, data: staffMembers };
  });

  server.post('/', { preValidation: [(server as unknown as { authenticate: (req: FastifyRequest, rep: FastifyReply) => Promise<void> }).authenticate] }, async (request, reply) => {
    const user = request.user as { salonId: string };
    const body = (request.body || {}) as { name?: unknown; role?: unknown; rating?: unknown; rebookRate?: unknown };

    if (typeof body.name !== 'string' || body.name.trim().length === 0 || typeof body.role !== 'string' || body.role.trim().length === 0) {
      return reply.code(400).send({ success: false, message: 'Staff name and role are required' });
    }

    const staffMember = await prisma.staff.create({
      data: {
        name: body.name.trim(),
        role: body.role.trim(),
        ...(typeof body.rating === 'number' && Number.isFinite(body.rating) ? { rating: Math.min(5, Math.max(0, body.rating)) } : {}),
        ...(typeof body.rebookRate === 'number' && Number.isFinite(body.rebookRate) ? { rebookRate: Math.min(100, Math.max(0, body.rebookRate)) } : {}),
        salonId: user.salonId
      }
    });

    return { success: true, data: staffMember };
  });
};

export default staffRoutes;
