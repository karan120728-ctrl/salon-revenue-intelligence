import { FastifyInstance, FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../prisma';

const serviceRoutes: FastifyPluginAsync = async (server: FastifyInstance) => {
  server.get('/', { preValidation: [(server as unknown as { authenticate: (req: FastifyRequest, rep: FastifyReply) => Promise<void> }).authenticate] }, async (request) => {
    const user = request.user as { salonId: string };
    const services = await prisma.service.findMany({
      where: { salonId: user.salonId },
      orderBy: { name: 'asc' }
    });
    return { success: true, data: services };
  });

  server.post('/', { preValidation: [(server as unknown as { authenticate: (req: FastifyRequest, rep: FastifyReply) => Promise<void> }).authenticate] }, async (request, reply) => {
    const user = request.user as { salonId: string };
    const body = (request.body || {}) as { name?: unknown; price?: unknown; duration?: unknown; description?: unknown };

    if (typeof body.name !== 'string' || body.name.trim().length === 0 || typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price < 0) {
      return reply.code(400).send({ success: false, message: 'Valid service name and non-negative price are required' });
    }

    const service = await prisma.service.create({
      data: {
        name: body.name.trim(),
        price: body.price,
        ...(typeof body.duration === 'number' && Number.isFinite(body.duration) && body.duration > 0 ? { duration: Math.round(body.duration) } : {}),
        ...(typeof body.description === 'string' && body.description.trim() ? { description: body.description.trim() } : {}),
        salonId: user.salonId
      }
    });

    return { success: true, data: service };
  });
};

export default serviceRoutes;
