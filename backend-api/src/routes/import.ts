import { FastifyInstance, FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify';
import { AmbiguousDateError, ImportService, DateOrder, DecimalSep } from '../services/importService';

const importRoutes: FastifyPluginAsync = async (server: FastifyInstance) => {
  server.addHook(
    'preValidation',
    (server as unknown as { authenticate: (req: FastifyRequest, rep: FastifyReply) => Promise<void> }).authenticate
  );

  // POST /api/import — authenticated in-app CSV import (supports dry-run preview)
  server.post('/', async (request, reply) => {
    const user = request.user as { salonId: string };
    const body = (request.body || {}) as {
      csvText?: unknown;
      locale?: unknown;
      decimal?: unknown;
      dryRun?: unknown;
    };

    if (typeof body.csvText !== 'string' || body.csvText.trim().length === 0) {
      return reply.code(400).send({ success: false, message: 'csvText is required.' });
    }

    let locale: DateOrder | undefined;
    if (body.locale === 'DMY' || body.locale === 'MDY') {
      locale = body.locale;
    }

    let decimal: DecimalSep | undefined;
    if (body.decimal === 'period' || body.decimal === 'comma') {
      decimal = body.decimal;
    }

    try {
      const summary = await ImportService.runCsvImport(user.salonId, {
        csvText: body.csvText,
        locale,
        decimal,
        dryRun: body.dryRun === true,
      });
      return { success: true, data: summary };
    } catch (err: unknown) {
      if (err instanceof AmbiguousDateError) {
        return reply.code(400).send({
          success: false,
          code: err.code,
          message: err.message,
          samples: err.samples,
        });
      }
      const message = err instanceof Error ? err.message : 'Failed to import CSV.';
      return reply.code(400).send({ success: false, message });
    }
  });
};

export default importRoutes;
