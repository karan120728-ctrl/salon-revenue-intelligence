import { FastifyInstance, FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../prisma';

const customerRoutes: FastifyPluginAsync = async (server: FastifyInstance) => {
  server.get('/', { preValidation: [(server as unknown as { authenticate: (req: FastifyRequest, rep: FastifyReply) => Promise<void> }).authenticate] }, async (request) => {
    const user = request.user as { salonId: string };
    const customers = await prisma.customer.findMany({
      where: { salonId: user.salonId },
      orderBy: { ltv: 'desc' }
    });
    return { success: true, data: customers };
  });

  server.post('/', { preValidation: [(server as unknown as { authenticate: (req: FastifyRequest, rep: FastifyReply) => Promise<void> }).authenticate] }, async (request, reply) => {
    const user = request.user as { salonId: string };
    const body = (request.body || {}) as { name?: unknown; email?: unknown; phone?: unknown };

    if (typeof body.name !== 'string' || body.name.trim().length === 0) {
      return reply.code(400).send({ success: false, message: 'Customer name is required' });
    }

    const customer = await prisma.customer.create({
      data: {
        name: body.name.trim(),
        email: typeof body.email === 'string' && body.email.trim() ? body.email.trim().toLowerCase() : undefined,
        phone: typeof body.phone === 'string' && body.phone.trim() ? body.phone.trim() : undefined,
        salonId: user.salonId
      }
    });

    return { success: true, data: customer };
  });
};

export default customerRoutes;
