import { FastifyInstance, FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../prisma';

const appointmentRoutes: FastifyPluginAsync = async (server: FastifyInstance) => {
  server.get('/', { preValidation: [(server as unknown as { authenticate: (req: FastifyRequest, rep: FastifyReply) => Promise<void> }).authenticate] }, async (request) => {
    const user = request.user as { salonId: string };
    const appointments = await prisma.appointment.findMany({
      where: { salonId: user.salonId },
      include: {
        customer: true,
        staff: true,
        services: { include: { service: true } }
      },
      orderBy: { date: 'desc' }
    });
    return { success: true, data: appointments };
  });

  server.post('/', { preValidation: [(server as unknown as { authenticate: (req: FastifyRequest, rep: FastifyReply) => Promise<void> }).authenticate] }, async (request, reply) => {
    const user = request.user as { salonId: string };
    const body = (request.body || {}) as {
      customerId?: unknown;
      staffId?: unknown;
      date?: unknown;
      serviceIds?: unknown;
    };

    if (
      typeof body.customerId !== 'string' ||
      typeof body.staffId !== 'string' ||
      typeof body.date !== 'string' ||
      !Array.isArray(body.serviceIds) ||
      body.serviceIds.length === 0 ||
      !body.serviceIds.every(id => typeof id === 'string')
    ) {
      return reply.code(400).send({ success: false, message: 'Invalid appointment payload' });
    }

    const parsedDate = new Date(body.date);
    if (Number.isNaN(parsedDate.getTime())) {
      return reply.code(400).send({ success: false, message: 'Invalid appointment date' });
    }

    const serviceIds = body.serviceIds as string[];

    // IDOR guard: verify customer, staff, and all services belong to this salon
    const [customer, staff, services] = await Promise.all([
      prisma.customer.findFirst({ where: { id: body.customerId, salonId: user.salonId }, select: { id: true } }),
      prisma.staff.findFirst({ where: { id: body.staffId, salonId: user.salonId }, select: { id: true } }),
      prisma.service.findMany({ where: { id: { in: serviceIds }, salonId: user.salonId }, select: { id: true, price: true } }),
    ]);

    if (!customer || !staff || services.length !== serviceIds.length) {
      return reply.code(403).send({ success: false, message: 'Referenced customer, staff, or service does not belong to your salon' });
    }

    const priceById = new Map(services.map(s => [s.id, s.price]));

    const appointment = await prisma.appointment.create({
      data: {
        salonId: user.salonId,
        customerId: customer.id,
        staffId: staff.id,
        date: parsedDate,
        services: {
          create: serviceIds.map(serviceId => ({
            service: { connect: { id: serviceId } },
            priceAtBooking: priceById.get(serviceId) ?? 0
          }))
        }
      }
    });

    return { success: true, data: appointment };
  });
};

export default appointmentRoutes;
