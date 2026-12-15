import crypto from 'crypto';
import { prisma } from '../prisma';

export type DateOrder = 'DMY' | 'MDY';
export type DecimalSep = 'period' | 'comma';

export interface ImportOptions {
  csvText: string;
  locale?: DateOrder;
  decimal?: DecimalSep;
  dryRun?: boolean;
}

export interface ImportSummary {
  sourceSystem: string;
  sourceDisplayName: string;
  dateOrder: DateOrder;
  dryRun: boolean;
  rowsParsed: number;
  staffCount: number;
  servicesCount: number;
  customersCount: number;
  appointmentsCount: number;
  paymentsCount: number;
  bookedValue: number;
  verifiedRevenue: number;
  dateRangeStart: string | null;
  dateRangeEnd: string | null;
  warnings: string[];
}

export class AmbiguousDateError extends Error {
  readonly code = 'AMBIGUOUS_DATE';
  readonly samples: string[];
  constructor(samples: string[]) {
    super('Ambiguous dates found (both day and month <= 12). Please select DD/MM/YYYY or MM/DD/YYYY.');
    this.samples = samples;
  }
}

function sanitizeCellText(raw: string, maxLen = 80): string {
  if (!raw) return '';
  // Strip leading spreadsheet formula triggers (=, +, -, @, tab, CR) and cap length
  const stripped = raw.trim().replace(/^[=+\-@\t\r]+/, '').trim();
  return stripped.slice(0, maxLen);
}

export function parseCSV(content: string): { headers: string[]; rows: Record<string, string>[] } {
  if (content.includes('\0')) {
    throw new Error('Invalid file: binary or null bytes detected. Please upload a plain UTF-8 .csv file.');
  }
  const lines = content.split(/\r?\n/).filter(l => l.trim() !== '');
  if (lines.length < 2) {
    throw new Error('CSV must have a header row and at least one data row.');
  }

  const parseLine = (line: string): string[] => {
    const result: string[] = [];
    let inQuote = false;
    let field = '';
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuote && line[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuote = !inQuote;
        }
      } else if (ch === ',' && !inQuote) {
        result.push(field);
        field = '';
      } else {
        field += ch;
      }
    }
    result.push(field);
    return result;
  };

  const headers = parseLine(lines[0]).map(h => h.trim().replace(/^\uFEFF/, ''));
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = parseLine(lines[i]);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = vals[idx]?.trim() ?? '';
    });
    rows.push(row);
  }
  return { headers, rows };
}

function pick(row: Record<string, string>, ...candidates: string[]): string {
  for (const c of candidates) {
    const target = c.toLowerCase().replace(/[_\-\s]/g, '');
    const key = Object.keys(row).find(
      k => k.toLowerCase().trim().replace(/[_\-\s]/g, '') === target
    );
    if (key !== undefined) return row[key]?.trim() ?? '';
  }
  return '';
}

function detectSource(headers: string[]): { id: string; displayName: string } {
  const lc = headers.map(h => h.toLowerCase().trim().replace(/[_\-\s]/g, ''));
  if (lc.some(h => h.includes('treatwell') || h === 'orderref')) {
    return { id: 'treatwell', displayName: 'Treatwell' };
  }
  if (
    lc.some(h => h === 'appointmentreference' || h === 'teammember') &&
    lc.some(h => h.includes('client') || h.includes('customer'))
  ) {
    return { id: 'fresha', displayName: 'Fresha' };
  }
  if (lc.some(h => h === 'serviceprovider' || h.includes('vagaro'))) {
    return { id: 'vagaro', displayName: 'Vagaro' };
  }
  if (
    lc.some(h => h.includes('square') || h === 'staffmember' || h === 'bookingstatus') &&
    lc.some(h => h === 'startdate' || h.includes('date'))
  ) {
    return { id: 'square', displayName: 'Square Appointments' };
  }
  if (lc.some(h => h === 'bookingid' || h === 'starttime') && lc.some(h => h === 'staff' || h === 'employee')) {
    return { id: 'timely', displayName: 'Timely' };
  }
  return { id: 'generic', displayName: 'Generic / Custom CSV' };
}

function parseCurrency(raw: string, decimal: DecimalSep): number {
  if (!raw) return 0;
  let cleaned = raw.replace(/[^\d.,-]/g, '');
  if (!cleaned) return 0;
  if (decimal === 'comma') {
    cleaned = cleaned.replace(/\./g, '').replace(',', '.');
  } else {
    cleaned = cleaned.replace(/,/g, '');
  }
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function detectDateOrder(dateValues: string[], explicit?: DateOrder): DateOrder {
  if (explicit) return explicit;
  let hasDmyOnly = false;
  let hasMdyOnly = false;
  const ambiguous: string[] = [];

  for (const raw of dateValues) {
    const m = raw.trim().match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
    if (!m) continue;
    const a = parseInt(m[1], 10);
    const b = parseInt(m[2], 10);
    if (a > 12 && b <= 12) hasDmyOnly = true;
    else if (b > 12 && a <= 12) hasMdyOnly = true;
    else if (a <= 12 && b <= 12 && a !== b && ambiguous.length < 5) {
      ambiguous.push(raw.trim());
    }
  }

  if (hasDmyOnly && !hasMdyOnly) return 'DMY';
  if (hasMdyOnly && !hasDmyOnly) return 'MDY';
  if (!hasDmyOnly && !hasMdyOnly && ambiguous.length > 0) {
    throw new AmbiguousDateError(ambiguous);
  }
  return 'DMY';
}

function parseDate(raw: string, order: DateOrder, timeRaw?: string): Date | null {
  if (!raw) return null;
  const trimmed = raw.trim();

  // ISO YYYY-MM-DD
  const iso = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s](\d{1,2}):(\d{2}))?/);
  if (iso) {
    const year = parseInt(iso[1], 10);
    const month = parseInt(iso[2], 10) - 1;
    const day = parseInt(iso[3], 10);
    const hh = iso[4] ? parseInt(iso[4], 10) : 9;
    const mm = iso[5] ? parseInt(iso[5], 10) : 0;
    const d = new Date(Date.UTC(year, month, day, hh, mm, 0));
    return applyTime(d, timeRaw);
  }

  // DD/MM/YYYY or MM/DD/YYYY
  const slash = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (slash) {
    const p1 = parseInt(slash[1], 10);
    const p2 = parseInt(slash[2], 10);
    let year = parseInt(slash[3], 10);
    if (year < 100) year += 2000;
    const day = order === 'DMY' ? p1 : p2;
    const month = (order === 'DMY' ? p2 : p1) - 1;
    const hh = slash[4] ? parseInt(slash[4], 10) : 9;
    const mm = slash[5] ? parseInt(slash[5], 10) : 0;
    const d = new Date(Date.UTC(year, month, day, hh, mm, 0));
    if (Number.isNaN(d.getTime()) || d.getUTCMonth() !== month) return null;
    return applyTime(d, timeRaw);
  }

  const fallback = new Date(trimmed);
  if (Number.isNaN(fallback.getTime())) return null;
  return applyTime(fallback, timeRaw);
}

function applyTime(date: Date, timeRaw?: string): Date {
  if (!timeRaw) return date;
  const m = timeRaw.trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/i);
  if (!m) return date;
  let hh = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  const mod = m[3]?.toUpperCase();
  if (mod === 'PM' && hh < 12) hh += 12;
  if (mod === 'AM' && hh === 12) hh = 0;
  const next = new Date(date.getTime());
  next.setUTCHours(hh, mm, 0, 0);
  return next;
}

function normalizeApptStatus(raw: string): string {
  const s = raw.toLowerCase().trim();
  if (s.includes('no_show') || s.includes('no show') || s.includes('noshow') || s.includes('dna')) return 'NO_SHOW';
  if (s.includes('cancel')) return 'CANCELLED';
  if (s.includes('complete') || s.includes('paid') || s.includes('checked out') || s.includes('finish')) return 'COMPLETED';
  if (s.includes('resched')) return 'RESCHEDULED';
  return 'SCHEDULED';
}

export const ImportService = {
  async runCsvImport(salonId: string, opts: ImportOptions): Promise<ImportSummary> {
    const decimal: DecimalSep = opts.decimal ?? 'period';
    const isDryRun = opts.dryRun === true;
    const { headers, rows } = parseCSV(opts.csvText);

    if (rows.length === 0) {
      throw new Error('CSV contains no data rows.');
    }
    if (rows.length > 10_000) {
      throw new Error('In-app CSV upload supports up to 10,000 rows per file. Please split larger exports.');
    }

    const source = detectSource(headers);
    const rawDates = rows
      .map(r => pick(r, 'date', 'appointment_date', 'appointment date', 'booking_date', 'order_date', 'start_date'))
      .filter(Boolean);
    const dateOrder = detectDateOrder(rawDates, opts.locale);

    const warnings: string[] = [];
    const staffMap = new Map<string, { externalId: string; name: string; role: string }>();
    const serviceMap = new Map<string, { externalId: string; name: string; price: number }>();
    const customerMap = new Map<string, { externalId: string; name: string; email?: string; phone?: string }>();
    const appointments: Array<{
      externalId: string;
      date: Date;
      status: string;
      customerExtId: string;
      staffExtId?: string;
      serviceName: string;
      priceAtBooking: number;
    }> = [];
    const payments: Array<{
      externalId: string;
      amount: number;
      status: string;
      method: string;
      paymentDate: Date;
      customerExtId: string;
      apptExtId: string;
    }> = [];

    const seenAppts = new Set<string>();

    rows.forEach((row, idx) => {
      const apptId =
        pick(row, 'appointment_reference', 'appointment reference', 'booking_reference', 'booking reference', 'appointment_id', 'appointment id', 'booking_id', 'booking id', 'order_ref', 'id', 'reference', 'ref') ||
        `row-${idx + 1}`;
      const dateRaw = pick(row, 'date', 'appointment_date', 'appointment date', 'booking_date', 'order_date', 'start_date');
      const timeRaw = pick(row, 'time', 'start_time', 'start time', 'appointment_time');
      const date = parseDate(dateRaw, dateOrder, timeRaw);
      if (!date || date.getUTCFullYear() < 2000 || date.getUTCFullYear() > 2100) {
        warnings.push(`Row ${idx + 2}: skipped — invalid date "${dateRaw}"`);
        return;
      }

      const customerIdCol = sanitizeCellText(pick(row, 'client_id', 'client id', 'customer_id', 'customer id', 'client_ref', 'client ref', 'customer_ref', 'customer ref'), 60);
      const rawCustomerName = pick(row, 'customer_name', 'customer name', 'client_full_name', 'client full name', 'client_name', 'client name', 'customer', 'client', 'name');
      const customerName = sanitizeCellText(rawCustomerName, 80) || customerIdCol;
      const customerEmail = sanitizeCellText(pick(row, 'customer_email', 'customer email', 'client_email_address', 'client email address', 'client_email', 'client email', 'email'), 100);
      const customerPhone = sanitizeCellText(pick(row, 'customer_phone', 'customer phone', 'mobile_number', 'mobile number', 'mobile', 'phone', 'telephone', 'client_phone'), 40);

      // Priority: email -> explicit client_id -> name+phone -> phone/name (keeps "S.M." + C001 separate from "S.M." + C002)
      let customerExtId = customerEmail ? customerEmail.toLowerCase() : '';
      if (!customerExtId && customerIdCol) {
        customerExtId = customerIdCol;
      } else if (!customerExtId && customerPhone && customerName) {
        customerExtId = `${customerName.toLowerCase().replace(/\s+/g, '_')}_${customerPhone.replace(/\D/g, '')}`;
      } else if (!customerExtId) {
        customerExtId = customerPhone || customerName;
      }

      if (!customerExtId) {
        warnings.push(`Row ${idx + 2}: skipped — no customer name or client ID`);
        return;
      }

      if (!customerMap.has(customerExtId)) {
        customerMap.set(customerExtId, {
          externalId: customerExtId,
          name: customerName || customerExtId,
          email: customerEmail || undefined,
          phone: customerPhone || undefined,
        });
      }

      const staffName = sanitizeCellText(pick(row, 'staff_name', 'staff name', 'team_member', 'team member', 'service_provider', 'service provider', 'staff_member', 'staff member', 'team', 'staff', 'stylist', 'therapist', 'employee'), 80);
      if (staffName && !staffMap.has(staffName)) {
        staffMap.set(staffName, { externalId: staffName, name: staffName, role: 'Stylist' });
      }

      const serviceName = sanitizeCellText(pick(row, 'service_name', 'service name', 'treatment_description', 'treatment description', 'treatment', 'service', 'service_description', 'item'), 80) || 'Salon Service';
      const price = parseCurrency(pick(row, 'price', 'appointment_price_gbp', 'price_gbp', 'service_price', 'service price', 'amount', 'cost', 'total'), decimal);
      if (!serviceMap.has(serviceName)) {
        serviceMap.set(serviceName, { externalId: serviceName, name: serviceName, price });
      }

      const status = normalizeApptStatus(pick(row, 'status', 'booking_state', 'booking state', 'booking_status', 'booking status', 'appointment_status', 'appointment status', 'state'));

      if (!seenAppts.has(apptId)) {
        seenAppts.add(apptId);
        appointments.push({
          externalId: apptId,
          date,
          status,
          customerExtId,
          staffExtId: staffName || undefined,
          serviceName,
          priceAtBooking: price,
        });
      }

      const paymentAmt = parseCurrency(pick(row, 'payment_amount', 'amount_paid_gbp', 'amount_paid', 'paid_amount'), decimal);
      const paymentId = pick(row, 'payment_id', 'transaction_reference', 'transaction_ref', 'transaction_id', 'payment_ref');
      const finalPayAmt = paymentAmt > 0 ? paymentAmt : status === 'COMPLETED' && price > 0 ? price : 0;

      if ((paymentId || status === 'COMPLETED') && finalPayAmt > 0) {
        const payExtId = paymentId || `pay-${apptId}`;
        const payMethod = pick(row, 'payment_method', 'method') || 'CARD';
        const payDateRaw = pick(row, 'payment_date', 'transaction_date');
        const payDate = parseDate(payDateRaw, dateOrder) ?? date;
        payments.push({
          externalId: payExtId,
          amount: finalPayAmt,
          status: 'COMPLETED',
          method: payMethod.toUpperCase(),
          paymentDate: payDate,
          customerExtId,
          apptExtId: apptId,
        });
      }
    });

    const bookedValue = appointments
      .filter(a => a.status !== 'CANCELLED' && a.status !== 'NO_SHOW')
      .reduce((s, a) => s + a.priceAtBooking, 0);
    const verifiedRevenue = payments.reduce((s, p) => s + p.amount, 0);

    const times = appointments.map(a => a.date.getTime());
    const dateRangeStart = times.length ? new Date(Math.min(...times)).toISOString() : null;
    const dateRangeEnd = times.length ? new Date(Math.max(...times)).toISOString() : null;

    if (!isDryRun) {
      const sourceName = source.id;
      const staffDbIds = new Map<string, string>();
      const serviceDbIds = new Map<string, string>();
      const customerDbIds = new Map<string, string>();

      for (const s of staffMap.values()) {
        const upserted = await prisma.staff.upsert({
          where: { salonId_sourceSystem_externalId: { salonId, sourceSystem: sourceName, externalId: s.externalId } },
          create: { name: s.name, role: s.role, salonId, sourceSystem: sourceName, externalId: s.externalId },
          update: { name: s.name },
        });
        staffDbIds.set(s.externalId, upserted.id);
      }

      for (const svc of serviceMap.values()) {
        const existing = await prisma.service.findFirst({ where: { salonId, name: svc.name } });
        if (existing) {
          serviceDbIds.set(svc.externalId, existing.id);
        } else {
          const created = await prisma.service.create({
            data: { name: svc.name, price: svc.price, salonId },
          });
          serviceDbIds.set(svc.externalId, created.id);
        }
      }

      for (const c of customerMap.values()) {
        const upserted = await prisma.customer.upsert({
          where: { salonId_sourceSystem_externalId: { salonId, sourceSystem: sourceName, externalId: c.externalId } },
          create: {
            name: c.name,
            email: c.email ?? null,
            phone: c.phone ?? null,
            salonId,
            sourceSystem: sourceName,
            externalId: c.externalId,
          },
          update: {
            name: c.name,
            ...(c.email ? { email: c.email } : {}),
            ...(c.phone ? { phone: c.phone } : {}),
          },
        });
        customerDbIds.set(c.externalId, upserted.id);
      }

      const apptDbIds = new Map<string, string>();
      for (const a of appointments) {
        const customerId = customerDbIds.get(a.customerExtId)!;
        const staffId = a.staffExtId ? staffDbIds.get(a.staffExtId) ?? null : null;
        const serviceId = serviceDbIds.get(a.serviceName);

        const existing = await prisma.appointment.findFirst({
          where: { salonId, sourceSystem: sourceName, externalId: a.externalId },
          select: { id: true },
        });

        if (existing) {
          await prisma.appointment.update({
            where: { id: existing.id },
            data: { date: a.date, status: a.status, staffId },
          });
          apptDbIds.set(a.externalId, existing.id);
        } else {
          const created = await prisma.appointment.create({
            data: {
              id: crypto.randomUUID(),
              date: a.date,
              status: a.status,
              salonId,
              customerId,
              staffId,
              sourceSystem: sourceName,
              externalId: a.externalId,
              ...(serviceId
                ? {
                    services: {
                      create: [{ service: { connect: { id: serviceId } }, priceAtBooking: a.priceAtBooking }],
                    },
                  }
                : {}),
            },
          });
          apptDbIds.set(a.externalId, created.id);
        }
      }

      for (const p of payments) {
        const customerId = customerDbIds.get(p.customerExtId)!;
        const appointmentId = apptDbIds.get(p.apptExtId) ?? null;
        await prisma.payment.upsert({
          where: { salonId_sourceSystem_externalId: { salonId, sourceSystem: sourceName, externalId: p.externalId } },
          create: {
            amount: p.amount,
            status: p.status,
            method: p.method,
            paymentDate: p.paymentDate,
            salonId,
            customerId,
            appointmentId,
            sourceSystem: sourceName,
            externalId: p.externalId,
          },
          update: { amount: p.amount, status: p.status },
        });
      }

      // Recalculate LTV & lastVisit for affected customers
      for (const customerId of customerDbIds.values()) {
        const [payAgg, lastAppt] = await Promise.all([
          prisma.payment.aggregate({
            where: { customerId, status: 'COMPLETED', amount: { gt: 0 } },
            _sum: { amount: true },
          }),
          prisma.appointment.findFirst({
            where: { customerId, status: { in: ['COMPLETED', 'SCHEDULED'] } },
            orderBy: { date: 'desc' },
            select: { date: true },
          }),
        ]);
        await prisma.customer.update({
          where: { id: customerId },
          data: {
            ltv: payAgg._sum.amount ?? 0,
            ...(lastAppt ? { lastVisit: lastAppt.date } : {}),
          },
        });
      }
    }

    return {
      sourceSystem: source.id,
      sourceDisplayName: source.displayName,
      dateOrder,
      dryRun: isDryRun,
      rowsParsed: rows.length,
      staffCount: staffMap.size,
      servicesCount: serviceMap.size,
      customersCount: customerMap.size,
      appointmentsCount: appointments.length,
      paymentsCount: payments.length,
      bookedValue: Math.round(bookedValue),
      verifiedRevenue: Math.round(verifiedRevenue),
      dateRangeStart,
      dateRangeEnd,
      warnings: warnings.slice(0, 15),
    };
  },
};
