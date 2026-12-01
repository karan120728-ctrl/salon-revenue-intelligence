import { FastifyInstance, FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../prisma';

const paymentRoutes: FastifyPluginAsync = async (server: FastifyInstance) => {
  server.get('/', { preValidation: [(server as unknown as { authenticate: (req: FastifyRequest, rep: FastifyReply) => Promise<void> }).authenticate] }, async (request) => {
    const user = request.user as { salonId: string };
    const payments = await prisma.payment.findMany({
      where: { salonId: user.salonId },
      include: { customer: true },
      orderBy: { paymentDate: 'desc' }
    });
    return { success: true, data: payments };
  });

  server.post('/', { preValidation: [(server as unknown as { authenticate: (req: FastifyRequest, rep: FastifyReply) => Promise<void> }).authenticate] }, async (request, reply) => {
    const user = request.user as { salonId: string };
    const body = (request.body || {}) as {
      amount?: unknown;
      customerId?: unknown;
      appointmentId?: unknown;
      method?: unknown;
    };

    if (typeof body.amount !== 'number' || !Number.isFinite(body.amount) || typeof body.customerId !== 'string') {
      return reply.code(400).send({ success: false, message: 'Valid amount and customerId are required' });
    }

    // IDOR guard: verify customer (and optional appointment) belong to this salon
    const customer = await prisma.customer.findFirst({
      where: { id: body.customerId, salonId: user.salonId },
      select: { id: true },
    });
    if (!customer) {
      return reply.code(403).send({ success: false, message: 'Customer does not belong to your salon' });
    }

    let validAppointmentId: string | undefined;
    if (typeof body.appointmentId === 'string' && body.appointmentId.trim()) {
      const appt = await prisma.appointment.findFirst({
        where: { id: body.appointmentId, salonId: user.salonId },
        select: { id: true },
      });
      if (!appt) {
        return reply.code(403).send({ success: false, message: 'Appointment does not belong to your salon' });
      }
      validAppointmentId = appt.id;
    }

    const payment = await prisma.payment.create({
      data: {
        amount: body.amount,
        customerId: customer.id,
        appointmentId: validAppointmentId,
        method: typeof body.method === 'string' && body.method.trim() ? body.method.trim() : 'CARD',
        salonId: user.salonId
      }
    });

    return { success: true, data: payment };
  });
};

export default paymentRoutes;
